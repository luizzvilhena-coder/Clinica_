'use client'

import { useEffect, useRef, useState } from 'react'

export function CondutasEditor({ value, onSave, compact = false }: { value: string[]; onSave: (value: string) => void; compact?: boolean }) {
  const serialized = (value || []).join('\n')
  const [draft, setDraft] = useState(serialized)
  const onSaveRef = useRef(onSave)
  const draftRef = useRef(serialized)
  const timerRef = useRef<number | null>(null)
  onSaveRef.current = onSave

  useEffect(() => {
    setDraft(serialized)
  }, [serialized])

  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  useEffect(() => {
    timerRef.current = window.setTimeout(() => onSaveRef.current(draft), 350)
    return () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current) }
  }, [draft])

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    onSaveRef.current(draftRef.current)
  }, [])

  const save = () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); onSaveRef.current(draft) }
  const change = (next: string) => {
    draftRef.current = next
    setDraft(next)
    // Mantém o estado do pop-up e do tópico sincronizados imediatamente.
    // O autosave do leito continua responsável por confirmar no banco.
    onSaveRef.current(next)
  }
  return <textarea
    aria-label="Condutas"
    rows={5}
    value={draft}
    onChange={event => change(event.target.value)}
    onBlur={save}
    placeholder={compact ? 'Escreva ou cole a conduta...' : 'Digite ou cole a conduta...'}
    className={`w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm !normal-case !not-italic text-foreground ${compact ? 'min-h-28 lg:text-base' : 'min-h-28 p-3'}`}
  />
}

