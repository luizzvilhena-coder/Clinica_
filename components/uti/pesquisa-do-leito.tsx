'use client'

import { useEffect, useRef, useState } from 'react'

const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function PesquisaDoLeito({ numero, bodyId }: { numero: number; bodyId: string }) {
  const [expandida, setExpandida] = useState(false)
  const [busca, setBusca] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const abrir = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
      if (!window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches) return
      if (document.querySelector('[role="dialog"], #p6-pesquisa-topico')) return
      const alvo = event.target instanceof HTMLElement ? event.target : null
      const cabecalho = alvo?.closest('button')?.getAttribute('aria-controls') === bodyId
      if (!cabecalho && alvo?.closest('input, textarea, select, button, a, summary, [contenteditable], [role="button"]')) return
      event.preventDefault()
      setExpandida(true)
      requestAnimationFrame(() => { input.current?.focus(); input.current?.select() })
    }
    window.addEventListener('keydown', abrir)
    return () => window.removeEventListener('keydown', abrir)
  }, [bodyId])

  const termos = normalizar(busca.trim()).split(/\s+/).filter(Boolean)
  const topicos = termos.length
    ? Array.from(document.getElementById(bodyId)?.querySelectorAll<HTMLDetailsElement>('details[id^="leito-' + numero + '-topico-"]') ?? []).flatMap(card => {
        if (card.dataset.mobileOnly === 'true') return []
        const titulo = card.querySelector(':scope > summary')?.textContent?.trim()
        if (!titulo) return []
        const campos = Array.from(card.querySelectorAll('label, input[aria-label], textarea[aria-label]'), campo =>
          campo.getAttribute('aria-label') ?? (campo.firstChild?.nodeType === Node.TEXT_NODE ? campo.firstChild.textContent : '') ?? '',
        )
        const palavras = normalizar([titulo, ...campos].join(' '))
        return termos.every(termo => palavras.includes(termo)) ? [{ card, titulo }] : []
      })
    : []
  const abrirTopico = (card: HTMLDetailsElement) => {
    const resumo = card.querySelector<HTMLElement>(':scope > summary')
    const pai = card.parentElement?.closest<HTMLDetailsElement>('details[data-topico-leito]')
    if (pai) pai.open = true
    if (!card.open) resumo?.click()
    resumo?.focus({ preventScroll: true })
    card.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return <section className="hidden px-3 pt-2 lg:block" aria-label="Pesquisa do leito">
    <button type="button" aria-expanded={expandida} aria-keyshortcuts="Enter"
      className="w-full rounded-lg border border-primary/35 bg-primary/5 px-3 py-2 text-left font-semibold"
      onClick={() => {
        setExpandida(!expandida)
        if (!expandida) requestAnimationFrame(() => input.current?.focus())
      }}>Pesquisar neste leito <span className="ml-2 text-xs text-muted-foreground">Enter</span></button>
    {expandida && <div className="mt-2 space-y-2 rounded-lg border bg-background p-2">
      <input ref={input} aria-label="Buscar tópico ou informação do leito"
        placeholder="Buscar tópico ou informação..."
        value={busca} onChange={event => setBusca(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Escape') { event.stopPropagation(); setExpandida(false) }
          if (event.key === 'Enter' && topicos.length) { event.preventDefault(); abrirTopico(topicos[0].card) }
        }}
        className="w-full rounded border bg-background p-2" />
      {termos.length > 0 && (topicos.length
        ? <ul className="max-h-60 overflow-y-auto">{topicos.map(({ card, titulo }) => <li key={card.id}>
            <button type="button" onClick={() => abrirTopico(card)} className="w-full rounded px-2 py-1 text-left hover:bg-muted">{titulo}</button>
          </li>)}</ul>
        : <p role="status" className="text-sm text-muted-foreground">Nenhum tópico encontrado.</p>)}
    </div>}
  </section>
}
