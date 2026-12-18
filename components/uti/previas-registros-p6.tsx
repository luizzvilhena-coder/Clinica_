'use client'
import {nomeImagemSalva} from '@/lib/modalidade-imagem'
import {compactarLaudo} from '@/lib/portal-imagem'
import type {ReactNode} from 'react'
import {formatBR,type LeitoState} from '@/lib/uti'
import {FaixaCartoesP6} from './faixa-cartoes-p6'

function dataOrdenavel(data?:string){
  const valor=data?.trim()||''
  const br=valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return /^\d{4}-\d{2}-\d{2}/.test(valor)?valor.slice(0,10):br?br[3]+'-'+br[2]+'-'+br[1]:''
}

export function avaliacoesPorDataP6(s:LeitoState){
  const atuais=Array.isArray(s.avaliacoesEspecialistasP6)?s.avaliacoesEspecialistasP6:[]
  const anteriores=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  return [...atuais.map(registro=>({...registro,legado:false})),...anteriores.map(nome=>({
    id:nome,especialidade:nome,...s.avaliacaoPreviaDetalhes?.[nome],legado:true,fotos:undefined
  }))].sort((a,b)=>dataOrdenavel(b.data).localeCompare(dataOrdenavel(a.data)))
}

export function imagensPorDataP6(s:LeitoState){
  return (s.examesImagem||[]).map(x=>x.id?.startsWith('mm-')&&x.laudo?{...x,tipo:nomeImagemSalva(x.tipo),laudo:compactarLaudo(x.laudo)}:x).reverse().sort((a,b)=>dataOrdenavel(b.data).localeCompare(dataOrdenavel(a.data)))
}

export function FaixaPreviasP6({rotulo,children}:{rotulo:string;children:ReactNode}){
  return <div className="p6-especialistas-lista">
    <FaixaCartoesP6 tipo="especialistas" rotulo={rotulo} classeGrade="p6-especialistas-lista">{children}</FaixaCartoesP6>
  </div>
}

type Props={
  nome:string
  data?:string
  texto?:string
  somenteNome?:boolean
  totalFotos?:number
  onClick:()=>void
  expandido?:boolean
  leitura?:boolean
}

export function PreviaRegistroP6({nome,data,texto,totalFotos,onClick,expandido,leitura,somenteNome}:Props){
  return <button type="button" className="p6-especialista-previa min-w-0 rounded border border-border bg-card p-2 text-left"
    onClick={onClick} aria-expanded={expandido} data-p6-readonly-nav={leitura||undefined}>
    <strong className="p6-especialista-nome block break-words">{nome}</strong>
    {!somenteNome&&<>
      <time dateTime={data||undefined} className="block text-[10px] font-semibold">{data?formatBR(data):'Sem data'}</time>
      <span className="p6-especialista-parecer block text-[10px] text-muted-foreground">{texto}{totalFotos?' · '+totalFotos+' foto(s)':''}</span>
    </>}
  </button>
}
