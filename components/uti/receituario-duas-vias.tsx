'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {alinharAcoesDireitaP6} from './form'
import {DocumentoLivreImagemP6} from './documento-livre-imagem-p6'
import {useEffect,useState} from 'react'
import {Clock,FileText} from 'lucide-react'
import {HOSPITAIS_DOCUMENTOS} from '@/lib/hospitais-documentos-p6'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
import {chavePacienteReceituario} from '@/lib/receituario'
import {UFS_BRASIL} from '@/lib/profissionais'
import type {LeitoState} from '@/lib/uti'
type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string;hospital:string;profissional:string}
const input='mt-1 w-full rounded-md border border-blue-400 bg-white px-3 py-2 text-sm'
export function ReceituarioDuasVias({s,update,hoje,hospital,profissional}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('receituario')
 const identidade=[s.nomeCompleto,s.prontuario,s.dataNascimento].join('|'),docs=(s as any).documentosP6||{},salvo=docs.receituario?.identidade===identidade?docs.receituario:{}
 const [paciente,setPaciente]=useState(salvo.paciente||s.nomeCompleto||''),[data,setData]=useState(salvo.data||hoje),[cnes,setCnes]=useState(''),[texto,setTexto]=useState(salvo.texto||''),[nomeMedico,setNomeMedico]=useState(profissional),[crmNumero,setCrmNumero]=useState(''),[crmUf,setCrmUf]=useState('PA'),[busy,setBusy]=useState(false),[aviso,setAviso]=useState(''),[chave,setChave]=useState(''),[historico,setHistorico]=useState<any[]>([])
 const perfil=profissionalDaSessao()?.perfil,visualizacao=profissionalDaSessao()?.modo==='visualizacao'
 useEffect(()=>{let ativo=true;void chavePacienteReceituario(s.nomeCompleto||'',s.prontuario||'',s.dataNascimento||'').then(v=>{if(ativo)setChave(v)});return()=>{ativo=false}},[identidade,s.nomeCompleto,s.prontuario,s.dataNascimento])
 const carregarHistorico=async()=>{if(!chave)return;try{const r=await fetch('/api/receituario?pacienteChave='+chave,{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setHistorico(d.receituarios||[])}catch{setAviso('Não foi possível consultar os receituários anteriores.')}}
 const rascunho=(alteracao:Record<string,string>)=>{const campos={identidade,paciente,data,hospitalCnes:cnes,texto,...alteracao};update(old=>({...old,documentosP6:{...((old as any).documentosP6||{}),receituario:campos}} as LeitoState))}
 async function gerar(){
  if(!HOSPITAIS_DOCUMENTOS.some(h=>h.cnes===cnes)){setAviso('Selecione o hospital do cabeçalho.');return}
  setBusy(true);setAviso('');const janela=window.open('about:blank','_blank');if(janela)janela.opener=null
  try{const r=await fetch('/api/receituario',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({paciente,prontuario:s.prontuario,nascimento:s.dataNascimento,data,hospitalCnes:cnes,texto,nomeMedico,crmNumero,crmUf})}),d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível gerar o receituário.');const url='/api/receituario?pdf='+encodeURIComponent(d.id)+'&fonte='+Math.round(100*escalaFonte);if(janela)janela.location.href=url;else{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.click()}setAviso('Receituário salvo e aberto em duas vias.');void carregarHistorico()}
  catch(e){janela?.close();setAviso(e instanceof Error?e.message:'Não foi possível gerar o receituário.')}finally{setBusy(false)}
 }
 return <section {...atributosFonte} className="mt-3 rounded-lg border border-blue-400 bg-white">
  {controleFonte}<div className="flex items-center gap-2 px-3 py-3 font-semibold"><FileText className="size-4 text-blue-700"/>RECEITUÁRIO EM DUAS VIAS — A4 HORIZONTAL</div><div className="space-y-3 p-3">
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Hospital do cabeçalho<select className={input} value={cnes} disabled={visualizacao} onChange={e=>{setCnes(e.target.value);rascunho({hospitalCnes:e.target.value})}}><option value="" disabled>Selecione</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select></label><label className="text-sm font-semibold">Data do receituário<DataDocumentoP6 rotulo="Data" formato="iso" valor={data} somenteLeitura={visualizacao} onChange={v=>{setData(v);rascunho({data:v})}}/></label></div>
 <details open className="p6-documento-modo"><summary>Preencher por campos</summary><label className="block text-sm font-semibold">Paciente<input className={input} value={paciente} readOnly={visualizacao} onChange={e=>{setPaciente(e.target.value);rascunho({paciente:e.target.value})}}/></label>
 <label className="block text-sm font-semibold">Prescrição para casa<textarea className={input+' min-h-64 leading-relaxed'} readOnly={visualizacao} value={texto} onChange={e=>{setTexto(e.target.value);rascunho({texto:e.target.value})}} placeholder="Digite ou cole a prescrição que será impressa nas duas vias."/></label>
 </details><DocumentoLivreImagemP6 escalaFonte={escalaFonte} titulo="Receituário" hospital={HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)?.nome||''} paciente={paciente} data={data} texto={texto} profissional={[nomeMedico,crmNumero&&'CRM '+crmUf+' '+crmNumero].filter(Boolean).join(' — ')} duasVias somenteLeitura={visualizacao} onPaciente={v=>{setPaciente(v);rascunho({paciente:v})}} onData={v=>{setData(v);rascunho({data:v})}} onTexto={v=>{setTexto(v);rascunho({texto:v})}}/>
 {perfil?<p className="rounded-md border border-blue-300 bg-blue-50 p-3 text-sm"><b>{perfil.nomeCompleto}</b><br/>CRM {perfil.crmUf} {perfil.crmNumero}</p>:!visualizacao&&<div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Nome completo do médico<input className={input} value={nomeMedico} onChange={e=>setNomeMedico(e.target.value)}/></label><label className="text-sm font-semibold">CRM<input className={input} inputMode="numeric" value={crmNumero} onChange={e=>setCrmNumero(e.target.value.replace(/\D/g,''))}/></label><label className="text-sm font-semibold">UF do CRM<select className={input} value={crmUf} onChange={e=>setCrmUf(e.target.value)}>{UFS_BRASIL.map(([uf,nome])=><option key={uf} value={uf}>{uf} — {nome}</option>)}</select></label></div>}
 {!visualizacao&&<div ref={alinharAcoesDireitaP6} className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" disabled={busy||!cnes||!paciente.trim()||!texto.trim()} onClick={()=>void gerar()} data-p6-acao="documento">{busy?'Gerando…':'Gerar / imprimir em duas vias'}</button></div>}
 {aviso&&<p role="status" className="text-sm">{aviso}</p>}
 <details onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)void carregarHistorico()}}><summary className="flex cursor-pointer items-center gap-2"><Clock className="size-4"/>Histórico de receituários</summary><div className="space-y-2 p-2">{historico.length?historico.map(r=><a key={r.id} href={'/api/receituario?pdf='+encodeURIComponent(r.id)+'&fonte='+Math.round(100*escalaFonte)} target="_blank" rel="noopener" className="block rounded border border-blue-300 p-2 text-sm">{r.data.split('-').reverse().join('/')} · {r.autor?.nomeCompleto} · CRM {r.autor?.crmUf} {r.autor?.crmNumero}</a>):<p className="text-sm">Nenhum receituário emitido para este paciente.</p>}</div></details>
 </div></section>
}
