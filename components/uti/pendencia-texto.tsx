'use client'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {SectionProps} from './types'
import {pendenciasVisiveisP6,type PendenciaVisivelP6} from './pendencias-alertas-p6'
export function PendenciaTexto({item,update,confirmarSalvamento}:{item:PendenciaVisivelP6}&Pick<SectionProps,'update'|'confirmarSalvamento'>){
 const [texto,setTexto]=useState(item.nome),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{setTexto(item.nome);setAviso('')},[item.id,item.nome])
 const campo=useRef<HTMLTextAreaElement>(null)
 useLayoutEffect(()=>{
  const el=campo.current
  if(!el||globalThis.CSS?.supports('field-sizing','content'))return
  const ajustar=()=>{
   el.style.height='auto'
   el.style.height=(el.scrollHeight+el.offsetHeight-el.clientHeight)+'px'
  }
  ajustar()
  if(typeof ResizeObserver==='undefined')return
  let largura=el.clientWidth
  const observer=new ResizeObserver(()=>{
   if(el.clientWidth!==largura){largura=el.clientWidth;ajustar()}
  })
  observer.observe(el)
  return ()=>observer.disconnect()
 },[texto])
 const salvar=async()=>{
  const nome=texto.trim();if(!nome)return
  setSalvando(true);setAviso('')
  update(st=>({...st,p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id===item.id?{...p,nome}:p),pendenciasAjustesP6:{...st.pendenciasAjustesP6,[item.id]:{...st.pendenciasAjustesP6?.[item.id],texto:nome,excluida:false}}}))
  try{if(confirmarSalvamento){const ok=await confirmarSalvamento(st=>pendenciasVisiveisP6(st).some(p=>p.id===item.id&&p.nome===nome));setAviso(ok?'Salvo no banco':'Salvamento não confirmado. Tente novamente.')}else setAviso('Texto atualizado; sincronização automática.')}catch{setAviso('Não foi possível confirmar o salvamento.')}finally{setSalvando(false)}
 }
 const excluir=()=>{
  if(!window.confirm('Excluir esta pendência?'))return
  update(st=>({...st,p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!==item.id),pendenciasAjustesP6:{...st.pendenciasAjustesP6,[item.id]:{texto:item.nome,excluida:true}}}))
 }
 return <div className="space-y-2 rounded-md border border-primary/40 p-2">
  <label className="block">Pendência<textarea ref={campo} rows={1} aria-label="Texto da pendência" value={texto} onChange={e=>setTexto(e.target.value)} className="mt-1 block w-full min-w-0 resize-none [field-sizing:content] whitespace-pre-wrap rounded border bg-background p-2 [overflow-wrap:anywhere]"/></label>
  <div className="p6-acoes-registro" data-p6-acoes="linha">
   <button type="button" disabled={salvando} className="p6-acao-excluir rounded border px-3 py-2 text-destructive" onClick={excluir} data-p6-acao="perigo">Excluir</button>
   <button type="button" disabled={salvando||!texto.trim()} onClick={()=>void salvar()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{salvando?'Salvando…':'Salvar'}</button>
  </div>
  {aviso&&<p role="status" className="text-xs">{aviso}</p>}
 </div>
}
