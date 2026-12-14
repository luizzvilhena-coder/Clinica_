'use client'

import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Activity, ChevronDown, Moon, Sun} from 'lucide-react'
import {CONFIG_PROFISSIONAL} from '@/lib/config-profissional'
import {gravarLocalPlantao} from '@/lib/local-plantao'
import {HOSPITAIS_DOCUMENTOS,hospitalDocumento} from '@/lib/hospitais-documentos-p6'
import {ControleZoom} from './controle-zoom'
import './opcoes-plantao-p6.css'

type Props={
 hospital:string; setor:string; profissional:string; data:string; turno:string; hora:string
 somenteLeitura:boolean; opcoesAbertas:boolean; escala:number; padrao:number; setores:ReactNode
 onOpcoes:()=>void; onSair:()=>void; onEscala:(valor:number)=>void; onSetor:(setor:string)=>void
 onLocal:(hospital:string)=>void
}

const CHAVE_TEMA_PLANTAO='uti-painel:theme'
function aplicarTemaPlantao(escuro:boolean){
 const raiz=document.documentElement
 raiz.classList.toggle('dark',escuro)
 raiz.classList.toggle('light',!escuro)
}
function ModoNoturnoPlantaoP6(){
 const [escuro,setEscuro]=useState(false)
 useEffect(()=>{
  const preferencia=()=>{let modo=false;try{modo=localStorage.getItem(CHAVE_TEMA_PLANTAO)==='dark'}catch{}aplicarTemaPlantao(modo);setEscuro(modo)}
  const sincronizar=(e:StorageEvent)=>{if(e.key===CHAVE_TEMA_PLANTAO||e.key===null)preferencia()}
  preferencia()
  window.addEventListener('storage',sincronizar)
  return()=>window.removeEventListener('storage',sincronizar)
 },[])
 return <button type="button" className="p6-plantao-acao p6-plantao-tema" aria-label="Modo noturno" aria-pressed={escuro} title={escuro?'Usar modo claro':'Usar modo noturno'} onClick={e=>{
  e.stopPropagation()
  const modo=!document.documentElement.classList.contains('dark')
  aplicarTemaPlantao(modo);setEscuro(modo)
  try{localStorage.setItem(CHAVE_TEMA_PLANTAO,modo?'dark':'light')}catch{}
 }}>{escuro?<Sun aria-hidden="true" className="size-4"/>:<Moon aria-hidden="true" className="size-4"/>}</button>
}

