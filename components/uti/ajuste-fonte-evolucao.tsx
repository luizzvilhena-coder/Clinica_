'use client'
import {useEffect,useRef,useState} from 'react'

type Props={chave:string;seletor:string;global?:boolean}

export function AjusteFonteEvolucao({chave,seletor,global=false}:Props){
 const [percentual,setPercentual]=useState(100)
 const container=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  try{
   const valor=Number(localStorage.getItem('p6-fonte-evolucao-'+chave))
   if(Number.isInteger(valor)&&valor>=50&&valor<=200)setPercentual(valor)
  }catch{}
 },[chave])
 useEffect(()=>{
  const aplicar=()=>{
   const raiz=global?document:container.current?.parentElement
   if(!raiz)return
   raiz.querySelectorAll<HTMLElement>(seletor).forEach(campo=>{
    campo.style.removeProperty('font-size')
    const base=parseFloat(getComputedStyle(campo).fontSize)
    if(Number.isFinite(base))campo.style.setProperty('font-size',`${base*percentual/100}px`,'important')
   })
  }
  aplicar()
  window.addEventListener('resize',aplicar)
  return()=>window.removeEventListener('resize',aplicar)
 },[percentual,seletor,global])
 const ajustar=(valor:number)=>{
  const proximo=Math.max(50,Math.min(200,valor))
  setPercentual(proximo)
  try{localStorage.setItem('p6-fonte-evolucao-'+chave,String(proximo))}catch{}
 }
 return <div ref={container} className="flex shrink-0 flex-wrap items-center gap-1" role="group" aria-label="Tamanho da fonte da evolução">
  <span>Fonte</span>
  <button type="button" aria-label="Diminuir fonte em 1%" disabled={percentual<=50} onClick={()=>ajustar(percentual-1)} className="rounded border bg-background px-2 py-1 disabled:opacity-50">A−</button>
  <output aria-live="polite" className="min-w-10 text-center">{percentual}%</output>
  <button type="button" aria-label="Aumentar fonte em 1%" disabled={percentual>=200} onClick={()=>ajustar(percentual+1)} className="rounded border bg-background px-2 py-1 disabled:opacity-50">A+</button>
  <button type="button" onClick={()=>ajustar(100)} className="rounded border bg-background px-2 py-1">Padrão</button>
 </div>
}
