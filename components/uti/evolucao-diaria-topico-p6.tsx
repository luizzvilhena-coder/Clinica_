'use client'
import {useEffect,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {narrativaEvolucaoP6} from '@/lib/narrativa-evolucao-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'

export function EvolucaoDiariaTopicoP6({s,update,confirmarSalvamento,somenteLeitura=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;somenteLeitura?:boolean}){
 const fonte=String(s.evolucaoRascunhoP6??''),identidade=identidadeCondutas(0,'',s)
 const [texto,setTexto]=useState(fonte),[editando,setEditando]=useState(false),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{if(!editando)setTexto(fonte)},[fonte,editando])
 useEffect(()=>{setEditando(false);setTexto(fonte);setAviso('')},[identidade])
 const salvar=async()=>{
  if(ocupado||somenteLeitura)return
  const narrativa=narrativaEvolucaoP6(texto)
  setOcupado(true);setAviso('Salvando…')
  try{
   update(atual=>identidadeCondutas(0,'',atual)===identidade?{...atual,evolucaoRascunhoP6:narrativa}:atual)
   const ok=await confirmarSalvamento(atual=>identidadeCondutas(0,'',atual)===identidade&&atual.evolucaoRascunhoP6===narrativa)
   if(ok){setEditando(false);setAviso('Evolução diária salva no tópico # EVOLUÇÃO.')}else setAviso('Salvamento não confirmado. Seu texto foi mantido para tentar novamente.')
  }catch{setAviso('Não foi possível confirmar o salvamento. Seu texto foi mantido.')}finally{setOcupado(false)}
 }
 return <section className="space-y-2" aria-label="Evolução diária">
  <p className="text-xs text-muted-foreground">Este texto corresponde somente ao tópico # EVOLUÇÃO da evolução médica.</p>
  <label className="block text-sm font-semibold">Evolução diária<textarea rows={7} readOnly={somenteLeitura} disabled={ocupado} className="mt-1 min-h-40 w-full rounded-md border bg-background p-3 text-sm" value={texto} onChange={e=>{setEditando(true);setTexto(e.target.value)}}/></label>
  {!somenteLeitura&&<div className="flex justify-end gap-2"><button type="button" disabled={ocupado} className="rounded border px-3 py-2" onClick={()=>{setEditando(false);setTexto(fonte);setAviso('')}}>Cancelar</button><button type="button" disabled={ocupado} className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={()=>void salvar()}>Salvar evolução diária</button></div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
