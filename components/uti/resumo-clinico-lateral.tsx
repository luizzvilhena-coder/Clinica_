'use client'

import type { LeitoState } from '@/lib/uti'
import { DVAS, SEDATIVOS } from '@/lib/uti'
import { currentLab, LAB_FIELDS } from '@/lib/lab-history'

type RegistroEvolucao={data?:string;evolucao?:string}
type DadosResumo=LeitoState&{evolucoesEstruturadasP6?:RegistroEvolucao[]}
const dataBr=(v?:string)=>/\d{4}-\d{2}-\d{2}/.test(v||'')?(v as string).split('-').reverse().join('/'):v||''
const texto=(v?:string)=>v?.trim()||'Nenhum registro salvo.'

const CORES={
 sedacao:'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-100',
 dva:'border-red-300 bg-red-100 text-red-950 dark:border-red-700 dark:bg-red-950/60 dark:text-red-100',
 dispositivos:'border-yellow-300 bg-yellow-100 text-yellow-950 dark:border-yellow-700 dark:bg-yellow-950/60 dark:text-yellow-100',
 dieta:'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-100',
 atb:'border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100',
 oxigenio:'border-cyan-300 bg-cyan-100 text-cyan-950 dark:border-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-100',
} as const

function CartaoResumo({titulo,conteudo,complemento}:{titulo:string;conteudo?:string;complemento?:string}){
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">{titulo}</h3>{complemento&&<span className="text-[9px] text-muted-foreground">{complemento}</span>}</div>
  <p className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed">{texto(conteudo)}</p>
 </section>
}
function CartaoItens({titulo,itens,cor}:{titulo:string;itens:string[];cor:keyof typeof CORES}){
 return <section className="rounded-md border bg-background p-2">
  <h3 className="mb-1 text-[10px] font-bold uppercase text-muted-foreground">{titulo}</h3>
  <div className="flex flex-wrap gap-1">{itens.length?itens.map((item,i)=><span key={titulo+'-'+i} className={`rounded-md border px-1.5 py-1 text-[10px] font-bold leading-tight ${CORES[cor]}`}>{item}</span>):<span className="text-[10px] text-muted-foreground">Nenhum informado</span>}</div>
 </section>
}
function CartaoLaboratorio({s}:{s:LeitoState}){
 const historico=(s.labHistory||[]).filter(x=>x?.date).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,2)
 const atual=historico[0]?.values||currentLab(s)
 const anterior=historico[1]?.values
 const temValores=LAB_FIELDS.some(([key])=>atual[key]||anterior?.[key])
 return <section className="rounded-md border bg-background p-2">
  <div className="mb-1 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Dois últimos labs</h3><span className="text-[9px] text-muted-foreground">Comparação</span></div>
  {!temValores?<p className="text-[10px] text-muted-foreground">Nenhum laboratório registrado.</p>:<>
   <div className="mb-1 grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] gap-1 text-[9px] font-semibold text-muted-foreground"><span>Exame</span><span className="text-right">{historico[0]?.date?dataBr(historico[0].date):'Atual'}</span><span className="text-right">{historico[1]?.date?dataBr(historico[1].date):'Anterior'}</span></div>
   <div className="space-y-0.5">{LAB_FIELDS.filter(([key])=>atual[key]||anterior?.[key]).map(([key,label])=><div key={key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] gap-1 border-t pt-0.5 text-[10px]"><span className="font-semibold">{label}</span><span className="text-right">{atual[key]||'—'}</span><span className="text-right text-muted-foreground">{anterior?.[key]||'—'}</span></div>)}</div>
  </>}
 </section>
}
export function ResumoClinicoLateral({numero,dados,topo,onAbrirEvolucao,onAbrirControles}:{numero:number;dados?:LeitoState|null;topo:number;onAbrirEvolucao:()=>void;onAbrirControles:()=>void}){
 const s=dados as DadosResumo|undefined|null
 const evolucao=s?.evolucoesEstruturadasP6?.at(-1)
 const sinais:[string,string|undefined][]=[
  ['PA',s?.pa],['FC',s?.fc],
  ['Diurese',s?.svdDebito? s.svdDebito+' ml':s?.diureseSemSvd==='anurico'?'Anúrico':s?.diureseSemSvd==='fralda'?'Em fralda':undefined],
  ['Balanço hídrico',s?.balanco],['Temperatura',s?.temp],
  ['Glicemia',s?.glicemiaValor||s?.glicemia]
 ]
 const sedacoes=SEDATIVOS.filter(x=>!!s?.sedo?.[x.k]?.on).map(x=>x.n)
 const dvas=DVAS.filter(x=>!!(s?.dva?.[x.k]?.conc||s?.dva?.[x.k]?.vazao)).map(x=>x.n)
 const dispositivos=[
  s?.cvcSim?'CVC'+(s.cvcTxt?' · '+s.cvcTxt:''):'',
  s?.sngSim?'SNG':'',s?.svdSim?'SVD':'',
  s?.o2Sim&&s.o2Interface==='iot'?'TOT':'',
  s?.o2Sim&&s.o2Interface==='tqt'?'TQT':'',
  ...(s?.drenoSim?(s.drenos||[]).filter(Boolean).map(x=>'Dreno · '+x):[]),
  ...(s?.outrosDispositivosSim?(s.outrosDispositivos||[]).filter(Boolean):[])
 ].filter(Boolean)
 const suporteO2=()=>{
  if(!s?.o2Sim)return 'Ar ambiente'
  const via=s.o2Interface==='iot'?'TOT':s.o2Interface==='tqt'?'TQT':s.o2Interface||'O₂ suplementar'
  if((s.o2Interface==='iot'||s.o2Interface==='tqt')&&(s.vmAcoplado||s.vmModo?.trim()))return `${via} + VM${s.vmModo?.trim()?' · '+s.vmModo.trim():''}`
  if(s.o2Litros?.trim()&&(s.o2Interface==='MNR'||s.o2Interface==='Cateter Nasal'))return `${via} · ${s.o2Litros} L/min`
  return via
 }
 const dieta=s?.dietaVia?.trim()?[s.dietaVia.trim()]:[]
 const antibioticos=(s?.atbs||[]).map(x=>x.nome?.trim()).filter((x):x is string=>!!x)
 return <aside aria-label="Resumo clínico do leito" style={{top:topo,maxHeight:`calc(100dvh - ${topo+8}px)`}} className="sticky hidden min-w-0 self-start space-y-2 overflow-y-auto rounded-lg border bg-card p-2 xl:block">
  <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-extrabold">RESUMO CLÍNICO</p><p className="text-[10px] text-muted-foreground">LEITO {String(numero).padStart(2,'0')} · Somente leitura</p></div><button type="button" className="rounded border px-2 py-1 text-[10px] font-semibold" onClick={onAbrirEvolucao}>Abrir</button></div>
  {!s?<p className="rounded-md border p-2 text-xs text-muted-foreground">Aguardando dados do paciente.</p>:<>
   <CartaoResumo titulo="Última evolução salva" complemento={dataBr(evolucao?.data)} conteudo={evolucao?.evolucao}/>
   <section className="rounded-md border bg-background p-2"><div className="mb-2 flex items-center justify-between gap-1"><h3 className="text-[11px] font-bold">Sinais vitais</h3><button type="button" className="rounded border px-2 py-1 text-[10px]" onClick={onAbrirControles}>Abrir</button></div>
    <div className="grid grid-cols-2 gap-1">{sinais.map(([nome,valor])=><div key={nome} className="rounded border p-1.5"><p className="text-[9px] text-muted-foreground">{nome}</p><p className="break-words text-xs font-semibold">{valor?.trim()||'—'}</p></div>)}</div>
    <p className="mt-1 text-[9px] text-muted-foreground">Valores exibidos no leito; confira a data e o horário no tópico original.</p>
   </section>
   <CartaoLaboratorio s={s}/>
   <CartaoItens titulo="Sedação" itens={sedacoes} cor="sedacao"/>
   <CartaoItens titulo="Drogas vasoativas" itens={dvas} cor="dva"/>
   <CartaoItens titulo="Dispositivos" itens={dispositivos} cor="dispositivos"/>
   <CartaoItens titulo="Suporte de O₂" itens={[suporteO2()]} cor="oxigenio"/>
   <CartaoItens titulo="Dieta e hidratação" itens={dieta} cor="dieta"/>
   <CartaoItens titulo="Antibióticos atuais" itens={antibioticos} cor="atb"/>
  </>}
 </aside>
}
