'use client'

import { useEffect, useRef, useState } from 'react'

export function CondutasEditor({ value, onSave, compact = false }: { value: string[]; onSave: (value: string) => void; compact?: boolean }) {
  const serialized = (value || []).join('\n')
  const [draft, setDraft] = useState(serialized)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const latestRef = useRef(serialized)
  const onSaveRef = useRef(onSave)
  onSaveRef.current = onSave

  // Never overwrite text being typed with a delayed leito/polling snapshot.
  useEffect(() => {
    if (document.activeElement === fieldRef.current) return
    latestRef.current = serialized
    setDraft(serialized)
  }, [serialized])

  const commit = (text: string) => {
    latestRef.current = text
    setDraft(text)
    // Update the leito on EVERY keystroke, not after a debounce.
    onSaveRef.current(text)
  }

  return <textarea
    ref={fieldRef}
    aria-label="Condutas"
    rows={5}
    value={draft}
    onChange={event => commit(event.target.value)}
    onBlur={() => onSaveRef.current(latestRef.current)}
    placeholder={compact ? 'Escreva ou cole a conduta...' : 'Digite ou cole a conduta...'}
    className={`w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm !normal-case !not-italic text-foreground ${compact ? 'min-h-28 lg:text-base' : 'min-h-28 p-3'}`}
  />
}
