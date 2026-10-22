'use client'

import { Children, isValidElement } from 'react'
import type { ReactNode } from 'react'
import { useId, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

const upperCompletedWords=(value:string)=>value.replace(/\S+(?=\s)/gu,word=>word.toLocaleUpperCase('pt-BR'))

const controlBase =
  'min-w-0 w-full max-w-full rounded-md border border-input bg-card px-2.5 text-base font-normal italic uppercase text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25'

type Option = string | { value: string; label: string }

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  const [visitedEmpty,setVisitedEmpty]=useState(true)
  const control=Children.toArray(children).find(child=>isValidElement(child)&&'value' in (child.props as object))
  const currentValue=control&&isValidElement(control)?(control.props as {value?:unknown}).value:undefined
  const showRequired=currentValue===undefined?visitedEmpty:String(currentValue??'').trim()===''
  return (
    <label className={cn('flex min-w-0 flex-col gap-1', className)} onBlurCapture={e=>{const target=e.target;if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement){if(target instanceof HTMLInputElement&&['checkbox','radio','button'].includes(target.type))return;setVisitedEmpty(!target.value.trim())}}} onChangeCapture={e=>{const target=e.target;if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement){setVisitedEmpty(!target.value.trim())}}}>
      <span className="!text-lg font-bold uppercase text-foreground">{label}{showRequired&&<span className="ml-1 font-bold text-red-600" aria-label="Campo visitado e vazio">*</span>}</span>
      {children}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  type = 'text',
  placeholder,
  step,
  min,
  max,
  className,
  'aria-label': ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  type?: 'text' | 'number' | 'date'
  placeholder?: string
  step?: string
  min?: number
  max?: number
  className?: string
  'aria-label'?: string
}) {
  return (
    <div className={type === 'date' ? 'flex min-w-0 items-center gap-1' : 'min-w-0'}>
    <input
      type={type}
      inputMode={type === 'number' ? 'decimal' : undefined}
      value={value}
      step={step}
      min={min}
      max={max}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      onBlur={(e)=>{if(type==='text')onChange(e.target.value.toLocaleUpperCase('pt-BR'))}}
      onKeyDown={(e)=>{if(type==='text'&&e.key==='Enter'){e.preventDefault();onChange(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}}
      className={cn(controlBase, 'h-10', className)}
    />
    {type === 'date' && <button type="button" aria-label="Zerar data e deixar sem registro" title="Zerar data — deixar sem registro" onClick={() => onChange('')} className="h-10 shrink-0 rounded-md border border-border px-2 text-base font-normal italic" disabled={!value}>Limpar</button>}
    </div>
  )
}

export function TextArea({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
  compact = false,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  'aria-label'?: string
  compact?: boolean
}) {
  return (
    <textarea
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      rows={compact ? 2 : 3}
      onChange={(e) => onChange(e.target.value)}
      onBlur={(e)=>onChange(e.target.value.toLocaleUpperCase('pt-BR'))}
      onKeyDown={(e)=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();onChange(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}}
      className={cn(controlBase, compact ? 'min-h-12 py-1.5 resize-y' : 'min-h-20 py-2')}
    />
  )
}

export function SelectInput({
  value,
  onChange,
  options,
  placeholder,
  'aria-label': ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  options: readonly Option[]
  placeholder?: string
  'aria-label'?: string
}) {
  return (
    <select
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
      className={cn(controlBase, 'h-10 appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9')}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
      }}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o
        return (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        )
      })}
    </select>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  pending = false,
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: string }[]
  pending?: boolean
}) {
  const id = useId()
  return (
    <div role="radiogroup" aria-labelledby={id} className="flex min-w-0 flex-col gap-1.5">
      <span id={id} className="!text-lg font-bold text-foreground">
        {label}{pending && <span className="p6-pending-star ml-1" aria-label="PREENCHIMENTO PENDENTE">*</span>}
      </span>
      <div className="flex w-fit max-w-full rounded-md border border-input bg-muted p-1">
        {options.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(o.value)}
              className={cn(
                'h-10 min-w-12 rounded-[calc(var(--radius)-4px)] px-2 text-base font-normal italic uppercase transition-colors',
                active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const YES_NO = [
  { value: 'nao', label: 'Não' },
  { value: 'sim', label: 'Sim' },
] as const

export function YesNo({
  label,
  value,
  onChange,
  children,
  pending = false,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
  children?: ReactNode
  pending?: boolean
}) {
  const [detailsOpen, setDetailsOpen] = useState(true)
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border/60 p-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0">
          <Segmented pending={pending} label={label} value={value ? 'sim' : 'nao'} onChange={(v) => { const yes=v === 'sim'; onChange(yes); if (yes) setDetailsOpen(true) }} options={YES_NO} />
        </div>
        {value && children ? (
          <button type="button" onClick={() => setDetailsOpen(v => !v)} aria-expanded={detailsOpen} className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card" aria-label={detailsOpen ? 'Recolher detalhes' : 'Expandir detalhes'}>
            <ChevronDown className={cn('size-4 transition-transform', detailsOpen && 'rotate-180')} />
          </button>
        ) : null}
      </div>
      {value && children && detailsOpen ? <SubBox>{children}</SubBox> : null}
    </div>
  )
}

export function SubBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-r-md border-l-2 border-primary bg-muted/60 p-2', className)}>
      {children}
    </div>
  )
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 | 5 }) {
  return (
    <div
      className={cn(
        'grid min-w-0 gap-1.5 [&>*]:min-w-0',
        cols === 2 && 'grid-cols-2',
        cols === 3 && 'grid-cols-2 sm:grid-cols-3',
        cols === 5 && 'grid-cols-2 min-[380px]:grid-cols-3 sm:grid-cols-5',
      )}
    >
      {children}
    </div>
  )
}

