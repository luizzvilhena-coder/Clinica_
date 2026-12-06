'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {profissionalDaSessao,nomeAssinaturaDocumento} from '@/lib/profissional-cliente'
import {TITULO_REFERENCIA_P6,camposReferenciaP6,identidadeReferenciaP6,rascunhoReferenciaP6,salvarReferenciaP6,textoReferenciaP6,gerarPdfReferenciaP6,type CamposReferenciaP6} from '@/lib/referencia-contrarreferencia-p6'
import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {DocumentoLivreImagemP6} from './documento-livre-imagem-p6'

type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;hoje:string;hospital:string;profissional:string}
const input='mt-1 w-full rounded-md border border-sky-400 bg-background px-3 py-2 text-sm'
export function ReferenciaContrarreferenciaP6({s,update,confirmarSalvamento,hoje,hospital,profissional}:Props){
 const identidade=identidadeReferenciaP6(s),[campos,setCampos]=useState(()=>camposReferenciaP6(s,hoje,hospital)),[busy,setBusy]=useState(false),[aviso,setAviso]=useState('')
 const somenteLeitura=profissionalDaSessao()?.modo==='visualizacao'
 const alterar=(key:keyof CamposReferenciaP6,value:string)=>{if(somenteLeitura)return;setCampos(c=>({...c,[key]:value}));setAviso('')}
 const salvar=async()=>{
  if(somenteLeitura||busy)return
  const snapshot={...campos};setBusy(true);setAviso('')
  try{update(old=>salvarReferenciaP6(old,identidade,snapshot));const ok=await confirmarSalvamento(next=>{const gravado=rascunhoReferenciaP6(next);return gravado?.identidade===identidade&&mesmoConteudo(gravado.campos,snapshot)});setAviso(ok?'Rascunho salvo no prontuário.':'Salvamento ainda não confirmado. Mantenha a ficha aberta e tente novamente.')}
  catch{setAviso('Não foi possível confirmar o salvamento. O preenchimento foi preservado.')}finally{setBusy(false)}
 }
 const gerar=async()=>{
  if(somenteLeitura||busy)return
  const janela=window.open('about:blank','_blank');if(janela)janela.opener=null
  setBusy(true);setAviso('')
  try{const perfil=profissionalDaSessao()?.perfil;const bytes=await gerarPdfReferenciaP6(campos,{medico:perfil?.nomeCompleto||profissional,crmNumero:perfil?.crmNumero,crmUf:perfil?.crmUf});const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));if(janela)janela.location.href=url;else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click()}window.setTimeout(()=>URL.revokeObjectURL(url),180000);setAviso('PDF da ficha aberto. Confira o conteúdo e assine antes de utilizar.')}
  catch(e){janela?.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o PDF.')}finally{setBusy(false)}
 }
 const campo=(key:keyof CamposReferenciaP6,label:string,area=false,type='text')=><label key={key} className={'block text-sm font-semibold '+(area?'sm:col-span-2':'')}>{label}{area?<textarea aria-label={label} className={input+' min-h-28 resize-y'} value={campos[key]} readOnly={somenteLeitura} onChange={e=>alterar(key,e.target.value)}/>:<input aria-label={label} type={type} className={input} value={campos[key]} readOnly={somenteLeitura} onChange={e=>alterar(key,e.target.value)}/>}</label>
 return <section aria-label={TITULO_REFERENCIA_P6} className="mt-3 space-y-3 rounded-lg border border-sky-300 bg-card p-3">
  <h3 className="font-bold">{TITULO_REFERENCIA_P6} — A4</h3><p className="text-xs text-muted-foreground">Modelo geral do Clinic. Não é impresso oficial de uma instituição. Revise os dados do prontuário e preencha as seções aplicáveis.</p>
  <details open className="p6-documento-modo"><summary>Preencher por campos</summary>
   <fieldset className="mt-2 grid gap-3 rounded border p-3 sm:grid-cols-2"><legend className="px-1 font-bold">Identificação</legend>{campo('paciente','Nome do paciente')}{campo('data','Data da ficha',false,'date')}{campo('nascimento','Data de nascimento',false,'date')}{campo('prontuario','Prontuário')}{campo('cns','CNS')}</fieldset>
   <fieldset className="mt-3 grid gap-3 rounded border p-3 sm:grid-cols-2"><legend className="px-1 font-bold">Referência</legend>{campo('origem','Unidade/serviço de origem')}{campo('destino','Unidade/serviço de destino')}{campo('motivo','Motivo do encaminhamento',true)}{campo('resumoClinico','Resumo clínico',true)}</fieldset>
   <fieldset className="mt-3 grid gap-3 rounded border p-3 sm:grid-cols-2"><legend className="px-1 font-bold">Contrarreferência</legend>{campo('retorno','Retorno à unidade/serviço',true)}{campo('conduta','Conduta',true)}{campo('orientacoes','Orientações e seguimento',true)}</fieldset>
  </details>
  <DocumentoLivreImagemP6 rotulo="Visualizar ficha preenchida" titulo={TITULO_REFERENCIA_P6} hospital="" paciente={campos.paciente} data={campos.data} texto={textoReferenciaP6(campos)} profissional={nomeAssinaturaDocumento(profissional)} somenteLeitura onPaciente={()=>{}} onData={()=>{}} onTexto={()=>{}}/>
  <p className="text-xs">{nomeAssinaturaDocumento(profissional)} · Assinatura / carimbo</p>
  {!somenteLeitura&&<div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="rounded-md border border-sky-500 px-4 py-2 text-sm font-bold disabled:opacity-40" onClick={()=>void salvar()}>{busy?'Processando…':'Salvar rascunho no leito'}</button><button type="button" disabled={busy||!campos.paciente.trim()||!campos.data} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40" onClick={()=>void gerar()}>Gerar PDF da ficha</button></div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
