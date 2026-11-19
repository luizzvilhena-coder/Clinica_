'use client'
import { EvolucaoDiariaCard } from '../evolucao-diaria'
import { numeroFisicoLeito, rotuloLeitoP6 } from '@/lib/setores-p6'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Activity,ChevronDown,ClipboardList,PenLine,PersonStanding} from 'lucide-react'
import {ImportarRegistrosP6} from './importar-registros-p6'
import {extrairHdaAdmissoes as extrair} from '@/lib/importar-hda-admissoes'
import {plantaoAtual,formatarDataHoraRegistro} from '@/lib/plantao-atual'
import {todayISO, type LeitoState} from '@/lib/uti'
import {downloadEvolucaoModeloPdf} from '@/lib/pdf-download'
import {downloadEvolucaoEditavelPdf} from '@/lib/pdf-evolucao-editavel'
import {evolutionText} from '../evolucao-plantao'
import {montarEvolucaoP6} from '../documentos-evolucao-p6'
import {PediatriaHistorico} from '../pediatria-historico'
import {PediatriaCrescimento} from '../pediatria-crescimento'

export type AdmissaoP6={id:string;local:string;data:string;texto:string}
export type EvolucaoP6={id?:string;data:string;hda:string;evolucao:string;exameFisico:string;profissional?:string;turno?:string;salvoEm?:string}
export type ExameFisicoP6={id:string;data:string;geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}
type Estado=LeitoState&{hdaP6?:string;hdaDataP6?:string;hdaRascunhoP6?:string;admissoesP6?:AdmissaoP6[];evolucoesEstruturadasP6?:EvolucaoP6[];evolucoesClinicasP6?:{data:string;texto:string}[];examesFisicosP6?:ExameFisicoP6[];leito?:number;evolucaoRascunhoP6?:string;admissaoRascunhoP6?:string;admissaoSetorRascunhoP6?:string;admissaoDataRascunhoP6?:string}
type HdaHistoricoP6={id:string;data:string;texto:string}
type EstadoComHistorico=Estado&{hdaHistoricoP6?:HdaHistoricoP6[]}
type Segmento=keyof Omit<ExameFisicoP6,'id'|'data'>
const SEGMENTOS:{key:Segmento;label:string}[]=[
 {key:'geral',label:'Geral'},
 {key:'neurologico',label:'Neurológico'},
 {key:'cardiovascular',label:'Cardiovascular'},
 {key:'respiratorio',label:'Respiratório'},
 {key:'abdominal',label:'Abdominal'},
 {key:'geniturinario',label:'Geniturinário'},
 {key:'extremidades',label:'Extremidades'},
]
const vazioExame=():Omit<ExameFisicoP6,'id'|'data'>=>({geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''})
const textoExame=(partes:Omit<ExameFisicoP6,'id'|'data'>)=>SEGMENTOS.map(seg=>seg.label.toUpperCase()+': '+partes[seg.key]).join('\n')
const modeloExame=()=>textoExame({...vazioExame(),cardiovascular:'Ausculta cardíaca: ',respiratorio:'Ausculta pulmonar: '})
const fmt=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d
function AutoGrowTextarea({value,onChange,rows=4,className,placeholder,ariaLabel}:{value:string;onChange:(value:string)=>void;rows?:number;className:string;placeholder?:string;ariaLabel?:string}){
 const ref=useRef<HTMLTextAreaElement>(null)
 useLayoutEffect(()=>{const el=ref.current;if(el){el.style.height='auto';el.style.height=el.scrollHeight+'px'}},[value])
 return <textarea ref={ref} aria-label={ariaLabel} className={className+' min-h-24 resize-y overflow-y-hidden'} rows={rows} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>
}
function lerExame(texto:string){
 const out=vazioExame()
 const aliases:Record<Segmento,string>={geral:'GERAL',neurologico:'NEURO(?:LÓGICO)?',cardiovascular:'CARDIOVASCULAR|AC',respiratorio:'RESPIRATÓRIO|AP',abdominal:'ABDOMINAL|ABD',geniturinario:'GENITURINÁRIO|GU',extremidades:'EXTREMIDADES|EXT'}
 const labels=Object.values(aliases).join('|')
 for(const seg of SEGMENTOS){
  const m=texto.match(new RegExp('(?:^|\\n)\\s*(?:'+aliases[seg.key]+')\\s*:\\s*([\\s\\S]*?)(?=\\n\\s*(?:'+labels+')\\s*:|$)','i'))
  if(m)out[seg.key]=m[1].trim()
 }
 return out
}

