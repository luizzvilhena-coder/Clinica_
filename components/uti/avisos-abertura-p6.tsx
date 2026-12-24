'use client'

import {useEffect, useId, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {normalizarBuscaDocumentoP6} from '@/lib/catalogo-sinan-p6'
import {nomeSetorP6, setorP6} from '@/lib/setores-p6'
import {BuscaComListaP6} from './busca-com-lista-p6'

type Props = {
  setor: string
  profissional?: string
  onSelecionar?: (setor: string) => void
  disponiveis?: string[]
}

export function AvisosAberturaP6({setor, profissional='', onSelecionar, disponiveis}: Props) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const [escolha, setEscolha] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const titulo = useId()

  useEffect(()=>{
    try { setAberto(sessionStorage.getItem('p6:boas-vindas-concluidas') !== '1') }
    catch { setAberto(true) }
  }, [])
  useEffect(()=>{if (aberto && !dialog.current?.open) dialog.current?.showModal()}, [aberto])

  if (!aberto || typeof document === 'undefined') return null

  // Até chegar a lista da conta, só ofereça o painel já aberto.
  const destinos = [...new Set(disponiveis ?? [setor])].filter(s =>
    setorP6(s) === s && (s === setor || !!onSelecionar))
  const termo = normalizarBuscaDocumentoP6(busca)
  const opcoes = destinos.map(s => [s, nomeSetorP6(s)] as const)
    .filter(([,nome])=>normalizarBuscaDocumentoP6(nome).includes(termo))
  const podeIr = !!escolha && destinos.includes(escolha)
  function concluir() {
    try { sessionStorage.setItem('p6:boas-vindas-concluidas','1') } catch {}
    dialog.current?.close()
    setAberto(false)
  }
  function ir() {
    if (!podeIr) return
    concluir()
    if (escolha !== setor) onSelecionar?.(escolha)
  }

  return createPortal(
    <dialog ref={dialog} aria-modal="true" aria-labelledby={titulo} onCancel={concluir}
      className="p6-entrada fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/50">
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id={titulo} className="min-w-0 break-words text-lg font-bold">Olá{profissional.trim() ? ', '+profissional.trim() : ''}</h2>
        <button data-p6-acao="fechar" type="button" aria-label="Fechar seleção de setor" onClick={concluir}>×</button>
      </header>
      <BuscaComListaP6 rotulo="Pesquisar setor" lista="Setores disponíveis" embutida
        placeholder="Digite ou escolha um setor" valor={busca} opcoes={opcoes} selecionado={escolha}
        vazio="Nenhum setor encontrado."
        aoDigitar={texto=>{setBusca(texto);setEscolha('')}}
        aoEscolher={(id,nome)=>{setBusca(nome);setEscolha(id)}}/>
      <footer data-p6-acoes="linha" className="mt-4 flex">
        <button data-p6-acao="secundaria" type="button" onClick={concluir}>Continuar em {nomeSetorP6(setor)}</button>
        <button data-p6-acao="principal" type="button" disabled={!podeIr} onClick={ir}>Ir para o setor</button>
      </footer>
    </dialog>, document.body)
}
