'use client'

import {Settings,X} from 'lucide-react'
import {useState,type ReactNode} from 'react'
import {flushSync} from 'react-dom'
import {AjusteRenalAtbPopup,identificarAtbRenal} from './ajuste-renal-atb'
import {AutoCompleteInput} from './form'
import type {SectionProps} from './types'
import {gruposAntiP6,catalogoAntiP6,sinonimosAntiP6} from '@/lib/catalogo-antimicrobianos-p6'
import {ANTIMICROBIANOS,emptyAtb,type Atb} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {nomeAntibioticoCardP6} from '@/lib/antibioticos-alias-p6'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {nomesCadastradosP6} from '@/lib/dicionario-clinico-p6'
import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {type EdicoesAtbP6,antibioticosAusentesDaPrescricaoP6,moverAntibioticoParaPreviosP6,reincluirAntibioticosPrescricaoP6,removerAntibioticoAtualP6,salvarAntibioticoAtualP6} from '@/lib/reincluir-antibioticos-prescricao-p6'

const gruposCatalogo={'Antibacterianos e esquemas de TB':ANTIMICROBIANOS.filter(n=>n!=='Anfotericina B'&&!catalogoAntiP6.some(x=>x===n)),...gruposAntiP6}
const apelidos=sinonimosAntiP6.map(([nome])=>nome)
type Patch={nome:string;data:string;fim?:string}
const dataLegivel=(data:string)=>data.split('-').reverse().join('/')

function RegistroAntibioticoP6({atb,index,previos,ocupado,opcoes,onSalvar,onExcluir,onIncluir,onMover,compacto,edicoes,detalhes,consultar}:{
 consultar?:(nome:string)=>void
 atb:Atb;index:number;previos:boolean;ocupado:boolean;opcoes:string[];
 onSalvar:(patch:Patch)=>Promise<boolean>;onExcluir:()=>Promise<boolean>;onIncluir?:()=>Promise<boolean>
 onMover?:()=>Promise<boolean>;compacto:boolean;edicoes?:EdicoesAtbP6;detalhes?:ReactNode
}){
 const nomeBase=nomeAntibioticoCardP6(atb.nome)
 const [aberto,setAberto]=useState((previos||compacto)&&!atb.nome.trim())
 const [rascunho,definir]=useState<Patch>(()=>edicoes?.get(atb)??{nome:nomeBase,data:atb.data,fim:atb.fim||''})
 const {nome,data,fim=''}=rascunho
 const alterar=(p:Partial<Patch>)=>{
  const novo={...rascunho,...edicoes?.get(atb),...p}
  edicoes?.set(atb,novo)
  definir(novo)
 }
 const rotulo=previos?'prévio':'atual'
 const inicioResumo=edicoes?data:atb.data,fimResumo=edicoes?fim:atb.fim
 const resumoData=previos&&fimResumo?'Finalização '+dataLegivel(fimResumo):inicioResumo?'Início '+dataLegivel(inicioResumo):''
 const medicamento=nome===nomeBase?atb.nome:nome
 const pendente=nome!==nomeBase||data!==atb.data
 const excluir=<button type="button" disabled={ocupado} className={previos?'text-destructive':'p6-acao-excluir'} onClick={()=>void onExcluir()} data-p6-acao="perigo">Excluir</button>
 const salvar=<button type="button" disabled={ocupado||!nome.trim()} className={previos?undefined:'p6-acao-azul'} onClick={()=>void onSalvar({nome:nome===nomeBase?atb.nome:nomeAntibioticoCardP6(nome),data,...(previos?{fim}:{})}).then(ok=>{if(ok)setAberto(false)})} data-p6-acao="principal">{ocupado?'Salvando…':'Salvar'}</button>
 return <details data-p6-atb-previo={previos||undefined} className="p6-atb-item-compacto" open={aberto} onToggle={e=>{if(e.target===e.currentTarget)setAberto(e.currentTarget.open)}}>
  <summary aria-label={(aberto?'Fechar':'Editar')+' antimicrobiano '+(nomeBase||index+1)}><span className="p6-atb-identidade"><strong>{(edicoes?nome:nomeBase)||(compacto?'Antimicrobiano '+(index+1):'Novo antimicrobiano')}</strong>{resumoData&&<span>{resumoData}</span>}</span>{(nomeBase||!edicoes)&&<span data-p6-engrenagem className="p6-atb-engrenagem rounded-md" title={aberto?'Fechar':'Editar'}>{aberto?<X aria-hidden="true"/>:<Settings aria-hidden="true" strokeWidth={2}/>}</span>}</summary>
  <div className="p6-atb-formulario">
   {/* Mostrar Ajuste renal durante a digitação evita deslocar o botão Salvar ao sair do campo. */}
   <div className="grid min-w-0 items-end gap-2" style={{gridTemplateColumns:'minmax(0,1fr) minmax(5rem,25%)'}}>
    <label className="grid min-w-0 gap-1">Nome<AutoCompleteInput atualizarAoDigitar confirmarAoPausar={false} value={nome} onChange={nome=>alterar({nome})} options={opcoes} sugestoesIniciais={compacto&&!previos?['Ceftriaxona','Metronidazol']:undefined} ariaLabel={'Nome do antimicrobiano '+rotulo+' '+(index+1)} placeholder="Nome do antimicrobiano"/></label>
    <select className="h-10 w-full min-w-0 rounded-md border bg-background px-1 text-primary" aria-label={'Lista de antimicrobianos por classe · '+rotulo+' '+(index+1)} value="" disabled={ocupado} onChange={e=>{if(e.target.value)alterar({nome:e.target.value})}}>
     <option value="">Lista</option>
     {aberto&&Object.entries(gruposCatalogo).map(([grupo,itens])=><optgroup key={grupo} label={grupo}>{itens.map(n=><option key={n} value={n}>{n}</option>)}</optgroup>)}
    </select>
   </div>
   {previos?<div className="p6-atb-previo-datas">
    <label>Data de início<input aria-label={'Data de início do antimicrobiano prévio '+(index+1)} type="date" value={data} disabled={ocupado} onChange={e=>alterar({data:e.target.value})}/></label>
    <label>Data de finalização<input aria-label={'Data de finalização do antimicrobiano prévio '+(index+1)} type="date" value={fim} disabled={ocupado} onChange={e=>alterar({fim:e.target.value})}/></label>
   </div>:<>
    <label>Data de início<input aria-label={'Data de início do antimicrobiano '+rotulo+' '+(index+1)} type="date" value={data} disabled={ocupado} onChange={e=>alterar({data:e.target.value})}/></label>
   </>}
   {!previos&&(detalhes||(!compacto&&<p className="p6-atb-aviso">Dose, via e intervalo são ajustados na linha da prescrição.</p>))}
   {consultar&&aberto&&identificarAtbRenal(medicamento)&&<button type="button" className="p6-atb-ajuste-renal min-h-9 justify-self-end rounded-md border px-3 text-xs font-semibold text-primary" onClick={()=>consultar(medicamento)} data-p6-acao="secundaria">Dose e ajuste renal</button>}
   {(!edicoes||nomeBase)&&<div className="p6-atb-acoes" data-p6-acoes="linha">
    {!previos&&!compacto&&onMover&&<button type="button" disabled={ocupado||pendente} title={pendente?'Salve a edição antes de mover.':undefined} onClick={()=>void onMover()} data-p6-acao="secundaria">Mover para prévios</button>}
    {onIncluir&&<button type="button" disabled={ocupado} onClick={()=>void onIncluir()} data-p6-acao="principal">Incluir na prescrição</button>}
    {nomeBase&&excluir}{!edicoes&&salvar}
   </div>}
  </div>
 </details>
}

