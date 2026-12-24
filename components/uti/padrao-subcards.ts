'use client'
import {useControlesLimpaveis} from './selecao-limpavel'
import { useEffect } from 'react'

const INTERFACE_CLINICA='.p6-topics-grid.p6-grupos-mobile,.p6-editor-card-painel,.p6-resumo-popup,.p6-evolucao-mobile,[data-p6-resumo-lateral],.p6-navegacao-lateral,.p6-search-shortcut,.p6-exportar-excel-modal,[role="dialog"]:not([data-p6-foto-sinais-vitais-aberta])'
const CAMPO_EDITAVEL='textarea,input:not([type]),input:is([type="text"],[type="number"],[type="search"],[type="tel"],[type="email"],[type="url"],[type="password"]),[contenteditable="true"],[contenteditable="plaintext-only"],[contenteditable=""]'
const PAUSA_DIGITACAO_MS=220

/** Derive each level from its parent; wrappers do not reset sibling alternation. */
export function aplicarPadraoSubcards(root: ParentNode) {
 const indices=new Map<Element,number>()
 const colunasPorGrade=new Map<Element,number>()
 for(const card of root.querySelectorAll<HTMLElement>('details,button.p6-subtopico-prontuario')) {
  if(card.closest('[data-p6-espelho-cartao]')||card.parentElement?.matches('.p6-topics-grid'))continue
  const pai=card.parentElement?.closest<HTMLElement>('[data-p6-subcard-tone],[data-tom-card]')
  const grupo=card.classList.contains('p6-vital-card')?card.parentElement:pai||card.parentElement
  if(!grupo)continue
  const i=indices.get(grupo)||0
  indices.set(grupo,i+1)
  const base=pai?.dataset.p6SubcardTone||pai?.dataset.tomCard||'azul'
  const profundidade=String(Number(pai?.dataset.p6SubcardDepth||0)+1)
  const porLinha=card.classList.contains('p6-vital-card')
  let colunas=1
  if(porLinha&&card.parentElement){
   const grade=card.parentElement
   const anterior=colunasPorGrade.get(grade)
   if(anterior!==undefined)colunas=anterior
   else{
    const definicao=getComputedStyle(grade).gridTemplateColumns
    colunas=Number(definicao.match(/^repeat\((\d+)/)?.[1])||definicao.split(/\s+(?![^(]*\))/).filter(Boolean).length||1
    colunasPorGrade.set(grade,colunas)
   }
  }
  const ordem=porLinha?Math.floor(i/Math.max(1,colunas)):i
  const tom=ordem%2===0?(base==='azul'?'branco':'azul'):base
  if(card.dataset.p6SubcardDepth!==profundidade)card.dataset.p6SubcardDepth=profundidade
  if(card.dataset.p6SubcardTone!==tom)card.dataset.p6SubcardTone=tom
 }
}

/** Identify framed content inside the supplied clinical root; action buttons and icons are not cards. */
export function aplicarQuadrosUniformes(root: ParentNode) {
 for(const el of root.querySelectorAll<HTMLElement>('details,section,article,fieldset,div,label,button.p6-subtopico-prontuario,button.p6-grupo-cabecalho')) {
  if(el.closest('[data-p6-espelho-cartao]'))continue
  const classes=Array.from(el.classList)
  const borda=classes.some(c=>/^border(?:-[248])?$/.test(c))
  const arredondado=classes.some(c=>c==='rounded'||c.startsWith('rounded-'))
  const fundo=classes.some(c=>c.startsWith('bg-')||c.startsWith('p6-pastel-'))
  const cabecalho=el.matches('details,button.p6-subtopico-prontuario,button.p6-grupo-cabecalho')
  if(el.dataset.p6Frame==='none')delete el.dataset.p6CardUnificado
  else if(cabecalho||arredondado&&(borda||fundo)){
   if(el.dataset.p6CardUnificado!=='true')el.dataset.p6CardUnificado='true'
  }
  else if(el.dataset.p6CardUnificado)delete el.dataset.p6CardUnificado
 }
}

/** One content-only presentation contract. Navigation and disclosure triggers
 * retain their own geometry; text actions share a size and a semantic variant. */
export function aplicarInterfaceClinica(root: HTMLElement) {
 // Ações e opções tipadas no JSX já têm estilo próprio, inclusive antes da
 // hidratação. A heurística abaixo atende apenas aos controles legados.
 const legado = 'button:not([data-p6-acao],[role="option"])'
 for(const b of root.querySelectorAll<HTMLButtonElement>(legado)){
  const texto=(b.textContent||'').trim(),rotulo=b.getAttribute('aria-label')||''
  if(b.closest('nav,[role="radiogroup"],[role="tablist"]')||b.matches('[aria-pressed]'))continue
  const icone=/^[×✕xX]$/.test(texto)
  if(icone||/^(?:editar|excluir|remover|salvar|fechar|cancelar|confirmar)\b/i.test(texto)||/^(?:editar|excluir|remover|salvar|fechar)/i.test(rotulo)){
   if(b.dataset.p6TouchAction!=='true')b.dataset.p6TouchAction='true'
   if(b.dataset.p6TouchIcon!==String(icone))b.dataset.p6TouchIcon=String(icone)
   if(/^salvar\b/i.test(texto)&&b.dataset.p6TouchSave!=='true')b.dataset.p6TouchSave='true'
  }
 }

 // The split summary has its own zoom-aware metrics. Only its evolution
 // text receives the requested desktop increase; never resize its controls.
 if(!root.closest('[data-p6-editor-embutido="true"]')&&(root.closest('.p6-resumo-popup,.p6-editor-card-resumo,.p6-editor-card-painel,.p6-evolucao-mobile,.p6-exportar-excel-modal')||root.querySelector(':scope > .p6-resumo-popup'))){
  if(root.classList.contains('p6-clinical-ui'))root.classList.remove('p6-clinical-ui')
  for(const button of root.querySelectorAll<HTMLElement>('[data-p6-ui-action]')){delete button.dataset.p6UiAction;delete button.dataset.p6UiIcon}
  return
 }
 if(!root.classList.contains('p6-clinical-ui'))root.classList.add('p6-clinical-ui')
 for(const button of root.querySelectorAll<HTMLButtonElement>(legado)){
  if(button.matches('.p6-nav-card,.p6-grupo-cabecalho,.p6-subtopico-prontuario,.p6-dva-drug-button,.p6-sedo-drug-button,[data-p6-ui-keep]')||button.closest('nav,[role="radiogroup"],[role="tablist"]')||button.getAttribute('role')==='radio'||button.hasAttribute('aria-pressed')){
   delete button.dataset.p6UiAction
   delete button.dataset.p6UiIcon
   continue
  }
  const texto=(button.textContent||'').trim()
  const icone=!texto||/^[×✕xX+−–↶↷←→▴▾⌄]$/.test(texto)
  const perigo=/text-destructive|text-red-|bg-red-|border-destructive/.test(button.className)
  const primaria=/\bbg-primary(?!\/)|bg-\[#056579\]|\bbg-teal-/.test(button.className)||button.classList.contains('p6-save-prescricao')
  const variante=perigo?'danger':icone?'icon':primaria?'primary':'secondary'
  if(button.dataset.p6UiIcon!==String(icone))button.dataset.p6UiIcon=String(icone)
  if(button.dataset.p6UiAction!==variante)button.dataset.p6UiAction=variante
 }
}

// Não observar as próprias alterações de classe feitas pela padronização.
export function usePadraoSubcards(){
 useControlesLimpaveis()
 useEffect(()=>{
  let frame=0
  let aplicando=false
  let pausa:ReturnType<typeof setTimeout>|undefined
  let pendente=false
  const seletor=INTERFACE_CLINICA
  const encoberto=(root:Element)=>!!root.closest('[data-p6-painel-encoberto="true"],[hidden]')
  const config:MutationObserverInit={childList:true,subtree:true,attributes:true,attributeFilter:['data-tom-card','open','class','aria-pressed','data-expandido','hidden']}
  const aplicar=()=>{
   frame=0
   if(aplicando)return
   aplicando=true
   pendente=false
   // Até uma alteração de classList sem diferença pode notificar o observer.
   // Desconectar durante as próprias escritas elimina a realimentação.
   observer.disconnect()
   try{
    document.querySelectorAll('.p6-topics-grid.p6-grupos-mobile,.p6-editor-card-painel').forEach(root=>{if(!encoberto(root)){aplicarPadraoSubcards(root);aplicarQuadrosUniformes(root)}})
    document.querySelectorAll<HTMLElement>(seletor).forEach(root=>{if(!encoberto(root))aplicarInterfaceClinica(root)})
   }finally{
    aplicando=false
    observer.observe(document.body,config)
   }
  }
  const agendar=()=>{
   pendente=true
   if(pausa===undefined&&!frame)frame=requestAnimationFrame(aplicar)
  }
  const observer=new MutationObserver(mudancas=>{
   if(mudancas.some(m=>m.target instanceof Element&&!encoberto(m.target)&&(m.target.closest(seletor)||Array.from(m.addedNodes).some(n=>n instanceof Element&&(n.matches(seletor)||n.querySelector(seletor))))))agendar()
  })
  const retomar=()=>{
   clearTimeout(pausa)
   pausa=undefined
   if(pendente)agendar()
  }
  const digitou=(event:Event)=>{
   if(!(event.target instanceof Element)||!event.target.closest(CAMPO_EDITAVEL))return
   if(frame){cancelAnimationFrame(frame);frame=0}
   clearTimeout(pausa)
   pausa=setTimeout(retomar,PAUSA_DIGITACAO_MS)
  }
  window.addEventListener('resize',agendar)
  window.addEventListener('uti:retomar-painel',agendar)
  document.addEventListener('input',digitou,true)
  document.addEventListener('focusout',retomar)
  aplicar()
  return()=>{
   window.removeEventListener('resize',agendar)
   window.removeEventListener('uti:retomar-painel',agendar)
   document.removeEventListener('input',digitou,true)
   document.removeEventListener('focusout',retomar)
   observer.disconnect()
   clearTimeout(pausa)
   if(frame)cancelAnimationFrame(frame)
  }
 },[])
}
