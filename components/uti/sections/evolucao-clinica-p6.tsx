'use client'
import { useState } from 'react'
import type { LeitoState } from '@/lib/uti'
type Registro={data:string;texto:string}
type Estado=LeitoState & {evolucoesClinicasP6?:Registro[]}
export function EvolucaoClinicaP6({s,update,hoje}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string}){
 const estado=s as Estado
 const historico=estado.evolucoesClinicasP6||[]
 const [texto,setTexto]=useState('')
 const [hda,setHda]=useState('')
 const [mostrar,setMostrar]=useState(false)
 const [aviso,setAviso]=useState('')
 const salvar=()=>{if(!texto.trim())return;update(prev=>({...prev,evolucoesClinicasP6:[...((prev as Estado).evolucoesClinicasP6||[]),{data:hoje,texto:texto.trim()}]} as LeitoState));setAviso('Evolução salva no leito');}
 const resumir=()=>{const fontes=[hda.trim(),...historico.slice(-3).map(x=>x.texto),texto.trim()].filter(Boolean);if(!fontes.length){setAviso('Insira a HDA ou uma evolução para elaborar o resumo');return}const resumo=fontes.map((x,i)=>i===0&&hda.trim()?'HISTÓRIA INICIAL: '+x:i===fontes.length-1?'ESTADO ATUAL: '+x:'EVOLUÇÃO ANTERIOR: '+x).join('\n\n');setTexto(resumo);setAviso('Rascunho cronológico gerado para revisão médica; nenhuma informação foi inferida.')}
 return <div className="space-y-3 px-2 pb-2 text-sm">
 <label className="block font-semibold">HDA / CONTEXTO INICIAL<textarea className="mt-1 min-h-24 w-full rounded-md border bg-background p-2" value={hda} onChange={e=>setHda(e.target.value)} placeholder="Cole a HDA para compor o resumo"/></label>
 <label className="block font-semibold">EVOLUÇÃO CLÍNICA<textarea className="mt-1 min-h-40 w-full rounded-md border bg-background p-2" value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Digite ou cole a evolução atual"/></label>
 <div className="flex flex-wrap gap-2">
 <button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvar}>SALVAR EVOLUÇÃO</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>{setTexto(historico.at(-1)?.texto||'');setAviso(historico.length?'Última evolução carregada para edição':'Sem evolução anterior')}}>REPETIR ÚLTIMA</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrar(!mostrar)}>CONSULTAR HISTÓRICO ({historico.length})</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={resumir}>RESUMO CRONOLÓGICO</button></div>
 {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 {mostrar&&<div className="space-y-2">{historico.length===0?<p>Nenhuma evolução salva.</p>:historico.map((x,i)=><div key={i} className="rounded-md border bg-muted/20 p-2"><strong>{x.data}</strong><p className="whitespace-pre-wrap">{x.texto}</p><button type="button" className="mt-1 underline" onClick={()=>setTexto(x.texto)}>REUTILIZAR</button></div>)}</div>}
 </div>
}
