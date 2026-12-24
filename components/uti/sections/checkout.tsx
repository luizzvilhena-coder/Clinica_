'use client'

import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { checkoutItens } from '@/lib/uti'
import { cn } from '@/lib/utils'
import { Section } from '../form'
import type { SectionProps } from '../types'

export function Checkout({ s, update, hoje }: SectionProps) {
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const itens = checkoutItens(s, hoje)
  const feitos = itens.filter((i) => s.checkout[i.id]).length

  const marcar = (id: string, v: boolean) => {
    update((st) => ({ ...st, checkout: { ...st.checkout, [id]: v } }))
    setConfirmando(null)
  }

  return (
    <Section index={8} title="Checkout de Pendências">
      <p className="text-[9px] text-muted-foreground tabular-nums">
        {feitos} de {itens.length} concluídas
      </p>
      <ul className="grid grid-cols-3 gap-1 items-start [&>li]:min-w-0">
        {itens.map((item) => {
          const ok = !!s.checkout[item.id]
          const pedindo = confirmando === item.id
          return (
            <li
              key={item.id}
              className={cn(
                'flex min-w-0 flex-col gap-1 rounded border p-1 transition-colors',
                ok ? 'border-success/40 bg-success/10' : 'border-border bg-card',
              )}
            >
              <div className="flex min-w-0 items-start gap-1">
                {ok ? (
                  <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 size-3 shrink-0 text-destructive" aria-hidden="true" />
                )}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-[9px] font-semibold leading-tight break-words">{item.titulo}</span>
                  {item.detalhe && <span className="text-[8px] text-muted-foreground">{item.detalhe}</span>}
                  <span className={cn('text-[9px] font-semibold', ok ? 'text-success' : 'text-destructive')}>
                    {ok ? 'Pendência sanada' : 'Aguarda pendência'}
                  </span>
                </div>
              </div>

              {pedindo ? (
                <div className="flex flex-col gap-1 rounded-md border border-warning/40 bg-warning/15 p-1.5">
                  <p className="text-[9px] font-medium text-warning-foreground">
                    {ok ? `Reabrir "${item.titulo}"?` : `Confirma que "${item.titulo}" foi realizada?`}
                  </p>
                  <div className="flex gap-1" data-p6-acoes="linha">
                    <button
                      type="button"
                      onClick={() => setConfirmando(null)}
                      className="h-8 flex-1 rounded-md border border-border bg-card text-[9px] font-medium" data-p6-acao="cancelar"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => marcar(item.id, !ok)}
                      className={cn(
                        'min-h-7 flex-1 rounded-md text-[9px] font-semibold text-white',
                        ok ? 'bg-destructive' : 'bg-success',
                      )} data-p6-acao="principal"
                    >
                      {ok ? 'Sim, reabrir' : 'Sim, confirmar'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmando(item.id)}
                  className={cn(
                    'min-h-7 rounded px-0.5 py-1 text-[8px] leading-tight font-semibold',
                    ok
                      ? 'border border-border bg-card text-muted-foreground'
                      : 'bg-primary text-primary-foreground',
                  )} data-p6-acao="principal"
                >
                  {ok ? 'Desfazer' : 'Concluir'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

