'use client'

import {useState} from 'react'
import {flushSync} from 'react-dom'
import {AutoCompleteInput} from './form'
import type {SectionProps} from './types'
import {ANTIBIOTICOS,emptyAtb,type Atb} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {nomeAntibioticoCardP6} from '@/lib/antibioticos-alias-p6'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {nomesCadastradosP6} from '@/lib/dicionario-clinico-p6'
import {antibioticosAusentesDaPrescricaoP6,reincluirAntibioticosPrescricaoP6,removerAntibioticoAtualP6,salvarAntibioticoAtualP6} from '@/lib/reincluir-antibioticos-prescricao-p6'

type Patch={nome:string;data:string;fim?:string}
const dataLegivel=(data:string)=>data.split('-').reverse().join('/')

function RegistroAntibioticoP6({atb,index,previos,ocupado,opcoes,onSalvar,onExcluir,onIncluir}:{
 atb:Atb;index:number;previos:boolean;ocupado:boolean;opcoes:string[];
 onSalvar:(patch:Patch)=>Promise<boolean>;onExcluir:()=>Promise<boolean>;onIncluir?:()=>Promise<boolean>
}){
 const [aberto,setAberto]=useState(previos&&!atb.nome.trim())
 const [nome,setNome]=useState(()=>nomeAntibioticoCardP6(atb.nome))
 const [data,setData]=useState(atb.data)
 const [semData,setSemData]=useState(!atb.data)
 const [fim,setFim]=useState(atb.fim||'')
 const nomeBase=nomeAntibioticoCardP6(atb.nome)
 const rotulo=previos?'prévio':'atual'
 const resumoData=previos&&atb.fim?'Finalização '+dataLegivel(atb.fim):atb.data?'Início '+dataLegivel(atb.data):previos?'':'Sem data de início'
 const excluir=<button type="button" disabled={ocupado} className="text-destructive" onClick={()=>void onExcluir()}>Excluir</button>
 const salvar=<button type="button" disabled={ocupado||!nome.trim()} onClick={()=>void onSalvar({nome:nome===nomeBase?atb.nome:nomeAntibioticoCardP6(nome),data:previos?data:semData?'':data,...(previos?{fim}:{})}).then(ok=>{if(ok)setAberto(false)})}>{ocupado?'Salvando…':'Salvar'}</button>
 return <details data-p6-atb-previo={previos||undefined} className="p6-atb-item-compacto" open={aberto} onToggle={e=>{if(e.target===e.currentTarget)setAberto(e.currentTarget.open)}}>
  <summary aria-label={'Editar antibiótico '+nomeBase}><span className="p6-atb-identidade"><strong>{nomeBase||'Novo antibiótico'}</strong>{resumoData&&<span>{resumoData}</span>}</span><span className="p6-atb-editar-rotulo">{aberto?'Fechar':'Editar'}</span></summary>
  <div className="p6-atb-formulario">
   <label>Nome<AutoCompleteInput confirmarAoPausar={false} value={nome} onChange={setNome} options={opcoes} ariaLabel={'Nome do antibiótico '+rotulo+' '+(index+1)} placeholder="Nome do antibiótico"/></label>
   {previos?<div className="p6-atb-previo-datas">
    <label>Data de início<input aria-label={'Data de início do antibiótico prévio '+(index+1)} type="date" value={data} disabled={ocupado} onChange={e=>setData(e.target.value)}/></label>
    <label>Data de finalização<input aria-label={'Data de finalização do antibiótico prévio '+(index+1)} type="date" value={fim} disabled={ocupado} onChange={e=>setFim(e.target.value)}/></label>
   </div>:<>
    <label>Data de início<input aria-label={'Data de início do antibiótico '+rotulo+' '+(index+1)} type="date" value={semData?'':data} disabled={ocupado||semData} onChange={e=>setData(e.target.value)}/></label>
    <label className="p6-atb-sem-data"><input type="checkbox" checked={semData} disabled={ocupado} onChange={e=>setSemData(e.target.checked)}/>Sem data de início</label>
   </>}
   {!previos&&<p className="p6-atb-aviso">Dose, via e intervalo são ajustados na linha da prescrição.</p>}
   {onIncluir&&<button type="button" disabled={ocupado} onClick={()=>void onIncluir()}>Incluir na prescrição</button>}
   <div className="p6-atb-acoes">{previos?<>{excluir}{salvar}</>:<>{salvar}{excluir}</>}</div>
  </div>
 </details>
}

