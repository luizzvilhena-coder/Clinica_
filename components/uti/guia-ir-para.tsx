'use client'
import { useMemo, useState } from 'react'
import type { LeitoState } from '@/lib/uti'
const TOPICOS = [
  ['1','Identificação'],['saps3','SAPS 3'],['18','Evolução clínica'],['2','Suporte de O₂ e ventilatório'],['3','Sedação e avaliação neurológica'],['4','Drogas vasoativas'],['5','Dispositivos'],['6','Dieta e hidratação'],['7','Controles e sinais vitais'],['8','Laboratório e culturas'],['9','Profilaxias e antimicrobianos'],['10','Prescrição'],['11','Parecer de especialista'],['17','Exames de imagem'],['12','Problemas ativos'],['13','Pendências'],['14','Condutas'],['15','Metas'],['16','Desfecho'],
] as const
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
export function GuiaIrPara({aberta,onFechar,estados,onSelecionar}:{aberta:boolean;onFechar:()=>void;estados:Record<number,LeitoState>;onSelecionar:(numero:number,id:string)=>void}){
 const [busca,setBusca]=useState(''); const topics=useMemo(()=>TOPICOS.filter(([,label])=>!busca||norm(label).includes(norm(busca))),[busca]);
 if(!aberta)return null
 return <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-2" onClick={onFechar}><section role="dialog" aria-modal="true" className="max-h-[95dvh] w-full max-w-7xl overflow-y-auto rounded-xl border bg-card p-4 shadow-2xl" onClick={e=>e.stopPropagation()}><header className="mb-4 flex items-center justify-between"><div><h2 className="text-xl font-bold">IR PARA TÓPICO</h2><p className="text-sm text-muted-foreground">Escolha um tópico e qualquer leito.</p></div><button type="button" onClick={onFechar} className="rounded border px-4 py-2" data-p6-acao="secundaria">Fechar</button></header><input autoFocus value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Pesquisar tópico…" className="mb-4 h-12 w-full rounded border bg-background px-3"/><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{topics.map(([id,label])=><div key={id} className="rounded-lg border p-3"><h3 className="mb-2 font-bold">{label}</h3><div className="grid grid-cols-5 gap-1">{Array.from({length:10},(_,i)=>i+1).map(n=><button key={n} type="button" onClick={()=>onSelecionar(n,id)} className="rounded border px-2 py-2 text-xs font-bold hover:border-primary hover:bg-primary hover:text-primary-foreground" title={estados[n]?.nomeCompleto||estados[n]?.iniciais||`Leito ${n}`}>{n}</button>)}</div></div>)}</div></section></div>
}

