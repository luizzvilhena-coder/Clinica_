'use client'

import type { ReactNode } from 'react'
import { useId, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

const controlBase =
  'w-full rounded-md border border-input bg-card px-3 text-base text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25'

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
  return (
    <label className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <span className="text-sm font-medium text-foreground">{label}</span>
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
    <div className="flex flex-col gap-1">
      <input
        type={type}
        inputMode={type === 'number' ? 'decimal' : undefined}
        value={value}
        step={step}
        min={min}
        max={max}
        placeholder={placeholder}
        aria-label={ariaLabel}
        onChange={(e) => onChange(type === 'text' ? e.target.value.toUpperCase() : e.target.value)}
        className={cn(controlBase, 'h-11', className)}
      />
      {type === 'date' && value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="self-start text-xs font-medium text-muted-foreground underline underline-offset-2"
        >
          Limpar data
        </button>
      ) : null}
    </div>
  )
}

export function TextArea({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  'aria-label'?: string
}) {
  return (
    <textarea
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      rows={3}
      onChange={(e) => onChange(e.target.value.toUpperCase())}
      className={cn(controlBase, 'min-h-24 py-2')}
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
      className={cn(controlBase, 'h-11 appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9')}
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
}: {
  label: string
  value: T
  onChange: (v: T) => void
  options: readonly { value: T; label: string }[]
}) {
  const id = useId()
  return (
    <div role="radiogroup" aria-labelledby={id} className="flex min-w-0 flex-col gap-1.5">
      <span id={id} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <div className="flex rounded-md border border-input bg-muted p-1">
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
                'h-9 flex-1 rounded-[calc(var(--radius)-4px)] text-sm font-medium transition-colors',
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
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
  children?: ReactNode
}) {
  const [open, setOpen] = useState(true)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Segmented label={label} value={value ? 'sim' : 'nao'} onChange={(v) => { const yes = v === 'sim'; onChange(yes); if (yes) setOpen(true) }} options={YES_NO} />
        </div>
        {value && children ? (
          <button type="button" aria-label={open ? `Recolher ${label}` : `Abrir ${label}`} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-muted">
            <ChevronDown className={cn('size-5 transition-transform', open && 'rotate-180')} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {value && children && open ? <SubBox>{children}</SubBox> : null}
    </div>
  )
}

export function SubBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-r-md border-l-4 border-primary bg-muted/60 p-3', className)}>
      {children}
    </div>
  )
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 | 5 }) {
  return (
    <div
      className={cn(
        'grid gap-3',
        cols === 2 && 'grid-cols-2',
        cols === 3 && 'grid-cols-2 sm:grid-cols-3',
        cols === 5 && 'grid-cols-3 sm:grid-cols-5',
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
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 shrink-0 accent-[var(--primary)]"
      />
      <span className="leading-snug">{children}</span>
    </label>
  )
}

export function Section({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const bodyId = useId()
  return (
    <section className="flex flex-col gap-4">
      <h3 className="border-b border-border">
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((v) => !v)} className="flex min-h-11 w-full items-center gap-2 pb-2 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="flex size-5 items-center justify-center rounded bg-primary/10 text-[11px] text-primary">{index}</span>
          <span className="min-w-0 flex-1">{title}</span>
          <ChevronDown className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h3>
      <div id={bodyId} hidden={!open} className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

export function Result({ tone = 'danger', children }: { tone?: 'danger' | 'success'; children: ReactNode }) {
  return (
    <p
      className={cn(
        'text-sm font-semibold tabular-nums',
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
        'flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-xs font-semibold',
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
