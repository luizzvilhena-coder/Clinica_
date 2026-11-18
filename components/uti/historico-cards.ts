'use client'
import { useEffect, type RefObject } from 'react'

type Card = HTMLElement

export function useHistoricoCards(raiz: RefObject<HTMLElement | null>, aberto: boolean, numero: number) {
  useEffect(() => {
    const root = raiz.current
    if (!root || !aberto) return
    let atual: Card | null = null
    let anterior: Card | null = null
    let retornando = false
    let frame = 0
    const registrar = (card: Card) => {
      if (retornando || atual === card || (atual && card.contains(atual))) return
      anterior = atual
      atual = card
    }
    const observer = new MutationObserver(registros => {
      for (const registro of registros) {
        const card = registro.target
        if (!(card instanceof HTMLElement)) continue
        if (card instanceof HTMLDetailsElement && card.open) registrar(card)
        else if (card.matches('.p6-subtopico-prontuario[aria-pressed="true"]')) registrar(card)
        else if (card.matches('[data-grupo-card][data-expandido="true"]') &&
          !card.querySelector('details[open]')) registrar(card)
      }
    })
    const voltar = (evento: KeyboardEvent) => {
      if (!evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey ||
          evento.key.toLowerCase() !== 'z' || evento.isComposing || retornando ||
          document.querySelector('[role="dialog"]') || !anterior?.isConnected) return
      evento.preventDefault()
      evento.stopImmediatePropagation()
      const destino = anterior
      anterior = atual
      atual = destino
      retornando = true
      root.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(card => {
        if (card !== destino && !card.contains(destino)) card.open = false
      })
      const grupo = destino.closest<HTMLElement>('[data-grupo-card]')
      const botaoGrupo = grupo?.querySelector<HTMLElement>(':scope > .p6-grupo-cabecalho')
      if (botaoGrupo?.getAttribute('aria-expanded') !== 'true') botaoGrupo?.click()
      for (let pai = destino.parentElement; pai && pai !== root; pai = pai.parentElement) {
        if (pai instanceof HTMLDetailsElement) pai.open = true
      }
      let titulo: HTMLElement | null = destino
      if (destino instanceof HTMLDetailsElement) {
        const irmaos = destino.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]')
        irmaos?.forEach(card => { if(card !== destino && !card.contains(destino))card.open = false })
        destino.open = true
        titulo = destino.querySelector<HTMLElement>(':scope > summary')
      } else if (destino.matches('.p6-subtopico-prontuario') && destino.getAttribute('aria-pressed') !== 'true') {
        destino.click()
      } else if (destino.hasAttribute('data-grupo-card')) titulo = botaoGrupo ?? null
      const topico = destino.closest<HTMLElement>('details[data-topico-leito][id]')
      const id = topico?.id.split('-topico-')[1] ?? grupo?.dataset.grupoCard
      if(id)window.dispatchEvent(new CustomEvent('uti:topico-navegado', { detail: { numero, id } }))
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          titulo?.focus({ preventScroll: true })
          titulo?.scrollIntoView({block:'nearest',behavior:'instant'})
          retornando = false
        })
      })
    }
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['open', 'aria-pressed', 'data-expandido'] })
    window.addEventListener('keydown', voltar, true)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', voltar, true)
    }
  }, [raiz, aberto, numero])
}
