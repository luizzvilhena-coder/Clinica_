'use client'

import {useEffect, useId, useRef, useState, type ReactNode} from 'react'
import {centralizarCartaoNaFaixaP6} from './teclado-leito'
import './faixa-cartoes-p6.css'

type Kind = 'hda' | 'exames' | 'suportes' | 'vitais' | 'plano' | 'especialistas' | 'culturas' | 'imagens' | 'infusoes' | 'dispositivos'
type Drag = {id:number; x:number; inicio:number; escala:number; ativo:boolean}

export function FaixaCartoesP6({tipo,rotulo,children,classeGrade=""}:{tipo:Kind;rotulo:string;children:ReactNode;classeGrade?:string}){
 const faixa=useRef<HTMLDivElement>(null)
 const itens=useRef<HTMLDivElement>(null)
 const gesto=useRef<Drag|null>(null)
 const suprimirClique=useRef(false)
 const assinaturaPadrao=useRef('')
 const id=useId()
 const [bordas,setBordas]=useState({esquerda:false,direita:false})
 const atualizarPadrao=()=>{
  const el=faixa.current
  if(!el)return
  // Medir a referência sem compactação evita aplicar a redução novamente
  // a cada ResizeObserver. A cópia só participa desta leitura de layout.
  if(tipo==='suportes'){
   const titulos=Array.from(itens.current?.querySelectorAll<HTMLElement>(':scope > [data-p6-espelho-cartao] > summary')||[])
   if(!titulos.length||!el.clientWidth)return
   const fonte=getComputedStyle(titulos[0])
   const assinatura=[getComputedStyle(el.parentElement!).width,fonte.fontSize,fonte.fontFamily,getComputedStyle(el).getPropertyValue('--p6-fator-fonte'),...titulos.map(t=>(t.querySelector('strong,.p6-topic-label')||t).textContent)].join('|')
   if(assinaturaPadrao.current===assinatura)return
   const referencia=el.parentElement?.cloneNode(true) as HTMLElement|undefined
   if(referencia&&el.clientWidth){
    referencia.removeAttribute('data-p6-faixa-padrao')
    referencia.querySelectorAll<HTMLElement>('[data-p6-espelho-cartao]').forEach(no=>{for(const p of ['width','min-width','max-width'])no.style.removeProperty(p)})
    referencia.querySelectorAll<HTMLElement>('[data-p6-espelho-cartao] > summary [style]').forEach(no=>no.style.removeProperty('font-size'))
    referencia.style.cssText='position:fixed!important;visibility:hidden!important;pointer-events:none!important;inset:0 auto auto 0!important;width:'+getComputedStyle(el.parentElement!).width+'!important;'
    referencia.querySelectorAll('[id]').forEach(no=>no.removeAttribute('id'))
    el.parentElement!.after(referencia)
    try{
     const cartao=referencia.querySelector<HTMLElement>('[data-p6-espelho-cartao]')
     const titulo=cartao?.querySelector<HTMLElement>(':scope > summary')
     if(cartao&&titulo&&cartao.offsetWidth&&cartao.offsetHeight){
      assinaturaPadrao.current=assinatura
      const estilo=getComputedStyle(titulo),borda=getComputedStyle(cartao)
      const padrao={largura:borda.width,altura:borda.height,cabecalho:estilo.height,topo:estilo.paddingTop,direita:estilo.paddingRight,fundo:estilo.paddingBottom,esquerda:estilo.paddingLeft,fonte:estilo.fontSize,raio:borda.borderRadius}
      for(const [nome,valor] of Object.entries(padrao)){
       const chave='--p6-faixa-padrao-'+nome
       if(document.documentElement.style.getPropertyValue(chave)!==valor)document.documentElement.style.setProperty(chave,valor)
      }
     }
    }finally{referencia.remove()}
   }
  }
 }
 const atualizar=()=>{
  const el=faixa.current
  if(!el)return
  const esquerda=el.scrollLeft>1
  const direita=el.scrollWidth-el.clientWidth-el.scrollLeft>1
  setBordas(atual=>atual.esquerda===esquerda&&atual.direita===direita?atual:{esquerda,direita})
 }
 useEffect(()=>{
  if(!faixa.current||!itens.current)return
  const observer=new ResizeObserver(()=>{atualizarPadrao();atualizar()})
  observer.observe(faixa.current);observer.observe(itens.current)
  atualizarPadrao()
  atualizar()
  return()=>observer.disconnect()
 },[])
 useEffect(()=>{atualizarPadrao();atualizar()},[children])
 const estiloRolagem=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
 const mover=(direcao:1|-1)=>{
  const el=faixa.current
  if(!el)return
  const primeiro=itens.current?.firstElementChild as HTMLElement|null
  const passo=Math.max(primeiro?.offsetWidth||0,el.clientWidth*.7)
  el.scrollBy({left:direcao*passo,behavior:estiloRolagem()})
 }
 return <div className="p6-faixa-cartoes" data-tipo-faixa={tipo} data-p6-faixa-padrao={['hda','exames','suportes','vitais','plano','imagens'].includes(tipo)||undefined} data-p6-no-swipe>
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
   onClick={evento=>{
    const alvo=evento.target as Element
    if(alvo.closest('.p6-acao-excluir'))return
    const cartao=alvo.closest<HTMLElement>('.p6-faixa-itens > *')
    if(!cartao||cartao.parentElement!==itens.current)return
    const leito=cartao.closest('article[id^="leito-"]')
    leito?.querySelector('[data-p6-faixa-ultimo]')?.removeAttribute('data-p6-faixa-ultimo')
    cartao.dataset.p6FaixaUltimo='true'
    centralizarCartaoNaFaixaP6(cartao)
   }}
  ><div className={"p6-faixa-itens "+classeGrade} ref={itens}>{children}</div></div>
  {bordas.esquerda&&<button type="button" className="p6-faixa-seta p6-faixa-seta-esquerda" aria-label={rotulo+' anteriores'} aria-controls={id} onClick={()=>mover(-1)} data-p6-readonly-nav data-p6-ui-keep>‹</button>}
  {bordas.direita&&<button type="button" className="p6-faixa-seta p6-faixa-seta-direita" aria-label={rotulo+' seguintes'} aria-controls={id} onClick={()=>mover(1)} data-p6-readonly-nav data-p6-ui-keep>›</button>}
 </div>
}

