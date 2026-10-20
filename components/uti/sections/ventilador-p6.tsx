'use client'

import { useState } from 'react'
import { Activity, RotateCcw, Save } from 'lucide-react'
import type { SectionProps } from '../types'

type Params = NonNullable<SectionProps['s']['vmParametrosP6']>
type ParamKey = keyof Params
type Snapshot = NonNullable<SectionProps['s']['vmHistoricoP6']>[number]

const EMPTY: Params = { fio2:'', peep:'', volumeCorrente:'', frequencia:'', pressaoSuporte:'', pressaoPico:'', pressaoPlato:'', relacaoIE:'' }
const FIELDS: {key:ParamKey;label:string;unit:string;graph:boolean}[] = [
  {key:'fio2',label:'FiO₂',unit:'%',graph:true},
  {key:'peep',label:'PEEP',unit:'cmH₂O',graph:true},
  {key:'volumeCorrente',label:'Volume corrente',unit:'mL',graph:true},
  {key:'frequencia',label:'Frequência',unit:'irpm',graph:true},
  {key:'pressaoSuporte',label:'Pressão de suporte',unit:'cmH₂O',graph:true},
  {key:'pressaoPico',label:'Pressão de pico',unit:'cmH₂O',graph:true},
  {key:'pressaoPlato',label:'Pressão de platô',unit:'cmH₂O',graph:true},
  {key:'relacaoIE',label:'Relação I:E',unit:'',graph:false},
]
const dateTime = () => {
  const now = new Date()
  return { data: now.toLocaleDateString('en-CA'), hora: now.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) }
}
const numeric = (value:string) => {
  const parsed = Number(value.trim().replace(',','.'))
  return Number.isFinite(parsed) && value.trim() ? parsed : null
}

function MiniVentilator({mode,params}:{mode:string;params:Params}) {
  return <div className="rounded-xl border border-emerald-900/20 bg-gradient-to-br from-[#102c2e] to-[#183f3f] p-3 text-white shadow-inner">
    <div className="mx-auto w-full max-w-[245px] rounded-lg border border-emerald-100/20 bg-[#081b20] p-2.5 shadow-lg">
      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-emerald-200"><span>Ventilador · {mode||'—'}</span><span className="flex items-center gap-1 text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-300"/> ONLINE</span></div>
      <svg viewBox="0 0 220 72" role="img" aria-label="Miniatura da tela do ventilador mecânico" className="h-20 w-full rounded-md border border-emerald-200/15 bg-[#061217]">
        <path d="M8 56H212M8 36H212M8 16H212" stroke="#244446" strokeWidth="1" strokeDasharray="3 4" />
        <path d="M8 49h20l9-2 5-29 7 4 6 27 15 0 8-2 4-26 7 5 5 23 14 0 9-2 5-28 7 6 5 24h14l10-2 5-24 7 4 5 22h18" fill="none" stroke="#65e6bf" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
        {[["FiO₂",params.fio2,"%"],["PEEP",params.peep,""],["FR",params.frequencia,""]].map(([label,value,unit])=><div key={label} className="rounded-md bg-white/5 px-1 py-1.5"><div className="text-[9px] text-emerald-100/70">{label}</div><div className="text-sm font-bold tabular-nums">{value||'—'}{value?unit:''}</div></div>)}
      </div>
    </div>
    <div className="mx-auto mt-2 h-3 w-20 rounded-b-lg border-x border-b border-emerald-100/20 bg-[#10272a]" />
    <div className="mx-auto h-1.5 w-28 rounded-full bg-[#071a1c]" />
  </div>
}