export function RegistrosAntibioticosP6({s,update,pediatria,confirmarSalvamento,previos=false,mostrarVazios=true,compacto=false,edicoes,renderDetalhes}:Pick<SectionProps,'s'|'update'|'confirmarSalvamento'>&{pediatria?:boolean;previos?:boolean;mostrarVazios?:boolean;compacto?:boolean;edicoes?:EdicoesAtbP6;renderDetalhes?:(atb:Atb)=>ReactNode}){
 const [renal,setRenal]=useState('')
 const [ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const {aliases}=useDicionarioClinicoP6()
 const opcoes=[...new Set([...ANTIMICROBIANOS,...apelidos,...nomesCadastradosP6('ANTIBIOTICOS',aliases)])]
 const atbs=previos?s.atbsPrev:s.atbSim?s.atbs:[]
 const identidade=identidadeCondutas(0,'',s)
 const ausentes=previos?[]:antibioticosAusentesDaPrescricaoP6(s)
 const executar=async(index:number,acao:'salvar'|'excluir'|'incluir'|'mover',patch?:Patch)=>{
  if(ocupado)return false
  const alvo=atbs[index],original=JSON.stringify(alvo)
  if(!alvo)return false
  if(acao==='excluir'&&alvo.nome.trim()&&!window.confirm('Excluir '+(nomeAntibioticoCardP6(alvo.nome)||'este antimicrobiano')+(previos?' dos antimicrobianos prévios?':' dos antimicrobianos atuais e da prescrição atual?')))return false
  if(acao==='mover'&&!window.confirm('Mover '+nomeAntibioticoCardP6(alvo.nome)+' para antimicrobianos prévios? A ordem correspondente sairá da prescrição atual se não houver outro registro ativo do mesmo antimicrobiano.'))return false
  if(acao==='salvar'&&!previos&&atbs.some((a,i)=>i!==index&&a.nome.trim()&&nomeAntibioticoCardP6(a.nome).toLocaleUpperCase('pt-BR')===nomeAntibioticoCardP6(patch?.nome||'').toLocaleUpperCase('pt-BR'))){setAviso('Este antimicrobiano já existe. Edite o registro atual; ajuste a dose na prescrição.');return false}
  setOcupado(true);setAviso('')
  let esperado='',aplicado=false,erroMovimento=''
  let confirmarMovimento:((dados:SectionProps['s'])=>boolean)|undefined
  try{
   flushSync(()=>update(atual=>{
    const lista=previos?atual.atbsPrev:atual.atbs
    if(identidadeCondutas(0,'',atual)!==identidade||JSON.stringify(lista[index])!==original)return atual
    let next=atual
    if(acao==='salvar'&&patch)next=previos?{...atual,atbsPrev:lista.map((a,i)=>i===index?{...a,...patch}:a)}:salvarAntibioticoAtualP6(atual,index,patch)
    if(acao==='excluir'){
     const restantes=lista.filter((_,i)=>i!==index)
     next=previos?{...atual,atbsPrev:restantes.length?restantes:[emptyAtb()],atbPrevSim:restantes.some(a=>!!a.nome.trim()),confirmacoes:{...atual.confirmacoes,atbPrev:true}}:alvo.nome.trim()?removerAntibioticoAtualP6(atual,index):{...atual,atbs:restantes.length?restantes:[emptyAtb()],atbSim:restantes.length>0}
    }
    if(acao==='incluir')next=reincluirAntibioticosPrescricaoP6(atual,[alvo.nome])
    if(acao==='mover'){
     const movimento=moverAntibioticoParaPreviosP6(atual,index)
     if(movimento.estado===atual){erroMovimento=movimento.erro||'';return atual}
     next=movimento.estado
     const {atbs,atbsPrev,atbSim,atbPrevSim,prescManual,prescOcultos}=next
     confirmarMovimento=dados=>mesmoConteudo(dados.atbs,atbs)&&mesmoConteudo(dados.atbsPrev,atbsPrev)
      &&dados.atbSim===atbSim&&dados.atbPrevSim===atbPrevSim
      &&mesmoConteudo(dados.prescManual,prescManual)&&mesmoConteudo(dados.prescOcultos,prescOcultos)
    }
    esperado=JSON.stringify(previos?next.atbsPrev:next.atbs);aplicado=true
    return next
   }))
   if(!aplicado){setAviso(erroMovimento||'O registro mudou. Reabra a edição para conferir os dados atuais.');return false}
   const ok=confirmarSalvamento?await confirmarSalvamento(dados=>identidadeCondutas(0,'',dados)===identidade&&(
    confirmarMovimento?confirmarMovimento(dados):JSON.stringify(previos?dados.atbsPrev:dados.atbs)===esperado
     &&(acao!=='incluir'||!antibioticosAusentesDaPrescricaoP6(dados).some(a=>a.nome===nomeAntibioticoCardP6(alvo.nome)))
   )):acao!=='mover'
   setAviso(ok?(acao==='mover'?'Antimicrobiano movido para prévios.':acao==='excluir'?'Antimicrobiano excluído.':'Alterações salvas.')
    :acao==='mover'?'Movimento pendente de confirmação no banco. Confira a sincronização do leito.':'Ajustes mantidos; o banco ainda não confirmou. Tente salvar novamente.')
   return ok
  }catch{setAviso('Não foi possível confirmar o salvamento. Confira os ajustes e tente novamente.');return false}
  finally{setOcupado(false)}
 }
 return <div aria-label={previos?'Registros de antimicrobianos prévios':'Datas e dias dos antimicrobianos atuais'}>
  {renal&&<AjusteRenalAtbPopup fixo medicamento={renal} dados={s} pediatria={pediatria} onClose={()=>setRenal('')}/>}
  {atbs.map((atb,index)=>(atb.nome.trim()||mostrarVazios)&&<RegistroAntibioticoP6 key={identidade+index+JSON.stringify(atb)} atb={atb} index={index} previos={previos} ocupado={ocupado} opcoes={opcoes} compacto={compacto} edicoes={edicoes} detalhes={!previos&&atb.nome.trim()?renderDetalhes?.(atb):undefined}
   consultar={previos?undefined:setRenal} onSalvar={patch=>executar(index,'salvar',patch)} onExcluir={()=>executar(index,'excluir')}
   onIncluir={!previos&&ausentes.some(a=>a.nome===nomeAntibioticoCardP6(atb.nome))?()=>executar(index,'incluir'):undefined}
   onMover={!compacto&&!previos&&atb.nome.trim()?()=>executar(index,'mover'):undefined}/>)}
  {aviso&&<p role="status" className="p6-atb-aviso">{aviso}</p>}
 </div>
}
