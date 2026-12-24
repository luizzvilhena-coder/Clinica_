'use client'

import { useMemo, useState } from 'react'
import type { LeitoState } from '@/lib/uti'
import { prepararCaso } from './exportacao-ia-clinica'

type DiscussaoSalva={id:string;dataHora:string;texto:string;origem:'chatgpt'}
export function DiscussaoChatgpt({s,abertoInicial=false,onSalvar,historico=[]}: {s: LeitoState;abertoInicial?:boolean;onSalvar?:(texto:string)=>Promise<boolean>;historico?:DiscussaoSalva[]}) {
  const [aberto, setAberto] = useState(abertoInicial)
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)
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
          pergunta: 'Discuta o caso clínico com resumo e gravidade, hipótese principal e diferenciais, achados a favor e contra. Inclua uma seção REVISÃO DAS MINHAS CONDUTAS: avalie uma a uma as condutas já registradas nos campos e no texto da evolução; para cada intervenção ou exame solicitado explique se é sustentado pelo caso, o que precisa de confirmação, possíveis riscos ou contraindicações, alternativas e critérios de reavaliação. Separe exames já solicitados, exames necessários que faltam e exames sem indicação demonstrada, justificando a pergunta clínica de cada um. Revise antimicrobianos, fármacos e ajuste renal quando pertinente, sem inventar dados ou doses. Diferencie decisões tomadas de sugestões. Se não houver conduta documentada, diga isso e não invente. Não apresente hipótestes como diagnósticos confirmados. A decisão final permanece com o médico.',
          hda: caso,
          condutas: s.condutas||[],
          evolucaoParaDiscussao: (s as LeitoState&{evolucaoRascunhoP6?:string}).evolucaoRascunhoP6||'',
          idade: s.idade,
          diagnosticos: s.diag,
          antecedentes: s.antecedentes,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Não foi possível consultar o ChatGPT.')
      setResposta(typeof data.resumo === 'string' ? data.resumo : '')
      setSalvo(false)
      setUso(data.uso && typeof data.uso === 'object' ? data.uso : null)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao consultar o ChatGPT.')
    } finally {
      setCarregando(false)
    }
  }

  async function salvar() {
    if(!onSalvar||!resposta.trim())return
    setSalvando(true);setErro('')
    try{
      const ok=await onSalvar(resposta)
      if(!ok)throw Error('O banco não confirmou o salvamento da discussão.')
      setSalvo(true)
    }catch(e){setErro(e instanceof Error?e.message:'Não foi possível salvar a discussão.')}
    finally{setSalvando(false)}
  }

  async function copiar() {
    if (resposta) await navigator.clipboard?.writeText(resposta.toLocaleUpperCase('pt-BR'))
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
      <div className="flex flex-wrap gap-2" data-p6-acoes="linha">
        <button type="button" disabled={carregando} onClick={() => void discutir()} className="rounded-md bg-sky-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" data-p6-acao="secundaria">{carregando ? 'Lendo caso…' : 'Ler caso com ChatGPT'}</button>
        {resposta && <button type="button" onClick={() => void copiar()} className="rounded-md border px-3 py-2 text-xs font-semibold" data-p6-acao="secundaria">Copiar resposta</button>}
        {resposta && onSalvar && <button type="button" disabled={salvando||salvo} onClick={()=>void salvar()} className="rounded-md border border-emerald-600 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50" data-p6-acao="principal">{salvando?'Salvando…':salvo?'Discussão salva':'Salvar discussão no prontuário'}</button>}
      </div>
      {erro && <p role="alert" className="rounded-md border border-red-500/40 p-2 text-xs text-red-700 dark:text-red-300">{erro}</p>}
      {uso && <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">Tokens de entrada: <strong>{uso.prompt_tokens ?? '—'}</strong> · Tokens de saída: <strong>{uso.completion_tokens ?? '—'}</strong> · Total: <strong>{uso.total_tokens ?? '—'}</strong></div>}
      {resposta && <div className="whitespace-pre-wrap rounded-md border bg-background p-3 text-sm leading-relaxed">{resposta}</div>}
      {historico.length>0 && <details className="rounded-md border p-2 text-xs"><summary className="cursor-pointer font-semibold">Discussões salvas ({historico.length})</summary><div className="mt-2 space-y-2">{[...historico].reverse().map(d=><article key={d.id} className="rounded border bg-background p-2"><strong>{new Date(d.dataHora).toLocaleString('pt-BR')}</strong><p className="mt-1 whitespace-pre-wrap">{d.texto}</p></article>)}</div></details>}
    </div>}
  </section>
}
