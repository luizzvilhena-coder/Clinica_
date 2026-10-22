'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Activity, Building2, LockKeyhole } from 'lucide-react'

export default function LoginPage() {
  const localPreview = process.env.NODE_ENV !== 'production'
  const [hospital, setHospital] = useState('')
  const [profissional, setProfissional] = useState('')
  const [password, setPassword] = useState('')
  const [slide, setSlide] = useState(0)
  const fotos = ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=2000&q=85', 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=2000&q=85', 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=2000&q=85']
  useEffect(() => { const timer = window.setInterval(() => setSlide(v => (v + 1) % fotos.length), 5000); return () => window.clearInterval(timer) }, [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const localHospital = hospital.trim()
    if (localPreview) localStorage.setItem('uti-painel:hospital', localHospital)
    localStorage.setItem('uti-painel:profissional', profissional.trim())
    try {
      const body = localPreview ? { hospital: localHospital, profissional: profissional.trim() } : { hospital: localHospital, profissional: profissional.trim(), password }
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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#073b3b] p-4 text-foreground">
      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center transition-[background-image] duration-1000" style={{backgroundImage:`linear-gradient(120deg,rgba(3,39,42,.78),rgba(7,59,59,.45)),url('${fotos[slide]}')`}} />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#073b3b]/70 via-transparent to-emerald-950/15" />
      <form onSubmit={submit} className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-white/20 bg-white/95 shadow-2xl shadow-emerald-950/30 backdrop-blur-sm">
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
          <label className="block text-sm font-semibold" htmlFor="profissional">
            Profissional responsável
            <input id="profissional" autoComplete="name" required value={profissional} onChange={e => setProfissional(e.target.value)} placeholder="Digite seu nome" className="mt-2 h-12 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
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
          <p className="text-center text-xs text-muted-foreground">{localPreview ? 'Prévia · informe apenas o hospital para continuar.' : 'Informe os dados de acesso do plantão.'}</p>
        </div>
      </form>
      <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-2" aria-label="Fotos da tela inicial">{fotos.map((_,i)=><button key={i} type="button" aria-label={`Mostrar foto ${i+1}`} onClick={()=>setSlide(i)} className={`size-2.5 rounded-full border border-white/80 transition ${slide===i?'bg-white':'bg-white/30'}`} />)}</div>
    </main>
  )
}
