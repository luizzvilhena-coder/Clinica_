'use client'
import { useState } from 'react'
import type { LeitoState } from '@/lib/uti'
type Registro={data:string;texto:string}
type Estado=LeitoState & {evolucoesClinicasP6?:Registro[]}
export function EvolucaoClinicaP6({s,update,hoje}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string}){
 const estado=s as Estado
 const historico=estado.evolucoesClinicasP6||[]
 const [texto,setTexto]=useState('')
 const [resumo,setResumo]=useState('')
 const [gerando,setGerando]=useState(false)
 const [hda,setHda]=useState('')
 const [mostrar,setMostrar]=useState(false)
 const [aviso,setAviso]=useState('')
 const salvar=()=>{if(!texto.trim())return;update(prev=>({...prev,evolucoesClinicasP6:[...((prev as Estado).evolucoesClinicasP6||[]),{data:hoje,texto:texto.trim()}]} as LeitoState));setAviso('Evolução salva no leito');}

 const resumir=async()=>{
  const fonte=[hda.trim(),texto.trim(),...historico.slice(-3).map(x=>x.texto.trim())].filter(Boolean)
  if(!fonte.length){setAviso('Cole a HDA, admissão ou evolução para resumir.');return}
  setGerando(true);setAviso('')
  try{
   const resposta=await fetch('/api/resumo-clinico',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hda,admissaoEvolucao:texto,historico:historico.slice(-3),idade:s.idade,antecedentes:s.antecedentes,diagnosticos:s.diag})})
   const dados=await resposta.json()
   if(!resposta.ok)throw Error(dados.error||'Falha ao gerar resumo clínico')
   if(typeof dados.resumo!=='string'||!dados.resumo.trim())throw Error('Resumo não retornado')
   setResumo(dados.resumo.trim());setAviso('Resumo gerado para revisão médica. O texto original foi preservado.')
  }catch(err){setAviso(err instanceof Error?err.message:'Não foi possível gerar o resumo')}finally{setGerando(false)}
 }
 return <div className="space-y-3 px-2 pb-2 text-sm">
 <label className="block font-semibold">HDA / CONTEXTO INICIAL<textarea className="mt-1 min-h-24 w-full rounded-md border bg-background p-2" value={hda} onChange={e=>setHda(e.target.value)} placeholder="Cole a HDA para compor o resumo"/></label>
 <label className="block font-semibold">EVOLUÇÃO CLÍNICA<textarea className="mt-1 min-h-40 w-full rounded-md border bg-background p-2" value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Digite ou cole a evolução atual"/></label>
 <div className="flex flex-wrap gap-2">
 <button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvar}>SALVAR EVOLUÇÃO</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>{setTexto(historico.at(-1)?.texto||'');setAviso(historico.length?'Última evolução carregada para edição':'Sem evolução anterior')}}>REPETIR ÚLTIMA</button>
 <button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrar(!mostrar)}>CONSULTAR HISTÓRICO ({historico.length})</button>
 <button type="button" className="rounded-md border px-3 py-2" disabled={gerando} onClick={()=>void resumir()}>{gerando?'GERANDO RESUMO...':'RESUMIR HISTÓRIA CLÍNICA'}</button></div>
 <label className="block font-semibold">RESUMO CLÍNICO — REVISAR ANTES DE SALVAR<textarea className="mt-1 min-h-32 w-full rounded-md border bg-background p-2" value={resumo} onChange={e=>setResumo(e.target.value)} placeholder="O resumo interpretativo aparecerá aqui, sem substituir os textos originais."/></label>
 {resumo&&<button type="button" className="rounded-md border px-3 py-2" onClick={()=>{update(prev=>({...prev,evolucoesClinicasP6:[...((prev as Estado).evolucoesClinicasP6||[]),{data:hoje,texto:resumo.trim()}]} as LeitoState));setAviso('Resumo revisado salvo no histórico do leito.')}}>SALVAR RESUMO REVISADO</button>}
 {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 {mostrar&&<div className="space-y-2">{historico.length===0?<p>Nenhuma evolução salva.</p>:historico.map((x,i)=><div key={i} className="rounded-md border bg-muted/20 p-2"><strong>{x.data}</strong><p className="whitespace-pre-wrap">{x.texto}</p><button type="button" className="mt-1 underline" onClick={()=>setTexto(x.texto)}>REUTILIZAR</button></div>)}</div>}
 </div>
}
