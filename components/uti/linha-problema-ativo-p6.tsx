import type {ProblemaVisivelP6} from '@/lib/problemas-ativos-p6'

export function LinhaProblemaAtivoP6({item,somenteLeitura=false,onMarcar,onExcluir}:{item:ProblemaVisivelP6;somenteLeitura?:boolean;onMarcar:(valor:boolean)=>void;onExcluir:()=>void}){
 return <div className="p6-problema-linha flex min-w-0 items-center gap-1.5 rounded border border-border px-2 py-1">
  <label className="flex min-w-0 flex-1 items-center gap-1.5">
   <input type="checkbox" className="shrink-0" aria-label={'Marcar '+item.nome+' como manejado'} checked={item.manejado} disabled={somenteLeitura} onChange={e=>onMarcar(e.target.checked)}/>
   <span className={'min-w-0 break-words'+(item.manejado?' line-through opacity-60':'')}>{item.nome}{item.valor&&<span className="font-semibold"> · {item.valor}</span>}</span>
  </label>
  <button type="button" className="p6-problema-excluir ml-auto shrink-0 rounded border border-destructive/40 px-1.5 py-0.5 text-xs text-destructive" disabled={somenteLeitura} aria-label={'Excluir problema '+item.nome} onClick={()=>{if(window.confirm('Excluir da lista de problemas ativos: '+item.nome+'?'))onExcluir()}} data-p6-acao="perigo">Excluir</button>
 </div>
}
