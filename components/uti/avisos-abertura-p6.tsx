'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {createPortal} from 'react-dom'

const avisos=[{id:'prontuarios',titulo:'Abrir prontuários no RBE'},{id:'exames-culturas',titulo:'Abrir exames de imagem e culturas'}] as const
const chave=(setor:string,id:string)=>'p6:avisos-nao-repetir:'+setor+':'+id

export function AvisosAberturaP6({setor}:{setor:string}){
 const [etapa,setEtapa]=useState(-1),[naoRepetir,setNaoRepetir]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null),continuar=useRef<HTMLButtonElement>(null),tituloId=useId()
 const proxima=(atual:number)=>{
  if(setor!=='UTI'&&setor!=='Enfermaria')return -1
  for(let i=atual+1;i<avisos.length;i++){
   try{if(localStorage.getItem(chave(setor,avisos[i].id))==='1')continue}catch{}
   return i
  }
  return -1
 }
 useEffect(()=>{setNaoRepetir(false);setEtapa(proxima(-1))},[setor])
 useEffect(()=>{
  if(etapa<0)return
  if(dialog.current&&!dialog.current.open)dialog.current.showModal()
  continuar.current?.focus()
 },[etapa])
 const fechar=()=>{
  if(etapa<0)return
  if(naoRepetir){try{localStorage.setItem(chave(setor,avisos[etapa].id),'1')}catch{}}
  setNaoRepetir(false);setEtapa(proxima(etapa))
 }
 if(etapa<0||typeof document==='undefined')return null
 return createPortal(<dialog ref={dialog} aria-modal="true" aria-labelledby={tituloId} onCancel={e=>{e.preventDefault();fechar()}} onClick={e=>{if(e.target===e.currentTarget)fechar()}} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border bg-background p-0 text-foreground shadow-xl backdrop:bg-black/50">
  <div className="relative space-y-5 p-6 text-center">
   <button type="button" aria-label="Fechar este aviso" onClick={fechar} className="absolute right-2 top-2 rounded px-2 py-1 text-xl">×</button>
   <h2 id={tituloId} className="pr-5 text-xl font-bold text-primary">{avisos[etapa].titulo}</h2>
   <label className="flex cursor-pointer items-center justify-center gap-2 text-sm"><input type="checkbox" checked={naoRepetir} onChange={e=>setNaoRepetir(e.target.checked)} className="size-4"/>Não repetir este aviso</label>
   <button ref={continuar} type="button" onClick={fechar} className="min-h-11 rounded-lg bg-primary px-5 py-2 font-bold text-primary-foreground">Continuar</button>
  </div>
 </dialog>,document.body)
}
