'use client'

import {useEffect, useId, useRef, useState, type CSSProperties, type ReactNode} from 'react'
import './faixa-cartoes-p6.css'

type Kind = 'hda' | 'exames' | 'suportes' | 'vitais' | 'plano' | 'especialistas'
type Drag = {id:number; x:number; inicio:number; escala:number; ativo:boolean}

export function FaixaCartoesP6({tipo,rotulo,children}:{tipo:Kind;rotulo:string;children:ReactNode}){
 const faixa=useRef<HTMLDivElement>(null)
 const itens=useRef<HTMLDivElement>(null)
 const gesto=useRef<Drag|null>(null)
 const suprimirClique=useRef(false)
 const id=useId()
 const [bordas,setBordas]=useState({esquerda:false,direita:false})
 const atualizar=()=>{
  const el=faixa.current
  if(!el)return
  const esquerda=el.scrollLeft>1
  const direita=el.scrollWidth-el.clientWidth-el.scrollLeft>1
  setBordas(atual=>atual.esquerda===esquerda&&atual.direita===direita?atual:{esquerda,direita})
 }
 useEffect(()=>{
  if(!faixa.current||!itens.current)return
  const observer=new ResizeObserver(atualizar)
  observer.observe(faixa.current);observer.observe(itens.current)
  atualizar()
  return()=>observer.disconnect()
 },[])
 useEffect(atualizar,[children])
 const estiloRolagem=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
 const mover=(direcao:1|-1)=>{
  const el=faixa.current
  if(!el)return
  const primeiro=itens.current?.firstElementChild as HTMLElement|null
  const passo=Math.max(primeiro?.offsetWidth||0,el.clientWidth*.7)
  el.scrollBy({left:direcao*passo,behavior:estiloRolagem()})
 }
 return <div className="p6-faixa-cartoes" data-tipo-faixa={tipo} data-p6-no-swipe>
  <div ref={faixa} id={id} className="p6-faixa-rolagem" role="group" aria-label={rotulo} onScroll={atualizar}
   onPointerDown={evento=>{
    suprimirClique.current=false
    const el=evento.currentTarget
    gesto.current=null
    if(evento.pointerType!=='mouse'||evento.button!==0||el.scrollWidth-el.clientWidth<=1)return
    gesto.current={id:evento.pointerId,x:evento.clientX,inicio:el.scrollLeft,escala:el.getBoundingClientRect().width/(el.offsetWidth||1),ativo:false}
   }}
   onPointerMove={evento=>{
    const estado=gesto.current
    if(!estado||estado.id!==evento.pointerId||!(evento.buttons&1))return
    const delta=evento.clientX-estado.x
    if(!estado.ativo&&Math.abs(delta)<6)return
    if(!estado.ativo){estado.ativo=true;evento.currentTarget.setPointerCapture(evento.pointerId)}
    evento.preventDefault()
    evento.currentTarget.scrollLeft=estado.inicio-delta/(estado.escala||1)
   }}
   onPointerUp={()=>{suprimirClique.current=!!gesto.current?.ativo;gesto.current=null}}
   onPointerCancel={()=>{gesto.current=null;suprimirClique.current=false}}
   onLostPointerCapture={()=>{gesto.current=null}}
   onClickCapture={evento=>{if(suprimirClique.current&&evento.detail!==0){suprimirClique.current=false;evento.preventDefault();evento.stopPropagation()}}}
  ><div className="p6-faixa-itens" ref={itens}>{children}</div></div>
  {bordas.esquerda&&<button type="button" className="p6-faixa-seta p6-faixa-seta-esquerda" aria-label={rotulo+' anteriores'} aria-controls={id} onClick={()=>mover(-1)} data-p6-readonly-nav data-p6-ui-keep>‹</button>}
  {bordas.direita&&<button type="button" className="p6-faixa-seta p6-faixa-seta-direita" aria-label={rotulo+' seguintes'} aria-controls={id} onClick={()=>mover(1)} data-p6-readonly-nav data-p6-ui-keep>›</button>}
 </div>
}

