'use client'
import { useEffect, useRef, useState } from 'react'
import type { LeitoState, EvolucaoClinicaRegistro } from '@/lib/uti'

type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string}
export function EvolucaoClinica({s,update,hoje}:Props){
 const [data,setData]=useState(hoje||'')
 const [turno,setTurno]=useState<'Diurno'|'Noturno'>('Diurno')
 const [texto,setTexto]=useState('')
 const [historico,setHistorico]=useState(false)
 const [aviso,setAviso]=useState('')
 const area=useRef<HTMLTextAreaElement>(null)
 const paciente=[s.prontuario,s.nomeCompleto,s.dataNascimento].filter(Boolean).join('|').toLocaleUpperCase('pt-BR')
 const registros=(s.evolucoesClinicas||[]).filter(e=>e.paciente===paciente).sort((a,b)=>b.data.localeCompare(a.data)||b.salvoEm.localeCompare(a.salvoEm))
 useEffect(()=>{if(hoje&&!data)setData(hoje)},[hoje,data])
 useEffect(()=>{if(area.current){area.current.style.height='auto';area.current.style.height=Math.max(110,area.current.scrollHeight)+'px'}},[texto])
 const salvar=()=>{
  if(!data||!texto.trim()){setAviso('Informe a data e o texto da evolução.');return}
  const registro:EvolucaoClinicaRegistro={data,turno,texto:texto.trim().toLocaleUpperCase('pt-BR'),salvoEm:new Date().toISOString(),paciente}
  update(p=>({...p,evolucoesClinicas:[...(p.evolucoesClinicas||[]).filter(e=>!(e.paciente===paciente&&e.data===data&&e.turno===turno)),registro]}))
  setAviso('Evolução salva neste leito e sincronizada com os dados do paciente.')
 }
 const replicar=()=>{
  if(!registros.length)return
  if(!window.confirm('Replicar a última evolução salva para o campo de edição? O texto atual será substituído, mas não será salvo automaticamente.'))return
  setTexto(registros[0].texto);setAviso('Última evolução carregada. Edite e salve quando desejar.')
 }
 const carregar=(e:EvolucaoClinicaRegistro)=>{setData(e.data);setTurno(e.turno);setTexto(e.texto);setHistorico(false);setAviso('Evolução do histórico carregada para consulta ou edição.')}
 return <div className="grid min-w-0 gap-2 p-1">
  <div className="flex flex-wrap items-end gap-2">
   <label className="grid gap-0.5 text-xs font-semibold">Data<input aria-label="Data da evolução" type="date" value={data} onChange={e=>setData(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm"/></label>
   <label className="grid gap-0.5 text-xs font-semibold">Turno<select aria-label="Turno da evolução" value={turno} onChange={e=>setTurno(e.target.value as 'Diurno'|'Noturno')} className="h-9 rounded-md border bg-background px-2 text-sm"><option>Diurno</option><option>Noturno</option></select></label>
   <button type="button" onClick={replicar} disabled={!registros.length} className="h-9 rounded-md border border-sky-600 bg-sky-600 px-3 text-xs font-semibold text-white disabled:opacity-40">Replicar última evolução?</button>
   <button type="button" onClick={()=>setHistorico(v=>!v)} className="h-9 rounded-md border border-emerald-700 bg-emerald-700 px-3 text-xs font-semibold text-white">Consultar histórico</button>
  </div>
  {historico&&<div className="grid gap-1 rounded-md border p-2"><strong className="text-xs">Evoluções salvas deste paciente</strong>{registros.length?registros.map((e,i)=><button key={e.salvoEm+i} type="button" onClick={()=>carregar(e)} className="rounded border px-2 py-1.5 text-left text-xs hover:bg-muted">{e.data.split('-').reverse().join('/')} · {e.turno} — {e.texto.slice(0,95)}{e.texto.length>95?'…':''}</button>):<p className="text-xs text-muted-foreground">Nenhuma evolução salva.</p>}</div>}
  <label htmlFor="texto-evolucao-clinica" className="text-xs font-semibold">Digite a evolução</label>
  <textarea ref={area} id="texto-evolucao-clinica" value={texto} onChange={e=>{setTexto(e.target.value.toLocaleUpperCase('pt-BR'));setAviso('')}} placeholder="DIGITE A EVOLUÇÃO CLÍNICA" rows={5} className="min-h-28 w-full min-w-0 resize-y overflow-hidden rounded-md border bg-background p-2 text-sm leading-5" />
  <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={salvar} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-bold text-white">Salvar evolução</button>{aviso&&<span role="status" className="text-xs">{aviso}</span>}</div>
 </div>
}