export function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  children: ReactNode
}) {
  return (
    <label className="flex min-w-0 min-h-10 cursor-pointer items-start gap-2 text-base font-normal italic uppercase">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 accent-[var(--primary)]"
      />
      <span className="min-w-0 break-words leading-snug">{children}</span>
    </label>
  )
}

/** The numbered bed topic is the only accordion; keep its form always visible when expanded. */
export function Section({ index: _index, title: _title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <section className="w-full min-w-0 self-start rounded-lg border border-border bg-card shadow-sm">
      <div className="flex min-w-0 flex-col gap-2 p-2 [&>*]:min-w-0">{children}</div>
    </section>
  )
}

export function Result({ tone = 'danger', children }: { tone?: 'danger' | 'success'; children: ReactNode }) {
  return (
    <p
      className={cn(
        'text-base font-normal italic uppercase tabular-nums',
        tone === 'danger' ? 'text-destructive' : 'text-success',
      )}
      aria-live="polite"
    >
      {children}
    </p>
  )
}

export function Alert({
  tone = 'warning',
  children,
}: {
  tone?: 'warning' | 'danger' | 'info' | 'success'
  children: ReactNode
}) {
  const Icon = tone === 'info' ? Info : tone === 'success' ? CheckCircle2 : AlertTriangle
  return (
    <p
      role={tone === 'info' || tone === 'success' ? undefined : 'alert'}
      className={cn(
        'flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-base font-normal italic',
        tone === 'warning' && 'border-warning/40 bg-warning/15 text-warning-foreground',
        tone === 'danger' && 'border-destructive/40 bg-destructive/10 text-destructive',
        tone === 'info' && 'border-primary/20 bg-primary/5 text-primary',
        tone === 'success' && 'border-success/40 bg-success/10 text-success',
      )}
    >
      <Icon className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export function AutoCompleteInput({ value, onChange, options, placeholder, ariaLabel }: { value:string; onChange:(v:string)=>void; options:readonly string[]; placeholder?:string; ariaLabel?:string }) {
  const [focused,setFocused]=useState(false)
  const [selected,setSelected]=useState('')
  const [activeIndex,setActiveIndex]=useState(0)
  const listId=useId()
  const q=value.trim().toLowerCase()
  const exact=options.some(x=>x.toLowerCase()===q)
  const filtered=focused && q && !exact && value!==selected ? options.filter(x=>x.toLowerCase().includes(q)).slice(0,8) : []
  const choose=(option:string)=>{
    onChange(option.toUpperCase())
    setSelected(option.toUpperCase())
    setFocused(false)
    setActiveIndex(0)
  }
  return <div className="relative min-w-0">
    <input className={cn(controlBase,'h-10')} value={value} aria-label={ariaLabel} placeholder={placeholder}
      role="combobox" aria-autocomplete="list" aria-expanded={filtered.length>0}
      aria-controls={filtered.length>0?listId:undefined}
      aria-activedescendant={filtered.length>0?listId+'-option-'+activeIndex:undefined}
      onFocus={()=>setFocused(true)}
      onBlur={e=>{
        // Keep the controlled value identical to what was typed while the
        // field is focused. Uppercasing on every keydown caused Chrome/tablet
        // input composition to replay characters and appear duplicated.
        const typed=e.currentTarget.value
        const normalized=typed.toLocaleUpperCase('pt-BR')
        if(typed!==normalized)onChange(normalized)
        setTimeout(()=>setFocused(false),120)
      }}
      onChange={e=>{setSelected('');setActiveIndex(0);onChange(e.target.value)}}
      onKeyDown={e=>{
        if(!filtered.length){if(e.key==='ArrowDown'){setFocused(true);setActiveIndex(0)}return}
        if(e.key==='ArrowDown'){e.preventDefault();setActiveIndex(i=>(i+1)%filtered.length)}
        else if(e.key==='ArrowUp'){e.preventDefault();setActiveIndex(i=>(i-1+filtered.length)%filtered.length)}
        else if(e.key==='Enter'){e.preventDefault();choose(filtered[activeIndex]||filtered[0])}
        else if(e.key==='Escape'){e.preventDefault();setFocused(false);setActiveIndex(0)}
      }} />
    {filtered.length>0 && <div id={listId} role="listbox" className="absolute z-40 mt-1 max-h-48 w-full overflow-auto rounded-md border border-border bg-card shadow-xl">
      {filtered.map((x,i)=><button id={listId+'-option-'+i} key={x} type="button" role="option" aria-selected={i===activeIndex}
        onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActiveIndex(i)} onClick={()=>choose(x)}
        className={cn("block w-full border-b border-border/50 px-2.5 py-2 text-left text-base font-normal italic uppercase last:border-0 hover:bg-muted",i===activeIndex&&"bg-muted")}>{x}</button>)}
    </div>}
  </div>
}
