'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'

type Item={titulo:string;texto:string}
const data=(valor?:string)=>valor?.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1')||''
export function registrosResumo(s:LeitoState,tipo:'culturas'|'especialistas'|'imagens'):Item[]{
 if(tipo==='imagens')return (s.examesImagem||[]).map(x=>({titulo:[x.tipo,data(x.data)].filter(Boolean).join(' — '),texto:x.laudo|| (x.solicitado?'Aguardando exame':'')}))
 if(tipo==='especialistas')return [
  ...(s.avaliacoesEspecialistasP6||[]).map(x=>({titulo:[x.especialidade,data(x.data)].filter(Boolean).join(' — '),texto:x.conduta||''})),
  ...Object.entries(s.avaliacaoPreviaEspecialistas||{}).filter(([,ativo])=>ativo).map(([nome])=>({titulo:[nome,data(s.avaliacaoPreviaDetalhes?.[nome]?.data)].filter(Boolean).join(' — '),texto:s.avaliacaoPreviaDetalhes?.[nome]?.conduta||''}))
 ]
 return [
  ...Object.entries(s.culturas||{}).flatMap(([nome,grupo])=>{
   const coletas=[{...grupo,resultados:grupo.resultados||[]},...(grupo.coletas||[]).map(x=>({...x,resultados:[]}))]
   return coletas.filter(x=>x.on||x.data||x.detalhe||x.resultados.length).map(x=>({titulo:[nome,data(x.data)].filter(Boolean).join(' — '),texto:[x.detalhe,...x.resultados.map(r=>[data(r.resultadoData),r.detalhe].filter(Boolean).join(' — '))].filter(Boolean).join(' · ')}))
  }),
  ...(s.outrasCulturas||[]).filter(x=>x.texto.trim()).map(x=>({titulo:data(x.data),texto:x.texto}))
 ]
}
export function RegistrosResumo({s,tipo,titulo,onEditar,somenteLeitura}:{s:LeitoState;tipo:'culturas'|'especialistas'|'imagens';titulo:string;onEditar:()=>void;somenteLeitura:boolean}){
 const [aberto,setAberto]=useState(false)
 const itens=registrosResumo(s,tipo)
 return <section className="p6-resumo-card min-w-0 rounded-md border border-border/70 bg-muted/20 p-2 lg:p-4" aria-label={titulo}>
  <button type="button" className="p6-resumo-editar" disabled={somenteLeitura} aria-label={`Editar ${titulo.toLowerCase()} no resumo`} onClick={onEditar}>Editar</button>
  <b className="text-[10px] uppercase text-primary lg:text-sm">{titulo}</b>
  <div className={'mt-1 text-[10px] leading-snug lg:text-sm '+(aberto?'':'p6-registros-resumo-preview')}>
   {itens.length?itens.map((item,i)=><p key={i}><strong>{item.titulo}</strong>{item.texto&&<> · {item.texto}</>}</p>):<p>Sem registros</p>}
  </div>
  {itens.length>0&&<button type="button" className="mt-1 rounded border px-1" aria-expanded={aberto} onClick={()=>setAberto(v=>!v)}>{aberto?'Recolher':'Ampliar'}</button>}
 </section>
}
