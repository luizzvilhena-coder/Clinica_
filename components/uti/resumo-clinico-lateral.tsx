'use client'

import { calcTfg, type LeitoState } from '@/lib/uti'
import { currentLab, LAB_FIELDS, labTrend, parseLabText } from '@/lib/lab-history'
import { lerCulturaImportada, resultadoCulturaDisponivel } from '@/lib/culturas-importacao'

type RegistroEvolucao={data?:string;evolucao?:string;hda?:string;profissional?:string;turno?:string;salvoEm?:string}
type RegistroAdmissao={data?:string;local?:string;texto?:string}
type DadosResumo=LeitoState&{hdaP6?:string;admissoesP6?:RegistroAdmissao[];evolucoesEstruturadasP6?:RegistroEvolucao[];evolucoesClinicasP6?:{data?:string;texto?:string}[]}
const dataBr=(v?:string)=>/^\d{4}-\d{2}-\d{2}/.test(v||'')?(v as string).slice(0,10).split('-').reverse().join('/'):v||''
const texto=(v?:string)=>v?.trim()||'Nenhum registro salvo.'
const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
function cabecalhoSecao(linha:string){
 const m=linha.match(/^\s*(?:[-•*]\s*)?(?:\d+[.)-]\s*)?([^:]{2,60}):(?:\s*(.*))?$/)
 if(!m)return null
 const label=m[1].trim(), norm=normalizar(label)
 const conhecido=/^(PROFILAXIAS?|ATBS? PREVIOS?|ANTIBIOTICOS PREVIOS?|HDA|ADMISSAO|ADMISSOES|EVOLUCAO|EVOLUCOES|CONDUTA|CONDUTAS|LABORATORIO|PERFIL INFLAMATORIO|EXAME FISICO|EXAMES? DE IMAGEM|PENDENCIAS?)\b/.test(norm)

 return conhecido?{norm,tail:m[2]||''}:null
}
function evolucaoDesdeProfilaxias(v?:string){
 if(!v?.trim())return undefined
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
function extrairBlocosResumo(v?:string):Record<BlocoResumo,string>{
 const saida:Record<BlocoResumo,string[]>={atbPrev:[],hda:[],admissao:[],evolucao:[],conduta:[],ignorar:[],texto:[]}
 let atual:BlocoResumo='texto'
 if(!v?.trim())return Object.fromEntries(Object.entries(saida).map(([k,linhas])=>[k,''])) as Record<BlocoResumo,string>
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
 const textoEvolucao=registro?.evolucao?.trim()||s.evolucoesClinicasP6?.at(-1)?.texto?.trim()||''
 const textoFiltrado=evolucaoDesdeProfilaxias(textoEvolucao)||textoEvolucao
 const blocos=extrairBlocosResumo(textoFiltrado)
 const hda=(s.hdaP6?.trim()||registro?.hda?.trim()||blocos.hda||'').trim()
 const admissoesSalvas=(s.admissoesP6||[]).filter(item=>item.texto?.trim())
 const admissoes=(admissoesSalvas.length?admissoesSalvas.map(item=>[dataBr(item.data),item.local?.trim(),item.texto?.trim()].filter(Boolean).join(' · ')).join('\n'):blocos.admissao||'').trim()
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
 const salvos=(s.atbsPrev||[]).filter(item=>item.nome?.trim()).map(item=>[item.nome.trim(),dataBr(item.data)].filter(Boolean).join(' · ')).join('\n')
 if(salvos)return salvos
 const registro=s.evolucoesEstruturadasP6?.slice().sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))[0]
 const textoEvolucao=registro?.evolucao?.trim()||s.evolucoesClinicasP6?.at(-1)?.texto?.trim()||''
 return extrairBlocosResumo(evolucaoDesdeProfilaxias(textoEvolucao)||textoEvolucao).atbPrev
}
function CartaoAtbPrevios({conteudo,onAbrir,mobile=false}:{conteudo?:string;onAbrir:()=>void;mobile?:boolean}){
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}><div className="mb-1.5 flex shrink-0 items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Antibióticos prévios</h3><button type="button" className="rounded border px-2.5 py-1 text-xs font-semibold" onClick={onAbrir}>Abrir no tópico</button></div><div className={`whitespace-pre-wrap break-words text-[13px] leading-snug ${mobile?'min-h-0 flex-none overflow-visible':'min-h-0 flex-1 overflow-y-auto'}`}>{texto(conteudo)||'Nenhum antibiótico prévio registrado.'}</div></section>
}
function CartaoResumo({titulo,conteudo,complemento,mobile=false}:{titulo:string;conteudo?:string;complemento?:string;mobile?:boolean}){
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}>
  <div className="mb-1 flex shrink-0 items-center justify-between gap-1"><h3 className="text-base font-extrabold">{titulo}</h3>{complemento&&<span className="text-[11px] font-medium text-muted-foreground">{complemento}</span>}</div>
  <p className={`whitespace-pre-wrap break-words text-[13px] leading-[1.45] tracking-[-0.01em] ${mobile?'min-h-0 flex-none overflow-visible':'min-h-0 flex-1 overflow-y-auto'}`}>{texto(conteudo)}</p>
 </section>
}
function CartaoLaboratorio({s,mobile=false}:{s:LeitoState;mobile?:boolean}){
 const clearance=calcTfg(s)
 const historico=(s.labHistory||[]).filter(x=>x?.date).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3)
 const registros=historico.length?historico.map(item=>({...item,values:{...parseLabText(item.text||''),...Object.fromEntries(Object.entries(item.values||{}).filter(([,v])=>v?.trim()))}})):[{date:'',values:currentLab(s),text:''}]
 const campos=LAB_FIELDS.filter(([key])=>registros.some(item=>item.values[key]))
 return <section className={`flex min-h-0 ${mobile?'flex-none':'flex-1'} flex-col rounded-md border bg-background p-2`}>
  <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-1"><h3 className="text-sm font-extrabold">Laboratório · últimos 3</h3><span className="text-[11px] text-muted-foreground">Mais recente à esquerda</span></div>
  {campos.length?<div className={`min-w-0 overflow-auto ${mobile?'flex-none':'min-h-0 flex-1'}`}>
   <table className="w-full min-w-[280px] table-fixed border-collapse text-left text-[12px] leading-snug">
    <caption className="sr-only">Comparação dos três últimos laboratórios do paciente</caption>
    <colgroup><col className="w-14"/>{registros.map((_,i)=><col key={i}/>)}</colgroup>
    <thead><tr className="border-b"><th scope="col" className="px-1 py-1.5">Exame</th>{registros.map((item,i)=><th key={item.date+'-'+i} scope="col" className={'px-1 py-1.5 text-[11px] font-semibold '+(i===0?'bg-primary/10':'')}>{dataBr(item.date)||'Atual'}</th>)}</tr></thead>
    <tbody>{campos.map(([key,label])=><tr key={key} className="border-b last:border-0"><th scope="row" className="px-1 py-1 font-semibold">{label}</th>{registros.map((item,i)=>{
      const valor=item.values[key]
      const anterior=registros.slice(i+1).find(registro=>registro.values[key])
      const tendencia=valor&&anterior?labTrend(valor,anterior.values[key]):null
      const seta=tendencia==='up'?'↑':tendencia==='down'?'↓':tendencia==='same'?'→':''
      return <td key={item.date+'-'+i} className={'break-words px-1 py-1 tabular-nums '+(i===0?'bg-primary/5 font-medium':'')}>{valor||'—'}{seta&&<span className="ml-1 text-muted-foreground" title={'Comparação com '+dataBr(anterior?.date)} aria-label={tendencia==='up'?'Aumentou':tendencia==='down'?'Diminuiu':'Sem alteração'}>{seta}</span>}</td>
    })}</tr>)}</tbody>
   </table>
  </div>:<p className="text-xs text-muted-foreground">Nenhum laboratório registrado.</p>}
  <p className="mt-2 rounded border border-emerald-500/30 bg-emerald-500/10 p-2 text-xs font-semibold">ClCr Cockcroft-Gault: {clearance===null?'aguardando idade, peso e creatinina':clearance.toFixed(1).replace('.',',')+' mL/min (estimativa)'}</p>
 </section>
}
function culturasComResultado(s:LeitoState){
 const itens=Object.entries(s.culturas||{}).flatMap(([nome,c])=>{
  const registros:string[]=[]
  const adicionar=(detalhe?:string,sensibilidade?:string,data?:string)=>{
   const resultado=[detalhe?.trim(),sensibilidade?.trim()?`Sensibilidade: ${sensibilidade.trim()}`:''].filter(Boolean).join(' · ')
    if(resultadoCulturaDisponivel(detalhe)||resultadoCulturaDisponivel(sensibilidade))registros.push(`${nome}${data?` · ${dataBr(data)}`:''}: ${resultado}`)
  }
  adicionar(c.detalhe,c.sensibilidade,c.resultadoData)
  for(const coleta of c.coletas||[])adicionar(coleta.detalhe,coleta.sensibilidade,coleta.resultadoData)
  for(const resultado of c.resultados||[])adicionar(resultado.detalhe,resultado.sensibilidade,resultado.resultadoData||resultado.coletaData)
  return registros
 })
  for(const item of s.outrasCulturas||[]){
   const texto=item.texto?.trim()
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
export function ResumoClinicoLateral({numero,dados,dataSalvamento,topo,mobileOpen=false,onAbrirEvolucao,onAbrirControles,onAbrirAntibioticos}:{numero:number;dados?:LeitoState|null;dataSalvamento?:number;topo:number;mobileOpen?:boolean;onAbrirEvolucao:()=>void;onAbrirControles:()=>void;onAbrirAntibioticos:()=>void}){
 const s=dados as DadosResumo|undefined|null
 const evolucao=s?.evolucoesEstruturadasP6?.slice().sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))[0]
 const sinais:[string,string|undefined][]=[
  ['PA',s?.pa],['FC',s?.fc],
  ['Diurese',s?.svdDebito?s.svdDebito+' ml':s?.diureseSemSvd==='anurico'?'Anúrico':s?.diureseSemSvd==='fralda'?'Em fralda':undefined],
  ['Balanço hídrico',s?.balanco],['Temperatura',s?.temp],
  ['Glicemia',s?.glicemiaValor||s?.glicemia]
 ]
 const evolucaoResumo=montarResumoNarrativo(s)
 const carimboMaisRecente=instanteSalvamento(evolucao?.data)??instanteSalvamento(evolucao?.salvoEm)??instanteSalvamento(dataSalvamento)
 const dataResumo=carimboMaisRecente?new Date(carimboMaisRecente).toLocaleDateString('pt-BR'):''
 return <><aside aria-label="Resumo clínico do leito" style={{top:topo,height:`calc(100dvh - ${topo+8}px)`}} className="sticky hidden min-h-0 min-w-0 flex-col space-y-3 overflow-y-auto rounded-lg border border-primary/30 bg-card p-3 shadow-sm xl:flex">
  <div className="flex items-center justify-between gap-2"><div><p className="text-base font-extrabold tracking-wide">RESUMO CLÍNICO</p><p className="text-[13px] font-medium text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-3 py-1.5 text-xs font-bold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="Resumo clínico" complemento={dataResumo?'Salvo em '+dataResumo:'Data de salvamento indisponível'} conteudo={evolucaoResumo}/>
   <section className="flex min-h-0 flex-1 flex-col rounded-md border bg-background p-2"><div className="mb-2 flex shrink-0 items-center justify-between gap-2"><h3 className="text-sm font-extrabold">Sinais vitais</h3><button type="button" className="rounded border px-3 py-1.5 text-xs font-semibold" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2">{sinais.map(([nome,valor])=><div key={nome} className="min-h-0 min-w-0 rounded border px-2 py-1.5"><p className="text-xs font-medium leading-snug text-muted-foreground">{nome}</p><p className="break-words text-[15px] font-bold leading-snug">{valor?.trim()||'—'}</p></div>)}</div>
    <p className="mt-1.5 shrink-0 text-[11px] leading-snug text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
   <CartaoLaboratorio s={s}/>
   <CartaoCulturas s={s}/>
   <CartaoAtbPrevios conteudo={montarAtbPrevios(s)} onAbrir={onAbrirAntibioticos}/>
  </>}
 </aside>
 <aside aria-label="Resumo clínico do leito no celular" className={`${mobileOpen?'flex':'hidden'} min-w-0 flex-col gap-2 overflow-visible rounded-lg border border-primary/30 bg-card p-2 shadow-sm xl:hidden`}>
  <div className="flex items-center justify-between gap-2"><div><p className="text-base font-extrabold tracking-wide">RESUMO CLÍNICO</p><p className="text-xs text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-3 py-1.5 text-xs font-bold" onClick={onAbrirEvolucao}>Abrir evolução</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo mobile titulo="Resumo clínico" complemento={dataResumo?'Salvo em '+dataResumo:'Data de salvamento indisponível'} conteudo={evolucaoResumo}/>
   <CartaoLaboratorio mobile s={s}/>
   <CartaoCulturas mobile s={s}/>
   <CartaoAtbPrevios mobile conteudo={montarAtbPrevios(s)} onAbrir={onAbrirAntibioticos}/>
  </>}
 </aside></>
}
