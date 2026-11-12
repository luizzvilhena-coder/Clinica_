'use client'

import { FormEvent, useEffect, useState } from 'react'
import {plantaoAtual,CHAVE_CONFIRMACAO_PLANTAO} from '@/lib/plantao-atual'
import { Activity, Building2, LockKeyhole } from 'lucide-react'

export default function LoginPage() {
  // Start in preview-safe mode so a preview never flashes a password field
  // during the first server render; production is decided after hydration.
  const [localPreview, setLocalPreview] = useState<boolean | null>(null)
  useEffect(() => {
    const host = window.location.hostname
    setLocalPreview(process.env.NODE_ENV !== 'production' || (host.endsWith('.vercel.app') && host !== 'clinica-p6.vercel.app'))
  }, [])
  const previewMode = localPreview !== false
  const [hospital, setHospital] = useState('')
  const [profissional, setProfissional] = useState('')
  const [modo, setModo] = useState<'plantao'|'visualizacao'>('plantao')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const localHospital = hospital.trim()
    if (previewMode) localStorage.setItem('uti-painel:hospital', localHospital)
    localStorage.setItem('uti-painel:modo', modo)
    if (modo === 'plantao') localStorage.setItem('uti-painel:profissional', profissional.trim())
    else localStorage.removeItem('uti-painel:profissional')
    try {
      const body = previewMode ? { hospital: localHospital, profissional: profissional.trim(), modo } : { hospital: localHospital, profissional: profissional.trim(), password, modo }
      const r = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (r.ok) {
        sessionStorage.setItem(CHAVE_CONFIRMACAO_PLANTAO,plantaoAtual().chave)
        location.replace(new URLSearchParams(location.search).get('next') || '/')
        return
      }
      setError(previewMode ? 'Informe o hospital para abrir a prévia.' : 'Confira a senha e tente novamente.')
    } catch {
      setError('Não foi possível entrar. Tente novamente.')
    }
    setBusy(false)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-sky-50 p-4 text-foreground sm:p-6">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-sky-50" />
      <form onSubmit={submit} className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border-2 border-sky-200 bg-card shadow-2xl shadow-sky-200">
        <div className="bg-cyan-700 px-6 py-6 text-white sm:px-8 sm:py-7">
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-white/30 bg-white/15">
            <Activity className="size-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-100">UTI ADULTO · P6</p>
          <h1 className="mt-2 text-2xl font-black tracking-tight">Painel da UTI</h1>
          <p className="mt-2 text-sm text-cyan-50">Informações do plantão em um só lugar.</p>
        </div>
        <div className="space-y-4 p-6 sm:p-8">
          <label className="block text-sm font-semibold" htmlFor="hospital">
            Hospital do plantão
            <span className="relative mt-2 block">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input id="hospital" autoFocus autoComplete="organization" required value={hospital} onChange={e => setHospital(e.target.value)} placeholder="Digite o nome do hospital" className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </span>
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Como deseja acessar?</legend>
            <label className="flex items-center gap-2 rounded-lg border p-3 text-sm"><input type="radio" name="modo" checked={modo==='plantao'} onChange={()=>setModo('plantao')} /> Profissional do plantão (pode editar)</label>
            <label className="flex items-center gap-2 rounded-lg border p-3 text-sm"><input type="radio" name="modo" checked={modo==='visualizacao'} onChange={()=>setModo('visualizacao')} /> Apenas visualização (sem editar)</label>
          </fieldset>
          {modo==='plantao'&&<label className="block text-sm font-semibold" htmlFor="profissional">
            Profissional responsável
            <input id="profissional" autoComplete="name" required value={profissional} onChange={e => setProfissional(e.target.value)} placeholder="Digite seu nome" className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </label>}
          {!previewMode && <label className="block text-sm font-semibold" htmlFor="password">
            Senha de acesso
            <span className="relative mt-2 block">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Senha" className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </span>
          </label>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={busy || !hospital.trim() || (modo==='plantao' && !profissional.trim()) || (!previewMode && !password)} className="h-12 w-full rounded-xl bg-cyan-700 font-bold text-white shadow-sm transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Entrando…' : 'Entrar no P6'}
          </button>
          <p className="text-center text-xs text-muted-foreground">{modo==='visualizacao'?'Acesso compartilhado para consulta; alterações ficam bloqueadas.':previewMode?'Prévia · informe o hospital e seu nome para editar.':'Informe os dados de acesso do plantão.'}</p>
        </div>
      </form>
    </main>
  )
}

