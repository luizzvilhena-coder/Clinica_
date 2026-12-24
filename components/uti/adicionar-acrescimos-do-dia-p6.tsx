'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {acrescimosDoDiaP6,type ItemAcrescimoDoDiaP6} from '@/lib/prescricao-acrescimos-p6'

export function AdicionarAcrescimosDoDiaP6({s,dataInicial,onAdicionar,onFechar,formatar}:{s:LeitoState;dataInicial:string;onAdicionar:(itens:ItemAcrescimoDoDiaP6[])=>void;onFechar:()=>void;formatar:(item:ItemAcrescimoDoDiaP6)=>string}){
 const [data,setData]=useState(dataInicial),[excluidos,setExcluidos]=useState<Set<string>>(new Set())
 const itens=acrescimosDoDiaP6(s,data),selecionados=itens.filter(item=>!excluidos.has(item.id))
 return <section aria-label="Adicionar acréscimos do dia à prescrição" className="my-2 space-y-3 rounded border border-primary/40 bg-background p-3">
  <label className="block text-sm font-semibold">Data dos acréscimos<input aria-label="Data dos acréscimos a adicionar" type="date" value={data} onChange={e=>{setData(e.target.value);setExcluidos(new Set())}} className="mt-1 block min-h-10 max-w-full rounded border bg-background px-2"/></label>
  {itens.length?<div className="space-y-2">{itens.map(item=><label key={item.id} className="flex items-start gap-2 rounded border p-2 text-xs"><input type="checkbox" aria-label={'Adicionar '+item.texto} checked={!excluidos.has(item.id)} onChange={e=>setExcluidos(antes=>{const novo=new Set(antes);if(e.target.checked)novo.delete(item.id);else novo.add(item.id);return novo})}/><span className="min-w-0 whitespace-pre-wrap break-words">{formatar(item)}</span></label>)}</div>:<p className="text-sm text-muted-foreground">Nenhum acréscimo registrado para esta data.</p>}
  <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" onClick={onFechar} className="rounded border px-3 py-2 text-sm" data-p6-acao="cancelar">Cancelar</button><button type="button" disabled={!selecionados.length} onClick={()=>onAdicionar(selecionados)} className="rounded bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">Adicionar selecionados ({selecionados.length})</button></div>
 </section>
}
