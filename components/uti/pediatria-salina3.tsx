'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
const f=(x:number)=>x.toFixed(2).replace('.',',')
export function PediatriaSalina3({s,update,readonly=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;readonly?:boolean}){
 const [concentrado,setConcentrado]=useState('20'),[volume,setVolume]=useState('100')
 const pct=Number(concentrado),total=Number(volume.replace(',','.'))
 // Mistura por conservação de massa: SF 0,9% + NaCl estéril 10/20% = 3% final.
 const ampola=Number.isFinite(total)&&total>0&&total<=1000?(3-0.9)*total/(pct-0.9):0
 const sf=total-ampola,ok=ampola>0&&sf>=0&&[10,20].includes(pct)
 return <details className="mb-3 rounded border border-amber-400/60 p-3 text-xs"><summary className="cursor-pointer font-bold">NaCl 3% · preparo com solução concentrada estéril</summary>
 <p className="my-2">Calcule o volume final para protocolo de hipertensão intracraniana; confirme preparo na farmácia. Apenas ampolas injetáveis estéreis. Não usar sal em pó para injeção.</p>
 <div className="grid gap-2 sm:grid-cols-2"><label className="grid gap-1">NaCl disponível<select disabled={readonly} value={concentrado} onChange={e=>setConcentrado(e.target.value)} className="rounded border bg-background p-2"><option value="20">NaCl 20%</option><option value="10">NaCl 10%</option></select></label><label className="grid gap-1">Volume final desejado (mL)<input disabled={readonly} inputMode="decimal" value={volume} onChange={e=>setVolume(e.target.value)} className="rounded border bg-background p-2"/></label></div>
 {ok&&<div className="mt-2 rounded bg-primary/10 p-2" data-p6-acoes="bloco"><strong>{f(sf)} mL de SF 0,9% + {f(ampola)} mL de NaCl {pct}% = {f(total)} mL de NaCl 3%.</strong><p>Se usar bolsa de SF 0,9% com {f(total)} mL, retirar {f(ampola)} mL antes de adicionar o concentrado. Rotular a concentração final, conferir dupla checagem e protocolo local.</p><button type="button" disabled={readonly} className="mt-2 rounded border px-2 py-1 font-bold" onClick={()=>{const linha=`PREPARO NaCl 3% — SF 0,9% ${f(sf)} mL + NaCl ${pct}% ${f(ampola)} mL = volume final ${f(total)} mL. CONFIRMAR com farmácia; dose e tempo conforme indicação.`;if(window.confirm('Adicionar este preparo para revisão?'))update(old=>({...old,prescManual:[...(old.prescManual||[]),linha]}))}} data-p6-acao="principal">Adicionar preparo à prescrição para revisão</button></div>}
 <a href="https://pig.rch.org.au/pages/infusion-solutions" target="_blank" rel="noreferrer" className="mt-2 inline-block underline">Composição das soluções</a>
 </details>
}
