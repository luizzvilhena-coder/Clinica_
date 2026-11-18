'use client'
import { ResumoGasometria, ResumoSuportes } from './cartoes-resumo-clinico'
import { rotuloLeitoP6 } from '@/lib/setores-p6'

import type { LeitoState } from '@/lib/uti'
import { currentLab, LAB_FIELDS, labTrend, parseLabText } from '@/lib/lab-history'
import { lerCulturaImportada, resultadoCulturaDisponivel } from '@/lib/culturas-importacao'

type RegistroEvolucao={data?:string;evolucao?:string;hda?:string;profissional?:string;turno?:string;salvoEm?:string}
type RegistroAdmissao={data?:string;local?:string;texto?:string}
type DadosResumo=LeitoState&{hdaP6?:string;admissoesP6?:RegistroAdmissao[];evolucoesEstruturadasP6?:RegistroEvolucao[];evolucoesClinicasP6?:{data?:string;texto?:string}[]}
const dataBr=(entrada?:unknown)=>{const v=textoSeguro(entrada);return /^\d{4}-\d{2}-\d{2}/.test(v)?v.slice(0,10).split('-').reverse().join('/'):v}
const textoSeguro=(v:unknown):string=>typeof v==='string'?v.trim():typeof v==='number'&&Number.isFinite(v)?String(v):''
const texto=(v?:unknown)=>textoSeguro(v)||'Nenhum registro salvo.'
const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
function cabecalhoSecao(linha:string){
 const m=linha.match(/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?([^:]{2,60}):(?:\s*(.*))?$/)
 if(!m)return null
 const label=m[1].trim(), norm=normalizar(label)
 const conhecido=/^(PROFILAXIAS?|ATBS? PREVIOS?|ANTIBIOTICOS PREVIOS?|HDA|ADMISSAO|ADMISSOES|EVOLUCAO|EVOLUCOES|CONDUTA|CONDUTAS|LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(norm)

 return conhecido?{norm,tail:m[2]||''}:null
}
function evolucaoDesdeProfilaxias(entrada?:unknown){
 const v=textoSeguro(entrada)
 if(!v)return undefined
 const linhas=v.split(/\r?\n/)
 const inicioProfilaxias=linhas.findIndex(l=>/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?PROFILAXIAS?\b/i.test(l))
 const inicioFallback=linhas.findIndex(l=>/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?(?:ATBS? PREVIOS?|ANTIBIOTICOS PREVIOS?|HDA|ADMISSAO|EVOLUCAO|CONDUTA)\b/i.test(l))
 const inicio=inicioProfilaxias>=0?inicioProfilaxias:inicioFallback
 if(inicio<0)return undefined
 let omitindo=inicioProfilaxias>=0
 const saida:string[]=[]
 for(const linha of linhas.slice(inicio)){
  const secao=cabecalhoSecao(linha)
  if(secao){
   if(/^(PROFILAXIAS?|LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(secao.norm)){omitindo=true;continue}
   omitindo=false
  }
  if(!omitindo)saida.push(linha)
 }
 return saida.join('\n').replace(/\n{3,}/g,'\n\n').trim()||undefined
}
type BlocoResumo='atbPrev'|'hda'|'admissao'|'evolucao'|'conduta'|'ignorar'|'texto'
function extrairBlocosResumo(entrada?:unknown):Record<BlocoResumo,string>{
 const v=textoSeguro(entrada)
 const saida:Record<BlocoResumo,string[]>={atbPrev:[],hda:[],admissao:[],evolucao:[],conduta:[],ignorar:[],texto:[]}
 let atual:BlocoResumo='texto'
 if(!v)return Object.fromEntries(Object.entries(saida).map(([k,linhas])=>[k,''])) as Record<BlocoResumo,string>
 for(const linha of v.split(/\r?\n/)){
  const secao=cabecalhoSecao(linha)
  if(secao){
   if(/^PROFILAXIAS?\b/.test(secao.norm)||/^(LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(secao.norm))atual='ignorar'
   else if(/^(ATBS? PREVIOS?|ANTIBIOTICOS PREVIOS?)\b/.test(secao.norm))atual='atbPrev'
   else if(secao.norm==='HDA')atual='hda'
   else if(/^ADMISSAO|^ADMISSOES/.test(secao.norm))atual='admissao'
   else if(/^EVOLUCAO|^EVOLUCOES/.test(secao.norm))atual='evolucao'
   else if(/^CONDUTA/.test(secao.norm))atual='conduta'
   else atual='texto'
   if(atual!=='ignorar'&&secao.tail)saida[atual].push(secao.tail)
   continue
  }
  saida[atual].push(linha)
 }
 return Object.fromEntries(Object.entries(saida).map(([k,linhas])=>[k,linhas.join('\n').trim()])) as Record<BlocoResumo,string>
}
function montarResumoNarrativo(s?:DadosResumo|null){
 if(!s)return undefined
 const registro=s.evolucoesEstruturadasP6?.slice().sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))[0]
 const textoEvolucao=textoSeguro(registro?.evolucao)||textoSeguro(s.evolucoesClinicasP6?.at(-1)?.texto)
 const textoFiltrado=evolucaoDesdeProfilaxias(textoEvolucao)||textoEvolucao
 const blocos=extrairBlocosResumo(textoFiltrado)
 const hda=(textoSeguro(s.hdaP6)||textoSeguro(registro?.hda)||blocos.hda||'').trim()
 const admissoesSalvas=(Array.isArray(s.admissoesP6)?s.admissoesP6:[]).filter(item=>textoSeguro(item?.texto))
 const admissoes=(admissoesSalvas.length?admissoesSalvas.map(item=>[dataBr(item.data),textoSeguro(item.local),textoSeguro(item.texto)].filter(Boolean).join(' · ')).join('\n'):blocos.admissao||'').trim()
 const evolucao=(blocos.evolucao||'').trim()
 const partes=[
  hda?'HDA:\n'+hda:'',
  admissoes?'ADMISSÃO:\n'+admissoes:'',
  evolucao?'EVOLUÇÃO:\n'+evolucao:''
 ].filter(Boolean)
 return partes.join('\n\n')||undefined
}
function montarAtbPrevios(s?:DadosResumo|null){
 if(!s)return ''
 const salvos=(Array.isArray(s.atbsPrev)?s.atbsPrev:[]).filter(item=>textoSeguro(item?.nome)).map(item=>[textoSeguro(item.nome),dataBr(item.data)].filter(Boolean).join(' · ')).join('\n')
 if(salvos)return salvos
 const registro=s.evolucoesEstruturadasP6?.slice().sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))[0]
 const textoEvolucao=textoSeguro(registro?.evolucao)||textoSeguro(s.evolucoesClinicasP6?.at(-1)?.texto)
 return extrairBlocosResumo(evolucaoDesdeProfilaxias(textoEvolucao)||textoEvolucao).atbPrev
}
function CartaoAtbPrevios({conteudo,onAbrir,mobile=false}:{conteudo?:string;onAbrir:()=>void;mobile?:boolean}){
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}><div className="mb-1.5 flex shrink-0 items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Antibióticos prévios</h3><button type="button" className="rounded border px-2.5 py-1 text-[11.4px] font-semibold" onClick={onAbrir}>Abrir no tópico</button></div><div className={`whitespace-pre-wrap break-words text-[13px] leading-snug ${mobile?'min-h-0 flex-none overflow-visible':'min-h-0 flex-1 overflow-y-auto'}`}>{texto(conteudo)||'Nenhum antibiótico prévio registrado.'}</div></section>
}
function CartaoResumo({titulo,conteudo,complemento,mobile=false}:{titulo:string;conteudo?:string;complemento?:string;mobile?:boolean}){
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}>
  <div className="mb-1 flex shrink-0 items-center justify-between gap-1"><h3 className="text-base font-extrabold">{titulo}</h3>{complemento&&<span className="text-[11px] font-medium text-muted-foreground">{complemento}</span>}</div>
  <p className={`whitespace-pre-wrap break-words text-[13px] leading-[1.45] tracking-[-0.01em] ${mobile?'min-h-0 flex-none overflow-visible':'min-h-0 flex-1 overflow-y-auto'}`}>{texto(conteudo)}</p>
 </section>
}
function CartaoLaboratorio({s,mobile=false}:{s:LeitoState;mobile?:boolean}){
 const historico=(s.labHistory||[]).filter(x=>x?.date).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2)
 const registros=historico.length?historico.map(item=>({...item,values:{...parseLabText(textoSeguro(item.text)),...Object.fromEntries(Object.entries(item.values||{}).filter(([,v])=>typeof v==='string'||typeof v==='number').map(([k,v])=>[k,textoSeguro(v)]))}})):[{date:'',values:currentLab(s),text:''}]
 const ordem=['hb','ht','leuco','plaquetas','creat','clcr','ureia','sodio','potassio','magnesio','inr','tp','ttpa','tgo','tgp']
 const numero=(entrada?:unknown)=>{
  const valor=textoSeguro(entrada)
  if(!valor)return null
  const limpo=valor.includes(',')?valor.replace(/\./g,'').replace(',','.'):valor
  const n=Number(limpo)
  return Number.isFinite(n)?n:null
 }
 const clcr=(creat?:string)=>{
  const peso=numero(s.peso),idade=numero(s.idade),cr=numero(creat)
  if(!peso||!idade||!cr)return ''
  const resultado=((140-idade)*peso)/(72*cr)*(s.sexo==='Feminino'?0.85:1)
  return resultado.toLocaleString('pt-BR',{maximumFractionDigits:1})
 }
 const tem=(key:string)=>key==='clcr'?registros.some(item=>!!clcr((item.values as Record<string,string|undefined>).creat)):registros.some(item=>!!(item.values as Record<string,string|undefined>)[key])
 const campos=ordem.filter(tem)
 const temExtras=registros.some(item=>Boolean((item.values as {outrosExames?:{nome:string;valor:string}[]}).outrosExames?.length))
 const rotulo=(key:string)=>key==='clcr'?'ClCr':LAB_FIELDS.find(([campo])=>campo===key)?.[1]||key.toUpperCase()
 const compacto=(key:string,entrada:unknown)=>{
  const valor=textoSeguro(entrada)
  if(!valor)return '—'
  if(/^(plaquetas|leuco)$/i.test(key)&&/^\d+[\d.,]*$/.test(valor)){
   const n=Number(valor.replace(/\./g,'').replace(',','.'))
   if(Number.isFinite(n)&&n>=1000)return Number((n/1000).toFixed(1)).toLocaleString('pt-BR')+'K'
  }
  return valor
 }
 const valor=(item:{values:Record<string,string|undefined>},key:string)=>key==='clcr'?clcr(item.values.creat):(item.values[key]||'')
 return <section className={"p6-lab-summary flex min-h-0 "+(mobile?'flex-none':'flex-1')+" flex-col rounded-md border bg-background p-2"}>
  <div className="mb-0.5 flex shrink-0 items-center justify-between gap-1"><h3 className="text-[17.28px] font-extrabold">Laboratório · últimos 2 salvos</h3><span className="text-[14.4px] text-muted-foreground">Demais exames →</span></div>
  {(campos.length||temExtras)?<div className="min-w-0 overflow-x-auto overflow-y-hidden pb-0.5" role="region" aria-label="Dois últimos laboratórios salvos, agrupados por data" tabIndex={0}>
   <div className="min-w-max space-y-1.5 text-[12.96px] leading-[1] tabular-nums sm:text-[14.4px]">
    {registros.map((item,indice)=><div key={item.date||indice} className="flex items-start gap-1.5 rounded border border-border/70 bg-card/30 p-1">
      <div className="w-[5.5rem] shrink-0 whitespace-nowrap rounded bg-primary/10 px-1.5 py-1 font-bold text-primary">Exame<br/><span className="text-[12px]">{dataBr(item.date)||'Atual'}</span></div>
      <div className="flex min-w-0 flex-1 flex-wrap gap-x-2 gap-y-1">
       {campos.map(key=>{
        const atual=valor(item as {values:Record<string,string|undefined>},key)
        const proximo=registros.slice(indice+1).find(registro=>!!valor(registro as {values:Record<string,string|undefined>},key))
        const anterior=proximo?valor(proximo as {values:Record<string,string|undefined>},key):''
        const tendencia=atual&&anterior?labTrend(atual,anterior):null
        return <div key={key} className="flex shrink-0 flex-col whitespace-nowrap leading-tight"><span className="font-bold text-foreground/75">{rotulo(key)}</span><span className={indice===0?'font-extrabold':'font-semibold text-muted-foreground'}>{compacto(key,atual)}{tendencia&&<span className="ml-0.5" aria-label={tendencia==='up'?'Aumentou':tendencia==='down'?'Diminuiu':'Sem alteração'}>{tendencia==='up'?'↑':tendencia==='down'?'↓':'→'}</span>}</span></div>
       })}{((item.values as {outrosExames?:{nome:string;valor:string}[]}).outrosExames||[]).map((extra,i)=><div key={'extra-'+i} className="flex shrink-0 flex-col whitespace-nowrap leading-tight"><span className="font-bold text-foreground/75">{extra.nome}</span><span className={indice===0?'font-extrabold':'font-semibold text-muted-foreground'}>{extra.valor}</span></div>)}
      </div>
     </div>)}
   </div>
  </div>:<p className="text-xs text-muted-foreground">Nenhum laboratório registrado.</p>}
 </section>
}
function culturasComResultado(s:LeitoState){
 const itens=Object.entries(s.culturas||{}).flatMap(([nome,c])=>{
  const registros:string[]=[]
  const adicionar=(detalhe?:unknown,sensibilidade?:unknown,data?:unknown)=>{
   const detalheTexto=textoSeguro(detalhe),sensibilidadeTexto=textoSeguro(sensibilidade),dataTexto=textoSeguro(data)
   const resultado=[detalheTexto,sensibilidadeTexto?`Sensibilidade: ${sensibilidadeTexto}`:''].filter(Boolean).join(' · ')
    if(resultadoCulturaDisponivel(detalheTexto)||resultadoCulturaDisponivel(sensibilidadeTexto))registros.push(`${nome}${dataTexto?` · ${dataBr(dataTexto)}`:''}: ${resultado}`)
  }
  adicionar(c.detalhe,c.sensibilidade,c.resultadoData)
  for(const coleta of c.coletas||[])adicionar(coleta.detalhe,coleta.sensibilidade,coleta.resultadoData)
  for(const resultado of c.resultados||[])adicionar(resultado.detalhe,resultado.sensibilidade,resultado.resultadoData||resultado.coletaData)
  return registros
 })
  for(const item of s.outrasCulturas||[]){
   const texto=textoSeguro(item?.texto)
   if(!texto)continue
   const reconhecida=lerCulturaImportada(texto)
   if(!resultadoCulturaDisponivel(reconhecida.detalhe))continue
   const data=item.data||texto.match(/\b\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?\b/)?.[0]||''
   itens.push(`${reconhecida.tipo||'Outra cultura'}${data?` · ${dataBr(data)}`:''}: ${reconhecida.detalhe}`)
  }
  return [...new Set(itens)]
}
function CartaoCulturas({s,mobile=false}:{s:LeitoState;mobile?:boolean}){
 const culturas=culturasComResultado(s)
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}>
  <h3 className="mb-2 shrink-0 text-sm font-extrabold">Culturas com resultado</h3>
  {culturas.length?<div className={`space-y-1.5 text-[13px] leading-snug ${mobile?'min-h-0 flex-none overflow-visible':'min-h-0 flex-1 overflow-y-auto'}`}>{culturas.map((item,i)=><p key={item+'-'+i} className="break-words whitespace-normal">{item}</p>)}</div>:<p className="flex-1 text-xs text-muted-foreground">Nenhuma cultura com resultado.</p>}
 </section>
}
function instanteSalvamento(v?:number|string){
 if(v===undefined||v===null||v==='')return null
 const raw=String(v).trim()
 const dataSemHora=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/)
 const ms=typeof v==='number'?v:(dataSemHora?new Date(Number(dataSemHora[1]),Number(dataSemHora[2])-1,Number(dataSemHora[3])).getTime():(raw.length>=10&&raw.length<=13&&[...raw].every(c=>c>='0'&&c<='9')?(raw.length===10?Number(raw)*1000:Number(raw)):Date.parse(raw)))
 return Number.isFinite(ms)&&ms>0?ms:null
}
function dataSalvamentoBr(v?:number|string){
 const instante=instanteSalvamento(v)
 return instante?new Date(instante).toLocaleDateString('pt-BR'):''
}
function numeroVital(v?:unknown){const valor=textoSeguro(v),n=Number(valor.replace(',','.'));return valor&&Number.isFinite(n)?n:null}
function avisosExtremos(tipo:'fc'|'glicemia'|'temperatura',min?:string,max?:string){
 const menor=numeroVital(min),maior=numeroVital(max),avisos:string[]=[]
 if(tipo==='fc'){if(menor!==null&&menor<60)avisos.push('mín.: bradicardia');if(maior!==null&&maior>100)avisos.push('máx.: taquicardia')}
 if(tipo==='glicemia'){if(menor!==null&&menor<70)avisos.push('mín.: hipoglicemia');if(maior!==null&&maior>180)avisos.push('máx.: hiperglicemia')}
 if(tipo==='temperatura'&&maior!==null&&maior>37.8)avisos.push('febril se medida axilar')
 return avisos
}
function ValorSinal({rotulo,estado,min,max,unidade='',minPa,maxPa,avisos=[],exigeSelecao=false}:{rotulo:string;estado?:unknown;min?:string;max?:string;unidade?:string;minPa?:string;maxPa?:string;avisos?:string[];exigeSelecao?:boolean}){
 const menor=minPa&&min?`${min}/${minPa}`:min
 const maior=maxPa&&max?`${max}/${maxPa}`:max
 const estadoTexto=textoSeguro(estado)
 const selecionado=Boolean(estadoTexto)
 return <div className="min-h-0 min-w-0 rounded border px-2 py-1"><p className="text-[11.4px] font-medium leading-snug text-muted-foreground">{rotulo}</p>{(selecionado||!(menor||maior))&&<p className="break-words text-[14.25px] font-bold leading-snug">{estadoTexto||'—'}</p>}{(menor||maior)&&<div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[11.4px] font-semibold"><span className="text-red-700 dark:text-red-300">↓ {menor||'—'}{unidade}</span><span className="text-emerald-700 dark:text-emerald-300">↑ {maior||'—'}{unidade}</span></div>}{avisos.length>0&&<p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">{avisos.join(' · ')}</p>}</div>
}
function faixaCurta(min?:string,max?:string,unidade=''){
 return min||max?<span className="text-[11.4px] font-semibold"><span className="text-red-700 dark:text-red-300">↓ {min||'—'}{unidade}</span> <span className="text-emerald-700 dark:text-emerald-300">↑ {max||'—'}{unidade}</span></span>:null
}
export function ResumoClinicoLateral({numero,setor='UTI',dados,dataSalvamento,topo,mobileOpen=false,onAbrirEvolucao,onAbrirControles,onAbrirAntibioticos}:{numero:number;setor?:string;dados?:LeitoState|null;dataSalvamento?:number;topo:number;mobileOpen?:boolean;onAbrirEvolucao:()=>void;onAbrirControles:()=>void;onAbrirAntibioticos:()=>void}){
 const s=dados as (DadosResumo&{fcMin?:string;fcMax?:string;glicemiaMin?:string;glicemiaMax?:string;spo2Min?:string;spo2Max?:string;spo2Status?:string;pasMin?:string;padMin?:string;pasMax?:string;padMax?:string;tempStatus?:string})|undefined|null
 const evolucao=s?.evolucoesEstruturadasP6?.slice().sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))[0]
 const diurese=(s?.svdDebito||s?.p6Integracoes?.diureseMl)?(s?.svdDebito||s?.p6Integracoes?.diureseMl)+' mL':s?.diureseSemSvd==='anurico'?'Anúrico':s?.diureseSemSvd==='fralda'?'Em fralda':undefined
 const temperatura=s?.tempStatus||(s?.febreSim?'Febre':s?.hipotermiaSim?'Hipotermia':s?.temp)
 const balanco=textoSeguro(s?.balanco)
 const bh=balanco&&/^\d+(?:[.,]\d+)?$/.test(balanco)?'+'+balanco:balanco||'—'
 const periodo=s?.p6Integracoes?.diureseHoras
 const evolucaoResumo=montarResumoNarrativo(s)
 const carimboMaisRecente=instanteSalvamento(evolucao?.data)??instanteSalvamento(evolucao?.salvoEm)??instanteSalvamento(dataSalvamento)
 const dataResumo=carimboMaisRecente?new Date(carimboMaisRecente).toLocaleDateString('pt-BR'):''
 return <><aside aria-label="Resumo clínico do leito" style={{top:topo,height:`calc(100dvh - ${topo+8}px)`}} className="sticky hidden min-h-0 min-w-0 flex-col space-y-3 overflow-y-auto rounded-lg border border-primary/30 bg-card p-3 shadow-sm lg:flex">
  <div className="flex items-center justify-between gap-2"><div><p className="text-base font-extrabold tracking-wide">RESUMO CLÍNICO</p><p className="text-[13px] font-medium text-muted-foreground">LEITO {rotuloLeitoP6(setor,numero)}{(s?.nomeCompleto?.trim()||s?.iniciais?.trim())&&<span className="ml-1">· {(s?.nomeCompleto?.trim()||s?.iniciais?.trim()||'').split(/\s+/)[0]}</span>} · Somente leitura</p></div><button type="button" className="rounded border px-3 py-1.5 text-xs font-bold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="Resumo clínico" complemento={dataResumo?'Salvo em '+dataResumo:'Data de salvamento indisponível'} conteudo={evolucaoResumo}/>
   <ResumoSuportes s={s}/>
   <section className="p6-vitals-summary flex min-h-0 flex-1 flex-col rounded-md border bg-background p-2"><div className="mb-2 flex shrink-0 items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Sinais vitais</h3><button type="button" className="rounded border px-3 py-1.5 text-[11.4px] font-semibold" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid min-w-0 grid-cols-2 gap-1.5">
     <ValorSinal rotulo="PA" estado={s.pa} min={s.pasMin} minPa={s.padMin} max={s.pasMax} maxPa={s.padMax} unidade=" mmHg" exigeSelecao/>
     <ValorSinal rotulo="FC" estado={s.fc} min={s.fcMin} max={s.fcMax} unidade=" bpm" exigeSelecao avisos={avisosExtremos('fc',s.fcMin,s.fcMax)}/>
     <ValorSinal rotulo="Glicemia" estado={s.glicemiaMin||s.glicemiaMax?undefined:s.glicemiaValor||s.glicemia} min={s.glicemiaMin} max={s.glicemiaMax||s.glicemiaValor} unidade=" mg/dL" avisos={avisosExtremos('glicemia',s.glicemiaMin,s.glicemiaMax)}/>
     <ValorSinal rotulo="Temperatura" estado={temperatura} avisos={avisosExtremos('temperatura',undefined,s.temp)}/>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">SpO₂</p><p className="break-words text-[14.25px] font-bold">{s.spo2Min||s.spo2Max? '':s.spo2||s.spo2Status||'—'}</p>{faixaCurta(s.spo2Min,s.spo2Max||s.spo2,'%')}</div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Diurese e balanço hídrico{periodo?' · '+periodo+' h':''}</p><p className="break-words text-[14.25px] font-bold">DU {diurese||'—'} · BH {bh}</p></div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Evacuações</p><p className="break-words text-[14.25px] font-bold">{s.confirmacoes?.evac?s.evac==='sim'?'Sim':s.evac==='nao'?'Não':'—':'—'}</p>{s.evac==='sim'&&s.confirmacoes?.evac&&<p className="text-xs">{s.evacAspecto}{s.p6Integracoes?.evacData?' · '+dataBr(s.p6Integracoes.evacData):''}</p>}{s.evac==='nao'&&s.evacUltima&&<p className="text-xs">Última: {dataBr(s.evacUltima)}</p>}</div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Hemodiálise</p><p className="break-words text-[14.25px] font-bold">{s.confirmacoes?.hd?s.hdSim?s.p6Integracoes?.hdStatus||'Sim':'Não':'—'}</p>{s.hdSim&&<p className="text-xs">{[dataBr(s.p6Integracoes?.hdData),s.hdTxt?.trim()&&s.hdTxt.trim()+' mL'].filter(Boolean).join(' · ')}</p>}</div>
    </div>
    <p className="mt-1.5 shrink-0 text-[11px] leading-snug text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
   <CartaoLaboratorio s={s}/>
   <ResumoGasometria s={s} className="shrink-0 rounded-md border bg-background p-2"/>
   <CartaoCulturas s={s}/>
   <CartaoAtbPrevios conteudo={montarAtbPrevios(s)} onAbrir={onAbrirAntibioticos}/>
  </>}
 </aside>
 <aside aria-label="Resumo clínico do leito em tela compacta" className={`${mobileOpen?'flex':'hidden'} min-w-0 flex-col gap-2 overflow-visible rounded-lg border border-primary/30 bg-card p-2 shadow-sm lg:hidden`}>
  <div className="flex items-center justify-between gap-2"><div><p className="text-base font-extrabold tracking-wide">RESUMO CLÍNICO</p><p className="text-xs text-muted-foreground">LEITO {rotuloLeitoP6(setor,numero)}{(s?.nomeCompleto?.trim()||s?.iniciais?.trim())&&<span className="ml-1">· {(s?.nomeCompleto?.trim()||s?.iniciais?.trim()||'').split(/\s+/)[0]}</span>} · Somente leitura</p></div><button type="button" className="rounded border px-3 py-1.5 text-xs font-bold" onClick={onAbrirEvolucao}>Abrir evolução</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo mobile titulo="Resumo clínico" complemento={dataResumo?'Salvo em '+dataResumo:'Data de salvamento indisponível'} conteudo={evolucaoResumo}/>
   <ResumoSuportes s={s}/>
   <section className="p6-vitals-summary flex min-h-0 flex-none flex-col rounded-md border bg-background p-2"><div className="mb-2 flex shrink-0 items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Sinais vitais</h3><button type="button" className="rounded border px-3 py-1.5 text-[11.4px] font-semibold" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid min-w-0 grid-cols-2 gap-1.5">
     <ValorSinal rotulo="PA" estado={s.pa} min={s.pasMin} minPa={s.padMin} max={s.pasMax} maxPa={s.padMax} unidade=" mmHg" exigeSelecao/>
     <ValorSinal rotulo="FC" estado={s.fc} min={s.fcMin} max={s.fcMax} unidade=" bpm" exigeSelecao avisos={avisosExtremos('fc',s.fcMin,s.fcMax)}/>
     <ValorSinal rotulo="Glicemia" estado={s.glicemiaMin||s.glicemiaMax?undefined:s.glicemiaValor||s.glicemia} min={s.glicemiaMin} max={s.glicemiaMax||s.glicemiaValor} unidade=" mg/dL" avisos={avisosExtremos('glicemia',s.glicemiaMin,s.glicemiaMax)}/>
     <ValorSinal rotulo="Temperatura" estado={temperatura} avisos={avisosExtremos('temperatura',undefined,s.temp)}/>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">SpO₂</p><p className="break-words text-[14.25px] font-bold">{s.spo2Min||s.spo2Max? '':s.spo2||s.spo2Status||'—'}</p>{faixaCurta(s.spo2Min,s.spo2Max||s.spo2,'%')}</div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Diurese e balanço hídrico{periodo?' · '+periodo+' h':''}</p><p className="break-words text-[14.25px] font-bold">DU {diurese||'—'} · BH {bh}</p></div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Evacuações</p><p className="break-words text-[14.25px] font-bold">{s.confirmacoes?.evac?s.evac==='sim'?'Sim':s.evac==='nao'?'Não':'—':'—'}</p>{s.evac==='sim'&&s.confirmacoes?.evac&&<p className="text-xs">{s.evacAspecto}{s.p6Integracoes?.evacData?' · '+dataBr(s.p6Integracoes.evacData):''}</p>}{s.evac==='nao'&&s.evacUltima&&<p className="text-xs">Última: {dataBr(s.evacUltima)}</p>}</div>
     <div className="min-w-0 rounded border px-2 py-1.5"><p className="text-[11.4px] font-medium text-muted-foreground">Hemodiálise</p><p className="break-words text-[14.25px] font-bold">{s.confirmacoes?.hd?s.hdSim?s.p6Integracoes?.hdStatus||'Sim':'Não':'—'}</p>{s.hdSim&&<p className="text-xs">{[dataBr(s.p6Integracoes?.hdData),s.hdTxt?.trim()&&s.hdTxt.trim()+' mL'].filter(Boolean).join(' · ')}</p>}</div>
    </div>
    <p className="mt-1.5 shrink-0 text-[11px] leading-snug text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
   <CartaoLaboratorio mobile s={s}/>
   <ResumoGasometria s={s} className="shrink-0 rounded-md border bg-background p-2"/>
   <CartaoCulturas mobile s={s}/>
   <CartaoAtbPrevios mobile conteudo={montarAtbPrevios(s)} onAbrir={onAbrirAntibioticos}/>
  </>}
 </aside></>
}

