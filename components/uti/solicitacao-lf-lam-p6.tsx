'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {profissionalDaSessao,nomeAssinaturaDocumento} from '@/lib/profissional-cliente'
import {identidadeReferenciaP6} from '@/lib/referencia-contrarreferencia-p6'
import {TITULO_LF_LAM_P6,FONTE_LF_LAM_P6,AMOSTRA_LF_LAM_P6,camposLfLamP6,rascunhoLfLamP6,salvarLfLamP6,textoLfLamP6,gerarPdfLfLamP6,type CamposLfLamP6} from '@/lib/solicitacao-lf-lam-p6'
import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {DocumentoLivreImagemP6} from './documento-livre-imagem-p6'
type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;hoje:string;hospital:string;profissional:string}
const input='mt-1 w-full rounded-md border border-sky-400 bg-background px-3 py-2 text-sm'
export function SolicitacaoLfLamP6({s,update,confirmarSalvamento,hoje,hospital,profissional}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('lfLam')
 const identidade=identidadeReferenciaP6(s),[campos,setCampos]=useState(()=>camposLfLamP6(s,hoje,hospital)),[busy,setBusy]=useState(false),[aviso,setAviso]=useState('')
 const somenteLeitura=profissionalDaSessao()?.modo==='visualizacao'
 const alterar=(key:keyof CamposLfLamP6,value:string)=>{if(somenteLeitura)return;setCampos(c=>({...c,[key]:value}));setAviso('')}
 const salvar=async()=>{
  if(somenteLeitura||busy)return
  const snapshot={...campos};setBusy(true);setAviso('')
  try{update(old=>salvarLfLamP6(old,identidade,snapshot));const ok=await confirmarSalvamento(next=>{const gravado=rascunhoLfLamP6(next);return gravado?.identidade===identidade&&mesmoConteudo(gravado.campos,snapshot)});setAviso(ok?'Solicitação salva no prontuário.':'Salvamento ainda não confirmado. Mantenha a solicitação aberta e tente novamente.')}
  catch{setAviso('Não foi possível confirmar o salvamento. O preenchimento foi preservado.')}finally{setBusy(false)}
 }
 const gerar=async()=>{
  if(somenteLeitura||busy)return
  const janela=window.open('about:blank','_blank');if(janela)janela.opener=null
  setBusy(true);setAviso('')
  try{const perfil=profissionalDaSessao()?.perfil,bytes=await gerarPdfLfLamP6(campos,{medico:perfil?.nomeCompleto||profissional,crmNumero:perfil?.crmNumero,crmUf:perfil?.crmUf},escalaFonte);const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));if(janela)janela.location.href=url;else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click()}window.setTimeout(()=>URL.revokeObjectURL(url),180000);setAviso('PDF da solicitação aberto. Confira e assine antes de utilizar.')}
  catch(e){janela?.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o PDF.')}finally{setBusy(false)}
 }
 const campo=(key:keyof CamposLfLamP6,label:string,type='text')=><label key={key} className="block text-sm font-semibold">{label}{type==='date'?<DataDocumentoP6 rotulo={label} formato="iso" valor={campos[key]} somenteLeitura={somenteLeitura} onChange={v=>alterar(key,v)}/>: <input aria-label={label} className={input} type={type} value={campos[key]} readOnly={somenteLeitura} onChange={e=>alterar(key,e.target.value)}/>}</label>
 return <section {...atributosFonte} aria-label={TITULO_LF_LAM_P6} className="mt-3 space-y-3 rounded-lg border border-sky-300 bg-card p-3">
  {controleFonte}
  <h3 className="font-bold">{TITULO_LF_LAM_P6} — A4</h3><p className="text-xs text-muted-foreground">Modelo editável do Clinic para solicitar o exame. Revise a justificativa antes de emitir. Não é laudo de resultado nem impresso oficial do Pará; a indicação é definida pelo profissional.</p>
  <details open className="p6-documento-modo"><summary>Preencher por campos</summary><div className="mt-2 grid gap-3 sm:grid-cols-2">{campo('paciente','Nome do paciente')}{campo('data','Data da solicitação','date')}{campo('nascimento','Data de nascimento','date')}{campo('prontuario','Prontuário')}{campo('cns','CNS')}{campo('unidade','Unidade solicitante')}</div><p className="my-3 text-sm"><b>Amostra:</b> {AMOSTRA_LF_LAM_P6}</p><label className="block text-sm font-semibold">Justificativa clínica<textarea aria-label="Justificativa clínica" className={input+' min-h-40 resize-y'} value={campos.justificativa} readOnly={somenteLeitura} onChange={e=>alterar('justificativa',e.target.value)}/></label></details>
  <DocumentoLivreImagemP6 escalaFonte={escalaFonte} rotulo="Visualizar solicitação preenchida" titulo={TITULO_LF_LAM_P6} hospital="" paciente={campos.paciente} data={campos.data} texto={textoLfLamP6(campos)} profissional={nomeAssinaturaDocumento(profissional)} somenteLeitura onPaciente={()=>{}} onData={()=>{}} onTexto={()=>{}}/>
  <p className="text-sm"><b>Solicitante:</b> {nomeAssinaturaDocumento(profissional)} · Assinatura / carimbo</p>
  <p className="text-xs"><a href={FONTE_LF_LAM_P6} className="underline" target="_blank" rel="noreferrer">Ministério da Saúde · referência para a nomenclatura LF-LAM</a></p>
  {!somenteLeitura&&<div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" disabled={busy||!campos.paciente.trim()||!campos.data||!campos.unidade.trim()||!campos.justificativa.trim()} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40" onClick={()=>void gerar()} data-p6-acao="documento">Gerar PDF da solicitação</button><button type="button" disabled={busy} className="rounded-md border border-sky-500 px-4 py-2 text-sm font-bold disabled:opacity-40" onClick={()=>void salvar()} data-p6-acao="principal">{busy?'Processando…':'Salvar rascunho no leito'}</button></div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