function textoEvolucaoDoDocumento(texto:string){
 const linhas=texto.replace(/\r\n/g,'\n').split('\n')
 const normal=(linha:string)=>linha.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/:$/,'').toLocaleUpperCase('pt-BR')
 const cabecalhoDocumento=linhas.findIndex(linha=>/^DOCUMENTO DA EVOLUCAO(?:\s*[—-]\s*\d{2}\/\d{2}\/\d{4})?$/.test(normal(linha)))
 if(cabecalhoDocumento>=0){
  const repeticao=linhas.findIndex((linha,i)=>i>cabecalhoDocumento&&/^EVOLUCAO(?:\s*[—-]\s*\d{2}\/\d{2}\/\d{4})?$/.test(normal(linha)))
  if(repeticao>cabecalhoDocumento)return linhas.slice(cabecalhoDocumento+1,repeticao).join('\n').trim()
 }
 const inicio=linhas.findIndex(linha=>/^EVOLUCAO(?: CLINICA| DIARIA)?(?:\s*[—-]\s*\d{2}\/\d{2}\/\d{4})?$/.test(normal(linha)))
 if(inicio>=0){
  const fim=linhas.findIndex((linha,i)=>i>inicio&&/^(?:EXAME FISICO|LABORATORIO|EXAMES DE IMAGEM|PENDENCIAS|CONDUTA)(?:\s*[—-].*)?$/.test(normal(linha)))
  return linhas.slice(inicio+1,fim<0?linhas.length:fim).join('\n').trim()
 }
 if(/^EVOLUÇÃO MÉDICA\s*[-—]/im.test(texto))return ''
 return texto.trim()
}
export function EvolucaoClinicaP6({s,update,confirmarSalvamento,hoje:hojePlantao,hospital='',profissional='',turno='',numero=0,pediatria=false,setor='UTI',premium=false,somenteLeitura=false}:{setor?:string;s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento?:(confere:(dados:LeitoState)=>boolean)=>Promise<boolean>;hoje:string;hospital?:string;profissional?:string;turno?:string;numero?:number;premium?:boolean;somenteLeitura?:boolean;pediatria?:boolean}){
 // A data da evolução é a data civil atual, nunca a data antiga do plantão sincronizada entre dispositivos.
 const hoje=plantaoAtual().data
 const st=s as EstadoComHistorico,estruturadas=st.evolucoesEstruturadasP6||[],legadas=(st.evolucoesClinicasP6||[]).map(item=>({data:item.data,hda:'',evolucao:item.texto,exameFisico:''} as EvolucaoP6)),historico=(estruturadas.length?estruturadas:legadas).slice().sort((a,b)=>new Date(a.salvoEm||a.data).getTime()-new Date(b.salvoEm||b.data).getTime()),admissoes=st.admissoesP6||[],exames=st.examesFisicosP6||[]
 const ultima=historico.at(-1),ultimoExame=exames.at(-1),exameLegado=!ultimoExame&&ultima?.exameFisico?{...lerExame(ultima.exameFisico),data:ultima.data}:null,exameVisivel=ultimoExame||exameLegado
 const [aba,setAba]=useState<'hda'|'evolucao'|'exame'|'pediatrico'|'crescimento'|'diaria'|null>(null)
 const [hda,setHda]=useState(st.hdaRascunhoP6||'')
 const [evolucao,setEvolucao]=useState(st.evolucaoRascunhoP6||'')
 const evolucaoPendente=useRef<string|null>(null)
 const timerEvolucao=useRef<ReturnType<typeof setTimeout>|null>(null)
 const [exameDraft,setExameDraft]=useState(ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||''))
 const [editandoExame,setEditandoExame]=useState(false)
 const [exameTexto,setExameTexto]=useState('')
 const [local,setLocal]=useState(st.admissaoSetorRascunhoP6||''),[data,setData]=useState(st.admissaoDataRascunhoP6??''),[admissao,setAdmissao]=useState(st.admissaoRascunhoP6||'')
 const [aviso,setAviso]=useState(''),[mostrarHistorico,setMostrarHistorico]=useState(false)
 const [admissoesParaRevisar,setAdmissoesParaRevisar]=useState<AdmissaoP6[]>([])
 const [admissaoEditId,setAdmissaoEditId]=useState('')
 const [pdfEditorAberto,setPdfEditorAberto]=useState(false),[pdfDraft,setPdfDraft]=useState('')
 const [salvando,setSalvando]=useState(false),[erroSave,setErroSave]=useState(false),[historicoHdaAberto,setHistoricoHdaAberto]=useState(false),[historicoAdmissaoAberto,setHistoricoAdmissaoAberto]=useState(false),[historicoExameAberto,setHistoricoExameAberto]=useState(false)
 useEffect(()=>{
  const abrirSubtopico=(event:Event)=>{
   const detalhe=(event as CustomEvent<{numero:number;aba:'hda'|'exame'|'evolucao'}>).detail
   if(detalhe?.numero!==numero||!detalhe.aba)return
   setAba(detalhe.aba)
  }
  window.addEventListener('uti:abrir-prontuario-subtopico',abrirSubtopico)
  return()=>window.removeEventListener('uti:abrir-prontuario-subtopico',abrirSubtopico)
 },[numero])
 // O leito pode chegar do banco após a montagem inicial do componente.
 useEffect(()=>{setHda(st.hdaRascunhoP6||'')},[st.hdaRascunhoP6])
 useEffect(()=>{if(evolucaoPendente.current===null)setEvolucao(st.evolucaoRascunhoP6||'')},[st.evolucaoRascunhoP6])
 useEffect(()=>()=>{if(timerEvolucao.current!==null)clearTimeout(timerEvolucao.current)},[])
 useEffect(()=>{setAdmissao(st.admissaoRascunhoP6||'')},[st.admissaoRascunhoP6])
 useEffect(()=>{setLocal(st.admissaoSetorRascunhoP6||'')},[st.admissaoSetorRascunhoP6])
 useEffect(()=>{setData(st.admissaoDataRascunhoP6??'')},[st.admissaoDataRascunhoP6,hoje])
 // Guardar rascunhos imediatamente no estado do leito: a sincronização
 // automática pode enviá-los ao Supabase sem clicar no botão específico.
 const editarHda=(value:string)=>{
  setHda(value)
  update(prev=>({...prev,hdaRascunhoP6:value} as LeitoState))
 }
 const sincronizarRascunhoEvolucao=()=>{
  if(timerEvolucao.current!==null)clearTimeout(timerEvolucao.current)
  timerEvolucao.current=null
  const texto=evolucaoPendente.current
  evolucaoPendente.current=null
  if(texto!==null)update(prev=>({...prev,evolucaoRascunhoP6:texto} as LeitoState))
 }
 const editarEvolucao=(value:string)=>{
  setEvolucao(value)
  evolucaoPendente.current=value
  if(timerEvolucao.current!==null)clearTimeout(timerEvolucao.current)
  timerEvolucao.current=setTimeout(sincronizarRascunhoEvolucao,400)
 }
 useEffect(()=>{
  const aoOcultar=()=>{if(document.visibilityState==='hidden')sincronizarRascunhoEvolucao()}
  document.addEventListener('visibilitychange',aoOcultar)
  return()=>document.removeEventListener('visibilitychange',aoOcultar)
 },[update])
 const editarSetorAdmissao=(value:string)=>{
  setLocal(value)
  update(prev=>({...prev,admissaoSetorRascunhoP6:value} as LeitoState))
 }
 const editarDataAdmissao=(value:string)=>{
  setData(value)
  update(prev=>({...prev,admissaoDataRascunhoP6:value} as LeitoState))
 }
 const editarAdmissao=(value:string)=>{
  setAdmissao(value)
  update(prev=>({...prev,admissaoRascunhoP6:value} as LeitoState))
 }
 const confirmar=async(confere:(dados:LeitoState)=>boolean,mensagem:string)=>{
  setSalvando(true);setErroSave(false);setAviso('SALVANDO NO BANCO...')
  const salvo=await confirmarSalvamento?.(confere)===true
  setSalvando(false);setErroSave(!salvo)
  setAviso(salvo?mensagem:'NÃO FOI CONFIRMADO NO BANCO. O TEXTO CONTINUA NESTA ABA; TENTE SALVAR NOVAMENTE.')
  return salvo
 }
 const excluirRegistro=async(tipo:'hda'|'admissao'|'evolucao'|'evolucao-legado'|'exame',chave:string,dataRegistro:string,textoRegistro='')=>{
  if(salvando)return
  const rotulos={hda:'HDA',admissao:'ADMISSÃO',evolucao:'EVOLUÇÃO CLÍNICA','evolucao-legado':'EVOLUÇÃO CLÍNICA (LEGADO)',exame:'EXAME FÍSICO'}
  const paciente=s.nomeCompleto?.trim()||'PACIENTE NÃO IDENTIFICADO'
  if(!window.confirm('EXCLUIR SOMENTE ESTE REGISTRO?\\n\\nPACIENTE: '+paciente+'\\nLEITO: '+rotuloLeitoP6(setor,numero)+'\\nTIPO: '+rotulos[tipo]+'\\nDATA: '+fmt(dataRegistro)+'\\n\\nO registro sairá do histórico clínico atual deste paciente. Outras entradas e os arquivos históricos de segurança serão preservados. Confirma?'))return
  update(prev=>{
   const atual=prev as EstadoComHistorico
   if(tipo==='hda'){
    const registros=atual.hdaHistoricoP6||[]
    const restantes=registros.filter(item=>item.id!==chave)
    if(restantes.length===registros.length)return prev
    const ultimo=restantes.at(-1)
    const ativoEhExcluido=atual.hdaP6===textoRegistro
    return {...prev,hdaHistoricoP6:restantes,...(ativoEhExcluido?{hdaP6:ultimo?.texto||'',hdaDataP6:ultimo?.data||''}:{})} as LeitoState
   }
   if(tipo==='admissao')return {...prev,admissoesP6:(atual.admissoesP6||[]).filter(item=>item.id!==chave)} as LeitoState
   if(tipo==='exame')return {...prev,examesFisicosP6:(atual.examesFisicosP6||[]).filter(item=>item.id!==chave)} as LeitoState
   if(tipo==='evolucao')return {...prev,evolucoesEstruturadasP6:(atual.evolucoesEstruturadasP6||[]).filter(item=>(item.id||item.salvoEm||item.data)!==chave)} as LeitoState
   return {...prev,evolucoesClinicasP6:(atual.evolucoesClinicasP6||[]).filter((_,i)=>String(i)!==chave)} as LeitoState
  })
  await confirmar(dados=>{
   const atual=dados as EstadoComHistorico
   if(tipo==='hda')return !(atual.hdaHistoricoP6||[]).some(item=>item.id===chave)
   if(tipo==='admissao')return !(atual.admissoesP6||[]).some(item=>item.id===chave)
   if(tipo==='exame')return !(atual.examesFisicosP6||[]).some(item=>item.id===chave)
   if(tipo==='evolucao')return !(atual.evolucoesEstruturadasP6||[]).some(item=>(item.id||item.salvoEm||item.data)===chave)
   return !(atual.evolucoesClinicasP6||[]).some((item,i)=>String(i)===chave&&item.texto===textoRegistro)
  },rotulos[tipo]+' RETIRADO(A) DO HISTÓRICO ATUAL E CONFIRMADO(A) NO BANCO')
 }
 const salvarHda=async()=>{
  const original=hda.trim()
  if(!original){setAviso('PREENCHA A HDA ANTES DE SALVAR');return}
  const separado=extrair('HDA:\n'+original)
  const texto=(separado?separado.hda:original).replace(/^HDA\s*:?\s*/i,'').trim()
  const novas=(separado?.admissoes||[]).filter(item=>item.texto.trim()).map(item=>({id:crypto.randomUUID(),local:item.local,data:item.data||'',texto:item.texto.trim()}))
  if(novas.length){setHda(texto);setAdmissoesParaRevisar(novas);setAviso('ENCONTREI '+novas.length+' ADMISSÕES. CONFIRA OS BLOCOS ABAIXO E SALVE A IMPORTAÇÃO REVISADA.');return}
  const id=crypto.randomUUID()
  update(prev=>{
   const atual=prev as EstadoComHistorico
   const existentes=atual.admissoesP6||[]
   const incluir=novas.filter(item=>!existentes.some(x=>x.local===item.local&&x.data===item.data&&x.texto===item.texto))
   return {...prev,hdaP6:texto,hdaDataP6:hoje,hdaRascunhoP6:'',hdaHistoricoP6:[...(atual.hdaHistoricoP6||[]),{id,data:hoje,texto}],admissoesP6:[...existentes,...incluir]} as LeitoState
  })
  if(await confirmar(dados=>{const x=dados as EstadoComHistorico;return x.hdaP6===texto&&Boolean(x.hdaHistoricoP6?.some(item=>item.id===id))&&novas.every(item=>x.admissoesP6?.some(a=>a.local===item.local&&a.data===item.data&&a.texto===item.texto))},novas.length?'HDA E '+novas.length+' ADMISSÃO(ÕES) SALVAS NO BANCO':'HDA SALVA NO BANCO'))setHda('')
 }
 const periodoRegistro=(registro?:EvolucaoP6)=>{
  if(registro?.turno)return registro.turno
  return registro?.salvoEm?plantaoAtual(new Date(registro.salvoEm)).turno:'período não registrado'
 }
 const textoOrigem=(registro?:EvolucaoP6)=>{
  if(!registro)return 'Não há evolução anterior salva para identificar.'
  const data=registro.salvoEm?formatarDataHoraRegistro(registro.salvoEm):fmt(registro.data)
  const autor=registro.profissional||'profissional não registrado'
  return 'Última evolução salva em '+data+' · por '+autor+' · período '+periodoRegistro(registro)+'.'
 }
 const avisarOrigem=(registro?:EvolucaoP6)=>{
  const origem=textoOrigem(registro)
  window.alert(origem)
  return origem
 }
 const salvarEvolucao=async()=>{
  const texto=evolucao.trim()
  if(!texto){setAviso('PREENCHA A EVOLUÇÃO ANTES DE SALVAR');return}
  if(timerEvolucao.current!==null)clearTimeout(timerEvolucao.current)
  timerEvolucao.current=null
  evolucaoPendente.current=null
  const textoSalvo=texto.toLocaleUpperCase('pt-BR'),id=crypto.randomUUID(),salvoEm=new Date().toISOString(),turnoSalvo=plantaoAtual().turno
  update(prev=>{
   const atuais=(prev as Estado).evolucoesEstruturadasP6||[]
   return {...prev,evolucaoRascunhoP6:'',evolucoesEstruturadasP6:[...atuais,{id,data:hoje,hda:(prev as Estado).hdaP6||'',evolucao:textoSalvo,exameFisico:'',profissional:profissional||'Profissional não informado',turno:turnoSalvo,salvoEm}]} as LeitoState
  })
  setEvolucao('')
  await confirmar(dados=>Boolean((dados as Estado).evolucoesEstruturadasP6?.some(item=>item.id===id&&item.evolucao===textoSalvo)),'EVOLUÇÃO DE '+fmt(hoje)+' SALVA NO BANCO')
 }
 const adicionarAdmissao=async()=>{
  if(salvando)return
  if(!local.trim()||!admissao.trim()){setAviso('INFORME SETOR E TEXTO DA ADMISSÃO; A DATA PODE FICAR EM BRANCO.');return}
  const item={id:admissaoEditId||crypto.randomUUID(),local:local.trim(),data,texto:admissao.trim()}
  update(prev=>{const antigas=(prev as Estado).admissoesP6||[];return {...prev,admissoesP6:antigas.some(a=>a.id===item.id)?antigas.map(a=>a.id===item.id?item:a):antigas.some(a=>a.local===item.local&&a.data===item.data&&a.texto===item.texto)?antigas:[...antigas,item]} as LeitoState})
  if(await confirmar(dados=>Boolean((dados as Estado).admissoesP6?.some(x=>x.local===item.local&&x.data===item.data&&x.texto===item.texto)),'ADMISSÃO SALVA NO BANCO')){setAdmissaoEditId('');editarAdmissao('');editarSetorAdmissao('');editarDataAdmissao('')}
 }
 const salvarImportadas=async()=>{
  if(salvando)return
  const itens=admissoesParaRevisar.map(a=>({...a,local:a.local.trim(),texto:a.texto.trim()}))
  if(itens.some(a=>!a.local||!a.texto)){setErroSave(true);setAviso('CONFIRA O SETOR E O TEXTO DE CADA ADMISSÃO. DATAS AUSENTES PODEM FICAR EM BRANCO.');return}
  const texto=hda.trim(),id=crypto.randomUUID()
  update(prev=>{
   const atual=prev as EstadoComHistorico,existentes=atual.admissoesP6||[],novas=itens.filter(a=>!existentes.some(b=>b.id===a.id||b.local===a.local&&b.data===a.data&&b.texto===a.texto)),revisadas=existentes.map(b=>itens.find(a=>a.id===b.id)||b)
   const hist=atual.hdaHistoricoP6||[]
   return {...prev,admissoesP6:[...revisadas,...novas],...(texto?{hdaP6:texto,hdaDataP6:hoje,hdaRascunhoP6:'',hdaHistoricoP6:hist.at(-1)?.texto===texto?hist:[...hist,{id,data:hoje,texto}]}:{})} as LeitoState
  })
  if(await confirmar(dados=>{const atual=dados as Estado;return (!texto||atual.hdaP6===texto)&&itens.every(a=>atual.admissoesP6?.some(b=>b.local===a.local&&b.data===a.data&&b.texto===a.texto))},'HDA E ADMISSÕES REVISADAS SALVAS NO BANCO')){setAdmissoesParaRevisar([]);setHda('');setHistoricoAdmissaoAberto(true)}
 }

 const editarExame=()=>{const partes=ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||'');setExameDraft(partes);setExameTexto(SEGMENTOS.some(seg=>partes[seg.key]?.trim())?textoExame(partes):modeloExame());setEditandoExame(true)}
 const salvarExame=async()=>{const exameDraft=lerExame(exameTexto);if(!SEGMENTOS.some(seg=>exameDraft[seg.key].trim()&&!/^Ausculta (?:cardíaca|pulmonar):?$/i.test(exameDraft[seg.key].trim()))){setAviso('PREENCHA AO MENOS UM SEGMENTO DO EXAME FÍSICO');return}const registro={id:crypto.randomUUID(),data:hoje,...exameDraft};update(prev=>{const lista=(prev as Estado).examesFisicosP6||[];return {...prev,examesFisicosP6:[...lista,registro]} as LeitoState});if(await confirmar(dados=>Boolean((dados as Estado).examesFisicosP6?.some(item=>item.id===registro.id)),'EXAME FÍSICO DE '+fmt(hoje)+' SALVO NO BANCO'))setEditandoExame(false)}
 const documentoCompleto=(incluirEvolucao=true)=>{
  const textoDia=incluirEvolucao?(textoEvolucaoDoDocumento(evolucao)||historico.slice().reverse().find(item=>item.data===hoje)?.evolucao||''):''
  return montarEvolucaoP6(st,hoje,'UTI',textoDia).map(sec=>[sec.heading?`# ${sec.heading}`:'',...sec.lines].filter(Boolean).join('\n')).join('\n\n')
 }
 const abrirEvolucao=()=>{
  if(aba==='evolucao'){setAba(null);return}
  const salvaHoje=historico.slice().reverse().find(item=>item.data===hoje)?.evolucao||''
  if(!evolucao.trim() && salvaHoje)editarEvolucao(salvaHoje)
  setAba('evolucao')
 }
 const copiar=async()=>{const origem=avisarOrigem(ultima),completo=documentoCompleto(false);editarEvolucao(completo);try{await navigator.clipboard.writeText(completo);setAviso('DOCUMENTO COMPLETO GERADO; CORPO DA SEÇÃO # EVOLUÇÃO EM BRANCO. '+origem)}catch{setAviso('DOCUMENTO COMPLETO GERADO PARA REVISÃO; CORPO DE # EVOLUÇÃO EM BRANCO. '+origem)}}
 const abrirEditorPdf=()=>{
  // O PDF individual deve carregar o documento completo, incluindo
  // laboratórios já salvos no histórico, mesmo que o campo bruto esteja vazio.
  const texto=documentoCompleto(true)
  setPdfDraft(texto)
  setPdfEditorAberto(true)
 }
 const gerarPdfEditavel=async()=>{
  if(!pdfDraft.trim()){setAviso('PREENCHA O TEXTO DA EVOLUÇÃO');return}
  try{
   await downloadEvolucaoEditavelPdf('evolucao-editavel-leito-'+rotuloLeitoP6(setor,numero)+'-'+hoje+'.pdf',{nome:s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',leito:numeroFisicoLeito(setor,numero),data:hoje,hospital,profissional,prontuario:s.prontuario||'',texto:pdfDraft})
   setAviso('PDF COM CAMPOS EDITÁVEIS GERADO. AS ALTERAÇÕES NO PDF NÃO MODIFICAM O PRONTUÁRIO.')
  }catch(error){console.error('PDF editável',error);setAviso('FALHA AO GERAR PDF EDITÁVEL')}
 }
 const gerarPdfEvolucao=()=>{
  if(!pdfDraft.trim()){setAviso('O PDF PRECISA TER O TEXTO DA EVOLUÇÃO');return}
  try{
   downloadEvolucaoModeloPdf('evolucao-clinica-'+(s.nomeCompleto||'paciente').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-'),{nomeCompleto:s.nomeCompleto,idade:s.idade,prontuario:s.prontuario,sexo:s.sexo,admissaoHospital:s.admissaoHospital,hospital:hospital.trim(),profissional},numero,hoje,'UTI · PLANTÃO '+(turno||'NÃO INFORMADO').toLocaleUpperCase('pt-BR'),[{heading:'',lines:pdfDraft.replace(/\r\n/g,'\n').split('\n')}])
   setPdfEditorAberto(false)
   setAviso('PDF DA EVOLUÇÃO GERADO')
  }catch(error){console.error('Falha ao gerar PDF da evolução',error);setAviso('NÃO FOI POSSÍVEL GERAR O PDF DA EVOLUÇÃO')}
 }
 const area='mt-1 block w-full rounded-md border bg-background p-2 text-sm'
 const botaoSalvar='rounded-md border-2 border-[#056579] bg-[#056579] px-4 py-2 font-extrabold text-white shadow-md disabled:cursor-wait disabled:opacity-60'
 const botaoSecao='flex min-h-12 w-full min-w-0 items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm font-extrabold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background'
 const secoes=[
  {id:'pediatrico',titulo:'ANTECEDENTES PEDIÁTRICOS',Icone:ClipboardList,normal:'border-border bg-muted/40 text-foreground hover:bg-muted',ativa:'border-primary bg-primary text-primary-foreground',mostrar:pediatria},
  {id:'hda',titulo:'HDA E ADMISSÕES',Icone:ClipboardList,normal:'border-sky-300 bg-sky-100 text-sky-950 hover:bg-sky-200 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100 dark:hover:bg-sky-900',ativa:'border-sky-800 bg-sky-800 text-white',mostrar:true},
  {id:'exame',titulo:'EXAME FÍSICO',Icone:PersonStanding,normal:'border-blue-300 bg-blue-100 text-blue-950 hover:bg-blue-200 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100 dark:hover:bg-blue-900',ativa:'border-blue-800 bg-blue-800 text-white',mostrar:true},
  {id:'crescimento',titulo:'CURVAS DE CRESCIMENTO',Icone:Activity,normal:'border-border bg-muted/40 text-foreground hover:bg-muted',ativa:'border-primary bg-primary text-primary-foreground',mostrar:pediatria},
  {id:'diaria',titulo:'EVOLUÇÃO DIÁRIA',Icone:PenLine,normal:'border-indigo-300 bg-indigo-100 text-indigo-950 hover:bg-indigo-200 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100',ativa:'border-indigo-800 bg-indigo-800 text-white',mostrar:true},
  {id:'evolucao',titulo:'EVOLUÇÃO COMPLETA',Icone:PenLine,normal:'border-indigo-300 bg-indigo-100 text-indigo-950 hover:bg-indigo-200 dark:border-indigo-800 dark:bg-indigo-950 dark:text-indigo-100 dark:hover:bg-indigo-900',ativa:'border-indigo-800 bg-indigo-800 text-white',mostrar:true},
 ] as const
 return <div className="space-y-3 px-2 pb-2 text-sm">
  <div className="grid w-full grid-cols-1 gap-2" role="group" aria-label="Seções do prontuário">
   {secoes.filter(secao=>secao.mostrar).map(({id,titulo,Icone,normal,ativa})=>{
    const aberta=aba===id
    return <button key={id} type="button" aria-pressed={aberta} className={'p6-subtopico-prontuario '+botaoSecao+' '+(aberta?ativa:normal)}
      onClick={id==='evolucao'?abrirEvolucao:()=>setAba(aberta?null:id)}>
     <Icone size={20} aria-hidden="true" className="shrink-0" />
     <span className="min-w-0 flex-1 break-words">{titulo}</span>
     <ChevronDown size={16} aria-hidden="true" className={'shrink-0 transition-transform motion-reduce:transition-none'+(aberta?' rotate-180':'')} />
    </button>
   })}
  </div>
  {aba==='pediatrico'&&pediatria&&<PediatriaHistorico s={s} update={update}/>}
  {aba==='crescimento'&&pediatria&&<PediatriaCrescimento s={s} update={update}/>}
  {aba==='hda'&&<div className="space-y-3 rounded-md border p-3">
   {st.hdaP6&&<div className="space-y-2 rounded-md border bg-muted/20 p-2">
    <p className="font-semibold">HDA registrada</p>
    <p className="whitespace-pre-wrap break-words">{st.hdaP6}</p>
    <button type="button" className="rounded border px-2 py-1" onClick={()=>editarHda(st.hdaP6||'')}>Carregar para edição</button>
   </div>}
   <label className="block font-semibold">HDA<AutoGrowTextarea className={area} value={hda} onChange={editarHda} placeholder="História da doença atual"/></label>
   <div className="flex flex-wrap gap-2"><button type="button" className={botaoSalvar} disabled={salvando} onClick={()=>void salvarHda()}>{salvando?'SALVANDO...':'💾 SALVAR HDA'}</button><button type="button" className="rounded-md border px-3 py-2 font-semibold" onClick={()=>setHistoricoHdaAberto(v=>!v)}>CONSULTAR HISTÓRICO DA HDA ({(st.hdaHistoricoP6||[]).length})</button></div>
   {historicoHdaAberto&&<div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-2">{(st.hdaHistoricoP6||[]).length?(st.hdaHistoricoP6||[]).slice().reverse().map(item=><article key={item.id} className="rounded border p-2"><strong>{fmt(item.data)}</strong><p className="whitespace-pre-wrap">{item.texto}</p><div className="mt-1 flex flex-wrap gap-2"><button type="button" className="rounded border px-2 py-1" onClick={()=>editarHda(item.texto)}>CARREGAR PARA EDIÇÃO</button><button type="button" disabled={salvando} className="rounded border border-red-500/60 px-2 py-1 font-semibold text-red-700 disabled:opacity-50 dark:text-red-300" onClick={()=>void excluirRegistro('hda',item.id,item.data,item.texto)}>EXCLUIR ESTE REGISTRO</button></div></article>):st.hdaP6?<p className="whitespace-pre-wrap">{st.hdaP6}</p>:<p>Nenhuma HDA salva no banco.</p>}</div>}
  </div>}
  {aba==='hda'&&<div className="space-y-2 rounded-md border p-3"><button type="button" className="rounded-md border px-3 py-2 font-semibold" onClick={()=>setHistoricoAdmissaoAberto(v=>!v)}>CONSULTAR HISTÓRICO DAS ADMISSÕES ({admissoes.length})</button>{historicoAdmissaoAberto&&<div className="max-h-64 space-y-2 overflow-y-auto">{admissoes.length?admissoes.slice().reverse().map(a=><article key={a.id} className="rounded border p-2"><strong>{a.local.toLocaleUpperCase('pt-BR')}{a.data?' — '+fmt(a.data):' — sem data informada'}</strong><button type="button" className="ml-2 rounded border px-2 py-1" onClick={()=>{setAdmissaoEditId(a.id);editarSetorAdmissao(a.local);editarDataAdmissao(a.data);editarAdmissao(a.texto)}}>EDITAR</button><p className="whitespace-pre-wrap">{a.texto}</p><button type="button" disabled={salvando} className="mt-1 rounded border border-red-500/60 px-2 py-1 font-semibold text-red-700 disabled:opacity-50 dark:text-red-300" onClick={()=>void excluirRegistro('admissao',a.id,a.data,a.texto)}>EXCLUIR ESTA ADMISSÃO</button></article>):<p>Nenhuma admissão salva no banco.</p>}</div>}<div className="grid grid-cols-2 gap-2"><label>SETOR<input type="text" className={area} value={local} onChange={e=>editarSetorAdmissao(e.target.value)} placeholder="UTI ADULTO"/></label><label>DATA<input type="date" className={area} value={data} onChange={e=>editarDataAdmissao(e.target.value)}/></label></div><label className="block">TEXTO DA ADMISSÃO<AutoGrowTextarea className={area} value={admissao} onChange={editarAdmissao} placeholder="Registro da admissão no setor"/></label><button type="button" className={botaoSalvar} disabled={salvando} onClick={()=>void adicionarAdmissao()}>{salvando?'SALVANDO...':admissaoEditId?'💾 SALVAR ALTERAÇÕES DA ADMISSÃO':'💾 SALVAR ADMISSÃO'}</button>{admissaoEditId&&<button type="button" className="ml-2 rounded border px-3 py-2" onClick={()=>{setAdmissaoEditId('');editarAdmissao('');editarSetorAdmissao('');editarDataAdmissao('')}}>CANCELAR EDIÇÃO</button>}</div>}
  {aba==='hda'&&<ImportarRegistrosP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} hoje={hoje}/>}
  {aba==='hda'&&admissoesParaRevisar.length>0&&<section className="space-y-3 rounded-lg border border-sky-500/40 p-3" aria-label="Revisão de múltiplas admissões">
   <strong>{admissoesParaRevisar.length} ADMISSÕES PARA REVISAR</strong>
   <p className="text-xs text-muted-foreground">Cada bloco será um registro separado. Confira setor, data e texto. A data pode ficar em branco.</p>
   {admissoesParaRevisar.map((a,i)=><article key={a.id} className="space-y-2 rounded-lg border bg-muted/20 p-3">
    <strong>Admissão {i+1} — {a.local||'Setor a confirmar'}</strong>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><label>Setor<input aria-label={'Setor da admissão '+(i+1)} className={area} value={a.local} onChange={e=>setAdmissoesParaRevisar(v=>v.map(b=>b.id===a.id?{...b,local:e.target.value}:b))}/></label><label>Data<input aria-label={'Data da admissão '+(i+1)} type="date" className={area} value={a.data} onChange={e=>setAdmissoesParaRevisar(v=>v.map(b=>b.id===a.id?{...b,data:e.target.value}:b))}/></label></div>
    <label className="block">Texto<AutoGrowTextarea ariaLabel={'Texto da admissão '+(i+1)} className={area} rows={5} value={a.texto} onChange={texto=>setAdmissoesParaRevisar(v=>v.map(b=>b.id===a.id?{...b,texto}:b))}/></label>
    <button type="button" disabled={salvando} className="rounded border px-2 py-1 text-xs" onClick={()=>setAdmissoesParaRevisar(v=>v.filter(b=>b.id!==a.id))}>Retirar da importação</button>
   </article>)}
   <button type="button" disabled={salvando} className={botaoSalvar} onClick={()=>void salvarImportadas()}>{salvando?'SALVANDO...':'SALVAR HDA E ADMISSÕES REVISADAS'}</button>
  </section>}
  {aba==='diaria'&&<EvolucaoDiariaCard hospital={hospital} profissional={profissional} premium={premium} somenteLeitura={somenteLeitura} numero={numero} setor={setor} dados={s} hoje={hoje}/>}
  {aba==='evolucao'&&<div className="flex min-h-[78vh] flex-col space-y-2 rounded-md border p-3"><label className="flex min-h-0 flex-1 flex-col font-semibold">DOCUMENTO DA EVOLUÇÃO — {fmt(hoje)}<textarea className={area+' min-h-[62vh] flex-1 resize-y leading-relaxed'} rows={24} value={evolucao} onChange={e=>editarEvolucao(e.target.value)} onBlur={sincronizarRascunhoEvolucao} placeholder={'EVOLUÇÃO — '+fmt(hoje)}/></label><p className="text-xs text-muted-foreground">O campo inicia com a evolução salva ou em branco. Ao copiar a evolução completa, os tópicos do leito são organizados no documento; HDA e admissões entram quando estiverem salvas.</p><p className="w-full text-sm text-muted-foreground">{textoOrigem(ultima)}</p><div className="flex flex-wrap gap-2"><button type="button" className="rounded-md border border-emerald-600 px-3 py-2" onClick={copiar}>Copiar evolução completa</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>{const anterior=ultima?.evolucao||'';const origem=avisarOrigem(ultima);editarEvolucao(anterior);setAviso((anterior?'Última evolução carregada para edição. ':'Não há evolução salva; campo mantido em branco. ')+origem)}}>Replicar a última</button><button type="button" className={botaoSalvar} disabled={salvando} onClick={()=>void salvarEvolucao()}>{salvando?"SALVANDO...":"💾 SALVAR EVOLUÇÃO ATUAL"}</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrarHistorico(!mostrarHistorico)}>HISTÓRICO ({historico.length+(st.evolucoesClinicasP6||[]).length})</button><button type="button" className="rounded-md border border-primary px-3 py-2 font-semibold" onClick={abrirEditorPdf}>GERAR PDF EDITÁVEL</button></div>{mostrarHistorico&&<div className="max-h-64 space-y-2 overflow-y-auto">{historico.map((x,i)=><details key={i} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{fmt(x.data)} · {x.profissional||'Profissional não registrado'} · {periodoRegistro(x)}<span className="block text-xs font-normal text-muted-foreground">{formatarDataHoraRegistro(x.salvoEm)}</span></summary><div className="mt-2 flex flex-wrap items-start gap-2"><p className="w-full whitespace-pre-wrap">{x.evolucao}</p><button type="button" className="shrink-0 rounded-md border px-3 py-2" onClick={()=>{avisarOrigem(x);editarEvolucao(x.evolucao);setAviso('EVOLUÇÃO DE '+fmt(x.data)+' CARREGADA PARA EDIÇÃO')}}>REPLICAR</button><button type="button" disabled={salvando} className="shrink-0 rounded-md border border-red-500/60 px-2 py-1 font-semibold text-red-700 disabled:opacity-50 dark:text-red-300" onClick={()=>void excluirRegistro('evolucao',x.id||x.salvoEm||x.data,x.data,x.evolucao)}>EXCLUIR ESTE REGISTRO</button></div></details>)}{(st.evolucoesClinicasP6||[]).map((x,i)=><details key={'legado'+i} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{fmt(x.data)} · Profissional não registrado</summary><div className="mt-2 flex flex-wrap items-start gap-2"><p className="w-full whitespace-pre-wrap">{x.texto}</p><button type="button" className="shrink-0 rounded-md border px-3 py-2" onClick={()=>{editarEvolucao(x.texto);setAviso('EVOLUÇÃO DE '+fmt(x.data)+' CARREGADA PARA EDIÇÃO')}}>REPLICAR</button><button type="button" disabled={salvando} className="shrink-0 rounded-md border border-red-500/60 px-2 py-1 font-semibold text-red-700 disabled:opacity-50 dark:text-red-300" onClick={()=>void excluirRegistro('evolucao-legado',String(i),x.data,x.texto)}>EXCLUIR ESTE REGISTRO</button></div></details>)}</div>}</div>}{pdfEditorAberto&&<div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-labelledby="p6-evolucao-pdf-titulo"><div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-background shadow-2xl"><header className="shrink-0 bg-teal-800 px-5 py-4 text-white"><div className="flex items-center justify-between gap-3"><div><h3 id="p6-evolucao-pdf-titulo" className="text-lg font-bold">{(hospital||'HOSPITAL').toLocaleUpperCase('pt-BR')} — EVOLUÇÃO CLÍNICA</h3><p className="mt-1 text-sm">{(s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR')} · {s.idade?String(s.idade)+' ANOS · ':''}{s.prontuario?'PRONTUÁRIO '+s.prontuario+' · ':''}LEITO {rotuloLeitoP6(setor,numero)} · {fmt(hoje)}</p></div><button type="button" aria-label="Fechar revisão do PDF" className="rounded border border-white/50 px-3 py-1 text-xl" onClick={()=>setPdfEditorAberto(false)}>×</button></div></header><div className="min-h-0 flex-1 overflow-y-auto p-4"><p className="mb-2 text-xs text-muted-foreground">Cabeçalho fixo. Abaixo, apenas o texto salvo na evolução, revisável antes de gerar o PDF.</p><textarea aria-label="Conteúdo editável da evolução em PDF" rows={20} value={pdfDraft} onChange={e=>setPdfDraft(e.target.value)} className="min-h-[55vh] w-full resize-y rounded-md border bg-background p-4 text-sm leading-relaxed"/><div className="mt-3 border-t pt-3 text-sm"><strong>{profissional||'MÉDICO RESPONSÁVEL'}</strong><div className="mt-5 h-10 border-b border-dashed"/><span className="text-xs text-muted-foreground">ÁREA PARA CARIMBO E ASSINATURA</span></div></div><footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t bg-muted/40 p-3"><button type="button" className="rounded-md border px-4 py-2" onClick={()=>setPdfEditorAberto(false)}>Cancelar</button><button type="button" className="rounded-md border border-primary px-4 py-2 font-semibold" onClick={()=>void gerarPdfEditavel()}>BAIXAR PDF COM CAMPOS EDITÁVEIS</button><button type="button" className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground" onClick={gerarPdfEvolucao}>GERAR PDF NORMAL</button></footer></div></div>}
  {aba==='exame'&&<div className="space-y-3 rounded-md border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong>EXAME FÍSICO {exameVisivel?'— '+fmt(exameVisivel.data):'— AINDA NÃO REGISTRADO'}</strong>{!editandoExame&&<button type="button" className="rounded-md border px-3 py-2" onClick={editarExame}>{exameVisivel?'EDITAR EXAME':'PREENCHER EXAME'}</button>}</div><button type="button" className="rounded-md border px-3 py-2 font-semibold" onClick={()=>setHistoricoExameAberto(v=>!v)}>CONSULTAR HISTÓRICO DO EXAME ({exames.length})</button>{historicoExameAberto&&<div className="max-h-64 space-y-2 overflow-y-auto rounded border p-2">{exames.length?exames.slice().reverse().map(item=><article key={item.id} className="rounded border p-2"><strong>{fmt(item.data)}</strong>{SEGMENTOS.filter(seg=>item[seg.key]?.trim()).map(seg=><p key={seg.key} className="whitespace-pre-wrap"><b>{seg.label}: </b>{item[seg.key]}</p>)}<button type="button" disabled={salvando} className="mt-1 rounded border border-red-500/60 px-2 py-1 font-semibold text-red-700 disabled:opacity-50 dark:text-red-300" onClick={()=>void excluirRegistro('exame',item.id,item.data)}>EXCLUIR ESTE EXAME</button></article>):<p>Nenhum exame salvo no banco.</p>}</div>}{editandoExame?<div className="space-y-2"><label className="block font-semibold">Exame físico<textarea aria-label="Exame físico em texto único" className={area+' min-h-64 leading-relaxed'} rows={12} value={exameTexto} onChange={e=>setExameTexto(e.target.value)}/></label><div className="flex flex-wrap gap-2"><button type="button" className={botaoSalvar} disabled={salvando} onClick={()=>void salvarExame()}>{salvando?"SALVANDO...":"💾 SALVAR EXAME DE HOJE — "+fmt(hoje)}</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setEditandoExame(false)}>CANCELAR</button></div></div>:exameVisivel?<div className="space-y-2">{SEGMENTOS.filter(seg=>exameVisivel[seg.key]?.trim()).map(seg=><p key={seg.key} className="whitespace-pre-wrap"><strong>{seg.label}:</strong> {exameVisivel[seg.key]}</p>)}</div>:<p className="text-muted-foreground">Nenhum exame físico salvo. Ele permanece assim até você preencher e salvar.</p>}</div>}
  {aviso&&<p role={erroSave?"alert":"status"} className={"rounded-md border p-2 text-sm font-bold "+(erroSave?"border-red-600 bg-red-50 text-red-800":"border-emerald-600/40 bg-emerald-50 text-emerald-900")}>{aviso}</p>}
 </div>
}

