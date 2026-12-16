'use client'
import {useEffect} from 'react'
import {textoEmMaiusculas,copiarSelecaoMaiusculaP6} from '@/lib/texto-maiusculo'

export function TextoMaiusculoAutomaticoP6() {
  useEffect(()=>{
    const emComposicao=new WeakSet<Element>()
    const campo=(alvo:EventTarget|null)=>{
      if(!(alvo instanceof HTMLInputElement||alvo instanceof HTMLTextAreaElement))return null
      if(alvo.disabled||alvo.readOnly||alvo.hasAttribute('data-p6-digitacao-evolucao')||alvo.closest('[data-preservar-minusculas]'))return null
      if(alvo instanceof HTMLInputElement&&!['text','search','tel',''].includes(alvo.type))return null
      if(['email','url'].includes(alvo.inputMode))return null
      return alvo
    }
    const transformar=(alvo:HTMLInputElement|HTMLTextAreaElement,notificar=false)=>{
      const antigo=alvo.value
      const scrollTop=alvo.scrollTop,scrollLeft=alvo.scrollLeft
      const direcao=alvo.selectionDirection||'none'
      const novo=textoEmMaiusculas(antigo,alvo.selectionStart??antigo.length,alvo.selectionEnd??antigo.length)
      if(novo.valor===antigo)return
      const prototype=alvo instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(prototype,'value')?.set?.call(alvo,novo.valor)
      alvo.setSelectionRange(novo.inicio,novo.fim,direcao)
      alvo.scrollTop=scrollTop
      alvo.scrollLeft=scrollLeft
      if(notificar)alvo.dispatchEvent(new Event('input',{bubbles:true}))
    }
    const aoDigitar=(event:Event)=>{
      const alvo=campo(event.target),entrada=event as InputEvent
      if(!alvo||entrada.isComposing||emComposicao.has(alvo)||entrada.inputType?.startsWith('delete'))return
      const antes=alvo.value.slice(0,alvo.selectionStart??alvo.value.length)
      if(/\s/.test(entrada.data||'')||/insertLineBreak|insertParagraph/.test(entrada.inputType)||/\s$/.test(antes))transformar(alvo)
    }
    const aoEnter=(event:KeyboardEvent)=>{
      if(event.defaultPrevented||event.isComposing||event.key!=='Enter')return
      const alvo=campo(event.target)
      if(alvo&&!emComposicao.has(alvo))transformar(alvo,true)
    }
    const iniciar=(event:CompositionEvent)=>{if(event.target instanceof Element)emComposicao.add(event.target)}
    const terminar=(event:CompositionEvent)=>{
      if(event.target instanceof Element)emComposicao.delete(event.target)
      const alvo=campo(event.target)
      if(alvo&&/\s$/.test(alvo.value.slice(0,alvo.selectionStart??alvo.value.length)))transformar(alvo,true)
    }
    document.addEventListener('copy',copiarSelecaoMaiusculaP6)
    document.addEventListener('input',aoDigitar,true)
    document.addEventListener('keydown',aoEnter)
    document.addEventListener('compositionstart',iniciar)
    document.addEventListener('compositionend',terminar)
    return()=>{
      document.removeEventListener('copy',copiarSelecaoMaiusculaP6)
      document.removeEventListener('input',aoDigitar,true)
      document.removeEventListener('keydown',aoEnter)
      document.removeEventListener('compositionstart',iniciar)
      document.removeEventListener('compositionend',terminar)
    }
  },[])
  return null
}

