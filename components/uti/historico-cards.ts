'use client'
import { useEffect, type RefObject } from 'react'

type Card = { tipo: 'topico' | 'grupo'; chave: string }

export function useHistoricoCards(raiz: RefObject<HTMLElement | null>, aberto: boolean, numero: number) {
  useEffect(() => {
    const root = raiz.current
    if (!root || !aberto) return
    const historico: Card[] = []
    let atual: Card | null = null
    let retornando = false
    let frame = 0
    const registrar = (card: Card) => {
      if (retornando || (atual?.tipo === card.tipo && atual.chave === card.chave)) return
      if (atual) historico.push(atual)
      atual = card
    }
    const aoAbrir = (evento: Event) => {
      const card = evento.target
      if (card instanceof HTMLDetailsElement && card.open && card.matches('details[data-topico-leito][id]')) {
        registrar({ tipo: 'topico', chave: card.id })
      }
    }
    const observer = new MutationObserver(registros => {
      for (const registro of registros) {
        const grupo = registro.target
        if (grupo instanceof HTMLElement && grupo.matches('[data-grupo-card][data-expandido="true"]')) {
          const topicoAberto = grupo.querySelector('details[data-topico-leito][open]')
          if (!topicoAberto) registrar({ tipo: 'grupo', chave: grupo.dataset.grupoCard! })
        }
      }
    })
    const voltar = (evento: KeyboardEvent) => {
      if (!(evento.ctrlKey || evento.metaKey) || evento.shiftKey || evento.altKey ||
          evento.key.toLowerCase() !== 'z' || evento.isComposing) return
      const foco = evento.target instanceof Element ? evento.target : document.activeElement
      if (foco?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]') ||
          document.querySelector('[role="dialog"]') || retornando) return
      if (!historico.length) return
      evento.preventDefault()
      evento.stopImmediatePropagation()
      const anterior = historico.pop()!
      retornando = true
      const grade = root.querySelector('.p6-topics-grid')
      grade?.querySelectorAll<HTMLDetailsElement>('details[data-topico-leito][open]').forEach(card => { card.open = false })
      let titulo: HTMLElement | null = null
      if (anterior.tipo === 'grupo') {
        const grupo = Array.from(root.querySelectorAll<HTMLElement>('[data-grupo-card]'))
          .find(item => item.dataset.grupoCard === anterior.chave)
        titulo = grupo?.querySelector<HTMLElement>(':scope > .p6-grupo-cabecalho') ?? null
        if (titulo?.getAttribute('aria-expanded') !== 'true') titulo?.click()
      } else {
        const card = document.getElementById(anterior.chave) as HTMLDetailsElement | null
        if (card && root.contains(card)) {
          for (let pai = card.parentElement; pai && pai !== root; pai = pai.parentElement) {
            if (pai instanceof HTMLDetailsElement) pai.open = true
          }
          card.open = true
          titulo = card.querySelector<HTMLElement>(':scope > summary')
        }
      }
      atual = anterior
      const id = anterior.tipo === 'grupo' ? anterior.chave : anterior.chave.split('-topico-')[1]
      window.dispatchEvent(new CustomEvent('uti:topico-navegado', { detail: { numero, id } }))
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          titulo?.focus({ preventScroll: true })
          retornando = false
        })
      })
    }
    root.addEventListener('toggle', aoAbrir, true)
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ['data-expandido'] })
    window.addEventListener('keydown', voltar, true)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      root.removeEventListener('toggle', aoAbrir, true)
      window.removeEventListener('keydown', voltar, true)
    }
  }, [raiz, aberto, numero])
}
