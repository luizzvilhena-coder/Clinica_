'use client'

import { useEffect, useState } from 'react'
import { Activity } from 'lucide-react'
import { loadPlantao, removeAllLeitos, savePlantao, type Plantao } from '@/lib/leito-storage'
import { todayISO } from '@/lib/uti'
import { Field, Segmented, TextInput } from './form'
import { LeitoCard } from './leito-card'
import { NovoPainelButton } from './novo-painel-button'
import { RelatorioPlantaoButton } from './relatorio-plantao'
import { EvolucaoPlantaoButton } from './evolucao-plantao'

const LEITOS = Array.from({ length: 10 }, (_, i) => i + 1)

export function Painel() {
  const [geracao, setGeracao] = useState(0)
  const [plantao, setPlantao] = useState<Plantao>({ data: '', turno: '' })
  const [hojeReal, setHojeReal] = useState('')

  useEffect(() => {
    const hoje = todayISO()
    setHojeReal(hoje)
    setPlantao(loadPlantao() ?? { data: hoje, turno: '' })
  }, [])

  const updatePlantao = (patch: Partial<Plantao>) =>
    setPlantao((p) => {
      const next = { ...p, ...patch }
      savePlantao(next)
      return next
    })

  const hoje = plantao.data || hojeReal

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
          <NovoPainelButton
            onConfirm={() => {
              removeAllLeitos()
              setGeracao((g) => g + 1)
            }}
          />
        </div>
      </header>
      <main className="mx-auto flex max-w-3xl flex-col gap-3 px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
          <LeitoCard key={`${geracao}-${n}`} numero={n} hoje={hoje} />
        ))}
        <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <p className="mb-3 text-sm text-muted-foreground">Ao finalizar o plantão, gere o relatório com os problemas manejados, não manejados e as pendências ainda não confirmadas no checkout.</p>
          <div className="flex flex-col gap-2"><RelatorioPlantaoButton plantao={plantao} hoje={hoje} /><EvolucaoPlantaoButton plantao={plantao} /></div>
        </section>
      </main>
    </div>
  )
}
