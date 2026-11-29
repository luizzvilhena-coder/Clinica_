'use client'
import {useState} from 'react'
import {itensPrescricaoPadrao,type ItemPadrao} from '@/lib/prescricao-padrao'
export function PrescricaoPadrao({onAdicionar,onClose}:{onAdicionar:(itens:ItemPadrao[])=>void;onClose:()=>void}){
 const [itens,setItens]=useState(itensPrescricaoPadrao)
 return <section aria-label="Selecionar prescrição padrão SOS" className="my-2 space-y-2 rounded-md border border-primary/30 bg-background p-2 text-xs">
  <div className="flex items-center justify-between gap-2"><strong>PRESCRIÇÃO PADRÃO — SOS</strong><button type="button" aria-label="Fechar prescrição padrão" className="rounded border px-2 py-1" onClick={onClose}>×</button></div>
  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{itens.map(i=><label key={i.id} className="flex cursor-pointer items-center gap-2 rounded border bg-blue-50/50 px-2 py-1.5 font-semibold uppercase dark:bg-blue-950/20"><input type="checkbox" aria-label={'Incluir '+i.nome} checked={i.incluir} onChange={e=>setItens(xs=>xs.map(x=>x.id===i.id?{...x,incluir:e.target.checked}:x))}/>{i.nome}{i.dose?' '+i.dose:''}</label>)}</div>
  <button type="button" disabled={!itens.some(i=>i.incluir)} className="rounded bg-primary px-3 py-1.5 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>onAdicionar(itens)}>ADICIONAR SELECIONADAS</button>
 </section>
}
