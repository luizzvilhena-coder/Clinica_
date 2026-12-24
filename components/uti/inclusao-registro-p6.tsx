import type {ReactNode} from 'react'

type Props={
  children:ReactNode
  rotulo:string
  onAdicionar:()=>void
  desabilitado?:boolean
  aberto?:boolean
}

export function InclusaoRegistroP6({children,rotulo,onAdicionar,desabilitado,aberto}:Props){
  return <div className="p6-inclusao-registro grid min-w-0 items-end gap-2">
    <div className="min-w-0">{children}</div>
    <button type="button" data-p6-ui-keep="true" aria-label={rotulo} aria-expanded={aberto}
      disabled={desabilitado} onClick={onAdicionar}
      className="rounded-md bg-primary px-2 text-xs font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="incluir">+ Adicionar</button>
  </div>
}
