'use client'

import { useRef, useState } from 'react'

const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function PesquisaDoLeito({ numero, bodyId }: { numero: number; bodyId: string }) {
  const [expandida, setExpandida] = useState(false)
  const [busca, setBusca] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const botao = useRef<HTMLButtonElement>(null)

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
    setExpandida(false)
  }

  return <section data-p6-pesquisa-inline className="hidden px-3 pt-2 md:block" aria-label="Pesquisa do leito"
    onKeyDown={event=>{
      if(event.key!=='Escape'||!expandida)return
      event.preventDefault()
      event.stopPropagation()
      setExpandida(false)
      botao.current?.focus({preventScroll:true})
    }}>
    <button ref={botao} data-p6-pesquisar-neste-leito type="button" aria-expanded={expandida}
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