export function CabecalhoPlantaoP6({hospital,setor,profissional,data,turno,hora,somenteLeitura,opcoesAbertas,escala,padrao,setores,onOpcoes,onSair,onEscala,onSetor,onLocal}:Props){
 const [aberto,setAberto]=useState(false)
 const [rascunho,setRascunho]=useState('')
 const [erro,setErro]=useState('')
 const grupo=useRef<HTMLDivElement>(null),botao=useRef<HTMLButtonElement>(null)
 const editavel=CONFIG_PROFISSIONAL.localEditavel&&!somenteLeitura
 const identidade=somenteLeitura?'':profissional.trim()
 const crm=identidade.match(/\s+·\s+(CRM\s+.+)$/i)
 const nome=crm?identidade.slice(0,crm.index):identidade
 useEffect(()=>{
  if(!aberto)return
  const fecharFora=(e:PointerEvent)=>{if(e.target instanceof Node&&!grupo.current?.contains(e.target))setAberto(false)}
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented&&grupo.current?.contains(document.activeElement)){e.preventDefault();setAberto(false);botao.current?.focus({preventScroll:true})}}
  document.addEventListener('pointerdown',fecharFora)
  document.addEventListener('keydown',escape)
  return()=>{document.removeEventListener('pointerdown',fecharFora);document.removeEventListener('keydown',escape)}
 },[aberto])
 const salvar=(valor=rascunho)=>{
  if(!editavel)return
  try{
   const nome=valor.trim()
   gravarLocalPlantao(localStorage,sessionStorage,nome)
   onLocal(nome);setErro('');setAberto(false);botao.current?.focus({preventScroll:true})
  }catch{setErro('Não foi possível salvar o local neste navegador.')}
 }
 return <div className="p6-plantao-barra">
  <div ref={grupo} className="p6-plantao-identidade">
   <button ref={botao} type="button" className="p6-plantao-identidade-botao" aria-expanded={aberto} aria-controls="p6-info-plantao" aria-label="Informações do plantão" aria-description={identidade||undefined} onClick={()=>{if(!aberto){setRascunho(hospital);setErro('')}setAberto(!aberto)}}>
    <Activity className="size-4 shrink-0" aria-hidden="true"/>
    <strong className="p6-plantao-identidade-longa">Informações do plantão</strong>
    {nome&&<span className="p6-plantao-profissional" title={identidade}>
     <span className="p6-plantao-profissional-nome">{nome}</span>
     {crm&&<span className="p6-plantao-profissional-crm">{crm[1]}</span>}
    </span>}
    <span className="p6-plantao-local-curto" title={hospital||undefined}>{hospital||'Local não informado'}</span>
    {!nome&&<span className="p6-plantao-identidade-curta">Plantão</span>}
    <ChevronDown className="size-3.5 shrink-0" aria-hidden="true"/>
   </button>
   {aberto&&<div id="p6-info-plantao" role="region" aria-label="Informações e local do plantão" className="p6-plantao-informacoes rounded-lg border bg-card p-3 text-foreground shadow-lg">
    <p className="text-sm font-semibold">{somenteLeitura?'Somente visualização':profissional.trim()||'Profissional não informado'}</p>
    <p className="mb-3 text-xs text-muted-foreground">{data?data.split('-').reverse().join('/'):'—'} · {turno||'—'} · {hora||'—'}</p>
    <label className="block text-xs font-semibold">Setor do plantão<select className="mt-1 block min-h-9 w-full min-w-0 rounded border bg-background px-2 text-sm" value={setor} onChange={e=>{onSetor(e.target.value);setAberto(false);botao.current?.focus({preventScroll:true})}}>{setores}</select></label>
    {editavel?<div className="mt-3 space-y-2">
     <label className="block text-xs font-semibold">Local do plantão<select aria-label="Local do plantão" value={hospitalDocumento(rascunho)?.nome||''} onChange={e=>{setRascunho(e.target.value);salvar(e.target.value)}} className="mt-1 block min-h-9 w-full min-w-0 rounded border bg-background px-2 text-sm"><option value="" disabled>Selecione o local</option>{HOSPITAIS_DOCUMENTOS.map((h,i)=><option key={h.cnes} value={h.nome}>{i===0?'Mário Pinotti':'Humberto Maradei Pereira (Guamá)'}</option>)}</select></label>
     {erro&&<p role="alert" className="text-xs text-destructive">{erro}</p>}
    </div>:<p className="mt-3 text-xs"><b>Local:</b> {hospital||'Não informado'}</p>}
   </div>}
  </div>
  <div className="p6-plantao-acoes">
   <button type="button" className="p6-plantao-acao p6-plantao-botao-opcoes" aria-label={opcoesAbertas?'Fechar opções':'Abrir opções'} aria-expanded={opcoesAbertas} aria-controls="p6-opcoes-painel" onClick={()=>{setAberto(false);onOpcoes()}}><span className="p6-plantao-opcoes-longo">{opcoesAbertas?'Fechar opções':'Abrir opções'}</span><span className="p6-plantao-opcoes-curto" aria-hidden="true">{opcoesAbertas?'Fechar':'Opções'}</span></button>
   <ModoNoturnoPlantaoP6/>
   <div className="p6-plantao-zoom p6-plantao-acao"><ControleZoom valor={escala} onChange={onEscala} padrao={padrao} rotulo="Zoom do aplicativo" compacto/></div>
   <button type="button" className="p6-plantao-acao p6-plantao-sair" onClick={onSair}>Sair</button>
  </div>
 </div>
}
