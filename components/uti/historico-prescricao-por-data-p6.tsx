'use client'
import {useState} from 'react'
import {ChevronDown} from 'lucide-react'
import type {LeitoState} from '@/lib/uti'
import {formatarDataHoraRegistro} from '@/lib/plantao-atual'
import {datasHistoricoPrescricaoP6,historicoPrescricaoDaDataP6} from '@/lib/historico-prescricao-p6'
type PrescricaoSalva=NonNullable<LeitoState['prescricaoHistorico']>[number]
type AcrescimoSalvo=NonNullable<LeitoState['prescricaoAcrescimosHistorico']>[number]
export function HistoricoPrescricaoPorDataP6({s,onReplicar,onAdicionarAcrescimos,onPdfAcrescimo,somentePrescricoes=false,somenteAcrescimos=false}:{somenteAcrescimos?:boolean;somentePrescricoes?:boolean;s:LeitoState;onReplicar:(registro:PrescricaoSalva)=>void;onAdicionarAcrescimos:(data:string)=>void;onPdfAcrescimo:(registro:AcrescimoSalvo)=>void}){
 const [escolhida,setEscolhida]=useState('')
 const datas=somenteAcrescimos?[...new Set((s.prescricaoAcrescimosHistorico||[]).map(r=>r.data))].sort().reverse():somentePrescricoes?[...new Set((s.prescricaoHistorico||[]).map(r=>r.data))].sort().reverse():datasHistoricoPrescricaoP6(s),data=escolhida||datas[0]||''
 const registros=historicoPrescricaoDaDataP6(s,data),prescricoes=somenteAcrescimos?[]:registros.prescricoes,acrescimos=somentePrescricoes?[]:registros.acrescimos
 const [aviso,setAviso]=useState('')
 const [registroAberto,setRegistroAberto]=useState<string|null>(null)
 const alternarRegistro=(chave:string)=>setRegistroAberto(atual=>atual===chave?null:chave)
 return <section aria-label="Histórico de prescrições por data" className={somentePrescricoes?"space-y-3":"mt-3 space-y-3 rounded border border-primary/30 p-3"}>
  <div className="flex flex-wrap items-end justify-between gap-2"><label className="min-w-0 text-xs font-semibold">Data do histórico<input aria-label="Data do histórico de prescrições" type="date" value={data} onChange={e=>{setEscolhida(e.target.value);setRegistroAberto(null)}} className="mt-1 block min-h-10 max-w-full rounded border bg-background px-2"/></label><h3 className="text-sm font-bold">{somenteAcrescimos?'PDFs de acréscimos por data':somentePrescricoes?'Últimas prescrições salvas':'Histórico por data'}</h3></div>
  {!datas.length?<p className="text-sm text-muted-foreground">{somenteAcrescimos?'Nenhum PDF de acréscimo gerado ainda.':'Nenhuma prescrição ou acréscimo salvo ainda.'}</p>:<>
   <p className="text-xs font-semibold">{data.split('-').reverse().join('/')} · {somenteAcrescimos?`${acrescimos.length} PDF(s) de acréscimos`: `${prescricoes.length} prescrição(ões) · ${acrescimos.length} acréscimo(s) salvo(s)`}</p>
   {prescricoes.map((r,i)=>{
    const chave='prescricao-'+(r.id||(r.salvoEm||r.data)+':'+i),aberto=registroAberto===chave
    return <article key={chave} className="rounded border p-2 text-xs">
     <button type="button" aria-expanded={aberto} className="flex w-full items-center justify-between gap-2 text-left font-semibold" onClick={()=>alternarRegistro(chave)}>
      <span>Prescrição · {formatarDataHoraRegistro(r.salvoEm)} · {r.profissional||'Profissional não registrado'}{r.turno?' · '+r.turno:''}</span>
      <ChevronDown aria-hidden="true" className={aberto?'size-4 shrink-0 rotate-180':'size-4 shrink-0'}/>
     </button>
     {aberto&&<>
      <ol className="mt-2 list-decimal space-y-1 pl-5">{r.itens.map((texto,i)=><li key={i} className="whitespace-pre-wrap">{texto}</li>)}</ol>
      <div className="mt-2 flex flex-wrap justify-end gap-2" data-p6-acoes="linha">
       <button type="button" className="rounded border px-3 py-2 font-semibold" onClick={async()=>{try{await navigator.clipboard.writeText(r.itens.join('\n').toLocaleUpperCase('pt-BR'));setAviso('Prescrição copiada.')}catch{setAviso('Não foi possível copiar a prescrição.')}}} data-p6-acao="secundaria">Copiar</button>
       <button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>onReplicar(r)} data-p6-acao="principal">Replicar esta prescrição</button>
      </div>
     </>}
    </article>
   })}
   {acrescimos.map(r=>{
    const chave='acrescimo-'+r.id,aberto=registroAberto===chave
    return <article key={chave} className="rounded border p-2 text-xs">
     <button type="button" aria-expanded={aberto} className="flex w-full items-center justify-between gap-2 text-left font-semibold" onClick={()=>alternarRegistro(chave)}>
      <span>Acréscimos · {formatarDataHoraRegistro(r.geradoEm)}{r.profissional?' · '+r.profissional:''}{r.turno?' · '+r.turno:''}</span>
      <ChevronDown aria-hidden="true" className={aberto?'size-4 shrink-0 rotate-180':'size-4 shrink-0'}/>
     </button>
     {aberto&&<>
      <ol className="mt-2 list-decimal space-y-1 pl-5">{r.itens.map((texto,i)=><li key={i} className="whitespace-pre-wrap">{texto}</li>)}</ol>
      <div className="mt-2 flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>onPdfAcrescimo(r)} data-p6-acao="documento">Gerar PDF do acréscimo</button></div>
     </>}
    </article>
   })}
   {acrescimos.length>0&&<div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>onAdicionarAcrescimos(data)} data-p6-acao="incluir">Adicionar acréscimos desta data</button></div>}
   {!prescricoes.length&&!acrescimos.length&&<p className="text-sm text-muted-foreground">Nenhum registro salvo nesta data.</p>}
  </>}
  {aviso&&<p role="status" className="text-xs">{aviso}</p>}
 </section>
}


