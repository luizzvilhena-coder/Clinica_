'use client'
import {revisoesAtivasEvolucaoP6} from '@/lib/edicao-evolucao-p6'
import {montarEvolucaoP6} from './documentos-evolucao-p6'
import {useEffect,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {registrosCulturasCompactosP6} from '@/lib/culturas-importacao'

type Item={titulo:string;texto:string}
const data=(valor?:string)=>valor?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1')||''
export function registrosResumo(s:LeitoState,tipo:'culturas'|'especialistas'|'imagens'):Item[]{
 if(tipo==='imagens')return (s.examesImagem||[]).map(x=>({titulo:[x.tipo,data(x.data)].filter(Boolean).join(' — '),texto:x.laudo|| (x.solicitado?'Aguardando exame':'')}))
 if(tipo==='especialistas')return [
  ...(s.avaliacoesEspecialistasP6||[]).map(x=>({titulo:[x.especialidade,data(x.data)].filter(Boolean).join(' — '),texto:[x.conduta,x.fotos?.length?x.fotos.length+' foto(s) anexada(s)':''].filter(Boolean).join(' · ')})),
  ...Object.entries(s.avaliacaoPreviaEspecialistas||{}).filter(([,ativo])=>ativo).map(([nome])=>({titulo:[nome,data(s.avaliacaoPreviaDetalhes?.[nome]?.data)].filter(Boolean).join(' — '),texto:s.avaliacaoPreviaDetalhes?.[nome]?.conduta||''}))
 ]
 return registrosCulturasCompactosP6(s).map(({titulo,texto})=>({titulo,texto}))
}
export function RegistrosResumo({s,tipo,titulo,onEditar,somenteLeitura,setor='UTI',hoje=new Date().toISOString().slice(0,10)}:{s:LeitoState;tipo:'culturas'|'especialistas'|'imagens';titulo:string;onEditar:()=>void;somenteLeitura:boolean;setor?:string;hoje?:string}){
 const [aberto,setAberto]=useState(false)
 useEffect(()=>{const recolher=(e:Event)=>{if((e as CustomEvent<{setor:string}>).detail?.setor===setor)setAberto(false)};window.addEventListener('uti:trocar-leito-resumo',recolher);return()=>window.removeEventListener('uti:trocar-leito-resumo',recolher)},[setor])
 const livre=tipo==='culturas'&&s.revisoesTextoEvolucaoP6?.CULTURAS?revisoesAtivasEvolucaoP6(s,montarEvolucaoP6(s,hoje,setor)).find(([k])=>k==='CULTURAS')?.[1]:undefined
 const itens=registrosResumo(s,tipo)
 return <section data-p6-registro-ampliado={aberto?'true':undefined} className="p6-resumo-card min-w-0 rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4" aria-label={titulo}>
  <button type="button" className="p6-resumo-editar" disabled={somenteLeitura} aria-label={`Editar ${titulo.toLowerCase()} no resumo`} onClick={onEditar}>Editar</button>
  <b className="text-[10px] uppercase text-primary lg:text-sm">{titulo}</b>
  <div className={'mt-1 text-[10px] leading-snug lg:text-sm '+(aberto?'':'p6-registros-resumo-preview')}>
   {itens.length?itens.map((item,i)=><p key={i}><strong>{item.titulo}</strong>{item.texto&&<>{tipo==='culturas'?': ':' · '}{item.texto}</>}</p>):<p>Sem registros</p>}
  </div>
  {livre&&<details className="mt-2 clear-both text-[10px] leading-snug lg:text-sm"><summary className="cursor-pointer font-semibold">Texto avulso de culturas</summary><p className="mt-1 whitespace-pre-wrap break-words">{livre.texto||"Sem texto informado."}</p></details>}
  {itens.length>0&&<div className="p6-registros-resumo-acoes mt-1 clear-both flex justify-end"><button type="button" className="p6-registros-resumo-ampliar rounded border px-1" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>{aberto?'Recolher':'Ampliar'}</button></div>}
 </section>
}
