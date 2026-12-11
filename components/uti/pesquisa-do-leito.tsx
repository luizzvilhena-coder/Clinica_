'use client'
import {abrirOpcaoLeitoP6} from '@/lib/opcoes-leito-p6'

import {PESQUISA_MEDICA_P6,correspondePesquisaMedicaP6} from '@/lib/pesquisa-medica-p6'
import { useEffect, useRef, useState } from 'react'
import {ClipboardList,Search,Settings2} from 'lucide-react'

const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function PesquisaDoLeito({ numero, setor='', bodyId,onResumo,onOpcoes,resumoAberto,opcoesAberto }: { numero: number; setor?:string; bodyId: string;onResumo?:()=>void;onOpcoes?:()=>void;resumoAberto?:boolean;opcoesAberto?:boolean }) {
  const [expandida, setExpandida] = useState(false)
  const [busca, setBusca] = useState('')
  const [indice, setIndice] = useState(0)
  const lista = useRef<HTMLUListElement>(null)
  const listaId = bodyId + '-sugestoes'
  const input = useRef<HTMLInputElement>(null)

  const botao = useRef<HTMLButtonElement>(null)

  const termos = normalizar(busca.trim()).split(/\s+/).filter(Boolean)
  type Resultado={card?:HTMLDetailsElement;titulo:string;opcao?:string}
  const cards:Resultado[] = termos.length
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
  const topicos:Resultado[]=[...PESQUISA_MEDICA_P6.filter(o=>termos.length&&correspondePesquisaMedicaP6(o,busca)).map(o=>({titulo:o.label,opcao:o.id})),...cards]
  const chave=(item:Resultado)=>item.card?.id||item.opcao||''
  const ativo = topicos[Math.min(indice, Math.max(0, topicos.length - 1))]
  const idAtivo = ativo ? listaId + '-' + chave(ativo) : undefined
  useEffect(()=>{
    const painel=lista.current
    const opcao=idAtivo ? document.getElementById(idAtivo) : null
    if(!painel||!opcao)return
    if(opcao.offsetTop<painel.scrollTop)painel.scrollTop=opcao.offsetTop
    else if(opcao.offsetTop+opcao.offsetHeight>painel.scrollTop+painel.clientHeight){
      painel.scrollTop=opcao.offsetTop+opcao.offsetHeight-painel.clientHeight
    }
  },[idAtivo,expandida])

  const abrirTopico = (item:Resultado) => {
    if(item.opcao){abrirOpcaoLeitoP6(numero,setor,item.opcao);setExpandida(false);return}
    const card=item.card;if(!card)return
    const resumo = card.querySelector<HTMLElement>(':scope > summary')
    const pai = card.parentElement?.closest<HTMLDetailsElement>('details[data-topico-leito]')
    if (pai) pai.open = true
    if (!card.open) resumo?.click()
    resumo?.focus({ preventScroll: true })
    setExpandida(false)
  }

  return <section data-p6-pesquisa-inline className="p6-barra-ferramentas-leito px-3 pt-2" aria-label="Pesquisa do leito"
    onKeyDown={event=>{
      if(event.key!=='Escape'||!expandida)return
      event.preventDefault()
      event.stopPropagation()
      setExpandida(false)
      botao.current?.focus({preventScroll:true})
    }}>
    <div className="p6-barra-ferramentas-acoes">{onOpcoes&&<button type="button" aria-expanded={opcoesAberto} onClick={onOpcoes}><Settings2 aria-hidden="true"/><span>Opções</span></button>}
    <button ref={botao} data-p6-pesquisar-neste-leito type="button" aria-expanded={expandida}
      className="w-full rounded-lg border border-primary/35 bg-primary/5 px-3 py-2 text-left font-semibold"
      onClick={() => {
        setExpandida(!expandida)
        if (!expandida) requestAnimationFrame(() => input.current?.focus({preventScroll:true}))
      }}><Search aria-hidden="true"/><span>Pesquisar neste leito</span></button>{onResumo&&<button type="button" aria-expanded={resumoAberto} onClick={onResumo}><ClipboardList aria-hidden="true"/><span>Resumo clínico</span></button>}</div>
    {expandida && <div className="mt-2 space-y-2 rounded-lg border bg-background p-2">
      <input ref={input} aria-label="Buscar tópico ou informação do leito"
        placeholder="Buscar tópico ou informação..."
        role="combobox" aria-autocomplete="list" aria-expanded={!!ativo}
        aria-controls={ativo ? listaId : undefined} aria-activedescendant={idAtivo}
        value={busca} onChange={event => {setBusca(event.target.value);setIndice(0)}}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || !ativo) return
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            const passo=event.key==='ArrowDown'?1:-1
            setIndice(i=>(i+passo+topicos.length)%topicos.length)
          } else if (event.key === 'Enter') {
            event.preventDefault()
            abrirTopico(ativo)
          }
        }}
        className="w-full rounded border bg-background p-2" />
      {termos.length > 0 && (topicos.length
        ? <ul ref={lista} id={listaId} role="listbox" aria-label="Sugestões de tópicos" className="relative max-h-60 overflow-y-auto">{topicos.map((item,i) => <li key={chave(item)} role="presentation">
            <button type="button" id={listaId+'-'+chave(item)} role="option" aria-selected={item===ativo}
              tabIndex={-1} onMouseEnter={()=>setIndice(i)} onClick={() => abrirTopico(item)}
              className={`w-full rounded px-2 py-1 text-left hover:bg-muted ${item===ativo?'bg-primary/15 ring-1 ring-inset ring-primary/50':''}`}>{item.titulo}</button>
          </li>)}</ul>
        : <p role="status" className="text-sm text-muted-foreground">Nenhum tópico encontrado.</p>)}
    </div>}
  </section>
}

