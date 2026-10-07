'use client'

import { useEffect, useState } from 'react'
import { Activity, Moon, Sun, X } from 'lucide-react'
import { loadLeito, loadPlantao, removeAllLeitos, savePlantao, type Plantao } from '@/lib/leito-storage'
import { todayISO } from '@/lib/uti'
import { Field, Segmented, TextInput } from './form'
import { LeitoCard } from './leito-card'
import { NovoPainelButton } from './novo-painel-button'
import { RelatorioPlantaoButton } from './relatorio-plantao'
import { PrescricoesPlantaoButton } from './prescricoes-plantao'
import { EvolucaoPlantaoButton } from './evolucao-plantao'
import { ResumoPrescricaoProblemasButton } from './resumo-prescricao-problemas'

const LEITOS = Array.from({ length: 10 }, (_, i) => i + 1)

export function Painel() {
  const [geracao, setGeracao] = useState(0)
  const [plantao, setPlantao] = useState<Plantao>({ data: '', turno: '' })
  const [hojeReal, setHojeReal] = useState('')
  const [leitoAtivo, setLeitoAtivo] = useState<number | null>(null)
  const [navegador, setNavegador] = useState(false)
  const [iniciaisAtivas, setIniciaisAtivas] = useState('')
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    const hoje = todayISO()
    setHojeReal(hoje)
    setPlantao(loadPlantao() ?? { data: hoje, turno: '' })
    const savedTheme = localStorage.getItem('uti-painel:theme')
    const dark = savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setDarkMode(dark)
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.classList.toggle('light', !dark)
  }, [])

  const updatePlantao = (patch: Partial<Plantao>) =>
    setPlantao((p) => {
      const next = { ...p, ...patch }
      savePlantao(next)
      return next
    })

  const hoje = plantao.data || hojeReal

  const irParaLeito = (n: number) => {
    setLeitoAtivo(n)
    setIniciaisAtivas(loadLeito(n)?.data?.iniciais ?? '')
    setNavegador(false)
    window.setTimeout(() => document.getElementById(`leito-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-base font-semibold leading-tight text-foreground">Painel de UTI</h1>
            <p className="text-xs text-muted-foreground">Apaga 24h após o 1º preenchimento</p>
          </div>
          <button type="button" onClick={() => { const next=!darkMode; setDarkMode(next); localStorage.setItem('uti-painel:theme', next?'dark':'light'); document.documentElement.classList.toggle('dark',next); document.documentElement.classList.toggle('light',!next) }} className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-muted" aria-label={darkMode?'Ativar modo claro':'Ativar modo noturno'} title={darkMode?'Modo claro':'Modo noturno'}>{darkMode?<Sun className="size-4"/>:<Moon className="size-4"/>}</button>
          <NovoPainelButton
            onConfirm={() => {
              removeAllLeitos()
              setGeracao((g) => g + 1)
            }}
          />
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-4 pb-24">
        <section
          aria-label="Dados do plantão"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-end"
        >
          <div className="sm:flex-1">
            <Field label="Data do plantão">
              <TextInput type="date" value={plantao.data} onChange={(data) => updatePlantao({ data })} />
            </Field>
          </div>
          <div className="sm:flex-1">
            <Segmented
              label="Tipo do plantão"
              value={plantao.turno}
              onChange={(turno) => updatePlantao({ turno })}
              options={[
                { value: 'Diurno', label: 'Diurno' },
                { value: 'Noturno', label: 'Noturno' },
              ]}
            />
          </div>
        </section>
        {LEITOS.map((n) => (
          <LeitoCard key={`${geracao}-${n}`} numero={n} hoje={hoje} active={leitoAtivo===n} onToggle={(x)=>setLeitoAtivo(v=>{const next=v===x?null:x;setIniciaisAtivas(next?loadLeito(next)?.data?.iniciais??'':'');return next})} onJump={irParaLeito} />
        ))}
        {leitoAtivo && <button type="button" onClick={()=>setNavegador(true)} className="fixed left-1/2 top-[70px] z-30 -translate-x-1/2 rounded-full border border-primary/30 bg-card/95 px-4 py-2 text-xs font-bold text-primary shadow-lg backdrop-blur">LEITO {String(leitoAtivo).padStart(2,'0')}{iniciaisAtivas ? ' — '+iniciaisAtivas : ''}</button>}
        <button type="button" onClick={()=>setNavegador(true)} className="fixed bottom-5 right-4 z-30 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg">Ir para leito</button>
        {navegador && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={()=>setNavegador(false)}><div className="w-full max-w-md rounded-2xl bg-card p-4 shadow-2xl" onClick={e=>e.stopPropagation()}><div className="mb-4 flex items-center"><b className="flex-1 text-lg">Selecionar paciente / leito</b><button type="button" onClick={()=>setNavegador(false)} className="flex size-10 items-center justify-center rounded-full border"><X className="size-5"/></button></div><div className="grid grid-cols-5 gap-2">{LEITOS.map(n=><button key={n} type="button" onClick={()=>irParaLeito(n)} className={"h-12 rounded-lg border font-bold "+(leitoAtivo===n?'bg-primary text-primary-foreground':'bg-background')}>Leito {n}</button>)}</div>{leitoAtivo&&<button type="button" onClick={()=>{setLeitoAtivo(null);setNavegador(false)}} className="mt-3 h-11 w-full rounded-lg border font-semibold">Fechar leito atual</button>}</div></div>}
        <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <p className="mb-3 text-sm text-muted-foreground">Ao finalizar o plantão, gere o relatório com os problemas manejados, não manejados e as pendências ainda não confirmadas no checkout.</p>
          <div className="flex flex-col gap-2"><PrescricoesPlantaoButton plantao={plantao} /><ResumoPrescricaoProblemasButton plantao={plantao} /><EvolucaoPlantaoButton plantao={plantao} /><RelatorioPlantaoButton plantao={plantao} hoje={hoje} /></div>
        </section>
      </main>
    </div>
  )
}
