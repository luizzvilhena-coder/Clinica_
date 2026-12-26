'use client'
import {DataDocumentoP6} from './data-documento-p6'
import {useFonteDocumentoP6} from './fonte-documento-p6'
import {alinharAcoesDireitaP6} from './form'
import {DocumentoLivreImagemP6} from './documento-livre-imagem-p6'
import {useEffect,useRef,useState} from 'react'
import {Clock,FileText} from 'lucide-react'
import {HOSPITAIS_DOCUMENTOS} from '@/lib/hospitais-documentos-p6'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
import {chavePacienteReceituario,conferirReceituario} from '@/lib/receituario'
import {gravarDataDocumentoP6,lerDataDocumentoP6} from '@/lib/data-documento-p6'
import {UFS_BRASIL} from '@/lib/profissionais'
import type {LeitoState} from '@/lib/uti'
type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string;hospital:string;profissional:string}
const idValido=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id)
const caminhoPdf=(id:string,fonte:number)=>'/api/receituario?pdf='+encodeURIComponent(id)+'&fonte='+fonte

async function erroResposta(r:Response){
 const d=await r.json().catch(()=>null)
 if(r.status===401)return 'Sessão expirada. Entre novamente para continuar.'
 if(r.status===403)return 'Esta conta não pode emitir o receituário neste setor.'
 return typeof d?.error==='string'?d.error:'Não foi possível confirmar a emissão. Confira o histórico antes de tentar novamente.'
}

function PdfEmitido({arquivo,id,fonte}:{arquivo:Blob|null;id:string;fonte:number}){
 const [local,definirLocal]=useState('')
 const painel=useRef<HTMLDivElement>(null)
 const url=caminhoPdf(id,fonte)
 useEffect(()=>{
  painel.current?.scrollIntoView({block:'nearest'})
  if(!arquivo)return
  const href=URL.createObjectURL(arquivo)
  definirLocal(href)
  // A prévia permanece disponível durante toda a consulta, inclusive em impressões demoradas.
  return()=>URL.revokeObjectURL(href)
 },[arquivo])
 const acao='inline-flex items-center justify-center rounded-md border border-blue-600 px-3 py-2 text-sm font-semibold'
 return <div ref={painel} className="space-y-2 rounded-lg border border-blue-300 p-2" role="region" aria-label="PDF do receituário">
  <div className="flex flex-wrap items-center justify-end gap-2">
   <strong className="mr-auto text-sm">Receituário salvo em duas vias</strong>
   <a href={url} target="_blank" rel="noopener noreferrer" className={acao+' bg-blue-700 text-white'}>Abrir PDF / imprimir</a>
   <a href={local||url+'&baixar=1'} download="receituario-duas-vias.pdf" className={acao}>Baixar PDF</a>
  </div>
  {(!arquivo||local)&&<iframe title="Prévia do receituário em duas vias" src={local||url} className="block w-full rounded border" style={{height:'min(60vh, 640px)',minHeight:'250px'}}/>}
 </div>
}

