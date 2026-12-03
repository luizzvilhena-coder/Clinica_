'use client'
import {useEffect,useRef,useState} from 'react'
import {ControleZoom} from './controle-zoom'
import {limitarZoom,fonteEvolucaoPadraoPorDispositivo} from '@/lib/zoom-sessao'

type Props={chave:string;seletor:string;global?:boolean;rotulo?:string;compacto?:boolean}

export function AjusteFonteEvolucao({chave,seletor,global=false,rotulo='Fonte da evolução',compacto=false}:Props){
 const [percentual,setPercentual]=useState(100),[padrao,setPadrao]=useState(100)
 const armazenamento=useRef('p6-fonte-evolucao-'+chave)
 const container=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const inicial=chave==='normal'?fonteEvolucaoPadraoPorDispositivo(window.innerWidth,navigator.userAgent,navigator.platform,navigator.maxTouchPoints,window.matchMedia('(pointer: coarse)').matches):100
  setPadrao(inicial)
  armazenamento.current=inicial===70?'p6-fonte-evolucao-tablet-v2-'+chave:'p6-fonte-evolucao-'+chave
  try{const salvo=localStorage.getItem(armazenamento.current),valor=Number(salvo);setPercentual(salvo!==null&&Number.isInteger(valor)&&valor>=1?limitarZoom(valor):inicial)}catch{setPercentual(inicial)}
 },[chave])

 useEffect(()=>{
  const aplicar=()=>{
   const raiz=global?document:(container.current?.closest('.p6-evolucao-completa-resumo,.p6-texto-comparativo')||container.current?.parentElement)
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
  try{localStorage.setItem(armazenamento.current,String(proximo))}catch{}
 }
 return <div ref={container} className={'p6-evolucao-ajuste-fonte flex shrink-0 items-center gap-1'+(compacto?' p6-fonte-compacta':'')} role="group" aria-label={rotulo==="Fonte da evolução"?"Tamanho da fonte da evolução":rotulo}>{compacto?<span>Fonte</span>:<span className="p6-fonte-rotulo-tablet">Fonte</span>}<ControleZoom valor={percentual} onChange={ajustar} padrao={padrao} rotulo={rotulo} compacto={compacto}/></div>
}
