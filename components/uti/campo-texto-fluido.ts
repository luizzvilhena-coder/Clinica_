'use client'
import { useEffect, useRef, useState } from 'react'

const pendentes = new Set<() => void>()

export function sincronizarCamposTexto() {
  for (const gravar of [...pendentes]) gravar()
}

if (typeof document !== 'undefined') {
  // Uma ação explícita sempre recebe o texto que já está visível no campo.
  // O blur do campo e os botões de salvar já confirmam o texto.
  // Sincronizar TODOS os campos no pointerdown bloqueava cliques e abertura de cards.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sincronizarCamposTexto()
  })
  window.addEventListener('pagehide', sincronizarCamposTexto)
  window.addEventListener('uti:salvar-tudo', sincronizarCamposTexto, true)
}

export function useCampoTextoFluido(valor: string, alterar: (valor: string) => void, confirmarAoPausar = true) {
  const [texto, setTexto] = useState(valor)
  const callback = useRef(alterar)
  callback.current = alterar
  const pendente = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const gravar = useRef(() => {})
  gravar.current = () => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
    const proximo = pendente.current
    pendente.current = null
    pendentes.delete(confirmar.current)
    if (proximo !== null) callback.current(proximo)
  }
  const confirmar = useRef(() => gravar.current())
  useEffect(() => {
    if (pendente.current === null) setTexto(valor)
  }, [valor])
  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current)
    pendentes.delete(confirmar.current)
  }, [])
  const digitar = (proximo: string) => {
    setTexto(proximo)
    pendente.current = proximo
    pendentes.add(confirmar.current)
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = confirmarAoPausar ? setTimeout(confirmar.current, 700) : null
  }
  return { texto, digitar, confirmar: confirmar.current }
}
