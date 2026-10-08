'use client'

import { Section } from '../form'
import type { SectionProps } from '../types'
import type { DesfechoTipo } from '@/lib/uti'

const opcoes: DesfechoTipo[] = ['Óbito','Transferência externa','Transferência interna','Transferência à UTI','Alta']

export function Desfecho({s,set}:SectionProps){
  const atual=s.desfecho??{tipo:'',data:'',hora:'',observacoes:''}
  const alterar=(patch:Partial<typeof atual>)=>set({desfecho:{...atual,...patch}})
  return <Section index={13} title="Desfecho">
    <div className="flex flex-col gap-3 text-xs">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{opcoes.map(tipo=><label key={tipo} className="flex min-h-10 items-center gap-2 rounded-md border border-border bg-card px-3 py-2"><input type="radio" name={'desfecho-'+s.iniciais} checked={atual.tipo===tipo} onChange={()=>alterar({tipo})}/><span>{tipo}</span></label>)}</div>
      <div className="flex flex-wrap gap-2"><label className="flex min-w-0 flex-1 flex-col gap-1">Data do desfecho<input type="date" value={atual.data} onChange={e=>alterar({data:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label><label className="flex min-w-0 flex-1 flex-col gap-1">Horário<input type="time" value={atual.hora} onChange={e=>alterar({hora:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label></div>
      <label className="flex flex-col gap-1">Observações / relato livre<textarea value={atual.observacoes} onChange={e=>alterar({observacoes:e.target.value})} rows={4} className="w-full min-w-0 rounded-md border border-border bg-background p-3" placeholder="Descreva as circunstâncias, destino e demais informações relevantes"/></label>
      {atual.tipo&&<button type="button" className="self-start rounded-md border border-border px-3 py-2 text-xs" onClick={()=>alterar({tipo:''})}>Desmarcar desfecho</button>}
    </div>
  </Section>
}
