'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {DocumentoLivreImagemP6} from './documento-livre-imagem-p6'
import {useState} from 'react'
import {HOSPITAIS_DOCUMENTOS} from '@/lib/hospitais-documentos-p6'
import {FileText} from 'lucide-react'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
import type {LeitoState} from '@/lib/uti'
import type {DadosLaudoMedicoP6} from '@/lib/pdf-laudo-medico'

type Props={
 s:LeitoState
 update:(fn:(s:LeitoState)=>LeitoState)=>void
 confirmarSalvamento:(confere:(dados:LeitoState)=>boolean)=>Promise<boolean>
 hoje:string
 hospital:string
 profissional:string
}
type Rascunho={identidade:string;paciente:string;data:string;texto:string;hospitalCnes?:string}
const input='mt-1 w-full rounded-md border border-sky-400 bg-background px-3 py-2 text-sm'
const dados=(s:LeitoState)=>((s as LeitoState&{documentosP6?:{laudoMedico?:Rascunho}}).documentosP6||{}).laudoMedico
export function LaudoMedicoP6({s,update,confirmarSalvamento,hoje,hospital,profissional}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('laudo')
 const identidade=[s.nomeCompleto,s.prontuario,s.dataNascimento].join('|')
 const salvo=dados(s)?.identidade===identidade?dados(s):undefined
 const [paciente,setPaciente]=useState(salvo?.paciente||s.nomeCompleto||'')
 const [data,setData]=useState(salvo?.data||hoje)
 const [texto,setTexto]=useState(salvo?.texto||'')
 const [cnes,setCnes]=useState('')
 const hospitalEscolhido=HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)
 const [busy,setBusy]=useState(false)
 const [aviso,setAviso]=useState('')
 const sessao=profissionalDaSessao()
 const somenteLeitura=sessao?.modo==='visualizacao'
 const registro:Rascunho={identidade,paciente,data,texto,hospitalCnes:cnes}
 const atualizar=(campos:Partial<Rascunho>)=>{
  const atual={...registro,...campos}
  update(old=>({...old,documentosP6:{...((old as LeitoState&{documentosP6?:Record<string,unknown>}).documentosP6||{}),laudoMedico:atual}} as LeitoState))
 }
 const salvar=async()=>{
  setBusy(true);setAviso('')
  const atual={identidade,paciente,data,texto,hospitalCnes:cnes}
  atualizar({})
  try{
   const ok=await confirmarSalvamento(next=>{
    const gravado=dados(next)
    return !!gravado&&Object.keys(atual).every(k=>gravado[k as keyof Rascunho]===atual[k as keyof Rascunho])
   })
   setAviso(ok?'Laudo salvo no prontuário.':'O salvamento ainda não foi confirmado. Confira o indicador do leito.')
  }catch{setAviso('Não foi possível confirmar o salvamento.')}finally{setBusy(false)}
 }
 const gerar=async()=>{
  if(!hospitalEscolhido){setAviso('Selecione o hospital do cabeçalho.');return}
  const janela=window.open('about:blank','_blank')
  if(janela)janela.opener=null
  setBusy(true);setAviso('')
  try{
   const [{gerarPdfLaudoMedico}]=await Promise.all([import('@/lib/pdf-laudo-medico')])
   const perfil=profissionalDaSessao()?.perfil
   const pdf:DadosLaudoMedicoP6={
    paciente,data,texto,hospital:hospitalEscolhido.nome,
    medico:perfil?.nomeCompleto||profissional,
    crmNumero:perfil?.crmNumero,crmUf:perfil?.crmUf
   }
   const arquivo=await gerarPdfLaudoMedico(pdf,escalaFonte)
   const url=URL.createObjectURL(new Blob([new Uint8Array(arquivo)],{type:'application/pdf'}))
   if(janela)janela.location.href=url
   else {const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.click()}
   window.setTimeout(()=>URL.revokeObjectURL(url),180000)
   setAviso('Laudo médico A4 aberto em uma única via.')
  }catch(err){
   janela?.close()
   setAviso(err instanceof Error?err.message:'Não foi possível gerar o laudo.')
  }finally{setBusy(false)}
 }
 return <section {...atributosFonte} className="mt-3 space-y-3 rounded-lg border border-sky-300 bg-card p-3">
  {controleFonte}
  <div className="flex items-center gap-2 font-bold"><FileText className="size-4 text-sky-700"/> LAUDO MÉDICO — A4</div>
  <p className="text-xs text-muted-foreground">Uma via em folha A4 vertical. Nome do paciente e data vêm preenchidos do prontuário; revise antes de imprimir.</p>
  <label className="block text-sm font-semibold">Hospital do cabeçalho<select className={input} value={cnes} disabled={somenteLeitura} onChange={e=>{setCnes(e.target.value);atualizar({hospitalCnes:e.target.value})}}><option value="" disabled>Selecione</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select></label>
  <details open className="p6-documento-modo"><summary>Preencher por campos</summary><div className="grid gap-3 sm:grid-cols-2">
   <label className="text-sm font-semibold">Nome do paciente<input className={input} value={paciente} readOnly={somenteLeitura} onChange={e=>{setPaciente(e.target.value);atualizar({paciente:e.target.value})}}/></label>
   <label className="text-sm font-semibold">Data<DataDocumentoP6 rotulo="Data" formato="iso" valor={data} somenteLeitura={somenteLeitura} onChange={v=>{setData(v);atualizar({data:v})}}/></label>
  </div>
  <label className="block text-sm font-semibold">Texto do laudo médico<textarea className={input+' min-h-72 resize-y leading-relaxed'} value={texto} readOnly={somenteLeitura} onChange={e=>{setTexto(e.target.value);atualizar({texto:e.target.value})}} placeholder="Digite o laudo médico. Este texto será impresso em uma via no A4."/></label>
  </details><DocumentoLivreImagemP6 escalaFonte={escalaFonte} titulo="Laudo médico" hospital={hospitalEscolhido?.nome||''} paciente={paciente} data={data} texto={texto} profissional={profissional} somenteLeitura={somenteLeitura} onPaciente={v=>{setPaciente(v);atualizar({paciente:v})}} onData={v=>{setData(v);atualizar({data:v})}} onTexto={v=>{setTexto(v);atualizar({texto:v})}}/>
  {!somenteLeitura&&<div className="flex flex-wrap gap-2" data-p6-acoes="linha">
   <button type="button" disabled={busy||!paciente.trim()||!texto.trim()||!data||!hospitalEscolhido} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40" onClick={()=>void gerar()} data-p6-acao="documento">Gerar laudo médico em A4</button>
   <button type="button" disabled={busy||!paciente.trim()||!texto.trim()} className="rounded-md border border-sky-500 px-4 py-2 text-sm font-bold disabled:opacity-40" onClick={()=>void salvar()} data-p6-acao="principal">{busy?'Processando…':'Salvar rascunho no leito'}</button>
  </div>}
  {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 </section>
}