const ATRIBUTOS_VISUAIS=['data-p6-subcard-depth','data-p6-subcard-tone','data-p6-card-unificado','data-mobile-grupo','data-faixa-topico'] as const
type Cartao = {alvo:HTMLElement; id:string; html:string; aberto:boolean; classe:string; visual:Record<string,string>; classeTitulo:string}

function CabecalhoNaFaixa({cartao}:{cartao:Cartao}){
 const ref=useRef<HTMLElement>(null)
 useEffect(()=>{
  const destino=ref.current
  if(!destino||!cartao.alvo.isConnected)return
  // Copia só o desenho do cabeçalho: ícones, rótulos, valores e avisos.
  // A abertura e toda a edição continuam no cartão original, abaixo da fila.
  const copia=cartao.alvo.cloneNode(true) as HTMLElement
  for(const el of copia.querySelectorAll('[id],[tabindex],[autofocus]')){
   el.removeAttribute('id');el.removeAttribute('tabindex');el.removeAttribute('autofocus')
  }
  if(destino.closest('[data-p6-faixa-padrao="true"]')){
   const seletor='.p6-topic-label,.p6-vital-title,.p6-vital-value,strong'
   let originais=Array.from(cartao.alvo.querySelectorAll<HTMLElement>(seletor))
   let rotulos=Array.from(copia.querySelectorAll<HTMLElement>(seletor))
   if(!originais.length){
    originais=Array.from(cartao.alvo.querySelectorAll<HTMLElement>(':scope > span:not([aria-hidden])'))
    rotulos=Array.from(copia.querySelectorAll<HTMLElement>(':scope > span:not([aria-hidden])'))
   }
   originais.forEach((original,i)=>{
    const fonte=parseFloat(getComputedStyle(original).fontSize)
    if(rotulos[i]&&fonte>0)rotulos[i].style.setProperty('font-size',fonte*.9+'px','important')
   })
   const largura='calc(var(--p6-faixa-padrao-largura,21.25rem) * var(--p6-faixa-fator-largura,.8))'
   for(const propriedade of ['width','min-width','max-width'])destino.parentElement?.style.setProperty(propriedade,largura,'important')
  }
  destino.replaceChildren(...Array.from(copia.childNodes))
 },[cartao.alvo,cartao.html])
 return <details data-p6-espelho-cartao className={cartao.classe} {...cartao.visual}>
  <summary ref={ref} className={cartao.classeTitulo+' p6-faixa-cartao'} aria-expanded={cartao.aberto}
   aria-controls={cartao.alvo.parentElement?.id||undefined} data-p6-readonly-nav
   onClick={e=>{e.preventDefault();e.currentTarget.focus({preventScroll:true});if(cartao.alvo.isConnected)cartao.alvo.click()}}/>
 </details>
}

export function SeletorCartoesP6({tipo,rotulo}:{tipo:Exclude<Kind,'especialistas'|'culturas'|'infusoes'|'dispositivos'>;rotulo:string}){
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
   const novos=Array.from(pai.querySelectorAll<HTMLElement>(':scope > details > summary')).map((summary,i)=>{
    const detail=summary.parentElement as HTMLDetailsElement
    const visual=Object.fromEntries(ATRIBUTOS_VISUAIS.flatMap(n=>{const v=detail.getAttribute(n);return v===null?[]:[[n,v]]}))
    return {alvo:summary,id:detail.id||id+'-'+i,html:summary.innerHTML,aberto:detail.open,classe:detail.className,visual,classeTitulo:summary.className}
   })
   setCartoes(antes=>antes.length===novos.length&&novos.every(({alvo,...attrs},i)=>antes[i].alvo===alvo&&JSON.stringify({...antes[i],alvo:undefined})===JSON.stringify(attrs))?antes:novos)
  }
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(sincronizar)}
  const observer=new MutationObserver(mudancas=>{
   if(mudancas.some(({target})=>target===pai||target instanceof HTMLDetailsElement&&target.parentElement===pai||((target instanceof Element?target:target.parentElement)?.closest('summary')?.parentElement?.parentElement===pai)))agendar()
  })
  const medida=new ResizeObserver(agendar)
  medida.observe(pai)
  observer.observe(pai,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['open','class',...ATRIBUTOS_VISUAIS]})
  agendar()
  return()=>{observer.disconnect();medida.disconnect();cancelAnimationFrame(frame)}
 },[id])
 const classes={hda:'p6-hda-admissoes p6-grupo-subtopicos',exames:'p6-grupo-subtopicos',imagens:'p6-faixa-laudos',plano:'p6-grupo-subtopicos',suportes:'p6-grupo-subtopicos',vitais:'p6-grade-sinais p6-vitals-form'}[tipo]
 return <div ref={raiz} className="p6-seletor-cartoes" data-faixa-pronta={cartoes.length>0||undefined}>
  {cartoes.length>0&&<FaixaCartoesP6 tipo={tipo} rotulo={rotulo} classeGrade={classes}>
   {cartoes.map(cartao=><CabecalhoNaFaixa key={cartao.id} cartao={cartao}/>)}
  </FaixaCartoesP6>}
 </div>
}
