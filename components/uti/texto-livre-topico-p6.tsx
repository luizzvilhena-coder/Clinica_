'use client'
import {useEffect,useState} from 'react'
import type {SectionProps} from './types'
import {revisoesAtivasEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {montarEvolucaoP6} from './documentos-evolucao-p6'
/** The confirmed, nonstandard text belongs inside its original clinical card. */
export function TextoLivreTopicoP6({s,update,confirmarSalvamento,hoje,setor='UTI',topico,titulo='Texto livre confirmado'}:{topico:string;titulo?:string}&Pick<SectionProps,'s'|'update'|'confirmarSalvamento'|'hoje'|'setor'>){
 const revisao=s.revisoesTextoEvolucaoP6?.[topico]
 const [texto,setTexto]=useState(revisao?.texto||''),[editando,setEditando]=useState(false),[ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{if(!editando)setTexto(revisao?.texto||'')},[revisao?.texto,editando])
 if(!revisao||!revisoesAtivasEvolucaoP6(s,montarEvolucaoP6(s,hoje,setor)).some(([k])=>k===topico))return null
 const salvar=async()=>{
  const valor=texto;setOcupado(true);setAviso('Salvando no banco...')
  try{
   update(st=>{const atual=st.revisoesTextoEvolucaoP6?.[topico];return !atual?st:{...st,revisoesTextoEvolucaoP6:{...st.revisoesTextoEvolucaoP6,[topico]:{...atual,texto:valor}}}})
   const ok=await confirmarSalvamento?.(dados=>dados.revisoesTextoEvolucaoP6?.[topico]?.texto===valor)
   setAviso(ok?'Texto confirmado no banco.':'O banco ainda não confirmou. Mantenha a edição aberta e tente novamente.');if(ok)setEditando(false)
  }catch{setAviso('Não foi possível confirmar no banco. O texto foi mantido para tentar novamente.')}
  finally{setOcupado(false)}
 }
 return <section aria-label={titulo} className="mb-2 min-w-0 rounded border border-primary/40 bg-background p-2 text-xs"><div className="flex items-center justify-between gap-2"><b>{titulo}</b>{!editando&&<button type="button" className="rounded border px-2 py-1" onClick={()=>{setTexto(revisao.texto);setEditando(true);setAviso('')}} data-p6-acao="editar">Editar texto</button>}</div>{editando?<><textarea aria-label="Editar texto livre do tópico" className="my-2 w-full rounded border bg-background p-2" rows={5} value={texto} disabled={ocupado} onChange={e=>setTexto(e.target.value)}/><div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={ocupado} className="rounded border px-2 py-1" onClick={()=>setEditando(false)} data-p6-acao="cancelar">Cancelar</button><button type="button" disabled={ocupado} className="rounded border px-2 py-1" onClick={()=>void salvar()} data-p6-acao="principal">{ocupado?'Salvando...':'Salvar'}</button></div></>:<p className="mt-1 whitespace-pre-wrap break-words">{revisao.texto||'Sem texto informado.'}</p>}{aviso&&<p role="status" className="mt-1">{aviso}</p>}</section>
}
