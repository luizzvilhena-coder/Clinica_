'use client'
import {useLayoutEffect,useRef,useState} from 'react'
type Area='resumo'|'bundle'
const MIN=34,MAX=72,PADRAO=60
const limitar=(v:number)=>Math.min(MAX,Math.max(MIN,v))
export function DivisorLarguraResumosP6({area}:{area:Area}){
 const el=useRef<HTMLDivElement>(null),atual=useRef(PADRAO)
 const gesto=useRef<{id:number;x:number;inicio:number;largura:number}|null>(null)
 const [percentual,setPercentual]=useState(PADRAO)
 const chave='p6-largura-painel:'+area
 const aplicar=(v:number)=>{
  const valor=limitar(v),pai=el.current?.parentElement
  atual.current=valor
  pai?.style.setProperty('--p6-resumo-fracao',valor+'fr')
  pai?.style.setProperty('--p6-evolucao-fracao',(100-valor)+'fr')
  setPercentual(Math.round(valor))
 }
 const guardar=()=>{try{sessionStorage.setItem(chave,String(atual.current))}catch{}}
 useLayoutEffect(()=>{
  const pai=el.current?.parentElement
  let v=PADRAO
  try {const salvo=sessionStorage.getItem(chave);if(salvo!==null&&Number.isFinite(Number(salvo)))v=Number(salvo)}catch{}
  aplicar(v)
  return()=>{gesto.current=null;pai?.style.removeProperty('--p6-resumo-fracao');pai?.style.removeProperty('--p6-evolucao-fracao')}
 },[chave])
 const terminar=(id:number)=>{if(gesto.current?.id!==id)return;gesto.current=null;guardar()}
 return <div ref={el} role="separator" aria-orientation="vertical" aria-label={'Ajustar largura do '+(area==='bundle'?'Bundle':'Resumo dos leitos')} aria-valuemin={MIN} aria-valuemax={MAX} aria-valuenow={percentual} aria-valuetext={percentual+'%'} tabIndex={0} className="p6-divisor-largura-resumos" data-p6-no-swipe data-p6-rolagem-horizontal
  onPointerDown={e=>{
   if(e.button!==0||!e.isPrimary||gesto.current)return
   const largura=e.currentTarget.parentElement?.getBoundingClientRect().width||0
   if(largura<=0)return
   e.preventDefault();e.stopPropagation()
   e.currentTarget.setPointerCapture(e.pointerId)
   gesto.current={id:e.pointerId,x:e.clientX,inicio:atual.current,largura}
  }}
  onPointerMove={e=>{const g=gesto.current;if(g?.id===e.pointerId)aplicar(g.inicio+(e.clientX-g.x)*100/g.largura)}}
  onPointerUp={e=>terminar(e.pointerId)} onPointerCancel={e=>terminar(e.pointerId)} onLostPointerCapture={e=>terminar(e.pointerId)}
  onKeyDown={e=>{
   const destinos:Record<string,number>={ArrowLeft:atual.current-2,ArrowRight:atual.current+2,Home:MIN,End:MAX}
   if(!Object.prototype.hasOwnProperty.call(destinos,e.key))return
   e.preventDefault();e.stopPropagation();aplicar(destinos[e.key]);guardar()
  }}
 />
}
