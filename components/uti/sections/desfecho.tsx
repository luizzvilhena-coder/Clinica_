'use client'
import { useState } from 'react'

import { Section } from '../form'
import type { SectionProps } from '../types'
import type { DesfechoTipo } from '@/lib/uti'

const opcoes: DesfechoTipo[] = ['Óbito','Transferência externa','Transferência interna','Alta']

export function Desfecho({s,set,confirmarSalvamento}:SectionProps){
  const [aviso,setAviso]=useState('')
  const atual=s.desfecho??{tipo:'',data:'',hora:'',observacoes:''}
  const alterar=(patch:Partial<typeof atual>)=>set({desfecho:{...atual,...patch}})
  const salvar=async()=>{const ok=await confirmarSalvamento?.(dados=>Boolean(dados.desfecho?.tipo===atual.tipo&&dados.desfecho?.data===atual.data&&dados.desfecho?.hora===atual.hora&&dados.desfecho?.observacoes===atual.observacoes));setAviso(ok===false?'Ainda não foi possível confirmar no banco.': 'Desfecho salvo e confirmado.')}
  return <Section index={13} title="Desfecho">
    <div className="flex flex-col gap-3 text-xs">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{opcoes.map(tipo=><label key={tipo} className="flex min-h-10 items-center gap-2 rounded-md border border-border bg-card px-3 py-2"><input type="radio" name={'desfecho-'+s.iniciais} checked={atual.tipo===tipo} onClick={()=>alterar({tipo:atual.tipo===tipo?'':tipo})} onChange={()=>{}}/><span>{tipo}</span></label>)}</div>
      <div className="flex flex-wrap gap-2"><label className="flex min-w-0 flex-1 flex-col gap-1">Data do desfecho<input type="date" value={atual.data} onChange={e=>alterar({data:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label><label className="flex min-w-0 flex-1 flex-col gap-1">Horário<input type="time" value={atual.hora} onChange={e=>alterar({hora:e.target.value})} className="min-h-10 min-w-0 rounded-md border border-border bg-background px-2"/></label></div>
      {atual.tipo==='Transferência interna'&&<label className="flex flex-col gap-1">Setor de destino<select value={(atual as typeof atual & {destino?:string}).destino||''} onChange={e=>set({desfecho:{...atual,destino:e.target.value} as typeof atual})} className="min-h-10 rounded-md border border-border bg-background px-2"><option value="">Selecione o setor</option><option>UTI</option><option>Enfermaria</option><option>Sala Vermelha</option><option>Sala Amarela</option><option>Sala Laranja</option><option>Outro setor</option></select></label>}
      <label className="flex flex-col gap-1">Observações / relato livre<textarea value={atual.observacoes} onChange={e=>alterar({observacoes:e.target.value})} rows={4} className="w-full min-w-0 rounded-md border border-border bg-background p-3" placeholder="Descreva as circunstâncias, destino e demais informações relevantes"/></label>
      <div className="flex flex-wrap items-center justify-end gap-2" data-p6-acoes="linha">{atual.tipo&&<button type="button" className="rounded-md border border-border px-3 py-2 text-xs" onClick={()=>alterar({tipo:''})} data-p6-acao="perigo">Desmarcar desfecho</button>}<button type="button" disabled={!atual.tipo} className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-40" onClick={()=>void salvar()} data-p6-acao="principal">SALVAR DESFECHO</button></div>{aviso&&<p role="status" className="text-xs font-semibold text-emerald-700">{aviso}</p>}
    </div>
  </Section>
}


