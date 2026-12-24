'use client'
import { useCampoTextoFluido } from './campo-texto-fluido'
import {buscarSugestoesP6,sugestaoExataP6} from '@/lib/busca-autocomplete-p6'

import { Children, isValidElement } from 'react'
import type { MouseEventHandler, ReactNode } from 'react'
import { useId, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

const controlBase =
  'p6-field-control min-w-0 w-full max-w-full rounded-md border border-input bg-card px-2.5 text-base font-normal text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25'

type Option = string | { value: string; label: string }

export function Field({
  label,
  children,
  className,
  optional = false,
}: {
  label: string
  optional?: boolean
  children: ReactNode
  className?: string
}) {
  const [visitedEmpty,setVisitedEmpty]=useState(true)
  const control=Children.toArray(children).find(child=>isValidElement(child)&&'value' in (child.props as object))
  const currentValue=control&&isValidElement(control)?(control.props as {value?:unknown}).value:undefined
  const showRequired=!optional&&(currentValue===undefined?visitedEmpty:String(currentValue??'').trim()==='')
  return (
    <label className={cn('flex min-w-0 flex-col gap-1', className)} onBlurCapture={e=>{const target=e.target;if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement){if(target instanceof HTMLInputElement&&['checkbox','radio','button'].includes(target.type))return;setVisitedEmpty(!target.value.trim())}}} onChangeCapture={e=>{const target=e.target;if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLSelectElement){setVisitedEmpty(!target.value.trim())}}}>
      <span className="p6-field-label text-sm font-semibold text-foreground">{label}{showRequired&&<span className="ml-1 font-bold text-red-600" aria-label="Campo visitado e vazio">*</span>}</span>
      {children}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  type = 'text',
  textoLivre = false,
  placeholder,
  step,
  min,
  max,
  className,
  normalizarAoConfirmar,
  'aria-label': ariaLabel,
}: {
  normalizarAoConfirmar?: (v:string)=>string
  value: string
  onChange: (v: string) => void
  type?: 'text' | 'number' | 'date'
  textoLivre?: boolean
  placeholder?: string
  step?: string
  min?: number
  max?: number
  className?: string
  'aria-label'?: string
}) {
  const campo = useCampoTextoFluido(value, onChange)
  const input = (
    <input
      type={type}
      {...(textoLivre&&type==='text'?{lang:'pt-BR',autoCorrect:'on',spellCheck:true,autoCapitalize:'sentences'}:{})}
      inputMode={type === 'number' ? 'decimal' : undefined}
      value={campo.texto}
      step={step}
      min={min}
      max={max}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => campo.digitar(e.target.value)}
      onBlur={e=>{if(normalizarAoConfirmar){const valor=normalizarAoConfirmar(e.currentTarget.value);if(valor!==e.currentTarget.value)campo.digitar(valor)}campo.confirmar()}}
      className={cn(controlBase, 'h-10', className)}
    />
  )
  return type === 'date'
    ? <DataComLimpar valor={campo.texto} rotulo={ariaLabel} onLimpar={()=>{campo.digitar('');campo.confirmar()}}>{input}</DataComLimpar>
    : <div className="min-w-0">{input}</div>
}

export function DataComLimpar({ children, valor, rotulo, onLimpar }: {
  children: ReactNode
  valor: string
  rotulo?: string
  onLimpar: () => void
}) {
  return (
    <div className="p6-data-com-limpar flex min-w-0 items-center gap-1">
      {children}
      <button type="button" data-p6-acao="perigo" disabled={!valor} onClick={onLimpar}
        aria-label={rotulo ? 'Limpar ' + rotulo : 'Zerar data e deixar sem registro'}
        title="Zerar data — deixar sem registro" className="shrink-0 rounded-md border border-border px-2">
        Limpar
      </button>
    </div>
  )
}

