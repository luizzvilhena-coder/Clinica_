'use client'
import {useState} from 'react'
import type {SectionProps} from './types'
import {pendenciasVisiveisP6} from './pendencias-alertas-p6'
import {SalvarRegistro} from './salvar-registro'
export function PendenciasSimples({s,update,confirmarSalvamento}:SectionProps){
 const [nova,setNova]=useState('')
 return <section className="space-y-2 rounded border p-2" aria-label="Pendências">
  <div className="flex gap-2" data-p6-acoes="campo"><textarea rows={2} className="min-w-0 flex-1 rounded border bg-background p-2" aria-label="Nova pendência" placeholder="Reavaliação da cirurgia geral" value={nova} onChange={e=>setNova(e.target.value)}/><button type="button" disabled={!nova.trim()} className="rounded border px-2" onClick={()=>{const nome=nova.trim(),id=crypto.randomUUID();update(st=>({...st,p6Pendencias:[...(st.p6Pendencias||[]),{id,nome,detalhe:'',prazo:'',status:'Pendente'}]}));setNova('')}} data-p6-acao="incluir">Adicionar</button></div>
  {pendenciasVisiveisP6(s).map(p=><div key={p.id} className="space-y-1 rounded border p-2">
   <textarea rows={2} aria-label="Texto da pendência" className="w-full rounded border bg-background p-2" value={[p.nome,p.detalhe].filter(Boolean).join(' — ')} onChange={e=>{const texto=e.target.value;update(st=>p.origem==='registro'?{...st,p6Pendencias:(st.p6Pendencias||[]).map(x=>x.id===p.id?{...x,nome:texto,detalhe:''}:x)}:{...st,pendenciasAjustesP6:{...st.pendenciasAjustesP6,[p.id]:{texto}}})}}/>
   <div className="flex flex-wrap items-center gap-2" data-p6-acoes="linha"><SalvarRegistro s={s} confirmarSalvamento={confirmarSalvamento}/><button type="button" className="rounded border px-2 py-1 text-destructive" onClick={()=>update(st=>p.origem==='registro'?{...st,p6Pendencias:(st.p6Pendencias||[]).filter(x=>x.id!==p.id)}:{...st,pendenciasAjustesP6:{...st.pendenciasAjustesP6,[p.id]:{texto:p.nome,excluida:true}}})} data-p6-acao="perigo">Excluir</button></div>
  </div>)}
 </section>
}
