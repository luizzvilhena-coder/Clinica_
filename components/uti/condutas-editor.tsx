'use client'

import { useEffect, useRef, useState } from 'react'
import { copiarCondutasPorColunas } from '@/lib/copiar-condutas-colunas'

export function CondutasEditor({ value, onSave, compact = false }: { value: string[]; onSave: (value: string) => void; compact?: boolean }) {
  const serialized = (value || []).join('\n')
  const [draft, setDraft] = useState(serialized)
  const [copiaStatus,setCopiaStatus]=useState('')
  const [copiando,setCopiando]=useState(false)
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
    timerRef.current = window.setTimeout(() => onSaveRef.current(draft), 10000)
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
    setCopiaStatus('')
    // O salvamento é agrupado pelo temporizador para não rerenderizar todo o leito a cada tecla.
  }
  const copiar=async()=>{
    if(copiando)return
    setCopiando(true);setCopiaStatus('')
    try{const quantidade=await copiarCondutasPorColunas(draftRef.current);setCopiaStatus(quantidade?`Copiado: ${quantidade} conduta(s), uma por coluna. Cole na primeira célula do Excel.`:'Escreva uma conduta por linha antes de copiar.')}
    catch(e){setCopiaStatus(e instanceof Error?e.message:'Não foi possível copiar as condutas.')}
    finally{setCopiando(false)}
  }
  return <div className="min-w-0">
   <textarea
    aria-label="Condutas"
    rows={5}
    value={draft}
    onChange={event => change(event.target.value)}
    onBlur={save}
    placeholder={compact ? 'Escreva ou cole a conduta...' : 'Digite ou cole a conduta...'}
    className={`w-full resize-y rounded-md border border-border bg-background px-3 py-2 text-sm !normal-case !not-italic text-foreground ${compact ? 'min-h-28 lg:text-base' : 'min-h-28 p-3'}`}
  />
   <div className="mt-1 flex flex-wrap items-center gap-2">
    <button type="button" onClick={()=>void copiar()} disabled={copiando||!draft.trim()} title="Copiar cada linha de conduta para uma coluna separada do Excel" className="min-h-8 rounded-md border border-primary/40 bg-primary/5 px-2 py-1 text-xs font-semibold text-primary disabled:opacity-50">{copiando?'Copiando…':'Copiar por colunas'}</button>
    {copiaStatus&&<span role="status" className="text-xs text-muted-foreground">{copiaStatus}</span>}
   </div>
  </div>
}

