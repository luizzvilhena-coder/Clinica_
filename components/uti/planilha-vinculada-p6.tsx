'use client'
import {useEffect,useState} from 'react'
import type {PlanilhaPaciente} from '@/lib/planilha-clinica'
export function PlanilhaVinculadaP6({dados}:{dados?:PlanilhaPaciente}){
 const [aberta,setAberta]=useState(false)
 useEffect(()=>setAberta(false),[dados?.fonte,dados?.linha])
 if(!dados)return null
 const atuais=new Set(dados.atuais),registros=dados.registros.filter(r=>atuais.has(r.id))
 const grupos=[...new Set(registros.map(r=>r.grupo))]
 return <details className="mb-3 rounded-lg border border-blue-400/50 bg-blue-50/40 p-2 dark:bg-blue-950/20" onToggle={e=>{if(e.target===e.currentTarget)setAberta(e.currentTarget.open)}}>
  <summary className="cursor-pointer font-bold text-blue-800 dark:text-blue-300">Planilha vinculada · {registros.length} campos{dados.divergencias.length?' · '+dados.divergencias.length+' para conferir':''}</summary>
  {aberta&&<div className="mt-2 space-y-2 text-xs">
   <p>Atualizada em {new Date(dados.sincronizadoEm).toLocaleString('pt-BR',{timeZone:'America/Belem'})}. Leito na planilha: {dados.leitoOrigem}.</p>
   <a href={dados.fonte} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline dark:text-blue-300">Abrir planilha original</a>
   {!!dados.divergencias.length&&<details className="rounded border border-amber-500/50 p-2"><summary className="cursor-pointer font-bold">Dados diferentes preservados no aplicativo</summary><ul className="list-inside list-disc">{dados.divergencias.map(x=><li key={x}>{x}</li>)}</ul></details>}
   {grupos.map(grupo=><details key={grupo} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{grupo}</summary><dl className="mt-2 space-y-2">{registros.filter(r=>r.grupo===grupo).map(r=><div key={r.id}><dt className="font-bold">{r.rotulo} · {r.celula}</dt><dd className="whitespace-pre-wrap break-words">{r.valor}</dd></div>)}</dl></details>)}
   {dados.registros.length>registros.length&&<details className="rounded border p-2"><summary className="cursor-pointer font-semibold">Versões anteriores da planilha</summary>{dados.registros.filter(r=>!atuais.has(r.id)).map(r=><div key={r.id} className="mt-2"><strong>{r.grupo} · {r.rotulo}</strong><p className="whitespace-pre-wrap break-words">{r.valor}</p></div>)}</details>}
  </div>}
 </details>
}
