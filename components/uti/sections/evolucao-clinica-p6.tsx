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

 // Resumo extrativo: seleciona fatos documentados, sem acrescentar diagnósticos ou datas.
 const resumir=()=>{
  const dividir=(v:string)=>v.replace(/\r/g,' ').split(/(?<=[.!?])\s+|\n+/).map(t=>t.trim()).filter(Boolean)
  const compactar=(v:string,limite:number)=>dividir(v).filter((t,i,a)=>a.findIndex(x=>x.toLocaleLowerCase('pt-BR')===t.toLocaleLowerCase('pt-BR'))===i).slice(0,limite).join(' ')
  const contexto=compactar(hda,4)
  const previas=historico.slice(-3).map(x=>({data:x.data,texto:compactar(x.texto,3)})).filter(x=>x.texto)
  const atual=compactar(texto,5)
  if(!contexto&&!previas.length&&!atual){setAviso('Insira a HDA ou uma evolução para resumir');return}
  const partes=[
   contexto?'HISTÓRIA CLÍNICA: '+contexto:'',
   ...previas.map(x=>'EVOLUÇÃO EM '+x.data+': '+x.texto),
   atual?'ESTADO ATUAL: '+atual:''
  ].filter(Boolean)
  setTexto(partes.join('\n\n'))
  setAviso('Síntese extrativa criada. Revise datas, diagnósticos e sequência clínica antes de salvar.')
 }
 return <div className="space-y-3 px-2 pb-2 text-sm">
 <label className="block font-semibold">HDA / CONTEXTO INICIAL<textarea className="mt-1 min-h-24 w-full rounded-md border bg-background p-2" value={hda} onChange={e=>setHda(e.target.value)} placeholder="Cole a HDA para compor o resumo"/></label>
 <label className="block font-semibold">EVOLUÇÃO CLÍNICA<textarea className="mt-1 min-h-40 w-full rounded-md border bg-background p-2" value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Digite ou cole a evolução atual"/></label>
 <div className="flex flex-wrap gap-2">
 <button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvar}>SALVAR EVOLUÇÃO</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>{setTexto(historico.at(-1)?.texto||'');setAviso(historico.length?'Última evolução carregada para edição':'Sem evolução anterior')}}>REPETIR ÚLTIMA</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrar(!mostrar)}>CONSULTAR HISTÓRICO ({historico.length})</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={resumir}>RESUMIR HISTÓRIA CLÍNICA</button></div>
 {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 {mostrar&&<div className="space-y-2">{historico.length===0?<p>Nenhuma evolução salva.</p>:historico.map((x,i)=><div key={i} className="rounded-md border bg-muted/20 p-2"><strong>{x.data}</strong><p className="whitespace-pre-wrap">{x.texto}</p><button type="button" className="mt-1 underline" onClick={()=>setTexto(x.texto)}>REUTILIZAR</button></div>)}</div>}
 </div>
}
