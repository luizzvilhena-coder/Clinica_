'use client'
import {CartaoRecolhivelResumoP6} from './cartao-recolhivel-resumo-p6'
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
export function RegistrosResumo({s,tipo,titulo,onEditar,somenteLeitura,setor='UTI'}:{s:LeitoState;tipo:'culturas'|'especialistas'|'imagens';titulo:string;onEditar:()=>void;somenteLeitura:boolean;setor?:string;hoje?:string}){
 const itens=registrosResumo(s,tipo)
 return <CartaoRecolhivelResumoP6 titulo={titulo} setor={setor} somenteLeitura={somenteLeitura} onEditar={onEditar}>
  <div className="mt-1 whitespace-pre-wrap break-words text-[10px] leading-snug lg:text-sm">
   {itens.length?itens.map((item,i)=><p key={i}><strong>{item.titulo}</strong>{item.texto&&<>{tipo==='culturas'?': ':' · '}{item.texto}</>}</p>):<p>Sem registros</p>}
  </div>
 </CartaoRecolhivelResumoP6>
}