function TrendChart({snapshots,metric}:{snapshots:Snapshot[];metric:ParamKey}) {
  const entries = snapshots.map(s=>({label:s.data.slice(5).split('-').reverse().join('/'),value:numeric(s.parametros[metric]||'')})).filter(x=>x.value!==null) as {label:string;value:number}[]
  if(entries.length<2) return <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border px-4 text-center text-xs text-muted-foreground">Salve pelo menos dois registros com {FIELDS.find(f=>f.key===metric)?.label} preenchida para comparar.</div>
  const values=entries.map(x=>x.value), min=Math.min(...values), max=Math.max(...values), span=max-min||1
  const points=entries.map((x,i)=>({x:18+i*(284/(entries.length-1)),y:102-((x.value-min)/span)*72,...x}))
  const line=points.map(p=>`${p.x},${p.y}`).join(' ')
  return <div className="rounded-lg border border-border bg-background p-2">
    <svg viewBox="0 0 320 132" role="img" aria-label={`Gráfico de ${FIELDS.find(f=>f.key===metric)?.label} nos últimos registros`} className="h-36 w-full">
      {[25,61,97].map(y=><line key={y} x1="18" x2="302" y1={y} y2={y} stroke="currentColor" opacity=".13" strokeDasharray="3 4"/>)}
      <polyline points={line} fill="none" stroke="#0e8278" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {points.map((p,i)=><g key={i}><circle cx={p.x} cy={p.y} r="4" fill="#0e8278" stroke="white" strokeWidth="2"/><text x={p.x} y="122" textAnchor="middle" fontSize="9" fill="currentColor" opacity=".7">{p.label}</text><text x={p.x} y={p.y-9} textAnchor="middle" fontSize="9" fill="currentColor">{p.value}</text></g>)}
    </svg>
  </div>
}

