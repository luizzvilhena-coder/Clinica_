'use client'
import {useEffect} from 'react'
import {copiarSelecaoMaiusculaP6} from '@/lib/texto-maiusculo'

export function TextoMaiusculoAutomaticoP6() {
  useEffect(()=>{
    // O teclado usa o valor e a seleção originais ao compor e corrigir uma palavra.
    // A apresentação em maiúsculas fica no CSS e a cópia continua independente.
    document.addEventListener('copy',copiarSelecaoMaiusculaP6)
    return ()=>document.removeEventListener('copy',copiarSelecaoMaiusculaP6)
  },[])
  return null
}
