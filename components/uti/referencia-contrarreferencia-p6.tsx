'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {profissionalDaSessao,nomeAssinaturaDocumento} from '@/lib/profissional-cliente'
import {TITULO_REFERENCIA_P6,camposReferenciaP6,identidadeReferenciaP6,rascunhoReferenciaP6,salvarReferenciaP6,gerarPdfReferenciaP6,type CamposReferenciaP6} from '@/lib/referencia-contrarreferencia-p6'
import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {ReferenciaBelemImagemP6} from './referencia-belem-imagem-p6'
import {CAMPOS_REFERENCIA_BELEM,MARCAS_REFERENCIA_BELEM,GRUPOS_REFERENCIA_BELEM,FONTE_REFERENCIA_BELEM} from '@/lib/referencia-belem-modelo-p6'

type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;hoje:string;hospital:string;profissional:string}
const input='mt-1 w-full rounded-md border border-sky-400 bg-background px-3 py-2 text-sm'
export function ReferenciaContrarreferenciaP6({s,update,confirmarSalvamento,hoje,hospital,profissional}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('referenciaContrarreferencia')
 const identidade=identidadeReferenciaP6(s),[campos,setCampos]=useState(()=>{const c=camposReferenciaP6(s,hoje,hospital);if(!rascunhoReferenciaP6(s)||rascunhoReferenciaP6(s)?.identidade!==identidade){c.preenchidoPor=nomeAssinaturaDocumento(profissional);c.reconhecimento=nomeAssinaturaDocumento(profissional);c.assinaturaPreenchimento=nomeAssinaturaDocumento(profissional)}return c}),[busy,setBusy]=useState(false),[aviso,setAviso]=useState('')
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
  try{const perfil=profissionalDaSessao()?.perfil;const bytes=await gerarPdfReferenciaP6(campos,{medico:perfil?.nomeCompleto||profissional,crmNumero:perfil?.crmNumero,crmUf:perfil?.crmUf},escalaFonte);const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));if(janela)janela.location.href=url;else{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click()}window.setTimeout(()=>URL.revokeObjectURL(url),180000);setAviso('PDF da ficha aberto. Confira o conteúdo e assine antes de utilizar.')}
  catch(e){janela?.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o PDF.')}finally{setBusy(false)}
 }
 const campo=(key:string,label:string,area=false,type='text')=><label key={key} className={'block min-w-0 text-sm font-semibold '+(area?'sm:col-span-2':'')}>{label}{type==='date'?<DataDocumentoP6 rotulo={label} formato="iso" valor={campos[key]||''} somenteLeitura={somenteLeitura} onChange={v=>alterar(key,v)}/>:area?<textarea aria-label={label} className={input+' min-h-24 resize-y'} value={campos[key]||''} readOnly={somenteLeitura} onChange={e=>alterar(key,e.target.value)}/>:<input aria-label={label} type={type} className={input} value={campos[key]||''} readOnly={somenteLeitura} onChange={e=>alterar(key,e.target.value)}/>}</label>
 return <section {...atributosFonte} aria-label={TITULO_REFERENCIA_P6} className="mt-3 min-w-0 space-y-3 rounded-lg border border-sky-300 bg-card p-3">
  {controleFonte}
  <h3 className="font-bold">Guia de referência / contra referência — duas faces</h3><p className="text-xs text-muted-foreground">Modelo com cabeçalho de Belém, conforme a <a href={FONTE_REFERENCIA_BELEM} target="_blank" rel="noopener noreferrer" className="underline">ficha indicada</a>. Confira os dados e preencha as seções aplicáveis antes de emitir. As assinaturas devem ser colhidas pelos responsáveis.</p>
  <details open className="p6-documento-modo"><summary>Preencher por campos</summary>
   {GRUPOS_REFERENCIA_BELEM.map(grupo=><fieldset key={grupo} className="mt-2 grid min-w-0 gap-3 rounded border p-3 sm:grid-cols-2"><legend className="px-1 font-bold">{grupo}</legend>
    {CAMPOS_REFERENCIA_BELEM.filter(f=>f.grupo===grupo).map(f=>campo(f.key,f.label,!!f.multi,f.data?'date':'text'))}
    {grupo==='Identificação'&&<label className="block text-sm font-semibold">Sexo<select aria-label="Sexo" className={input} value={campos.sexo||''} disabled={somenteLeitura} onChange={e=>alterar('sexo',e.target.value)}><option value="">Não preenchido</option><option value="M">Masculino</option><option value="F">Feminino</option></select></label>}
    {grupo==='Dados clínicos'&&<>{['formaInicio','evolucao'].map(key=><label key={key} className="block text-sm font-semibold">{key==='formaInicio'?'Forma de início':'Evolução'}<select aria-label={key==='formaInicio'?'Forma de início':'Evolução'} className={input} value={campos[key]||''} disabled={somenteLeitura} onChange={e=>alterar(key,e.target.value)}><option value="">Não preenchido</option>{MARCAS_REFERENCIA_BELEM.filter(m=>m.key===key).map(m=><option key={m.value} value={m.value}>{m.label}</option>)}</select></label>)}{MARCAS_REFERENCIA_BELEM.filter(m=>m.key.startsWith('contagio')).map(m=><label key={m.key} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={somenteLeitura} checked={campos[m.key]==='sim'} onChange={e=>alterar(m.key,e.target.checked?'sim':'')}/>História de contágio — {m.label}</label>)}</>}
   </fieldset>)}
  </details>
  <ReferenciaBelemImagemP6 escalaFonte={escalaFonte} campos={campos} somenteLeitura={somenteLeitura} alterar={alterar}/>
  <p className="text-xs">{nomeAssinaturaDocumento(profissional)} · Assinatura / carimbo</p>
  {!somenteLeitura&&<div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" disabled={busy||!campos.paciente.trim()||!campos.data} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40" onClick={()=>void gerar()} data-p6-acao="documento">Gerar PDF da ficha</button><button type="button" disabled={busy} className="rounded-md border border-sky-500 px-4 py-2 text-sm font-bold disabled:opacity-40" onClick={()=>void salvar()} data-p6-acao="principal">{busy?'Processando…':'Salvar rascunho no leito'}</button></div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