export function TextArea({
  value,
  onChange,
  placeholder,
  'aria-label': ariaLabel,
  compact = false,
  normalizarAoConfirmar,
}: {
  normalizarAoConfirmar?: (v:string)=>string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  'aria-label'?: string
  compact?: boolean
}) {
  const campo = useCampoTextoFluido(value, onChange)
  return (
    <textarea
      value={campo.texto}
      placeholder={placeholder}
      aria-label={ariaLabel}
      rows={compact ? 2 : 3}
      onChange={(e) => campo.digitar(e.target.value)}
      onBlur={e=>{if(normalizarAoConfirmar){const valor=normalizarAoConfirmar(e.currentTarget.value);if(valor!==e.currentTarget.value)campo.digitar(valor)}campo.confirmar()}}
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
      /* Use the browser's single native indicator. The former custom SVG
       * background could repeat on tablets and render a row of arrows. */
      className={cn(controlBase, 'h-10 pr-2')}
    >
      <option value="">{placeholder ?? "Sem seleção"}</option>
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
  const binario=options.some(o=>/^sim$/i.test(o.label.trim()))&&options.some(o=>/^(não|nao)$/i.test(o.label.trim()))
  const ordem=(label:string)=>/^sim$/i.test(label.trim())?1:/^(?:stop|não avaliado)$/i.test(label.trim())?2:0
  const visiveis=binario?options.filter(o=>o.value!==''&&!/^[—–-]$/.test(o.label.trim())).sort((a,b)=>ordem(a.label)-ordem(b.label)):options
  return (
    <div role="radiogroup" aria-labelledby={id} className={cn('flex min-w-0 flex-col gap-1.5',binario&&'p6-simnao')}>
      <span id={id} className="p6-field-label text-sm font-semibold text-foreground">
        {label}{pending && <span className="p6-pending-star ml-1" aria-label="PREENCHIMENTO PENDENTE">*</span>}
      </span>
      <div className={cn('flex w-fit max-w-full rounded-md border border-input bg-muted p-1',binario&&'p6-simnao-opcoes')}>
        {visiveis.map((o) => {
          const active = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(active ? '' as T : o.value)}
              className={cn(
                'h-10 min-w-12 rounded-[calc(var(--radius)-4px)] px-2 text-sm font-medium transition-colors',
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
  actions,
  inline = false,
  semResposta = false,
  onClear,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
  children?: ReactNode
  pending?: boolean
  actions?: ReactNode
  semResposta?: boolean
  onClear?: () => void
  inline?: boolean
}) {
  // Dados já preenchidos começam fechados, até abertura explícita.
  const [detailsOpen, setDetailsOpen] = useState(false)
  return (
    <div data-p6-frame="none" className={inline?"flex flex-row items-end gap-2 rounded-md border border-border/60 p-2 [&>*]:min-w-0":"flex flex-col gap-2 rounded-md border border-border/60 p-2"}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <Segmented pending={pending} label={label} value={semResposta ? '' : value ? 'sim' : 'nao'} onChange={(v) => { if(!v&&onClear){onClear();setDetailsOpen(false);return} const yes=v === 'sim'; onChange(yes); if (yes) setDetailsOpen(true) }} options={YES_NO} />
        </div>
        {!inline && value && children ? (
          <button type="button" onClick={() => setDetailsOpen(v => !v)} aria-expanded={detailsOpen} className="mb-1 flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-card" aria-label={detailsOpen ? 'Recolher detalhes' : 'Expandir detalhes'}>
            <ChevronDown className={cn('size-4 transition-transform', detailsOpen && 'rotate-180')} />
          </button>
        ) : null}
        {actions&&<div className="ml-auto flex min-w-0 flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      {value && children && (inline||detailsOpen) ? inline?<div className="min-w-0 flex-1">{children}</div>:<SubBox>{children}</SubBox> : null}
    </div>
  )
}

export function SubBox({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-p6-frame="none" className={cn('flex flex-col gap-2 rounded-r-md border-l-2 border-primary bg-muted/60 p-2', className)}>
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
    <label className="flex min-w-0 min-h-10 cursor-pointer items-start gap-2 text-base font-normal italic">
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
export function Section({ index: _index, title: _title, children, onClickCapture }: { index: number; title: string; children: ReactNode; onClickCapture?:MouseEventHandler<HTMLElement> }) {
  return (
    <section data-p6-frame="none" className="p6-section-body w-full min-w-0 self-start" onClickCapture={onClickCapture}>
      <div className="flex min-w-0 flex-col gap-2 p-2 [&>*]:min-w-0">{children}</div>
    </section>
  )
}

export function Result({ tone = 'danger', children }: { tone?: 'danger' | 'success'; children: ReactNode }) {
  return (
    <p
      className={cn(
        'text-base font-normal italic tabular-nums',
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

export function AutoCompleteInput({ value, onChange, options, placeholder, ariaLabel, inlineSuggestions=false, autoFocus=false, confirmarAoPausar=true, atualizarAoDigitar=false, sugestoesIniciais=[] }: { confirmarAoPausar?:boolean; atualizarAoDigitar?:boolean; value:string; onChange:(v:string)=>void; options:readonly string[]; placeholder?:string; ariaLabel?:string; inlineSuggestions?:boolean; autoFocus?:boolean; sugestoesIniciais?:readonly string[] }) {
  const campo=useCampoTextoFluido(value,onChange,confirmarAoPausar)
  const [focused,setFocused]=useState(false)
  const [selected,setSelected]=useState('')
  const [activeIndex,setActiveIndex]=useState(0)
  const listId=useId()
  const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
  const q=normalize(campo.texto.trim())
  const exact=sugestaoExataP6(options,campo.texto)
  const filtered=focused ? (!q?sugestoesIniciais:(inlineSuggestions||!exact)&&campo.texto!==selected?buscarSugestoesP6(options,campo.texto):[]) : []
  const choose=(option:string)=>{
    campo.digitar(option)
    campo.confirmar()
    setSelected(option)
    setFocused(false)
    setActiveIndex(0)
  }
  return <div className="relative min-w-0">
    <input className={cn(controlBase,'h-10')} data-p6-digitacao-prescricao={!confirmarAoPausar||undefined} value={campo.texto} autoFocus={autoFocus} aria-label={ariaLabel} placeholder={placeholder}
      role="combobox" aria-autocomplete="list" aria-expanded={filtered.length>0}
      aria-controls={filtered.length>0?listId:undefined}
      aria-activedescendant={filtered.length>0?listId+'-option-'+activeIndex:undefined}
      onFocus={()=>setFocused(true)}
      onBlur={e=>{
        campo.confirmar()
        setTimeout(()=>setFocused(false),120)
      }}
      onChange={e=>{setSelected('');setActiveIndex(0);campo.digitar(e.target.value);if(atualizarAoDigitar)campo.confirmar()}}
      onKeyDown={e=>{
        if(e.key==='Enter'){
          // Enter confirma a sugestão ativa e nunca envia o formulário nem
          // pula para o próximo campo enquanto o usuário escolhe o remédio.
          e.preventDefault()
          e.stopPropagation()
          const query=normalize(e.currentTarget.value.trim())
          if(!query)return
          const sugestoes=buscarSugestoesP6(options,e.currentTarget.value)
          const match=sugestoes[activeIndex]||sugestoes[0]
          if(match)choose(match)
          else if(!confirmarAoPausar)campo.confirmar()
          return
        }
        if(!filtered.length){if(e.key==='ArrowDown'){setFocused(true);setActiveIndex(0)}return}
        if(e.key==='ArrowDown'){e.preventDefault();setActiveIndex(i=>(i+1)%filtered.length)}
        else if(e.key==='ArrowUp'){e.preventDefault();setActiveIndex(i=>(i-1+filtered.length)%filtered.length)}
        else if(e.key==='Escape'){e.preventDefault();setFocused(false);setActiveIndex(0)}
      }} />
    {filtered.length>0 && <div id={listId} role="listbox" className={cn(inlineSuggestions?"relative":"absolute","z-40 mt-1 max-h-48 w-full overflow-auto rounded-md border border-border bg-card shadow-xl")}>
      {filtered.map((x,i)=><button id={listId+'-option-'+i} key={x} type="button" role="option" aria-selected={i===activeIndex}
        onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActiveIndex(i)} onClick={()=>choose(x)}
        className={cn("block w-full border-b border-border/50 px-2.5 py-2 text-left text-sm font-normal italic last:border-0 hover:bg-muted",i===activeIndex&&"bg-muted")}>{x}</button>)}
    </div>}
  </div>
}




/** Cancelar e Salvar juntos à direita, sem depender das regras gerais do painel. */
export function alinharAcoesDireitaP6(el:HTMLDivElement|null){
 if(!el)return
 for(const [k,v] of Object.entries({display:'flex','flex-direction':'row','flex-wrap':'wrap','justify-content':'flex-end','align-items':'center',width:'100%','max-width':'100%','min-width':'0','grid-column':'1 / -1','margin-inline-start':'auto','margin-inline-end':'0',gap:'8px'}))el.style.setProperty(k,v,'important')
 Array.from(el.children).forEach((b,i)=>{if(b instanceof HTMLButtonElement)for(const [k,v]of Object.entries({width:'auto',flex:'0 1 auto',margin:'0',float:'none',order:String(i+1)}))b.style.setProperty(k,v,'important')})
}