const input='mt-1 w-full rounded-md border border-blue-400 bg-white px-3 py-2 text-sm'
export function ReceituarioDuasVias({s,update,hoje,hospital,profissional}:Props){
 const {escalaFonte,controleFonte,atributosFonte}=useFonteDocumentoP6('receituario')
 const identidade=[s.nomeCompleto,s.prontuario,s.dataNascimento].join('|'),docs=(s as any).documentosP6||{},salvo=docs.receituario?.identidade===identidade?docs.receituario:{}
 const [paciente,setPaciente]=useState(salvo.paciente||s.nomeCompleto||''),[data,setData]=useState(salvo.data||hoje),[cnes,setCnes]=useState<string>(salvo.hospitalCnes||''),[texto,setTexto]=useState(salvo.texto||''),[nomeMedico,setNomeMedico]=useState(profissional),[crmNumero,setCrmNumero]=useState(''),[crmUf,setCrmUf]=useState('PA'),[busy,setBusy]=useState(false),[aviso,setAviso]=useState(''),[chave,setChave]=useState(''),[historico,setHistorico]=useState<any[]>([])
 const perfil=profissionalDaSessao()?.perfil,visualizacao=profissionalDaSessao()?.modo==='visualizacao'
 useEffect(()=>{let ativo=true;void chavePacienteReceituario(s.nomeCompleto||'',s.prontuario||'',s.dataNascimento||'').then(v=>{if(ativo)setChave(v)});return()=>{ativo=false}},[identidade,s.nomeCompleto,s.prontuario,s.dataNascimento])
 const [erroHistorico,definirErroHistorico]=useState('')
 const [emitido,definirEmitido]=useState<{id:string;arquivo:Blob|null;versao:string;fonte:number}|null>(null)
 const emCurso=useRef(false)
 const fonte=Math.round(100*escalaFonte)
 const versao=JSON.stringify([identidade,paciente,data,cnes,texto,perfil?.id,nomeMedico,crmNumero,crmUf,fonte])
 const atual=emitido?.versao===versao?emitido:null
 const carregarHistorico=async()=>{if(!chave)return;try{const r=await fetch('/api/receituario?pacienteChave='+chave,{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error);setHistorico(d.receituarios||[]);definirErroHistorico('')}catch{definirErroHistorico('Não foi possível consultar os receituários anteriores.')}}
 const rascunho=(alteracao:Record<string,string>)=>{const campos={identidade,paciente,data,hospitalCnes:cnes,texto,...alteracao};update(old=>({...old,documentosP6:{...((old as any).documentosP6||{}),receituario:campos}} as LeitoState))}
 async function gerar(){
  if(emCurso.current||visualizacao||atual)return
  if(!HOSPITAIS_DOCUMENTOS.some(h=>h.cnes===cnes)){setAviso('Selecione o hospital do cabeçalho.');return}
  emCurso.current=true
  setBusy(true)
  setAviso('')
  try{
   const {partes,resto}=lerDataDocumentoP6(data)
   const dataISO=resto.trim()?data:gravarDataDocumentoP6(partes,'iso')
   if(perfil)conferirReceituario({paciente,data:dataISO,hospitalCnes:cnes,texto,autor:{...perfil,modo:'profissional'}})
   const r=await fetch('/api/receituario',{
    method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/pdf'},
    body:JSON.stringify({paciente,prontuario:s.prontuario,nascimento:s.dataNascimento,data:dataISO,hospitalCnes:cnes,texto,nomeMedico,crmNumero,crmUf,fonte}),
    signal:AbortSignal.timeout?.(45000),
   })
   if(!r.ok)throw Error(await erroResposta(r))
   const pdf=r.headers.get('content-type')?.split(';')[0].trim()==='application/pdf'
   // Uma aba anterior à atualização ainda pode receber a resposta JSON com o ID.
   const id=pdf?r.headers.get('X-Receituario-Id'):(await r.json().catch(()=>null))?.id
   if(!idValido(id))throw Error('Resposta inesperada. Confira o histórico antes de tentar novamente.')
   let arquivo:Blob|null=null
   if(pdf){
    try{
     const recebido=await r.blob()
     if(await recebido.slice(0,5).text()==='%PDF-')arquivo=recebido
    }catch{/* O documento já salvo continua acessível pelo ID. */}
   }
   definirEmitido({id,arquivo,versao,fonte})
   void carregarHistorico()
  }catch(e){
   setAviso(e instanceof Error&&e.name==='Error'?e.message:'Sem confirmação do servidor. Seu texto foi mantido. Confira o histórico antes de tentar novamente.')
  }finally{
   emCurso.current=false
   setBusy(false)
  }
 }
 return <section {...atributosFonte} className="mt-3 rounded-lg border border-blue-400 bg-white">
  {controleFonte}<div className="flex items-center gap-2 px-3 py-3 font-semibold"><FileText className="size-4 text-blue-700"/>RECEITUÁRIO EM DUAS VIAS — A4 HORIZONTAL</div><div className="space-y-3 p-3">
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Hospital do cabeçalho<select className={input} value={cnes} disabled={visualizacao} onChange={e=>{setCnes(e.target.value);rascunho({hospitalCnes:e.target.value})}}><option value="" disabled>Selecione</option>{HOSPITAIS_DOCUMENTOS.map(h=><option key={h.cnes} value={h.cnes}>{h.rotulo}</option>)}</select></label><label className="text-sm font-semibold">Data do receituário<DataDocumentoP6 rotulo="Data" formato="iso" valor={data} somenteLeitura={visualizacao} onChange={v=>{setData(v);rascunho({data:v})}}/></label></div>
 <details open className="p6-documento-modo"><summary>Preencher por campos</summary><label className="block text-sm font-semibold">Paciente<input className={input} value={paciente} readOnly={visualizacao} onChange={e=>{setPaciente(e.target.value);rascunho({paciente:e.target.value})}}/></label>
 <label className="block text-sm font-semibold">Prescrição para casa<textarea className={input+' min-h-64 leading-relaxed'} readOnly={visualizacao} value={texto} onChange={e=>{setTexto(e.target.value);rascunho({texto:e.target.value})}} placeholder="Digite ou cole a prescrição que será impressa nas duas vias."/></label>
 </details><DocumentoLivreImagemP6 escalaFonte={escalaFonte} titulo="Receituário" hospital={HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)?.nome||''} paciente={paciente} data={data} texto={texto} profissional={[nomeMedico,crmNumero&&'CRM '+crmUf+' '+crmNumero].filter(Boolean).join(' — ')} duasVias somenteLeitura={visualizacao} onPaciente={v=>{setPaciente(v);rascunho({paciente:v})}} onData={v=>{setData(v);rascunho({data:v})}} onTexto={v=>{setTexto(v);rascunho({texto:v})}}/>
 {perfil?<p className="rounded-md border border-blue-300 bg-blue-50 p-3 text-sm"><b>{perfil.nomeCompleto}</b><br/>CRM {perfil.crmUf} {perfil.crmNumero}</p>:!visualizacao&&<div className="grid grid-cols-1 gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Nome completo do médico<input className={input} value={nomeMedico} onChange={e=>setNomeMedico(e.target.value)}/></label><label className="text-sm font-semibold">CRM<input className={input} inputMode="numeric" value={crmNumero} onChange={e=>setCrmNumero(e.target.value.replace(/\D/g,''))}/></label><label className="text-sm font-semibold">UF do CRM<select className={input} value={crmUf} onChange={e=>setCrmUf(e.target.value)}>{UFS_BRASIL.map(([uf,nome])=><option key={uf} value={uf}>{uf} — {nome}</option>)}</select></label></div>}
 {!visualizacao&&!atual&&<div ref={alinharAcoesDireitaP6} className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" disabled={busy||!cnes||!paciente.trim()||!texto.trim()} onClick={()=>void gerar()} data-p6-acao="documento">{busy?'Gerando…':'Gerar / imprimir em duas vias'}</button></div>}
 {atual&&<PdfEmitido key={atual.id} id={atual.id} arquivo={atual.arquivo} fonte={atual.fonte}/>}
 {aviso&&!atual&&<p role="alert" className="rounded-md border border-red-400 p-2 text-sm font-semibold text-red-700">{aviso}</p>}
 <details onToggle={e=>{if(e.target===e.currentTarget&&e.currentTarget.open)void carregarHistorico()}}><summary className="flex cursor-pointer items-center gap-2"><Clock className="size-4"/>Histórico de receituários</summary><div className="space-y-2 p-2">{erroHistorico&&<p role="alert">{erroHistorico}</p>}{historico.length?historico.map(r=><a key={r.id} href={caminhoPdf(r.id,fonte)} target="_blank" rel="noopener" className="block rounded border border-blue-300 p-2 text-sm">{r.data.split('-').reverse().join('/')} · {r.autor?.nomeCompleto} · CRM {r.autor?.crmUf} {r.autor?.crmNumero}</a>):!erroHistorico&&<p className="text-sm">Nenhum receituário emitido para este paciente.</p>}</div></details>
 </div></section>
}
