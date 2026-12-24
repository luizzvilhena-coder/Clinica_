'use client'
import type {LeitoState} from '@/lib/uti'
import {useState} from 'react'
import {itensPrescricaoPadrao,type ItemPadrao} from '@/lib/prescricao-padrao'
export function PrescricaoPadrao({onAdicionar,onClose,s}:{s?:LeitoState;onAdicionar:(itens:ItemPadrao[])=>void;onClose:()=>void}){
 const [itens,setItens]=useState(()=>itensPrescricaoPadrao(s))
 return <section aria-label="Selecionar prescrição padrão" className="my-2 space-y-2 rounded-md border border-primary/30 bg-background p-2 text-xs">
  <div className="flex items-center justify-between gap-2"><strong>PRESCRIÇÃO PADRÃO</strong><button data-p6-x type="button" aria-label="Fechar prescrição padrão" className="p6-fechar-clinico" onClick={onClose} data-p6-acao="fechar">×</button></div>
  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{itens.map(i=><label key={i.id} className="flex cursor-pointer items-center gap-2 rounded border bg-blue-50/50 px-2 py-1.5 font-semibold uppercase dark:bg-blue-950/20"><input type="checkbox" aria-label={'Incluir '+i.nome} checked={i.incluir} onChange={e=>setItens(xs=>xs.map(x=>x.id===i.id?{...x,incluir:e.target.checked}:i.grupo==='profilaxia'&&e.target.checked&&x.grupo==='profilaxia'?{...x,incluir:false}:x))}/><span>{i.nome}{i.dose?' '+i.dose:''}<b className="ml-1 text-blue-900 dark:text-blue-200">{i.sos===false?(i.grupo==='dieta'?'DIETA':i.grupo==='cuidado'?'CUIDADO':'DE HORÁRIO'):'SOS'}</b></span></label>)}</div>
  <div className="flex justify-end" data-p6-acoes="linha"><button type="button" disabled={!itens.some(i=>i.incluir)} className="rounded bg-primary px-3 py-1.5 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>onAdicionar(itens)} data-p6-acao="principal">Confirmar</button></div>
 </section>
}
