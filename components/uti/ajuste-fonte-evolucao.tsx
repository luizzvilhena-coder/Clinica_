'use client'
import {useEffect,useRef,useState} from 'react'
import {ControleZoom} from './controle-zoom'
import {limitarZoom} from '@/lib/zoom-sessao'

type Props={chave:string;seletor:string;global?:boolean;rotulo?:string}

export function AjusteFonteEvolucao({chave,seletor,global=false,rotulo='Fonte da evolução'}:Props){
 const [percentual,setPercentual]=useState(100)
 const container=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  try{
   const valor=Number(localStorage.getItem('p6-fonte-evolucao-'+chave))
   if(Number.isInteger(valor)&&valor>=1)setPercentual(limitarZoom(valor))
  }catch{}
 },[chave])
 useEffect(()=>{
  const aplicar=()=>{
   const raiz=global?document:(container.current?.closest('.p6-evolucao-completa-resumo')||container.current?.parentElement)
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
  const proximo=limitarZoom(valor)
  setPercentual(proximo)
  try{localStorage.setItem('p6-fonte-evolucao-'+chave,String(proximo))}catch{}
 }
 return <div ref={container} className="p6-evolucao-ajuste-fonte flex shrink-0 items-center gap-1" role="group" aria-label={rotulo==="Fonte da evolução"?"Tamanho da fonte da evolução":rotulo}><span className="p6-fonte-rotulo-tablet">Fonte</span><ControleZoom valor={percentual} onChange={ajustar} padrao={100} rotulo={rotulo}/></div>
}
