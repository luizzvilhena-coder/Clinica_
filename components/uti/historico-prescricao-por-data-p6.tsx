'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {formatarDataHoraRegistro} from '@/lib/plantao-atual'
import {datasHistoricoPrescricaoP6,historicoPrescricaoDaDataP6} from '@/lib/historico-prescricao-p6'
type PrescricaoSalva=NonNullable<LeitoState['prescricaoHistorico']>[number]
type AcrescimoSalvo=NonNullable<LeitoState['prescricaoAcrescimosHistorico']>[number]
export function HistoricoPrescricaoPorDataP6({s,onReplicar,onAdicionarAcrescimos,onPdfAcrescimo,onExcluirPrescricao}:{s:LeitoState;onReplicar:(registro:PrescricaoSalva)=>void;onAdicionarAcrescimos:(data:string)=>void;onPdfAcrescimo:(registro:AcrescimoSalvo)=>void;onExcluirPrescricao?:(registro:PrescricaoSalva)=>void}){
 const [escolhida,setEscolhida]=useState('')
 const datas=datasHistoricoPrescricaoP6(s),data=escolhida||datas[0]||''
 const {prescricoes,acrescimos}=historicoPrescricaoDaDataP6(s,data)
 return <section aria-label="Histórico de prescrições por data" className="mt-3 space-y-3 rounded border border-primary/30 p-3">
  <div className="flex flex-wrap items-end justify-between gap-2"><h3 className="text-sm font-bold">Histórico por data</h3><label className="min-w-0 text-xs font-semibold">Data do histórico<input aria-label="Data do histórico de prescrições" type="date" value={data} onChange={e=>setEscolhida(e.target.value)} className="mt-1 block min-h-10 max-w-full rounded border bg-background px-2"/></label></div>
  {!datas.length?<p className="text-sm text-muted-foreground">Nenhuma prescrição ou acréscimo salvo ainda.</p>:<>
   <p className="text-xs font-semibold">{data.split('-').reverse().join('/')} · {prescricoes.length} prescrição(ões) · {acrescimos.length} acréscimo(s) salvo(s)</p>
   {prescricoes.map((r,i)=><details key={r.id||r.salvoEm||r.data+':'+i} className="rounded border p-2 text-xs"><summary className="cursor-pointer font-semibold">Prescrição · {formatarDataHoraRegistro(r.salvoEm)} · {r.profissional||'Profissional não registrado'}{r.turno?' · '+r.turno:''}</summary><ol className="mt-2 list-decimal space-y-1 pl-5">{r.itens.map((texto,i)=><li key={i} className="whitespace-pre-wrap">{texto}</li>)}</ol><div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>onReplicar(r)}>Replicar esta prescrição</button>{onExcluirPrescricao&&<button type="button" aria-label={'Apagar prescrição de '+r.data} className="rounded border border-destructive/40 px-3 py-2 text-destructive" onClick={()=>onExcluirPrescricao(r)}>Apagar</button>}</div></details>)}
   {acrescimos.map(r=><details key={r.id} className="rounded border p-2 text-xs"><summary className="cursor-pointer font-semibold">Acréscimos · {formatarDataHoraRegistro(r.geradoEm)}{r.profissional?' · '+r.profissional:''}{r.turno?' · '+r.turno:''}</summary><ol className="mt-2 list-decimal space-y-1 pl-5">{r.itens.map((texto,i)=><li key={i} className="whitespace-pre-wrap">{texto}</li>)}</ol><div className="mt-2 flex flex-wrap justify-end gap-2"><button type="button" className="rounded border px-3 py-2 font-semibold" onClick={()=>onPdfAcrescimo(r)}>Gerar PDF do acréscimo</button></div></details>)}
   {acrescimos.length>0&&<div className="flex justify-end"><button type="button" className="rounded bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>onAdicionarAcrescimos(data)}>Adicionar acréscimos desta data</button></div>}
   {!prescricoes.length&&!acrescimos.length&&<p className="text-sm text-muted-foreground">Nenhum registro salvo nesta data.</p>}
  </>}
 </section>
}
