'use client'
import {normalizarNomeDispositivoP6} from '@/lib/nomes-dispositivos-p6'
import { dispositivosLegadosBundle } from '@/lib/bundle-uti'
import {dispositivoComDebitoP6,type DispositivoP6} from '@/lib/controles-dispositivos-p6'
import { useId, useRef, useState } from 'react'
import { FaixaCartoesP6 } from '../faixa-cartoes-p6'
import {useFecharEdicaoAoRecolherP6} from '../fechar-edicao-ao-recolher'
import { Activity, Brain, Droplets, Syringe, Utensils, Wind } from 'lucide-react'
import type { SectionProps } from '../types'
import { calcTfg, diffDays, ANTIBIOTICOS, type Atb } from '@/lib/uti'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {nomesCadastradosP6} from '@/lib/dicionario-clinico-p6'
import {AutoCompleteInput} from '../form'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {dataTrocaAtbP6,nomeAtbTrocaP6,trocarAntibioticoP6,escalonarAntibioticoP6} from '@/lib/troca-antibiotico-p6'
type Registro = DispositivoP6
type Extra = { controlesHoras?:string; culturasAtb?:string; viaAereaPosTre?:string; dispositivos?:Registro[]; viaUrinaria?:string; padraoUrinario?:string; aspectoUrinario?:string; diureseMl?:string; diureseHoras?:string; choque?:string; metaPam?:string; lactatoAnterior?:string; extremidades?:string; reavaliarPerfusao?:string; rassMeta?:string; indicacaoProfunda?:string; despertar?:string; tre?:string; resultadoTre?:string; atbRevisoes?:Record<string,{culturas:string;conduta:string;duracao:string;renal:string;justificativa:string}> }
const grupos:Record<string,string[]> = {
 'Cateteres e acessos vasculares':['CVC','PICC','Port-a-Cath','Acesso periférico','Cateter arterial','Cateter de artéria pulmonar','Introdutor vascular','Shilley','Permcath','Cateter de hemodiálise','Cânula ECMO'],
 'Via aérea e suporte respiratório':['TOT','TQT','Cânula de traqueostomia','Cânula nasal','Máscara de oxigênio','Cânula de alto fluxo'],
 'Sondas digestivas':['SNE','SNG','Sonda orogástrica','Sonda nasojejunal','Sonda de gastrostomia','Sonda de jejunostomia','Sonda retal'],
 'Sondas e derivações urinárias':['SVD','Sonda vesical de alívio','Cateter vesical externo','Cistostomia','Nefrostomia','Duplo J','Cateter ureteral'],
 'Drenos e coletores':['Dreno torácico','Dreno torácico bilateral','Pigtail pleural','Dreno tubular','Penrose','Portovac','Jackson-Pratt','Blake','Dreno abdominal','Dreno biliar Kehr','Dreno pancreático','Dreno de ferida operatória'],
 'Neurológicos':['DVE','DVP','Drenagem lombar externa','Monitor PIC','Dreno subgaleal'],
 'Estomias':['Colostomia','Ileostomia','Jejunostomia','Gastrostomia','Urostomia','Ureterostomia','Traqueostomia'],
 'Feridas e curativos':['Ferida operatória','Lesão por pressão','Ferida traumática','Queimadura','Enxerto cutâneo','Curativo simples','Curativo compressivo','Curativo por pressão negativa','Curativo de acesso vascular'],
 'Outros suportes':['Balão intra-aórtico','Impella','Marca-passo provisório','Marca-passo definitivo','Fixador externo','Órtese','Imobilização','Outro']
}
const normalizarDispositivo = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function lerDispositivos(texto:string, hoje:string): Registro[] {
 const aliases: Record<string,string> = {
   'avp':'Acesso periférico', 'acesso venoso periferico':'Acesso periférico',
   'cateter venoso central':'CVC', 'sonda vesical de demora':'SVD',
   'sonda nasogastrica':'SNG', 'sonda nasoenteral':'SNE',
   'tubo orotraqueal':'TOT', 'cateter duplo lumen':'Cateter de hemodiálise',
   'cdl':'Cateter de hemodiálise', 'p ai':'Cateter arterial', 'pai':'Cateter arterial',
 }
 for(const nome of Object.values(grupos).flat()) aliases[normalizarDispositivo(nome)]=nome
 const padrao=Object.keys(aliases).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')).join('|')
 return texto.split(/[\n;|]+/).flatMap(bloco=>{
   const normal=normalizarDispositivo(bloco)
   const marcas=[...normal.matchAll(new RegExp('\\b(?:'+padrao+')\\b','g'))]
   if(!marcas.length) return bloco.trim()?[{id:crypto.randomUUID(),nome:bloco.trim(),data:'',local:'',debito:'',aspecto:'',revisao:'',justificativa:''}]:[]
   return marcas.map((m,i)=>{
     const detalhe=bloco.slice(m.index!+m[0].length,marcas[i+1]?.index).trim()
     const data=detalhe.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/)
     const ano=data?.[3]?.length===2?'20'+data[3]:data?.[3]||hoje.slice(0,4)
     const iso=data?ano+'-'+data[2].padStart(2,'0')+'-'+data[1].padStart(2,'0'):''
     const dia=new Date(iso+'T00:00:00Z')
     return {id:crypto.randomUUID(),nome:aliases[m[0]],data:Number.isFinite(dia.valueOf())&&dia.toISOString().slice(0,10)===iso?iso:'',local:detalhe.replace(data?.[0]||'','').replace(/^[\s,:–(-]+|[\s,;)/-]+$/g,''),debito:'',aspecto:'',revisao:'',justificativa:''}
   })
 })
}
const categoriaDoRegistro=(nome:string)=>Object.keys(grupos).find(grupo=>grupos[grupo].some(item=>{const termo=item.toLocaleLowerCase('pt-BR'),valor=nome.trim().toLocaleLowerCase('pt-BR');return valor===termo||valor.startsWith(termo+' ')||valor.startsWith(termo+' —')}))||'Outros suportes'
const inp='w-full min-w-0 rounded border border-border bg-background px-2 py-1.5 text-xs'
const lbl='block text-[10px] text-muted-foreground mb-1'
export function IconeDispositivo({nome}:{nome:string}){
 const Icon=/SVD|Cistostomia|Nefrostomia|Duplo J|Ureterostomia/i.test(nome)?Droplets:/CVC|PICC|Port-a-Cath|Acesso|Cateter arterial|Shilley|Permcath|ECMO/i.test(nome)?Syringe:/TOT|TQT|Dreno torácico|Pigtail/i.test(nome)?Wind:/DVE|DVP|lombar|PIC|subgaleal/i.test(nome)?Brain:/SNE|SNG|nasojejunal|Gastrostomia|Jejunostomia|Colostomia|Ileostomia/i.test(nome)?Utensils:/dreno|penrose|portovac|jackson|blake/i.test(nome)?Droplets:Activity
 return <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon aria-hidden="true" size={24} strokeWidth={2.4}/></span>
}
function Campo({nome,valor,onChange,type='text'}:{nome:string;valor:string;onChange:(v:string)=>void;type?:string}){return <label className="p6-campo-data-limpar min-w-0"><span className={lbl}>{nome}</span><input className={inp} type={type} value={valor} onChange={e=>onChange(e.target.value)} onKeyDown={e=>{if(type==='text'&&e.key==='Enter'){e.preventDefault();onChange(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} onBlur={e=>{if(type==='text')onChange(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}/>{type==='date'&&<button type="button" className="p6-limpar-data mt-1 block w-full text-left text-[10px] text-primary" onClick={()=>onChange('')}>Limpar data</button>}</label>}
function normalizarLado(valor:string){const v=valor.trim().toLocaleLowerCase('pt-BR');if(['e','esq','esquerdo','esquerda','left'].includes(v))return 'Esquerdo';if(['d','dir','direito','direita','right'].includes(v))return 'Direito';return valor}
function legadosParaRevisao(s:SectionProps['s']){
 const outros=dispositivosLegadosBundle(s)
 const registrada=s.p6Integracoes?.dispositivos?.some(d=>normalizarNomeDispositivoP6(d.nome)==='TQT')
 return !s.o2Sim&&s.o2Interface==='tqt'&&!registrada
   ?[...outros,{nome:'TQT',data:s.viaAereaImplante,local:''}]
   :outros
}
function Escolha({nome,valor,opcoes,onChange}:{nome:string;valor:string;opcoes:string[];onChange:(v:string)=>void}){return <label className="min-w-0"><span className={lbl}>{nome}</span><select className={inp} value={valor} onChange={e=>onChange(e.target.value)}><option value="">Selecionar</option>{opcoes.map(v=><option key={v} value={v}>{nome==='Conduta'?({Manter:'Mantenho o antibiótico',Suspender:'Suspendo o antibiótico',Trocar:'Defino troca',Descalonar:'Defino descalonamento',Escalonar:'Defino escalonamento'} as Record<string,string>)[v]||v:v}</option>)}</select></label>}
export function IntegracoesP6({s,set,update,hoje,numero=0,setor='',confirmarSalvamento,part='all',simples=false,atbDireto=false}:SectionProps & {part?:'all'|'dispositivos'|'diurese'|'choque'|'sedacao'|'atb';simples?:boolean;atbDireto?:boolean}){
 const CaixaAtb=atbDireto?'section':'details'
 const {aliases}=useDicionarioClinicoP6(part==='all'||part==='dispositivos')
 const novosDispositivos=nomesCadastradosP6('DISPOSITIVOS',aliases).filter(n=>!Object.values(grupos).flat().some(x=>normalizarDispositivo(x)===normalizarDispositivo(n)))

 const x:Extra=s.p6Integracoes||{}
 const patch=(p:Partial<Extra>)=>update(prev=>({...prev,p6Integracoes:{...prev.p6Integracoes,...p}}))
  const [grupo,setGrupo]=useState('')
 const [nome,setNome]=useState('')
 const [expandido,setExpandido]=useState('')
 const dispositivoEditorId=useId()
 const dispositivosRef=useFecharEdicaoAoRecolherP6(()=>{
   setExpandido('');setGrupo('');setNome('')
 })
 const registros=x.dispositivos||[]
 const ativos=registros.filter(r=>!r.retirado)
 const dispositivosOrdenados=Object.keys(grupos).flatMap(categoria=>registros.filter(r=>categoriaDoRegistro(r.nome)===categoria))
 const emEdicao=dispositivosOrdenados.find(r=>r.id===expandido)
 const atualizar=(id:string,p:Partial<Registro>)=>update(prev=>{
   const registros=prev.p6Integracoes?.dispositivos||[]
   const registrarRetiradaTqt=p.retirado&&!prev.o2Sim&&prev.o2Interface==='tqt'
     &&registros.some(r=>r.id===id&&normalizarNomeDispositivoP6(r.nome)==='TQT')
     &&!registros.some(r=>r.id!==id&&!r.retirado&&normalizarNomeDispositivoP6(r.nome)==='TQT')
   return {...prev,...(registrarRetiradaTqt?{o2Interface:'',vmAcoplado:false}:{}),p6Integracoes:{...prev.p6Integracoes,dispositivos:registros.map(r=>r.id===id?{...r,...p}:r)}}
 })
 const inserir=()=>{
   if(!nome)return
   const id=crypto.randomUUID()
   update(prev=>{
     const atual=prev.p6Integracoes||{}
     const novo:Registro={id,nome,data:'',local:'',debito:'',aspecto:'',revisao:'',justificativa:'',
       ...(dispositivoComDebitoP6(nome)?{debitoHoras:atual.controlesHoras||'24'}:{})}
     return {...prev,p6Integracoes:{...atual,dispositivos:[...(atual.dispositivos||[]),novo],
       ...(nome==='SVD'?{viaUrinaria:'SVD',diureseHoras:atual.diureseHoras||atual.controlesHoras||'24'}:{})}}
   })
   setExpandido(id)
 }
 const svd=s.svdSim||ativos.some(r=>r.nome==='SVD')
 const vmi=s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)
 const atbs=s.atbSim?s.atbs.filter(a=>a.nome.trim()):[]
 const [avisoTroca,setAvisoTroca]=useState('')
 return <div className="space-y-2 text-xs">
  {(part==='all'||part==='dispositivos')&&<div ref={dispositivosRef} data-p6-frame="none" className="p6-dispositivos-lista p-2"><div className="font-semibold">Cateteres, dispositivos e cuidados especiais · {ativos.length} ativos</div>
  {legadosParaRevisao(s).length>0&&<div className="mt-2 space-y-1 rounded-md border bg-card p-2">{legadosParaRevisao(s).map(r=><p key={r.nome}>{[r.nome,r.local,r.data].filter(Boolean).join(' · ')}</p>)}<button type="button" className="rounded border px-2 py-1" onClick={()=>update(prev=>{const antigos=prev.p6Integracoes?.dispositivos||[];const novos=legadosParaRevisao(prev).map(r=>({...r,id:crypto.randomUUID(),debito:'',aspecto:'',revisao:'',justificativa:''}));return {...prev,p6Integracoes:{...prev.p6Integracoes,dispositivos:[...antigos,...novos]}}})}>Trazer registros antigos para revisão</button></div>}
  <div className="p6-dispositivos-adicao mt-2 grid grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
 <Escolha nome="Categoria" valor={grupo} opcoes={Object.keys(grupos)} onChange={v=>{setGrupo(v);setNome('')}}/>
  <Escolha nome="Tipo / cuidado" valor={nome} opcoes={grupo==='Outros suportes'?[...grupos[grupo],...novosDispositivos]:grupos[grupo]||[]} onChange={setNome}/>
  <button type="button" data-p6-abre-abaixo disabled={!nome} className="col-span-2 rounded bg-primary px-2 py-1.5 text-primary-foreground disabled:opacity-40 sm:col-span-1" onClick={inserir}>+ Adicionar</button>
 </div>
  {dispositivosOrdenados.length>0&&<div className="mt-3"><FaixaCartoesP6 tipo="dispositivos" rotulo="Cateteres e dispositivos cadastrados" classeGrade="grid">
   {dispositivosOrdenados.map(r=><div key={r.id} className={`p6-dispositivo-item min-w-0 rounded-xl border border-border bg-card p-2.5 shadow-sm ${expandido===r.id?'ring-2 ring-primary/25':''}`}>
    <button type="button" aria-expanded={expandido===r.id} aria-controls={expandido===r.id?dispositivoEditorId:undefined} className="p6-faixa-cartao flex min-h-14 w-full min-w-0 items-center gap-2.5 text-left" onClick={()=>setExpandido(expandido===r.id?'':r.id)}>
     <IconeDispositivo nome={r.nome}/><span className="min-w-0 flex-1"><strong className="block text-sm font-bold">{r.nome}</strong><span className="mt-0.5 block text-xs text-muted-foreground">{r.retirado?'Retirado':[r.local,r.data].filter(Boolean).join(' · ')||'Em uso · toque para editar'}</span></span><span aria-hidden="true" className="shrink-0 text-lg text-muted-foreground">{expandido===r.id?'⌃':'⌄'}</span>
    </button>
   </div>)}
  </FaixaCartoesP6></div>}
  {emEdicao&&(()=>{const r=emEdicao,categoria=categoriaDoRegistro(r.nome);return <div id={dispositivoEditorId} key={r.id} className="mt-2 grid min-w-0 grid-cols-2 gap-2 rounded-xl border border-border bg-card p-2.5 [&>*]:min-w-0">
  <div className="col-span-2 text-xs font-bold text-primary">{categoria} · {r.nome}</div>
  <label className="col-span-2"><span className={lbl}>Nome do dispositivo / cuidado</span><input className={inp} key={r.id+'-'+r.nome} defaultValue={r.nome} onBlur={e=>{const nome=e.currentTarget.value.trim();if(nome&&nome!==r.nome)atualizar(r.id,{nome});else e.currentTarget.value=r.nome}} /></label>
 <Campo nome="Data" type="date" valor={r.data} onChange={v=>atualizar(r.id,{data:v})}/>
 {/dreno|penrose|portovac|jackson|blake|pigtail/i.test(r.nome)?<Escolha nome="Lado" valor={normalizarLado(r.local)} opcoes={[...new Set(['Esquerdo','Direito','Bilateral',...(r.local?[normalizarLado(r.local)]:[])])]} onChange={v=>atualizar(r.id,{local:v})}/>:<Campo nome="Local / posição" valor={r.local} onChange={v=>atualizar(r.id,{local:v})}/>}
 {!simples&&r.nome==='SVD'&&<><label className="col-span-2"><span className={lbl}>Aspecto da urina</span><select className={inp} value={r.aspecto||''} onChange={e=>atualizar(r.id,{aspecto:e.target.value})}><option value="">Selecione o aspecto</option>{['Clara','Amarelo-clara','Amarelo-escura','Escura','Turva','Com grumos','Sem grumos','Hematúrica','Com sedimentos','Outro'].map(x=><option key={x} value={x}>{x}</option>)}</select></label></>}
  {!simples&&(/dreno|penrose|portovac|jackson|blake|ostomia|DVE|ferida|les[aã]o|queimadura|enxerto|curativo/i.test(r.nome))&&<>{(!/ferida|les[aã]o|queimadura|enxerto|curativo/i.test(r.nome)||/press[aã]o negativa/i.test(r.nome))&&<><Campo nome="Débito (mL)" type="number" valor={r.debito} onChange={v=>atualizar(r.id,{debito:v})}/><Campo nome="Intervalo do débito (h)" type="number" valor={r.debitoHoras||''} onChange={v=>atualizar(r.id,{debitoHoras:v})}/></>}<Campo nome={/DVE/i.test(r.nome)?'Aspecto / altura DVE':/ferida|les[aã]o|queimadura|enxerto|curativo/i.test(r.nome)?'Aspecto / estágio / cobertura':'Aspecto / efluente'} valor={r.aspecto} onChange={v=>atualizar(r.id,{aspecto:v})}/></>}
  {!simples&&<><Escolha nome={categoria==='Estomias'||categoria==='Feridas e curativos'?'Revisão do cuidado':'Checklist diário'} valor={r.revisao} opcoes={categoria==='Estomias'||categoria==='Feridas e curativos'?['Manter','Reavaliar','Planejar troca do cuidado']:['Manter','Reavaliar','Planejar retirada']} onChange={v=>atualizar(r.id,{revisao:v})}/>
 <Campo nome="Indicação / justificativa" valor={r.justificativa} onChange={v=>atualizar(r.id,{justificativa:v})}/>
  </>}
  <Campo nome={categoria==='Estomias'||categoria==='Feridas e curativos'?'Encerramento do registro (se houver)':'Data da retirada (se houver)'} type="date" valor={r.retirado||''} onChange={v=>atualizar(r.id,{retirado:v})}/>
 <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-primary-foreground" onClick={()=>setExpandido('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-destructive" onClick={()=>{patch({dispositivos:registros.filter(x=>x.id!==r.id)});setExpandido('')}}>Excluir</button></div>
  </div>})()}
 </div>} 
{(part==='all'||part==='diurese')&&<div className="rounded-lg border border-border p-2"><div className="font-semibold">Diurese e balanço hídrico · {x.viaUrinaria|| (svd?'SVD':'não informado')} · {x.padraoUrinario||'padrão não informado'}</div>
 <div className="mt-2 grid grid-cols-3 gap-2 [&>*]:min-w-0">
 <Escolha nome="Forma de eliminação" valor={x.viaUrinaria||(svd?'SVD':'')} opcoes={['SVD','Espontânea','Fralda','Nefrostomia','Não quantificada']} onChange={v=>patch({viaUrinaria:v})}/>
 <Escolha nome="Padrão urinário" valor={x.padraoUrinario||''} opcoes={['Preservada','Poliúria','Oligúria','Anúria','Não quantificada']} onChange={v=>patch({padraoUrinario:v})}/>
 <Escolha nome="Aspecto" valor={x.aspectoUrinario||''} opcoes={['Clara','Escura','Colúrica','Com grumos','Sem grumos','Hematúrica','Turva','Outro']} onChange={v=>patch({aspectoUrinario:v})}/>
 <Campo nome="Diurese medida (mL)" type="number" valor={s.svdDebito||''} onChange={v=>set({svdDebito:v})}/>
 <Campo nome="Balanço hídrico (mL)" valor={s.balanco||''} onChange={v=>set({balanco:v})}/>
 <Escolha nome="Período aferido" valor={x.diureseHoras||''} opcoes={['3','6','12','24']} onChange={v=>patch({diureseHoras:v})}/>
 </div><p className="mt-2 text-[10px] text-muted-foreground">Anúria e fralda são registros independentes. Sem aferição não se presume diurese zero.</p>
 </div>} 
{(part==='all'||part==='choque')&&<details className="rounded-lg border border-border p-2"><summary className="cursor-pointer font-semibold">Choque e perfusão · {x.choque||'não classificado'}</summary><div className="mt-2 grid grid-cols-2 gap-2">
 <Escolha nome="Tipo de choque" valor={x.choque||''} opcoes={['Séptico / distributivo','Cardiogênico','Hipovolêmico','Obstrutivo','Misto','Indeterminado']} onChange={v=>patch({choque:v})}/>
 <Campo nome="Meta PAM (mmHg)" type="number" valor={x.metaPam||''} onChange={v=>patch({metaPam:v})}/>
 <Campo nome="Lactato anterior" type="number" valor={x.lactatoAnterior||''} onChange={v=>patch({lactatoAnterior:v})}/>
 <Escolha nome="Extremidades" valor={x.extremidades||''} opcoes={['Aquecidas','Frias','Moteadas']} onChange={v=>patch({extremidades:v})}/>
 <Campo nome="Reavaliar em" type="date" valor={x.reavaliarPerfusao||''} onChange={v=>patch({reavaliarPerfusao:v})}/>
 </div><p className="mt-2 text-[10px] text-muted-foreground">TEC {s.tec||'—'} · Lactato atual {s.lactato||'—'} · DVA {s.dvaSim?'em uso':'não assinalada'}. PAM e dose de DVA permanecem nos campos originais.</p></details>} 
{(part==='all'||part==='sedacao')&&<details className="rounded-lg border border-teal-500/40 bg-teal-500/10 p-3"><summary className="cursor-pointer text-base font-extrabold">Sedação e desmame ventilatório · {vmi?'VMI':'sem VMI assinalada'}</summary>
 <div className="mt-1 grid grid-cols-2 gap-1.5">
 <div className="col-span-2 text-[10px] text-muted-foreground">RASS atual: {s.rass||'não registrado'} {s.sedoSim?'(avaliar sedação)':'(ignorado no desmame: sem sedação)'}</div>
 <div className={!s.sedoSim?'opacity-50 pointer-events-none':''}><Escolha nome="RASS-alvo" valor={x.rassMeta||''} opcoes={['-5','-4','-3','-2','-1','0','+1']} onChange={v=>patch({rassMeta:v})}/></div>
 {s.sedoSim&&(s.rass.includes('-4')||s.rass.includes('-5')||['-4','-5'].includes(x.rassMeta||''))&&<div className="col-span-2"><Escolha nome="Indicação de sedação profunda" valor={x.indicacaoProfunda||''} opcoes={['SDRA grave / assincronia','Bloqueio neuromuscular','Hipertensão intracraniana','Estado de mal refratário','Outra']} onChange={v=>patch({indicacaoProfunda:v})}/></div>}
 <div className={!s.sedoSim?'opacity-50 pointer-events-none':''}><Escolha nome="Despertar / redução de sedação" valor={x.despertar||''} opcoes={['Pendente','Possível / programado','Realizado','Não indicado no momento']} onChange={v=>patch({despertar:v})}/></div>
 {vmi&&<><Escolha nome="Avaliação para TRE" valor={x.tre||''} opcoes={['Pendente','Elegível / programado','Realizado','Não elegível']} onChange={v=>patch({tre:v})}/>{x.tre==='Realizado'&&<Escolha nome="Resultado TRE" valor={x.resultadoTre||''} opcoes={['Tolerado','Não tolerado','Tolerado — extubado']} onChange={v=>patch({resultadoTre:v,viaAereaPosTre:v==='Tolerado — extubado'?'Foi extubado':x.viaAereaPosTre==='Foi extubado'?'':x.viaAereaPosTre})}/>}
 <div className="col-span-2"><Escolha nome="Situação da via aérea após TRE" valor={x.viaAereaPosTre||''} opcoes={['Permanece intubado','Foi extubado']} onChange={v=>patch({viaAereaPosTre:v})}/></div></>}
 </div><p className="mt-1 text-[10px] text-muted-foreground">TRE elegível ou tolerado não registra extubação automaticamente.</p></details>} 
{(part==='all'||part==='atb')&&<CaixaAtb data-p6-frame={atbDireto?'none':undefined} className="rounded-lg border-2 border-red-500/70 bg-red-50/80 p-3 dark:bg-red-950/30">{!atbDireto&&<summary className="cursor-pointer text-base font-extrabold leading-7 text-red-900 dark:text-red-200">Reavaliação de antibióticos · {atbs.length} em uso</summary>}
 <div className="mt-2 space-y-2">{atbDireto&&<Escolha nome="Avaliação de culturas" valor={x.culturasAtb||''} opcoes={['Pendentes','Positivas','Negativas','Não solicitadas','Não coletadas']} onChange={v=>update(prev=>{const revisoes={...prev.p6Integracoes?.atbRevisoes};for(const [i,a] of (prev.atbSim?prev.atbs.filter(a=>a.nome.trim()):[]).entries()){const key=a.nome+'-'+a.data+'-'+i;revisoes[key]={...(revisoes[key]||{conduta:'',duracao:'',renal:'',justificativa:'',culturas:''}),culturas:v}}return {...prev,p6Integracoes:{...prev.p6Integracoes,culturasAtb:v,atbRevisoes:revisoes}}})}/>}{avisoTroca&&<p role="status" className="rounded border bg-card p-2">{avisoTroca}</p>}{atbs.map((a,i)=>{const key=a.nome+'-'+a.data+'-'+i;const rev=x.atbRevisoes?.[key]||{culturas:'',conduta:'',duracao:'',renal:'',justificativa:''};const save=(p:Partial<typeof rev>)=>patch({atbRevisoes:{...x.atbRevisoes,[key]:{...rev,...p}}});const dias=diffDays(a.data,hoje);return <div key={key} className="rounded border border-border p-2">
 <strong>{a.nome}</strong><span className="ml-2 text-[10px] text-muted-foreground">Início {a.data||'—'} · {dias===null?'sem data':dias+' dias'}</span>
 {dias!==null&&dias>=2&&<p className="text-[10px] font-semibold">Revisão de 48–72h indicada</p>}
 <div className="mt-2 grid grid-cols-2 gap-2">
 <Escolha nome="Culturas" valor={rev.culturas||x.culturasAtb||''} opcoes={['Pendentes','Positivas','Negativas','Não solicitadas','Não coletadas']} onChange={v=>save({culturas:v})}/>
 <Escolha nome="Conduta" valor={atbDireto&&rev.conduta==='Escalonar'?'':rev.conduta} opcoes={atbDireto?['Manter','Descalonar','Trocar','Suspender']:['Manter','Descalonar','Escalonar','Trocar','Suspender']} onChange={v=>save({conduta:v})}/>
 <Escolha nome="Ajuste renal revisado" valor={rev.renal} opcoes={['Revisado','Mantenho dose após revisão renal','Realizo ajuste renal','Programo ajuste renal','Não aplicável']} onChange={v=>save({renal:v})}/>
 <Campo nome="Duração planejada (dias)" type="number" valor={rev.duracao} onChange={v=>save({duracao:v})}/>
 <div className="col-span-2"><Campo nome="Justificativa / novo esquema" valor={rev.justificativa} onChange={v=>save({justificativa:v})}/></div>
 </div>{atbDireto&&rev.conduta==='Trocar'&&<TrocaAntibiotico key={key} s={s} anterior={a} indice={i} update={update} confirmarSalvamento={confirmarSalvamento} informar={setAvisoTroca}/>}<p className="mt-1 text-[10px] text-muted-foreground">ClCr Cockcroft-Gault: {calcTfg(s)?.toFixed(1)||'não disponível'} mL/min. Conferir dose, intervalo e diálise conforme protocolo.</p>
 </div>})}{atbDireto&&<EscalonarAntibiotico key={identidadeCondutas(numero,setor,s)} s={s} numero={numero} setor={setor} update={update} confirmarSalvamento={confirmarSalvamento}/>}</div></CaixaAtb>}

 </div>
}

function TrocaAntibiotico({s,anterior,indice,update,confirmarSalvamento,informar}:{s:SectionProps['s'];anterior:Atb;indice:number;update:SectionProps['update'];confirmarSalvamento:SectionProps['confirmarSalvamento'];informar:(v:string)=>void}){
 const [novo,setNovo]=useState(''),[aviso,setAviso]=useState(''),[ocupado,setOcupado]=useState(false)
 const hoje=dataTrocaAtbP6(),nome=nomeAtbTrocaP6(novo)
 const validar=()=>trocarAntibioticoP6(s,{indice,anterior,novo,data:hoje})
 const confirmar=async()=>{
  const data=dataTrocaAtbP6(),t={indice,anterior,novo,data}
  const previa=trocarAntibioticoP6(s,t)
  if(previa.erro){setAviso(previa.erro);return}
  setOcupado(true);setAviso('');informar('Confirmando troca...')
  update(st=>trocarAntibioticoP6(st,t).estado)
  try{
   if(confirmarSalvamento){
    const ok=await confirmarSalvamento(st=>st.atbs.some(a=>a.nome===nome&&a.data===data)&&st.atbsPrev.some(a=>a.nome===anterior.nome&&a.data===anterior.data&&a.fim===data)&&!st.atbs.some(a=>a.nome===anterior.nome&&a.data===anterior.data))
    informar(ok?'Troca salva. Complete a posologia na prescrição.':'Salvamento ainda não confirmado. Confira os atuais, prévios e a prescrição antes de repetir.')
   }else informar('Troca registrada no editor. Confirme o salvamento do leito.')
  }catch{informar('Salvamento ainda não confirmado. Confira a prescrição.')}finally{setOcupado(false)}
 }
 return <div className="mt-2 space-y-2 rounded border border-primary/40 bg-card p-2 text-xs">
  <b>Trocar antimicrobiano</b><p>Finalização de {anterior.nome}: {hoje.split('-').reverse().join('/')}</p>
  <AutoCompleteInput value={novo} onChange={v=>{setNovo(v);setAviso('')}} options={ANTIBIOTICOS} placeholder="Novo antimicrobiano" ariaLabel="Novo antimicrobiano"/>
  {nome&&<p><b>{nome}</b> · Início: {hoje.split('-').reverse().join('/')}</p>}
  <p>O anterior será transferido para prévios e retirado da prescrição atual. Complete a posologia do novo na prescrição.</p>
  <button type="button" disabled={!nome||ocupado} className="w-full rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>void confirmar()}>{ocupado?'Confirmando...':'Confirmar troca'}</button>
  {aviso&&<p role="alert">{aviso}</p>}{nome&&!aviso&&validar().erro&&<p role="status">{validar().erro}</p>}
 </div>
}


function EscalonarAntibiotico({s,numero,setor,update,confirmarSalvamento}:{s:SectionProps['s'];numero:number;setor:string;update:SectionProps['update'];confirmarSalvamento:SectionProps['confirmarSalvamento']}){
 const hoje=dataTrocaAtbP6(),registro=s.p6Integracoes?.atbEscalonamentos?.[hoje]
 const [decisao,setDecisao]=useState<'Sim'|'Não'|''>(registro?.decisao||'')
 const [novo,setNovo]=useState(''),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const bloqueio=useRef(false),identidade=identidadeCondutas(numero,setor,s)
 const nome=nomeAtbTrocaP6(novo)
 const erro=nome?escalonarAntibioticoP6(s,novo,hoje).erro:''
 const selecionar=(v:'Sim'|'Não')=>{
  if(decisao===v){if(bloqueio.current)return;setDecisao('');setAviso('');setNovo('');update(st=>{const registros={...st.p6Integracoes?.atbEscalonamentos};if(registros[hoje]?.decisao===v&&!registros[hoje]?.adicionados.length)delete registros[hoje];return {...st,p6Integracoes:{...st.p6Integracoes,atbEscalonamentos:registros}}});return}
  if(bloqueio.current)return
  setDecisao(v);setAviso('');setNovo('')
  if(v==='Não')update(st=>{
   if(identidadeCondutas(numero,setor,st)!==identidade)return st
   const registros=st.p6Integracoes?.atbEscalonamentos||{}
   return {...st,p6Integracoes:{...st.p6Integracoes,atbEscalonamentos:{...registros,[hoje]:{decisao:'Não',adicionados:registros[hoje]?.adicionados||[]}}}}
  })
 }
 const confirmar=async()=>{
  if(bloqueio.current||decisao!=='Sim')return
  const data=dataTrocaAtbP6(),previa=escalonarAntibioticoP6(s,novo,data)
  if(previa.erro){setAviso(previa.erro);return}
  bloqueio.current=true;setOcupado(true);setAviso('')
  update(st=>identidadeCondutas(numero,setor,st)===identidade?escalonarAntibioticoP6(st,novo,data).estado:st)
  try{
   if(confirmarSalvamento){
    const ok=await confirmarSalvamento(st=>identidadeCondutas(numero,setor,st)===identidade&&st.atbSim&&st.atbs.some(a=>a.nome===nome&&a.data===data)&&!!st.p6Integracoes?.atbEscalonamentos?.[data]?.adicionados.includes(nome))
    setAviso(ok?'Antimicrobiano acrescentado. Complete a posologia na prescrição.':'Salvamento ainda não confirmado. Confira os antibióticos atuais antes de repetir.')
    if(ok)setNovo('')
   }else {setAviso('Acréscimo registrado no editor. Confirme o salvamento do leito.');setNovo('')}
  }catch{setAviso('Salvamento ainda não confirmado. Confira a prescrição.')}
  finally{bloqueio.current=false;setOcupado(false)}
 }
 return <details className="rounded border border-border bg-card p-2">
  <summary className="cursor-pointer font-semibold">Escalonar{registro?.adicionados.length?' · '+registro.adicionados.join(' + '):registro?.decisao==='Não'?' · Não':''}</summary>
  <div className="mt-2 space-y-2">
   <div className="flex flex-wrap items-end gap-2">
    <div className="shrink-0"><span className={lbl}>Acrescentar antimicrobiano?</span><div className="flex gap-1">{(['Sim','Não'] as const).map(v=><button key={v} type="button" aria-pressed={decisao===v} disabled={ocupado} className={'rounded border px-3 py-1.5 '+(decisao===v?'bg-primary text-primary-foreground':'bg-background')} onClick={()=>selecionar(v)}>{v.toUpperCase()}</button>)}</div></div>
    {decisao==='Sim'&&<div className="min-w-[120px] flex-1"><span className={lbl}>Novo antimicrobiano</span><AutoCompleteInput value={novo} onChange={v=>{setNovo(v);setAviso('')}} options={ANTIBIOTICOS} placeholder="Selecionar antimicrobiano" ariaLabel="Antimicrobiano para escalonar"/></div>}
   </div>
   {decisao==='Sim'&&<>{nome&&<p><b>{nome}</b> · Início: {hoje.split('-').reverse().join('/')}</p>}<p className="text-muted-foreground">Mantém o esquema atual. A quantidade, via, diluição e horário do novo serão completados na prescrição.</p><button type="button" disabled={!nome||!!erro||ocupado} className="w-full rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>void confirmar()}>{ocupado?'Confirmando...':'Confirmar escalonamento'}</button>{erro&&!aviso&&<p role="status">{erro}</p>}</>}
   {registro?.adicionados.length? <p>Acrescentados hoje: {registro.adicionados.join(' + ')}</p>:null}
   {aviso&&<p role="status">{aviso}</p>}
  </div>
 </details>
}

