'use client'

import { useRef, useState } from 'react'
import { AlertTriangle, FilePlus2 } from 'lucide-react'

export function NovoPainelButton({ onConfirm }: { onConfirm: () => Promise<void> }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')

  const close = () => {
    ref.current?.close()
    setStep(1)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(1)
          setError('')
          ref.current?.showModal()
        }}
        className="flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
      >
        <FilePlus2 className="size-4" aria-hidden="true" />
        Novo painel
      </button>

      <dialog
        ref={ref}
        onClose={() => setStep(1)}
        aria-labelledby="novo-painel-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 id="novo-painel-title" className="text-base font-semibold">
                {step === 1 ? 'Iniciar novo painel?' : 'Tem certeza absoluta?'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {step === 1
                  ? 'Os 10 leitos serão apagados deste aparelho e do Supabase, inclusive nos outros dispositivos.'
                  : 'Esta ação não pode ser desfeita. Os dados de todos os leitos serão perdidos.'}
              </p>
            </div>
          </div>
          {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
          <p className="text-xs font-medium text-muted-foreground">Confirmação {step} de 2</p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              disabled={busy}
              autoFocus
              className="h-11 rounded-md border border-border px-4 text-sm font-medium transition-colors hover:bg-muted" data-p6-acao="cancelar"
            >
              Cancelar
            </button>
            {step === 1 ? (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-11 rounded-md bg-destructive/10 px-4 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/20" data-p6-acao="principal"
              >
                Continuar
              </button>
            ) : (
              <button
                key="confirmar"
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  setError('')
                  try { await onConfirm(); close() }
                  catch(e) { setError(e instanceof Error?e.message:'Não foi possível apagar no Supabase. Tente novamente.') }
                  finally { setBusy(false) }
                }}
                className="h-11 rounded-md bg-destructive px-4 text-sm font-semibold text-white transition-colors hover:bg-destructive/90" data-p6-acao="perigo"
              >
                {busy?'Apagando...':'Sim, apagar tudo'}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  )
}

