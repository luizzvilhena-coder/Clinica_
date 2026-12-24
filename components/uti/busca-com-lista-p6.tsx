'use client'

import {useId, useRef, useState, type ReactNode} from 'react'

type Opcao = readonly string[]
type Props = {
  rotulo: string
  lista: string
  vazio: string
  valor: string
  opcoes: readonly Opcao[]
  selecionado?: string
  placeholder?: string
  aoDigitar: (valor: string) => void
  aoEscolher: (id: string, nome: string) => void
  complemento?: (id: string) => ReactNode
  expandida?: boolean
  aoExpandir?: (aberta: boolean) => void
  embutida?: boolean
}

/** Cada janela mantém a sua lista. O foco permanece no campo ao percorrer os resultados. */
export function BuscaComListaP6({
  rotulo, lista, valor, opcoes, selecionado, placeholder, vazio, complemento,
  aoDigitar, aoEscolher, expandida, aoExpandir, embutida,
}: Props) {
  const id = useId()
  const campo = useRef<HTMLInputElement>(null)
  const [aberta, setAberta] = useState(false)
  const [indice, setIndice] = useState(-1)
  const mostrar = expandida ?? aberta
  const ativo = mostrar && indice >= 0 && indice < opcoes.length ? indice : -1
  function expandir(sim: boolean) {
    setIndice(-1)
    setAberta(sim)
    aoExpandir?.(sim)
  }
  function escolher([chave, nome]: Opcao) {
    campo.current?.focus({preventScroll:true})
    expandir(false)
    aoEscolher(chave, nome)
  }
  return <div className="relative min-w-0 flex-1" onBlur={e=>{
    if (!e.currentTarget.contains(e.relatedTarget)) expandir(false)
  }}>
    <label className="block text-sm font-semibold">{rotulo}
      <input ref={campo} role="combobox" aria-label={rotulo} aria-expanded={mostrar}
        aria-controls={mostrar ? id : undefined} aria-autocomplete="list"
        aria-activedescendant={ativo >= 0 ? id + '-' + ativo : undefined}
        autoComplete="off" className="mt-1 w-full rounded-md border bg-background px-3 py-2"
        value={valor} placeholder={placeholder}
        onFocus={()=>expandir(true)} onClick={()=>{if (!mostrar) expandir(true)}}
        onChange={e=>{aoDigitar(e.target.value);expandir(true)}}
        onKeyDown={e=>{
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape' && mostrar) {
            e.preventDefault()
            e.stopPropagation()
            expandir(false)
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            e.stopPropagation()
            if (!mostrar) expandir(true)
            if (!opcoes.length) return
            const proximo = e.key === 'ArrowDown'
              ? Math.min(ativo + 1, opcoes.length - 1)
              : ativo < 0 ? opcoes.length - 1 : Math.max(0, ativo - 1)
            setIndice(proximo)
            requestAnimationFrame(()=>document.getElementById(id + '-' + proximo)?.scrollIntoView({block:'nearest'}))
          } else if (e.key === 'Enter' && mostrar) {
            e.preventDefault()
            e.stopPropagation()
            const opcao = opcoes[Math.max(0, ativo)]
            if (opcao) escolher(opcao)
          }
        }}/>
    </label>
    {mostrar && <div className={embutida ? 'mt-2 max-h-60 overflow-y-auto rounded-lg border bg-background' : 'absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-lg border bg-background shadow-lg'}>
      <div id={id} role="listbox" aria-label={lista}>
        {opcoes.map(([chave,nome], i)=><button key={chave} id={id + '-' + i} type="button"
          role="option" tabIndex={-1} aria-selected={ativo >= 0 ? ativo === i : selecionado === chave}
          className="p6-busca-opcao block w-full border-b px-3 py-3 text-left text-sm hover:bg-accent"
          onMouseDown={e=>e.preventDefault()} onClick={()=>escolher([chave,nome])}>
          {nome}{complemento?.(chave)}
        </button>)}
      </div>
      {!opcoes.length && <p role="status" className="p-3 text-sm">{vazio}</p>}
    </div>}
  </div>
}
