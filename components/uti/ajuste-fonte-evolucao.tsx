'use client'
import {useEffect,useRef,useState} from 'react'
import {ControleZoom} from './controle-zoom'
import {limitarZoom,fonteEvolucaoPadraoPorDispositivo} from '@/lib/zoom-sessao'

type Props={chave:string;chaveLegada?:string;seletor:string;global?:boolean;rotulo?:string;compacto?:boolean}

export function AjusteFonteEvolucao({chave,chaveLegada,seletor,global=false,rotulo='Fonte da evolução',compacto=false}:Props){
 const [percentual,setPercentual]=useState(70),[padrao,setPadrao]=useState(70)
 const armazenamento=useRef('p6-fonte-evolucao-'+chave)
 const container=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const inicial=fonteEvolucaoPadraoPorDispositivo(window.innerWidth,navigator.userAgent,navigator.platform,navigator.maxTouchPoints,window.matchMedia('(pointer: coarse)').matches)
  setPadrao(inicial)
  armazenamento.current='p6-fonte-evolucao-v3-'+chave
  try{
   const salvoAtual=localStorage.getItem(armazenamento.current)
   const salvo=salvoAtual??(chaveLegada?localStorage.getItem('p6-fonte-evolucao-v3-'+chaveLegada):null)
   const valor=Number(salvo)
   const valido=salvo!==null&&Number.isInteger(valor)&&valor>=1
   setPercentual(valido?limitarZoom(valor):inicial)
   if(salvoAtual===null&&valido)localStorage.setItem(armazenamento.current,String(limitarZoom(valor)))
  }catch{setPercentual(inicial)}
 },[chave,chaveLegada])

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
