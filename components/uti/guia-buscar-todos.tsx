'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Atb, LeitoState } from '@/lib/uti'

type Field = { label: string; chave: keyof LeitoState; tipo?: 'atb' | 'linhas' }
type Topic = { id: string; label: string; fields: Field[] }

const TOPICS: Topic[] = [
  { id: 'identificacao', label: 'Identificação', fields: [{ label: 'Nome completo', chave: 'nomeCompleto' }, { label: 'Prontuário', chave: 'prontuario' }, { label: 'Hipótese diagnóstica', chave: 'diag' }, { label: 'Idade', chave: 'idade' }, { label: 'Peso', chave: 'peso' }, { label: 'Alergias', chave: 'alergias' }] },
  { id: 'evolucao', label: 'Evolução clínica', fields: [{ label: 'Antecedentes', chave: 'antecedentes', tipo: 'linhas' }, { label: 'Alergias', chave: 'alergias', tipo: 'linhas' }] },
  { id: 'suporte', label: 'Suporte de O₂ e ventilatório', fields: [{ label: 'Interface de O₂', chave: 'o2Interface' }, { label: 'Fluxo de O₂', chave: 'o2Litros' }, { label: 'Modo ventilatório', chave: 'vmModo' }] },
  { id: 'sedacao', label: 'Sedação e avaliação neurológica', fields: [{ label: 'RASS', chave: 'rass' }, { label: 'BPS', chave: 'bps' }, { label: 'Descrição neurológica', chave: 'neuroDescricao', tipo: 'linhas' }] },
  { id: 'dva', label: 'Drogas vasoativas e choque', fields: [{ label: 'Lactato', chave: 'lactato' }, { label: 'Perfusão / tec', chave: 'tec', tipo: 'linhas' }] },
  { id: 'dispositivos', label: 'Dispositivos', fields: [{ label: 'Cateter venoso central', chave: 'cvcTxt' }, { label: 'SVD — aspecto', chave: 'svdAspecto' }, { label: 'Outros dispositivos', chave: 'outrosDispositivos', tipo: 'linhas' }] },
  { id: 'dieta', label: 'Dieta e hidratação', fields: [{ label: 'Dieta', chave: 'dietaTipo' }, { label: 'Hidratação venosa', chave: 'hidroVenosaSol' }, { label: 'Balanço hídrico', chave: 'balanco' }] },
  { id: 'controles', label: 'Controles e sinais vitais', fields: [{ label: 'Frequência cardíaca', chave: 'fc' }, { label: 'Pressão arterial', chave: 'pa' }, { label: 'Temperatura', chave: 'temp' }, { label: 'Frequência respiratória', chave: 'fr' }, { label: 'Saturação', chave: 'spo2' }, { label: 'Diurese', chave: 'svdDebito' }, { label: 'Glicemia', chave: 'glicemiaValor' }, { label: 'Balanço', chave: 'balanco' }] },
  { id: 'laboratorio', label: 'Laboratório e culturas', fields: [{ label: 'Laboratório corrido', chave: 'outrosLaboratorios', tipo: 'linhas' }, { label: 'Creatinina', chave: 'creat' }, { label: 'Sódio', chave: 'sodio' }, { label: 'Potássio', chave: 'potassio' }, { label: 'Hemoglobina', chave: 'hb' }] },
  { id: 'atb-atual', label: 'Antibióticos atuais', fields: [{ label: 'Antibióticos atuais', chave: 'atbs', tipo: 'atb' }] },
  { id: 'atb-previo', label: 'Antibióticos prévios', fields: [{ label: 'Antibióticos prévios', chave: 'atbsPrev', tipo: 'atb' }] },
  { id: 'profilaxias', label: 'Profilaxias', fields: [{ label: 'Profilaxia TEV / proteção gástrica', chave: 'tevTxt', tipo: 'linhas' }, { label: 'Profilaxia mecânica', chave: 'lamgTxt', tipo: 'linhas' }] },
  { id: 'prescricao', label: 'Prescrição', fields: [{ label: 'Medicamentos manuais', chave: 'prescManual', tipo: 'linhas' }] },
  { id: 'problemas', label: 'Problemas ativos', fields: [{ label: 'Diagnóstico secundário', chave: 'diagSecundaria' }, { label: 'Texto livre', chave: 'outrosTxt', tipo: 'linhas' }] },
  { id: 'condutas', label: 'Condutas', fields: [{ label: 'Condutas', chave: 'condutas', tipo: 'linhas' }] },
  { id: 'plano', label: 'Plano de cuidado', fields: [{ label: 'Metas e plano', chave: 'metas', tipo: 'linhas' }] },
  { id: 'desfecho', label: 'Desfecho', fields: [{ label: 'Procedimento / desfecho', chave: 'procNome' }, { label: 'Data de alta', chave: 'altaEnfermariaData' }, { label: 'Observações', chave: 'confFamData' }] },
]

const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
const emptyAtb = (): Atb => ({ nome: '', data: '', conc: '', vazao: '', fim: '', aprazamento: '' })

