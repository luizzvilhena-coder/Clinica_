'use client'
import {useEffect,useState} from 'react'
import type {SectionProps} from './types'
import {pendenciasVisiveisP6,type PendenciaVisivelP6} from './pendencias-alertas-p6'
export function PendenciaTexto({item,update,confirmarSalvamento}:{item:PendenciaVisivelP6}&Pick<SectionProps,'update'|'confirmarSalvamento'>){
 const [texto,setTexto]=useState(item.nome),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{setTexto(item.nome);setAviso('')},[item.id,item.nome])
 const salvar=async()=>{
  const nome=texto.trim();if(!nome)return
  setSalvando(true);setAviso('')
  update(st=>({...st,p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id===item.id?{...p,nome}:p),pendenciasAjustesP6:{...st.pendenciasAjustesP6,[item.id]:{...st.pendenciasAjustesP6?.[item.id],texto:nome,excluida:false}}}))
  try{if(confirmarSalvamento){const ok=await confirmarSalvamento(st=>pendenciasVisiveisP6(st).some(p=>p.id===item.id&&p.nome===nome));setAviso(ok?'Salvo no banco':'Salvamento não confirmado. Tente novamente.')}else setAviso('Texto atualizado; sincronização automática.')}catch{setAviso('Não foi possível confirmar o salvamento.')}finally{setSalvando(false)}
 }
 return <details className="p6-pendencia-texto rounded border border-primary/30 bg-card p-2"><summary className="cursor-pointer text-sm font-semibold"><span className="p6-alerta-vermelho" aria-hidden="true">!</span> {item.nome}</summary><div className="mt-2 space-y-2"><label className="block">Pendência<input aria-label="Texto da pendência" value={texto} onChange={e=>setTexto(e.target.value)} className="mt-1 w-full min-w-0 rounded border bg-background p-2"/></label>
  <div className="p6-acoes-registro">
   <button type="button" disabled={salvando} className="rounded border px-3 py-2" onClick={()=>update(st=>({...st,p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!==item.id),pendenciasAjustesP6:{...st.pendenciasAjustesP6,[item.id]:{texto:item.nome,excluida:true}}}))}>Remover</button>
   <button type="button" disabled={salvando||!texto.trim()} onClick={()=>void salvar()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50">{salvando?'Salvando…':'Salvar'}</button>
  </div>{aviso&&<p role="status" className="text-xs">{aviso}</p>}</div></details>
}