type Cartao = {alvo:HTMLElement; id:string; titulo:string; previa:string; alerta:string; aberto:boolean; cor:string; fonte:string; fontePrevia:string}

function texto(el:Element|null){return el?.textContent?.replace(/\s+/g,' ').trim()||''}

// Keep the native, existing editors and handlers mounted. The horizontal
// buttons are additional entry points to their summaries, not new editors.
export function SeletorCartoesP6({tipo,rotulo}:{tipo:Exclude<Kind,'especialistas'>;rotulo:string}){
 const raiz=useRef<HTMLDivElement>(null)
 const [cartoes,setCartoes]=useState<Cartao[]>([])
 const id=useId()
 useEffect(()=>{
  const pai=raiz.current?.parentElement
  if(!pai)return
  let frame=0
  const sincronizar=()=>{
   frame=0
   if(!pai.getClientRects().length||!pai.clientWidth)return
   const novosResumos=Array.from(pai.querySelectorAll<HTMLElement>(':scope > details > summary'))
   const novos=novosResumos.map((summary,i)=>{
    const detail=summary.parentElement as HTMLDetailsElement
    const titulo=summary.querySelector('.p6-topic-label,.p6-vital-title,strong')||summary
    const previa=summary.querySelector('.p6-vital-value,.p6-suporte-previa,.p6-previa-compacta')
    const alerta=summary.querySelector('.p6-topic-alert-slot')
    const cor=detail.className.match(/\bp6-vital-(azul|lilas|ambar|turquesa|verde)\b/)?.[1]||''
    return {alvo:summary,id:detail.id||id+'-'+i,titulo:texto(titulo),previa:titulo!==summary?texto(previa):'',alerta:titulo!==summary?texto(alerta):'',aberto:detail.open,cor,fonte:getComputedStyle(titulo).fontSize,fontePrevia:previa?getComputedStyle(previa).fontSize:''}
   })
   setCartoes(antes=>antes.length===novos.length&&novos.every((novo,i)=>Object.entries(novo).every(([k,v])=>antes[i][k as keyof Cartao]===v))?antes:novos)
  }
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(sincronizar)}
  const observer=new MutationObserver(mudancas=>{
   if(mudancas.some(({target})=>target===pai||target instanceof HTMLDetailsElement&&target.parentElement===pai||((target instanceof Element?target:target.parentElement)?.closest('summary')?.parentElement?.parentElement===pai)))agendar()
  })
  const medida=new ResizeObserver(agendar)
  medida.observe(pai)
  observer.observe(pai,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['open','data-p6-subcard-tone','data-p6-subcard-depth']})
  window.addEventListener('resize',agendar)
  agendar()
  return()=>{observer.disconnect();medida.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',agendar)}
 },[id])
 return <div ref={raiz} className="p6-seletor-cartoes" data-faixa-pronta={cartoes.length>0||undefined}>
  {cartoes.length>0&&<FaixaCartoesP6 tipo={tipo} rotulo={rotulo}>{cartoes.map(cartao=>
   <button type="button" key={cartao.id} className="p6-faixa-cartao" aria-expanded={cartao.aberto}
    aria-controls={cartao.alvo.parentElement?.id||undefined} data-tom-faixa={cartao.cor||undefined} data-p6-ui-keep data-p6-readonly-nav
    style={{'--p6-faixa-fonte':cartao.fonte,'--p6-faixa-fonte-previa':cartao.fontePrevia||cartao.fonte} as CSSProperties}
    onClick={()=>{if(cartao.alvo.isConnected)cartao.alvo.click()}}>
    <span className="p6-faixa-titulo">{cartao.titulo}{cartao.alerta&&<span className="p6-faixa-alerta"> {cartao.alerta}</span>}</span>
    {cartao.previa&&<span className="p6-faixa-previa">{cartao.previa}</span>}
   </button>)}</FaixaCartoesP6>}
 </div>
}
