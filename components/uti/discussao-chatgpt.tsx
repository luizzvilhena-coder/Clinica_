'use client'

import { useMemo, useState } from 'react'
import type { LeitoState } from '@/lib/uti'
import { prepararCaso } from './exportacao-ia-clinica'

export function DiscussaoChatgpt({s}: {s: LeitoState}) {
  const [aberto, setAberto] = useState(false)
  const [resposta, setResposta] = useState('')
  const [uso, setUso] = useState<{prompt_tokens?: number; completion_tokens?: number; total_tokens?: number} | null>(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)
  const caso = useMemo(() => prepararCaso(s), [s])

  async function discutir() {
    setCarregando(true)
    setErro('')
    try {
      const response = await fetch('/api/resumo-clinico', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          modo: 'discussao',
          pergunta: 'Leia o caso completo e faça uma discussão clínica objetiva: resumo, problemas prioritários, hipóteses diferenciais, dados faltantes, riscos e pontos de conduta a discutir.',
          hda: caso,
          idade: s.idade,
          diagnosticos: s.diag,
          antecedentes: s.antecedentes,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Não foi possível consultar o ChatGPT.')
      setResposta(typeof data.resumo === 'string' ? data.resumo : '')
      setUso(data.uso && typeof data.uso === 'object' ? data.uso : null)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao consultar o ChatGPT.')
    } finally {
      setCarregando(false)
    }
  }

  async function copiar() {
    if (resposta) await navigator.clipboard?.writeText(resposta)
  }

  return <section className="rounded-lg border border-sky-500/40 bg-card p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="text-sm font-bold">IA Clínica — Discutir com ChatGPT</h3>
        <p className="text-xs text-muted-foreground">Usa a API OpenAI configurada no projeto Premium e não altera o prontuário sozinho.</p>
      </div>
      <button type="button" onClick={() => setAberto(v => !v)} className="rounded-md border border-sky-600 px-3 py-2 text-xs font-semibold">
        {aberto ? 'Fechar ChatGPT' : 'Abrir ChatGPT'}
      </button>
    </div>
    {aberto && <div className="mt-3 space-y-3">
      <p className="text-xs text-amber-700 dark:text-amber-300">Revise o conteúdo antes de enviar. A resposta é apoio à decisão e não substitui avaliação médica.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={carregando} onClick={() => void discutir()} className="rounded-md bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{carregando ? 'Lendo caso…' : 'Ler caso com ChatGPT'}</button>
        {resposta && <button type="button" onClick={() => void copiar()} className="rounded-md border px-3 py-2 text-xs font-semibold">Copiar resposta</button>}
      </div>
      {erro && <p role="alert" className="rounded-md border border-red-500/40 p-2 text-xs text-red-700 dark:text-red-300">{erro}</p>}
      {uso && <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">Tokens de entrada: <strong>{uso.prompt_tokens ?? '—'}</strong> · Tokens de saída: <strong>{uso.completion_tokens ?? '—'}</strong> · Total: <strong>{uso.total_tokens ?? '—'}</strong></div>}
      {resposta && <div className="whitespace-pre-wrap rounded-md border bg-background p-3 text-sm leading-relaxed">{resposta}</div>}
    </div>}
  </section>
}
