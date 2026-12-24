'use client'

import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'

type Metric = 'fc'|'pam'|'fr'|'spo2'|'temp'|'glic'|'diurese'|'balanco'
type Reading = { at:string; metric:Metric; value:number }
const labels:Record<Metric,string>={fc:'Frequência cardíaca',pam:'PAM',fr:'Frequência respiratória',spo2:'SpO₂',temp:'Temperatura',glic:'Glicemia',diurese:'Diurese',balanco:'Balanço hídrico'}
const units:Record<Metric,string>={fc:'bpm',pam:'mmHg',fr:'irpm',spo2:'%',temp:'°C',glic:'mg/dL',diurese:'mL',balanco:'mL'}

export function GraficoAfericoes(){
 const [open,setOpen]=useState(false),[metric,setMetric]=useState<Metric>('pam'),[days,setDays]=useState(3)
 const [readings,setReadings]=useState<Reading[]>([])
 const [value,setValue]=useState('')
 const add=()=>{const n=Number(value.replace(',','.'));if(!Number.isFinite(n))return;setReadings(r=>[...r,{at:new Date().toISOString(),metric,value:n}]);setValue('')}
 const shown=useMemo(()=>readings.filter(r=>r.metric===metric&&Date.now()-new Date(r.at).getTime()<=days*86400000).sort((a,b)=>a.at.localeCompare(b.at)),[readings,metric,days])
 const vals=shown.map(r=>r.value), min=vals.length?Math.min(...vals):0,max=vals.length?Math.max(...vals):1, span=max-min||1
 return <section className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
  <button type="button" onClick={()=>setOpen(v=>!v)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold" data-p6-acao="secundaria"><span>Gráfico comparativo de aferições</span><ChevronDown className={open?'rotate-180 transition-transform':'transition-transform'}/></button>
  {open&&<div className="space-y-3 border-t border-border p-4">
   <div className="flex flex-wrap items-end gap-2" data-p6-acoes="campo">
    <label className="grid gap-1 text-xs font-medium">Parâmetro<select className="h-9 rounded border bg-background px-2 text-sm" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label className="grid gap-1 text-xs font-medium">Período<select className="h-9 rounded border bg-background px-2 text-sm" value={days} onChange={e=>setDays(Number(e.target.value))}>{[2,3,4,5,6].map(n=><option key={n} value={n}>{n} dias</option>)}</select></label>
    <label className="grid gap-1 text-xs font-medium">Nova aferição<input className="h-9 w-28 rounded border bg-background px-2 text-sm" inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)} placeholder={units[metric]}/></label>
    <button type="button" onClick={add} className="h-9 rounded bg-primary px-3 text-sm font-semibold text-primary-foreground" data-p6-acao="principal">Registrar</button>
   </div>
   {shown.length?<div className="overflow-x-auto"><svg viewBox="0 0 760 220" className="min-w-[620px]"><line x1="48" y1="20" x2="48" y2="185" stroke="currentColor" opacity=".25"/><line x1="48" y1="185" x2="740" y2="185" stroke="currentColor" opacity=".25"/><polyline fill="none" stroke="#087f8c" strokeWidth="3" points={shown.map((r,i)=>`${48+(i/(Math.max(1,shown.length-1)))*692},${175-((r.value-min)/span)*145}`).join(' ')}/>{shown.map((r,i)=><circle key={r.at} cx={48+(i/(Math.max(1,shown.length-1)))*692} cy={175-((r.value-min)/span)*145} r="5" fill="white" stroke="#087f8c" strokeWidth="3"><title>{new Date(r.at).toLocaleString('pt-BR')} · {r.value} {units[metric]}</title></circle>)}</svg><p className="text-xs text-muted-foreground">{shown.length} aferições · {labels[metric]} ({units[metric]}) · pontos mantidos por horário</p></div>:<p className="py-8 text-center text-sm text-muted-foreground">Nenhuma aferição registrada no período. Registre uma medida para gerar o comparativo.</p>}
  </div>}
 </section>
}
