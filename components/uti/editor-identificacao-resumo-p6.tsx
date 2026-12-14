'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {JanelaClinicaP6} from './janela-clinica-p6'
import {Identificacao} from './sections/identificacao'
import {rotuloLeitoP6} from '@/lib/setores-p6'
export function EditorIdentificacaoResumoP6({base,escala,numero,setor,hoje,onClose,onSave}:{base:LeitoState;escala:number;numero:number;setor:string;hoje:string;onClose:()=>void;onSave:(patch:Partial<LeitoState>)=>Promise<boolean>}){
 const [rascunho,setRascunho]=useState(base)
 const salvar=async()=>{
  const patch=Object.fromEntries(Object.entries(rascunho).filter(([k,v])=>v!==base[k as keyof LeitoState])) as Partial<LeitoState>
  if(!Object.keys(patch).length){onClose();return true}
  const ok=await onSave(patch)
  if(ok)onClose()
  return ok
 }
 return <JanelaClinicaP6 origemResumo topico="identificacao" titulo={'Editar identificação · Leito '+rotuloLeitoP6(setor,numero)} escala={escala} onClose={onClose} onSave={salvar}><Identificacao s={rascunho} set={patch=>setRascunho(v=>({...v,...patch}))} update={setRascunho} hoje={hoje} numero={numero} pediatria={setor==='Pediatria'}/></JanelaClinicaP6>
}