export function VentiladorP6({s,set,update,hoje}:SectionProps) {
  const [aba,setAba]=useState<'ajuste'|'historico'|'comparacao'>('ajuste')
  const [grafico,setGrafico]=useState<ParamKey>('fio2')
  const params={...EMPTY,...(s.vmParametrosP6||{})}
  const snapshots=(s.vmHistoricoP6||[]).slice().sort((a,b)=>(a.data+a.hora).localeCompare(b.data+b.hora))
  const latest=snapshots[snapshots.length-1]
  const previous=snapshots[snapshots.length-2]
  const saveSnapshot=()=>{
    const stamp=dateTime()
    const item:Snapshot={id:`${Date.now()}`,data:stamp.data||hoje,hora:stamp.hora,modo:s.vmModo,parametros:params,observacoes:s.vmParams||''}
    update(st=>({...st,vmHistoricoP6:[...(st.vmHistoricoP6||[]),item].slice(-30)}))
    setAba('historico')
  }
  const recoverLatest=()=>{
    if(!latest)return
    set({vmModo:latest.modo,vmParametrosP6:{...EMPTY,...latest.parametros},vmParams:latest.observacoes})
    setAba('ajuste')
  }
  const changes=latest&&previous?FIELDS.flatMap(f=>{
    const oldValue=previous.parametros[f.key]||'',newValue=latest.parametros[f.key]||''
    return oldValue!==newValue&&newValue?[[f.label,oldValue||'—',newValue,f.unit] as const]:[]
  }):[]

  return <div className="rounded-xl border border-emerald-700/20 bg-emerald-50/50 p-3 dark:bg-emerald-950/15">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-1 rounded-lg border border-border bg-card p-1" role="tablist" aria-label="Áreas do ventilador">
        {([{id:'ajuste',label:'Ajustes'},{id:'historico',label:`Salvos (${snapshots.length})`},{id:'comparacao',label:'Comparar'}] as const).map(tab=><button key={tab.id} type="button" role="tab" aria-selected={aba===tab.id} onClick={()=>setAba(tab.id)} className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${aba===tab.id?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-muted'}`}>{tab.label}</button>)}
      </div>
      {aba==='ajuste'&&<button type="button" onClick={saveSnapshot} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"><Save size={14}/> Salvar parâmetros</button>}
    </div>

    {aba==='ajuste'&&<div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="text-xs font-semibold">Modo ventilatório<select value={s.vmModo} onChange={e=>set({vmModo:e.target.value})} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm"><option>PSV</option><option>VCV</option><option>PCV</option></select></label>
          {FIELDS.map(f=><label key={f.key} className="text-xs font-semibold">{f.label}{f.unit?` (${f.unit})`:''}<input inputMode={f.key==='relacaoIE'?'text':'decimal'} value={params[f.key]||''} onChange={e=>set({vmParametrosP6:{...params,[f.key]:e.target.value}})} placeholder="—" className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm tabular-nums"/></label>)}
        </div>
        <label className="block text-xs font-semibold">Observações e parâmetros livres<textarea rows={2} value={s.vmParams} onChange={e=>set({vmParams:e.target.value})} placeholder="Ajustes adicionais do ventilador" className="mt-1 w-full rounded-md border border-input bg-background px-2 py-2 text-sm"/></label>
      </div>
      <MiniVentilator mode={s.vmModo} params={params}/>
    </div>}

    {aba==='historico'&&<div className="space-y-2">
      {latest&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-card px-3 py-2 text-xs"><span><b>Último registro:</b> {latest.data.split('-').reverse().join('/')} às {latest.hora} · {latest.modo}</span><button type="button" onClick={recoverLatest} className="inline-flex items-center gap-1 rounded-md border px-2 py-1.5 font-semibold"><RotateCcw size={13}/> Usar estes parâmetros</button></div>}
      {snapshots.length===0?<p className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">Ainda não há parâmetros salvos. Preencha os ajustes e toque em “Salvar parâmetros”.</p>:<ol className="space-y-2">{snapshots.slice().reverse().map((item,i)=><li key={item.id} className="rounded-lg border border-border bg-card p-3"><div className="mb-2 flex items-center justify-between gap-2 text-xs"><b>{i===0?'Mais recente':'Registro '+(snapshots.length-i)}</b><span>{item.data.split('-').reverse().join('/')} · {item.hora} · {item.modo}</span></div><div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{FIELDS.filter(f=>item.parametros[f.key]).map(f=><span key={f.key}>{f.label}: <b>{item.parametros[f.key]} {f.unit}</b></span>)}</div>{item.observacoes&&<p className="mt-1 text-xs text-muted-foreground">{item.observacoes}</p>}</li>)}</ol>}
    </div>}

    {aba==='comparacao'&&<div className="space-y-3">
      {!latest||!previous?<p className="rounded-lg border border-dashed p-5 text-center text-xs text-muted-foreground">Salve dois registros em dias ou horários diferentes para gerar o relatório e o gráfico comparativo.</p>:<>
        <div className="rounded-lg border border-border bg-card p-3"><h3 className="mb-2 text-xs font-bold">Mudanças desde o registro anterior</h3><p className="mb-2 text-[11px] text-muted-foreground">{previous.data.split('-').reverse().join('/')} {previous.hora} → {latest.data.split('-').reverse().join('/')} {latest.hora}</p>
          {changes.length? <ul className="space-y-1 text-xs">{changes.map(([label,oldValue,newValue,unit])=><li key={label}><b>{label}:</b> {oldValue}{unit?` ${unit}`:''} → <span className="font-bold text-primary">{newValue}{unit?` ${unit}`:''}</span></li>)}</ul>:<p className="text-xs text-muted-foreground">Nenhum parâmetro preenchido mudou entre estes registros.</p>}
          {latest.observacoes!==previous.observacoes&&latest.observacoes&&<p className="mt-2 text-xs"><b>Observações:</b> {previous.observacoes||'—'} → {latest.observacoes}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-xs font-bold">Tendência dos registros salvos</h3><select aria-label="Parâmetro do gráfico" value={grafico} onChange={e=>setGrafico(e.target.value as ParamKey)} className="h-8 rounded-md border bg-background px-2 text-xs">{FIELDS.filter(f=>f.graph).map(f=><option value={f.key} key={f.key}>{f.label} {f.unit?`(${f.unit})`:''}</option>)}</select></div>
        <TrendChart snapshots={snapshots.slice(-8)} metric={grafico}/>
      </>}
    </div>}
    <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground"><Activity size={12} className="mt-0.5 shrink-0 text-primary"/>A tela ilustra os valores digitados; confira os parâmetros diretamente no ventilador antes de qualquer conduta. Registros ficam vinculados ao leito.</p>
  </div>
}
