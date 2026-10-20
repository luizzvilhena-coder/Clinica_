'use client'

import { FormEvent, useState } from 'react'
import { Activity, Building2, LockKeyhole } from 'lucide-react'

export default function LoginPage() {
  const localPreview = process.env.NODE_ENV !== 'production'
  const [hospital, setHospital] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const localHospital = hospital.trim()
    if (localPreview) localStorage.setItem('uti-painel:hospital', localHospital)
    try {
      const body = localPreview ? { hospital: localHospital } : { hospital: localHospital, password }
      const r = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (r.ok) {
        location.replace(new URLSearchParams(location.search).get('next') || '/')
        return
      }
      setError(localPreview ? 'Informe o hospital para abrir a prévia.' : 'Confira a senha e tente novamente.')
    } catch {
      setError('Não foi possível entrar. Tente novamente.')
    }
    setBusy(false)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_#d8f3eb,_#f5faf8_52%,_#f7f9fb)] p-4 text-foreground">
      <form onSubmit={submit} className="w-full max-w-md overflow-hidden rounded-2xl border border-emerald-900/10 bg-card shadow-xl shadow-emerald-950/10">
        <div className="bg-gradient-to-br from-[#073b3b] via-[#0b514d] to-[#14806f] px-6 py-7 text-white sm:px-8">
          <div className="mb-5 flex size-12 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <Activity className="size-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-100">UTI ADULTO · P6</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Painel assistencial</h1>
          <p className="mt-2 text-sm text-emerald-50/90">Acompanhe o plantão em uma tela integrada.</p>
        </div>
        <div className="space-y-4 p-6 sm:p-8">
          <label className="block text-sm font-semibold" htmlFor="hospital">
            Hospital do plantão
            <span className="relative mt-2 block">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input id="hospital" autoFocus autoComplete="organization" required value={hospital} onChange={e => setHospital(e.target.value)} placeholder="Digite o nome do hospital" className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </span>
          </label>
          {!localPreview && <label className="block text-sm font-semibold" htmlFor="password">
            Senha de acesso
            <span className="relative mt-2 block">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Senha" className="h-12 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </span>
          </label>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button disabled={busy || !hospital.trim() || (!localPreview && !password)} className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Entrando…' : 'Entrar no P6'}
          </button>
          {localPreview && <p className="text-center text-xs text-muted-foreground">Prévia local · informe apenas o hospital para visualizar.</p>}
        </div>
      </form>
    </main>
  )
}
