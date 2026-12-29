'use client'
import {useEffect,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {narrativaEvolucaoP6} from '@/lib/narrativa-evolucao-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {usePremium} from './premium-access'
import {narrativaAutomaticaP6} from './evolucao-plantao'

export function EvolucaoDiariaTopicoP6({s,update,confirmarSalvamento,hoje,setor,somenteLeitura=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;hoje:string;setor:string;somenteLeitura?:boolean}){
 const premium=usePremium()
 const fonte=String(s.evolucaoRascunhoP6??''),identidade=identidadeCondutas(0,'',s)
 const [texto,setTexto]=useState(fonte),[editando,setEditando]=useState(false),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{if(!editando)setTexto(fonte)},[fonte,editando])
 useEffect(()=>{setEditando(false);setTexto(fonte);setAviso('')},[identidade])
 const gerar=()=>{
  if(!premium||ocupado||somenteLeitura)return
  if(texto.trim()){setAviso('O texto existente foi preservado. A geração automática está disponível quando o campo estiver vazio.');return}
  setTexto(narrativaAutomaticaP6(s,hoje,setor));setEditando(true);setAviso('Evolução gerada. Revise e clique em Salvar.')
 }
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
  {!somenteLeitura&&<div className="p6-evolucao-diaria-acoes flex justify-end gap-2" data-p6-acoes="linha">
   {premium&&<button type="button" disabled={ocupado} className="min-w-0 rounded border px-3 py-2 text-sm" onClick={gerar} data-p6-acao="principal">Gerar evolução</button>}
   <button type="button" disabled={ocupado} className="min-w-0 rounded border px-3 py-2 text-sm" onClick={()=>{setEditando(false);setTexto(fonte);setAviso('')}} data-p6-acao="cancelar">Cancelar</button>
   <button type="button" aria-label="Salvar evolução diária" disabled={ocupado} className="min-w-0 rounded bg-primary px-3 py-2 text-sm text-primary-foreground" onClick={()=>void salvar()} data-p6-acao="principal">Salvar</button>
  </div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
