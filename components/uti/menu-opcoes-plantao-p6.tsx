'use client'

import {useState,type ReactNode} from 'react'
import {ArrowLeftRight, ChevronDown, Clock, LayoutGrid} from 'lucide-react'
import {AdministracaoAccess} from './administracao-access'
import './opcoes-plantao-p6.css'

const entradas=[
 {id:'resgate',titulo:'Resgatar paciente do histórico',Icone:Clock},
 {id:'setores',titulo:'Meus setores visíveis',Icone:LayoutGrid},
 {id:'transferencia',titulo:'Transferir pacientes',Icone:ArrowLeftRight},
] as const
type Acao=typeof entradas[number]['id']

export function MenuOpcoesPlantaoP6({resgate,setores,transferencia,somenteLeitura}:{resgate:ReactNode;setores:ReactNode;transferencia:ReactNode;somenteLeitura:boolean}){
 const [aberto,setAberto]=useState<Acao|null>(null)
 const [visitados,setVisitados]=useState<Acao[]>([])
 const paineis={resgate,setores,transferencia}
 return <section id="p6-opcoes-painel" aria-label="Opções do plantão" className="col-span-full min-w-0 rounded-xl border border-border/70 bg-card/90 p-2 shadow-sm">
  <div className="p6-menu-plantao">
   {entradas.map(({id,titulo,Icone},i)=><div key={id} className="contents">
    {i===1&&<AdministracaoAccess/>}
    {!somenteLeitura&&<button type="button" id={'p6-opcao-plantao-'+id} className="p6-menu-plantao-item" aria-expanded={aberto===id} aria-controls={'p6-opcao-plantao-conteudo-'+id} onClick={()=>{setVisitados(v=>v.includes(id)?v:[...v,id]);setAberto(aberto===id?null:id)}}>
     <Icone className="size-4 shrink-0" aria-hidden="true"/><span>{titulo}</span><ChevronDown className="p6-menu-plantao-seta size-3.5 shrink-0" aria-hidden="true"/>
    </button>}
   </div>)}
  </div>
  {!somenteLeitura&&entradas.map(({id})=><div key={id} id={'p6-opcao-plantao-conteudo-'+id} role="region" aria-labelledby={'p6-opcao-plantao-'+id} hidden={aberto!==id} className="mt-2 min-w-0">
   {visitados.includes(id)&&paineis[id]}
  </div>)}
  {somenteLeitura&&<p className="px-2 py-1 text-xs text-muted-foreground">Acesso somente para visualização.</p>}
 </section>
}
