'use client'
import {useEffect} from 'react'
import {alinharBotoesDireita} from './botoes-direita'
/** One application-wide action placement, including portals and dialogs. */
export function BotoesDireitaGlobais(){
 useEffect(()=>{
  let frame=0,pendente=false,tudo=true
  const raizes=new Set<HTMLElement>()
  const digitando=()=>document.activeElement instanceof HTMLElement&&!!document.activeElement.closest('.p6-evolucao-completa-resumo textarea,[contenteditable="true"]')
  const aplicar=()=>{frame=0;if(digitando()){pendente=true;return}pendente=false;if(tudo){alinharBotoesDireita(document.body);tudo=false}else for(const raiz of raizes)if(raiz.isConnected&&!Array.from(raizes).some(p=>p!==raiz&&p.contains(raiz)))alinharBotoesDireita(raiz);raizes.clear()}
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(aplicar)}
  const marcar=(el:Element)=>{let raiz=el instanceof HTMLElement?el:el.parentElement;for(let i=0;raiz?.parentElement&&raiz.parentElement!==document.body&&i<3;i++)raiz=raiz.parentElement;if(raiz)raizes.add(raiz)}
  const observer=new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes'){if(m.target instanceof Element&&(m.target.closest('button')||m.target.querySelector('button')))marcar(m.target)}else for(const n of m.addedNodes)if(n instanceof Element&&(n.matches('button')||n.querySelector('button')))marcar(n)}if(raizes.size)agendar()})
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']})
  const retomar=()=>{if(pendente)agendar()}
  const redimensionar=()=>{tudo=true;agendar()}
  window.addEventListener('resize',redimensionar);document.addEventListener('focusout',retomar);agendar()
  return()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);window.removeEventListener('resize',redimensionar);document.removeEventListener('focusout',retomar)}
 },[])
 return null
}
