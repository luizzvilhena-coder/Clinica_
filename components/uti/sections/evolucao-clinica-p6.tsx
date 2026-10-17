'use client'
import {useEffect,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
type Registro={data:string;texto:string}
type Estado=LeitoState&{evolucoesClinicasP6?:Registro[]}
export function EvolucaoClinicaP6({s,update,hoje}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string}){
 const historico=(s as Estado).evolucoesClinicasP6||[]
 const [texto,setTexto]=useState('')
 const [mostrar,setMostrar]=useState(false)
 const [aviso,setAviso]=useState('')
 const area=useRef<HTMLTextAreaElement>(null)
 useEffect(()=>{const el=area.current;if(el){el.style.height='auto';el.style.height=Math.max(320,el.scrollHeight)+'px'}},[texto])
 const salvar=()=>{if(!texto.trim()){setAviso('Digite a evolução clínica.');return}update(prev=>({...prev,evolucoesClinicasP6:[...((prev as Estado).evolucoesClinicasP6||[]),{data:hoje,texto:texto.trim()}]} as LeitoState));setAviso('Evolução salva no leito')}
 return <div className="space-y-2 px-2 pb-2 text-sm">
 <label className="block font-semibold">EVOLUÇÃO CLÍNICA<textarea ref={area} className="mt-1 block min-h-[320px] w-full resize-y overflow-hidden rounded-md border bg-background p-3 text-sm leading-relaxed" value={texto} onChange={ev=>setTexto(ev.target.value)} placeholder="Digite ou cole a evolução clínica completa"/></label>
 <div className="flex flex-wrap gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvar}>SALVAR EVOLUÇÃO</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>{setTexto(historico.at(-1)?.texto||'');setAviso(historico.length?'Última evolução carregada':'Sem evolução anterior')}}>REPETIR ÚLTIMA</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrar(!mostrar)}>CONSULTAR HISTÓRICO ({historico.length})</button></div>
 {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 {mostrar&&<div className="space-y-2">{historico.length===0?<p>Nenhuma evolução salva.</p>:historico.map((x,i)=><div key={i} className="rounded-md border bg-muted/20 p-2"><strong>{x.data}</strong><p className="whitespace-pre-wrap">{x.texto}</p><button type="button" className="mt-1 underline" onClick={()=>setTexto(x.texto)}>REUTILIZAR</button></div>)}</div>}
 </div>
}
