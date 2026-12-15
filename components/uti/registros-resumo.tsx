'use client'
import {useState} from 'react'
import {CartaoRecolhivelResumoP6} from './cartao-recolhivel-resumo-p6'
import type {LeitoState} from '@/lib/uti'
import {registrosCulturasCompactosP6} from '@/lib/culturas-importacao'
import {avaliacoesPorDataP6,imagensPorDataP6,FaixaPreviasP6,PreviaRegistroP6} from './previas-registros-p6'

type Tipo='culturas'|'especialistas'|'imagens'
type Item={id?:string;titulo:string;texto:string;nome?:string;data?:string;previa?:string;totalFotos?:number}
const data=(valor?:string)=>valor?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1')||''
export function registrosResumo(s:LeitoState,tipo:Tipo):Item[]{
 if(tipo==='imagens')return imagensPorDataP6(s).map(x=>({
  id:x.id,nome:x.tipo,data:x.data,titulo:[x.tipo,data(x.data)].filter(Boolean).join(' — '),
  texto:x.laudo||(x.solicitado?'Aguardando exame':'Sem laudo registrado')
 }))
 if(tipo==='especialistas')return avaliacoesPorDataP6(s).map(x=>({
  id:(x.legado?'legado-':'especialista-')+x.id,nome:x.especialidade,data:x.data,
  titulo:[x.especialidade,data(x.data)].filter(Boolean).join(' — '),
  previa:x.conduta||'Parecer não preenchido',totalFotos:x.fotos?.length,
  texto:[x.conduta,x.fotos?.length?x.fotos.length+' foto(s) anexada(s)':''].filter(Boolean).join(' · ')
 }))
 return registrosCulturasCompactosP6(s).map(({titulo,texto})=>({titulo,texto}))
}

function PreviasResumoP6({itens,titulo}:{itens:Item[];titulo:string}){
 const [aberto,setAberto]=useState<string|null>(null)
 const atual=itens.find(item=>item.id===aberto)
 return <>
  <FaixaPreviasP6 rotulo={titulo}>
   {itens.map(item=><PreviaRegistroP6 key={item.id} nome={item.nome||item.titulo} data={item.data}
    texto={item.previa||item.texto} totalFotos={item.totalFotos} leitura expandido={aberto===item.id}
    onClick={()=>setAberto(id=>id===item.id?null:item.id??null)}/>)}
  </FaixaPreviasP6>
  {atual&&<div className="mt-2 min-w-0 rounded-md border border-border p-2">
   <strong className="break-words">{atual.titulo}</strong>
   <p className="whitespace-pre-wrap break-words">{atual.texto||'Sem parecer registrado'}</p>
  </div>}
 </>
}

export function RegistrosResumo({s,tipo,titulo,onEditar,somenteLeitura,setor='UTI'}:{s:LeitoState;tipo:Tipo;titulo:string;onEditar:()=>void;somenteLeitura:boolean;setor?:string;hoje?:string}){
 const itens=registrosResumo(s,tipo)
 return <CartaoRecolhivelResumoP6 titulo={titulo} setor={setor} somenteLeitura={somenteLeitura} onEditar={onEditar}>
  <div className="mt-1 whitespace-pre-wrap break-words text-[10px] leading-snug lg:text-sm">
   {!itens.length?<p>Sem registros</p>:tipo==='culturas'?
    itens.map((item,i)=><p key={i}><strong>{item.titulo}</strong>{item.texto&&<>: {item.texto}</>}</p>):
    <PreviasResumoP6 key={tipo} itens={itens} titulo={titulo}/>}
  </div>
 </CartaoRecolhivelResumoP6>
}