export function GuiaBuscarTodos({ aberta, onFechar, estados }: { aberta: boolean; onFechar: () => void; estados: Record<number, LeitoState> }) {
  const [dados, setDados] = useState<Record<number, LeitoState>>(estados)
  const [busca, setBusca] = useState('')
  const [topico, setTopico] = useState<Topic | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  useEffect(() => setDados(prev => ({ ...prev, ...estados })), [estados])
  useEffect(() => {
    if (!aberta) return
    let ativa = true
    setCarregando(true); setErro('')
    Promise.all(Array.from({ length: 10 }, (_, i) => i + 1).map(async n => { const r = await fetch('/api/leito?numero=' + n, { cache: 'no-store' }); if (!r.ok) throw Error('Não foi possível carregar o leito ' + n); const j = await r.json(); return [n, j.dados as LeitoState | undefined] as const }))
      .then(rows => { if (!ativa) return; setDados(prev => { const next = { ...prev }; for (const [n, d] of rows) if (d) next[n] = d; return next }) })
      .catch(e => ativa && setErro(e instanceof Error ? e.message : 'Falha ao carregar os leitos'))
      .finally(() => ativa && setCarregando(false))
    return () => { ativa = false }
  }, [aberta])
  const topics = useMemo(() => TOPICS.filter(t => !busca || norm(t.label).includes(norm(busca))), [busca])
  const gravar = (numero: number, chave: keyof LeitoState, valor: unknown) => { setDados(prev => ({ ...prev, [numero]: { ...prev[numero], [chave]: valor } as LeitoState })); window.dispatchEvent(new CustomEvent('uti:guia-editar-leito', { detail: { numero, chave, valor } })) }
  if (!aberta) return null
  return <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-2" onClick={onFechar}><section role="dialog" aria-modal="true" aria-label="Buscar tópicos em todos os leitos" className="flex max-h-[95dvh] w-full max-w-7xl flex-col overflow-hidden rounded-xl border bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
    <header className="flex items-center justify-between gap-3 border-b p-4"><div><h2 className="text-xl font-bold">IR PARA</h2><p className="text-sm text-muted-foreground">Escolha um tópico para ver e editar o conteúdo completo dele em todos os leitos.</p></div><button type="button" onClick={onFechar} className="rounded-md border px-4 py-2">Fechar</button></header>
    <div className="overflow-y-auto p-4"><input autoFocus value={busca} onChange={e => { setBusca(e.target.value); setTopico(null) }} placeholder="Pesquisar tópico…" className="mb-4 h-12 w-full rounded-md border bg-background px-3 text-base" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{topics.map(t => <button key={t.id} type="button" onClick={() => setTopico(t)} className={'min-h-16 rounded-lg border p-3 text-left text-sm font-bold transition hover:border-primary ' + (topico?.id === t.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background')}>{t.label}</button>)}</div>
      {carregando && <p className="mt-4 text-sm text-muted-foreground">Carregando todos os pacientes…</p>}{erro && <p role="alert" className="mt-4 text-sm text-destructive">{erro}</p>}
      {topico && <div className="mt-5"><h3 className="mb-3 text-lg font-bold">{topico.label} <span className="text-sm font-normal text-muted-foreground">— todos os leitos</span></h3><div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 10 }, (_, i) => i + 1).map(n => { const s = dados[n]; return <article key={n} className="rounded-lg border p-3"><h4 className="mb-3 font-bold">Leito {String(n).padStart(2, '0')} · {s?.nomeCompleto || s?.iniciais || 'Paciente não identificado'}</h4>{!s ? <p className="text-sm text-muted-foreground">Leito vazio ou sem dados carregados.</p> : <div className="space-y-3">{topico.fields.map(f => { const raw = s[f.chave]; if (f.tipo === 'atb') return <div key={String(f.chave)} className="rounded border p-2"><p className="mb-2 text-xs font-bold">{f.label}</p>{((raw as Atb[] | undefined) || []).map((a, j) => <div key={j} className="mb-2 grid grid-cols-2 gap-1"><input defaultValue={a.nome} placeholder="Antibiótico" className="col-span-2 rounded border bg-background p-2 text-sm" onBlur={e => gravar(n, f.chave, ((raw as Atb[]) || []).map((x, k) => k === j ? { ...x, nome: e.target.value } : x))} /><input defaultValue={a.conc} placeholder="Diluição" className="rounded border bg-background p-2 text-xs" onBlur={e => gravar(n, f.chave, ((raw as Atb[]) || []).map((x, k) => k === j ? { ...x, conc: e.target.value } : x))} /><input defaultValue={a.aprazamento || ''} placeholder="Aprazamento" className="rounded border bg-background p-2 text-xs" onBlur={e => gravar(n, f.chave, ((raw as Atb[]) || []).map((x, k) => k === j ? { ...x, aprazamento: e.target.value } : x))} /></div>)}<button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => gravar(n, f.chave, [...((raw as Atb[] | undefined) || []), emptyAtb()])}>+ Adicionar</button></div>; const value = Array.isArray(raw) ? (raw as string[]).join('\n') : typeof raw === 'string' ? raw : ''; return <label key={String(f.chave)} className="block text-xs font-semibold">{f.label}{f.tipo === 'linhas' ? <textarea rows={3} defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value ? e.target.value.split('\n') : [])} className="mt-1 min-h-16 w-full resize-y rounded border bg-background p-2 text-sm font-normal" /> : <input defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value)} className="mt-1 h-9 w-full rounded border bg-background p-2 text-sm font-normal" />}</label> })}</div>}</article> })}</div></div>}
    </div>
  </section></div>
}
