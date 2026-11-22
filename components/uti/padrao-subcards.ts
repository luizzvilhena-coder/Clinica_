'use client'
import { useEffect } from 'react'

/** Derive each level from its parent; wrappers do not reset sibling alternation. */
export function aplicarPadraoSubcards(root: ParentNode) {
 const indices=new Map<Element,number>()
 for(const card of root.querySelectorAll<HTMLElement>('details,button.p6-subtopico-prontuario')) {
  if(card.parentElement?.matches('.p6-topics-grid'))continue
  const pai=card.parentElement?.closest<HTMLElement>('[data-p6-subcard-tone],[data-tom-card]')
  const grupo=card.classList.contains('p6-vital-card')?card.parentElement:pai||card.parentElement
  if(!grupo)continue
  const i=indices.get(grupo)||0
  indices.set(grupo,i+1)
  const base=pai?.dataset.p6SubcardTone||pai?.dataset.tomCard||'azul'
  card.dataset.p6SubcardDepth=String(Number(pai?.dataset.p6SubcardDepth||0)+1)
  const porLinha=card.classList.contains('p6-vital-card')
  const grade=porLinha&&card.parentElement?getComputedStyle(card.parentElement).gridTemplateColumns:''
  const colunas=Number(grade.match(/^repeat\((\d+)/)?.[1])||grade.split(/\s+(?![^(]*\))/).filter(Boolean).length||1
  const ordem=porLinha?Math.floor(i/Math.max(1,colunas)):i
  card.dataset.p6SubcardTone=ordem%2===0?(base==='azul'?'branco':'azul'):base
 }
}

export function usePadraoSubcards(){
 useEffect(()=>{
  let frame=0
  const aplicar=()=>{
   frame=0
   document.querySelectorAll('.p6-topics-grid.p6-grupos-mobile,.p6-editor-card-painel').forEach(aplicarPadraoSubcards)
  }
  const agendar=()=>{if(!frame)frame=requestAnimationFrame(aplicar)}
  aplicar()
  const seletor='.p6-topics-grid.p6-grupos-mobile,.p6-editor-card-painel'
  const observer=new MutationObserver(mudancas=>{
   if(mudancas.some(m=>m.target instanceof Element&&m.target.closest(seletor)||Array.from(m.addedNodes).some(n=>n instanceof Element&&(n.matches(seletor)||n.querySelector(seletor)))))agendar()
  })
  window.addEventListener('resize',agendar)
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-tom-card','open']})
  return()=>{window.removeEventListener('resize',agendar);observer.disconnect();if(frame)cancelAnimationFrame(frame)}
 },[])
}
