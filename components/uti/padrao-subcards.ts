'use client'
import {useControlesLimpaveis} from './selecao-limpavel'
import { useEffect } from 'react'

const INTERFACE_CLINICA='.p6-topics-grid.p6-grupos-mobile,.p6-editor-card-painel,.p6-resumo-popup,.p6-evolucao-mobile,[data-p6-resumo-lateral],.p6-navegacao-lateral,.p6-search-shortcut,.p6-exportar-excel-modal,[role="dialog"]:not([data-p6-foto-sinais-vitais-aberta])'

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

/** Identify framed content inside the supplied clinical root; action buttons and icons are not cards. */
export function aplicarQuadrosUniformes(root: ParentNode) {
 for(const el of root.querySelectorAll<HTMLElement>('details,section,article,fieldset,div,label,button.p6-subtopico-prontuario,button.p6-grupo-cabecalho')) {
  const classes=Array.from(el.classList)
  const borda=classes.some(c=>/^border(?:-[248])?$/.test(c))
  const arredondado=classes.some(c=>c==='rounded'||c.startsWith('rounded-'))
  const fundo=classes.some(c=>c.startsWith('bg-')||c.startsWith('p6-pastel-'))
  const cabecalho=el.matches('details,button.p6-subtopico-prontuario,button.p6-grupo-cabecalho')
  if(el.dataset.p6Frame==='none')delete el.dataset.p6CardUnificado
  else if(cabecalho||arredondado&&(borda||fundo))el.dataset.p6CardUnificado='true'
  else if(el.dataset.p6CardUnificado)delete el.dataset.p6CardUnificado
 }
}

/** One content-only presentation contract. Navigation and disclosure triggers
 * retain their own geometry; text actions share a size and a semantic variant. */
export function aplicarInterfaceClinica(root: HTMLElement) {
 // Touch geometry also applies to summaries without changing clinical typography.
 for(const b of root.querySelectorAll<HTMLButtonElement>('button')){
  const texto=(b.textContent||'').trim(),rotulo=b.getAttribute('aria-label')||''
  if(b.closest('nav,[role="radiogroup"],[role="tablist"]')||b.matches('[aria-pressed]'))continue
  const icone=/^[×✕xX]$/.test(texto)
  if(icone||/^(?:editar|excluir|remover|salvar|fechar|cancelar|confirmar)\b/i.test(texto)||/^(?:editar|excluir|remover|salvar|fechar)/i.test(rotulo)){
   b.dataset.p6TouchAction='true';b.dataset.p6TouchIcon=icone?'true':'false'
   if(/^salvar\b/i.test(texto))b.dataset.p6TouchSave='true'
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
 for(const button of root.querySelectorAll<HTMLButtonElement>('button')){
  if(button.matches('.p6-nav-card,.p6-grupo-cabecalho,.p6-subtopico-prontuario,.p6-dva-drug-button,.p6-sedo-drug-button,[data-p6-ui-keep]')||button.closest('nav,[role="radiogroup"],[role="tablist"]')||button.getAttribute('role')==='radio'||button.hasAttribute('aria-pressed')){
   delete button.dataset.p6UiAction
   delete button.dataset.p6UiIcon
   continue
  }
  const texto=(button.textContent||'').trim()
  const icone=!texto||/^[×✕xX+−–↶↷←→▴▾⌄]$/.test(texto)
  const perigo=/text-destructive|text-red-|bg-red-|border-destructive/.test(button.className)
  const primaria=/\bbg-primary(?!\/)|bg-\[#056579\]|\bbg-teal-/.test(button.className)||button.classList.contains('p6-save-prescricao')
  button.dataset.p6UiIcon=icone?'true':'false'
  button.dataset.p6UiAction=perigo?'danger':icone?'icon':primaria?'primary':'secondary'
 }
}

// Não observar as próprias alterações de classe feitas pela padronização.
export function usePadraoSubcards(){
 useControlesLimpaveis()
 useEffect(()=>{
  let frame=0
  let aplicando=false
  let pendente=false
  const seletor=INTERFACE_CLINICA
  const campoDigitacaoFluida=()=>document.activeElement?.matches('textarea[data-p6-digitacao-evolucao="true"],input[data-p6-digitacao-prescricao="true"],textarea[data-p6-digitacao-prescricao="true"]')===true
  const encoberto=(root:Element)=>!!root.closest('[data-p6-painel-encoberto="true"]')
  const config:MutationObserverInit={childList:true,subtree:true,attributes:true,attributeFilter:['data-tom-card','open','class','aria-pressed','data-expandido']}
  const aplicar=()=>{
   frame=0
   if(campoDigitacaoFluida()){pendente=true;return}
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
   if(campoDigitacaoFluida()){pendente=true;return}
   if(!frame)frame=requestAnimationFrame(aplicar)
  }
  const observer=new MutationObserver(mudancas=>{
   if(campoDigitacaoFluida()){pendente=true;return}
   if(mudancas.some(m=>m.target instanceof Element&&!encoberto(m.target)&&(m.target.closest(seletor)||Array.from(m.addedNodes).some(n=>n instanceof Element&&(n.matches(seletor)||n.querySelector(seletor))))))agendar()
  })
  const foco=()=>{
   if(campoDigitacaoFluida()){
    if(frame){cancelAnimationFrame(frame);frame=0;pendente=true}
   }else if(pendente)agendar()
  }
  const sair=()=>{if(pendente&&!frame)frame=requestAnimationFrame(aplicar)}
  window.addEventListener('resize',agendar)
  window.addEventListener('uti:retomar-painel',agendar)
  document.addEventListener('focusin',foco)
  document.addEventListener('focusout',sair)
  aplicar()
  return()=>{
   window.removeEventListener('resize',agendar)
   window.removeEventListener('uti:retomar-painel',agendar)
   document.removeEventListener('focusin',foco)
   document.removeEventListener('focusout',sair)
   observer.disconnect()
   if(frame)cancelAnimationFrame(frame)
  }
 },[])
}
