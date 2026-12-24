'use client'
import {useEffect,useId,useState,type ReactNode} from 'react'
import {ChevronDown,Settings} from 'lucide-react'

export function CartaoRecolhivelResumoP6({titulo,data,complemento,children,onEditar,somenteLeitura=false,setor='UTI',classeCorpo=''}:{
 titulo:string;data?:string;complemento?:ReactNode;children:ReactNode;onEditar?:()=>void;somenteLeitura?:boolean;setor?:string;classeCorpo?:string;
}){
 const [aberto,setAberto]=useState(true)
 const id=useId()
 useEffect(()=>{
  const recarregar=(e:Event)=>{if((e as CustomEvent<{setor:string}>).detail?.setor===setor)setAberto(true)}
  window.addEventListener('uti:trocar-leito-resumo',recarregar)
  return()=>window.removeEventListener('uti:trocar-leito-resumo',recarregar)
 },[setor])
 return <section aria-label={titulo} className="p6-resumo-card p6-card-resumo-recolhivel rounded-md border border-border/70 bg-muted/20" data-p6-resumo-fechado={!aberto||undefined}>
  <div className="p6-card-resumo-cabecalho">
   <button type="button" aria-expanded={aberto} aria-controls={id} onClick={()=>setAberto(v=>!v)} className="p6-card-resumo-alternar">
    <ChevronDown size={16} aria-hidden="true"/>
    <span className="p6-card-resumo-titulo"><b>{titulo}</b>{data&&<time>{data}</time>}{complemento}</span>
   </button>
   {onEditar&&<button type="button" className="p6-resumo-editar" disabled={somenteLeitura} aria-label={'Editar '+titulo.toLowerCase()+' no resumo'} onClick={onEditar} data-p6-engrenagem title={'Editar '+titulo} data-p6-acao="editar-icone"><Settings aria-hidden="true" strokeWidth={2}/></button>}
  </div>
  <div className="p6-card-resumo-apoio">
   <div id={id} className={'p6-card-resumo-corpo '+classeCorpo} inert={!aberto} aria-hidden={!aberto||undefined}>{children}</div>
  </div>
 </section>
}