export function RegistrosAntibioticosP6({s,update,confirmarSalvamento,previos=false,mostrarVazios=true}:Pick<SectionProps,'s'|'update'|'confirmarSalvamento'>&{previos?:boolean;mostrarVazios?:boolean}){
 const [ocupado,setOcupado]=useState(false),[aviso,setAviso]=useState('')
 const {aliases}=useDicionarioClinicoP6()
 const opcoes=[...new Set([...ANTIBIOTICOS,...nomesCadastradosP6('ANTIBIOTICOS',aliases)])]
 const atbs=previos?s.atbsPrev:s.atbs
 const identidade=identidadeCondutas(0,'',s)
 const ausentes=previos?[]:antibioticosAusentesDaPrescricaoP6(s)
 const executar=async(index:number,acao:'salvar'|'excluir'|'incluir',patch?:Patch)=>{
  if(ocupado)return false
  const alvo=atbs[index],original=JSON.stringify(alvo)
  if(!alvo)return false
  if(acao==='excluir'&&!window.confirm('Excluir '+(nomeAntibioticoCardP6(alvo.nome)||'este antibiótico')+(previos?' dos antibióticos prévios?':' dos antibióticos atuais e da prescrição atual?')))return false
  if(acao==='salvar'&&!previos&&atbs.some((a,i)=>i!==index&&a.nome.trim()&&nomeAntibioticoCardP6(a.nome).toLocaleUpperCase('pt-BR')===nomeAntibioticoCardP6(patch?.nome||'').toLocaleUpperCase('pt-BR'))){setAviso('Este antibiótico já existe. Edite o registro atual; ajuste a dose na prescrição.');return false}
  setOcupado(true);setAviso('')
  let esperado='',aplicado=false
  try{
   flushSync(()=>update(atual=>{
    const lista=previos?atual.atbsPrev:atual.atbs
    if(identidadeCondutas(0,'',atual)!==identidade||JSON.stringify(lista[index])!==original)return atual
    let next=atual
    if(acao==='salvar'&&patch)next=previos?{...atual,atbsPrev:lista.map((a,i)=>i===index?{...a,...patch}:a)}:salvarAntibioticoAtualP6(atual,index,patch)
    if(acao==='excluir'){
     const restantes=lista.filter((_,i)=>i!==index)
     next=previos?{...atual,atbsPrev:restantes.length?restantes:[emptyAtb()],atbPrevSim:restantes.some(a=>!!a.nome.trim()),confirmacoes:{...atual.confirmacoes,atbPrev:true}}:removerAntibioticoAtualP6(atual,index)
    }
    if(acao==='incluir')next=reincluirAntibioticosPrescricaoP6(atual,[alvo.nome])
    esperado=JSON.stringify(previos?next.atbsPrev:next.atbs);aplicado=true
    return next
   }))
   if(!aplicado){setAviso('O registro mudou. Reabra a edição para conferir os dados atuais.');return false}
   const ok=confirmarSalvamento?await confirmarSalvamento(dados=>identidadeCondutas(0,'',dados)===identidade&&JSON.stringify(previos?dados.atbsPrev:dados.atbs)===esperado&&(acao!=='incluir'||!antibioticosAusentesDaPrescricaoP6(dados).some(a=>a.nome===nomeAntibioticoCardP6(alvo.nome)))):true
   setAviso(ok?(acao==='excluir'?'Antibiótico excluído.':'Alterações salvas.'):'Ajustes mantidos; o banco ainda não confirmou. Tente salvar novamente.')
   return ok
  }catch{setAviso('Não foi possível confirmar o salvamento. Confira os ajustes e tente novamente.');return false}
  finally{setOcupado(false)}
 }
 return <div aria-label={previos?'Registros de antibióticos prévios':'Datas e dias dos antibióticos atuais'}>
  {atbs.map((atb,index)=>(atb.nome.trim()||mostrarVazios)&&<RegistroAntibioticoP6 key={identidade+index+JSON.stringify(atb)} atb={atb} index={index} previos={previos} ocupado={ocupado} opcoes={opcoes} onSalvar={patch=>executar(index,'salvar',patch)} onExcluir={()=>executar(index,'excluir')} onIncluir={!previos&&ausentes.some(a=>a.nome===nomeAntibioticoCardP6(atb.nome))?()=>executar(index,'incluir'):undefined}/>)}
  {aviso&&<p role="status" className="p6-atb-aviso">{aviso}</p>}
 </div>
}
