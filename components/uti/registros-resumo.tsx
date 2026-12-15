'use client'
import {useState} from 'react'
import {ChevronDown} from 'lucide-react'
import {CartaoRecolhivelResumoP6} from './cartao-recolhivel-resumo-p6'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {registrosCulturasCompactosP6} from '@/lib/culturas-importacao'
import {avaliacoesPorDataP6,imagensPorDataP6} from './previas-registros-p6'
import {pendenciasVisiveisP6} from './pendencias-alertas-p6'

type Tipo='culturas'|'especialistas'|'imagens'|'pendencias'
type Item={id:string;nome:string;data:string;titulo:string;texto:string}
const data=(valor?:string)=>valor?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1')||''

function modalidade(tipo:string){
 const nome=tipo.trim()
 return nome.match(/^(?:Angio-TC|Angio-RM|TC|RX|USG|RM|Doppler venoso)\b/i)?.[0]||nome
}

export function registrosResumo(s:LeitoState,tipo:Tipo):Item[]{
 if(tipo==='imagens')return imagensPorDataP6(s).map(x=>({
  id:x.id,nome:modalidade(x.tipo),data:data(x.data),titulo:x.tipo,
  texto:x.laudo||(x.solicitado?'Aguardando exame':'Sem laudo registrado')
 }))
 if(tipo==='especialistas')return avaliacoesPorDataP6(s).map(x=>({
  id:(x.legado?'legado-':'especialista-')+x.id,nome:x.especialidade,data:data(x.data),titulo:x.especialidade,
  texto:[x.conduta,x.fotos?.length?x.fotos.length+' foto(s) anexada(s)':''].filter(Boolean).join(' · ')||'Sem parecer registrado'
 }))
 if(tipo==='pendencias')return pendenciasVisiveisP6(s).map(p=>({
  id:p.id,nome:p.resumoCultura?.nome||p.nome,data:p.resumoCultura?.data||data(p.prazo||p.dataCriacao),
  titulo:p.resumoCultura?.nome||p.nome,texto:p.detalhe||(p.resumoCultura?p.status:'')
 }))
 return registrosCulturasCompactosP6(s).map(c=>({
  id:c.linha,nome:c.nome,data:c.dataExibicao,titulo:c.nome,texto:c.texto
 }))
}

function PreviasResumoP6({itens}:{itens:Item[]}){
 const [aberto,setAberto]=useState<string|null>(null)
 return <div className="p6-registros-resumo">
  {itens.map(item=>{
   const expandido=aberto===item.id
   return <div key={item.id}>
    <button type="button" data-p6-readonly-nav data-p6-ui-keep className="p6-registro-linha"
     aria-expanded={expandido} onClick={()=>setAberto(expandido?null:item.id)}>
     <strong>{expandido?item.titulo:item.nome}</strong>
     <span>{item.data||'Sem data'}</span>
     <ChevronDown size={14} aria-hidden="true"/>
    </button>
    {item.texto&&<p className="p6-registro-inteiro" hidden={!expandido}>{item.texto}</p>}
   </div>
  })}
 </div>
}

export function RegistrosResumo({s,tipo,titulo,onEditar,somenteLeitura,setor='UTI'}:{s:LeitoState;tipo:Tipo;titulo:string;onEditar:()=>void;somenteLeitura:boolean;setor?:string;hoje?:string}){
 const itens=registrosResumo(s,tipo)
 return <CartaoRecolhivelResumoP6 titulo={titulo} setor={setor} somenteLeitura={somenteLeitura} onEditar={onEditar}>
  <div data-p6-resumo-texto-final className="mt-1 min-w-0 text-[10px] leading-snug lg:text-sm">
   {!itens.length?<p>{tipo==='pendencias'?'Sem pendências ativas':'Sem registros'}</p>:
    <PreviasResumoP6 key={tipo+identidadeCondutas(0,setor,s)} itens={itens}/>}
  </div>
 </CartaoRecolhivelResumoP6>
}
