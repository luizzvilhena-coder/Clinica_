'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {Identificacao} from './sections/identificacao'
import {rotuloLeitoP6} from '@/lib/setores-p6'
export function EditorIdentificacaoResumoP6({base,escala,numero,setor,hoje,onClose,onSave}:{base:LeitoState;escala:number;numero:number;setor:string;hoje:string;onClose:()=>void;onSave:(patch:Partial<LeitoState>)=>Promise<boolean>}){
 const [rascunho,setRascunho]=useState(base),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const salvar=async()=>{
  if(salvando)return
  // Send only changes made in this identification form; never replace the rest of the chart.
  const patch=Object.fromEntries(Object.entries(rascunho).filter(([k,v])=>v!==base[k as keyof LeitoState])) as Partial<LeitoState>
  if(!Object.keys(patch).length){onClose();return}
  setSalvando(true);setAviso('')
  try{if(await onSave(patch)){onClose();return}setAviso('Não foi possível confirmar no banco. Confira e tente salvar novamente.')}catch{setAviso('Falha ao confirmar o salvamento.')}finally{setSalvando(false)}
 }
 return <div role="dialog" aria-modal="true" aria-label="Editar identificação" className="p6-editor-card-resumo fixed inset-0 z-[12250] flex items-center justify-center bg-black/50 p-2" onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget&&!salvando)onClose()}} onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();if(!salvando)onClose()}}}>
  <section className="p6-editor-card-painel flex min-h-0 flex-col rounded-lg border bg-card text-foreground shadow-xl" style={{zoom:escala,width:`min(900px,${94/escala}vw)`,maxHeight:`${85/escala}dvh`,'--p6-editor-fonte':`${Math.max(8,Math.round(14*escala))/escala}px`} as import('react').CSSProperties}>
   <header className="flex shrink-0 items-center justify-between gap-2 border-b p-3"><b>Editar identificação · Leito {rotuloLeitoP6(setor,numero)}</b><button type="button" aria-label="Fechar identificação" disabled={salvando} className="rounded border px-2 py-1" onClick={onClose}>×</button></header>
   <fieldset disabled={salvando} className="min-h-0 flex-1 overflow-auto p-3"><Identificacao s={rascunho} set={patch=>setRascunho(v=>({...v,...patch}))} update={setRascunho} hoje={hoje} numero={numero} pediatria={setor==='Pediatria'}/></fieldset>
   <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t p-2">{aviso&&<p role="status" className="w-full text-xs text-destructive">{aviso}</p>}<button type="button" disabled={salvando} onClick={onClose} className="rounded border px-3 py-2 text-xs">Cancelar</button><button type="button" disabled={salvando} onClick={()=>void salvar()} className="rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">{salvando?'Salvando…':'Salvar'}</button></footer>
  </section>
 </div>
}
