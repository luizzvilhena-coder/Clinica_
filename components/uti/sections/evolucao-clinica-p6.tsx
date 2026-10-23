'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {downloadTextPdf} from '@/lib/pdf-download'
import {montarEvolucaoP6} from '../documentos-evolucao-p6'

export type AdmissaoP6={id:string;local:string;data:string;texto:string}
export type EvolucaoP6={data:string;hda:string;evolucao:string;exameFisico:string}
export type ExameFisicoP6={id:string;data:string;geral:string;neurologico:string;cardiovascular:string;respiratorio:string;abdominal:string;geniturinario:string;extremidades:string}
type Estado=LeitoState&{hdaP6?:string;hdaDataP6?:string;admissoesP6?:AdmissaoP6[];evolucoesEstruturadasP6?:EvolucaoP6[];evolucoesClinicasP6?:{data:string;texto:string}[];examesFisicosP6?:ExameFisicoP6[];leito?:number}
type Segmento=keyof Omit<ExameFisicoP6,'id'|'data'>
const SEGMENTOS:{key:Segmento;label:string}[]=[
 {key:'geral',label:'Geral'},
 {key:'neurologico',label:'Neurológico'},
 {key:'cardiovascular',label:'Cardiovascular — ausculta cardíaca'},
 {key:'respiratorio',label:'Respiratório — ausculta pulmonar'},
 {key:'abdominal',label:'Abdominal'},
 {key:'geniturinario',label:'Geniturinário'},
 {key:'extremidades',label:'Extremidades'},
]
const vazioExame=():Omit<ExameFisicoP6,'id'|'data'>=>({geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''})
const fmt=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d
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
function montarDocumentoEvolucao(hda:string,hdaData:string,admissoes:AdmissaoP6[],data:string,evolucao=''){
 const blocos:string[]=[]
 if(hda.trim())blocos.push('HDA'+(hdaData?' — '+fmt(hdaData):'')+'\n'+hda.trim())
 for(const adm of admissoes)if(adm.texto.trim())blocos.push('ADMISSÃO — '+(adm.local||'SETOR').toLocaleUpperCase('pt-BR')+' — '+fmt(adm.data)+'\n'+adm.texto.trim())
 blocos.push('EVOLUÇÃO'+(data?' — '+fmt(data):'')+(evolucao.trim()?'\n'+evolucao.trim():''))
 return blocos.join('\n\n')
}
function extrair(texto:string){
 const raw=texto.replace(/\r\n/g,'\n')
 const re=/^\s*(HDA|HISTÓRIA DA DOENÇA ATUAL|ADMISSÃO(?:\s*[-—:]\s*[^\n]+)?|EVOLUÇÃO(?:\s+CLÍNICA|\s+DIÁRIA)?|EXAME FÍSICO)\s*[:—-]?\s*$/gim
 const matches=[...raw.matchAll(re)]
 const out:{hda:string;admissoes:{local:string;texto:string}[];evolucao:string;exameFisico:string}={hda:'',admissoes:[],evolucao:'',exameFisico:''}
 if(!matches.length)return null
 for(let i=0;i<matches.length;i++){
  const title=matches[i][1].toUpperCase(),start=matches[i].index!+matches[i][0].length,end=i+1<matches.length?matches[i+1].index!:raw.length,value=raw.slice(start,end).trim()
  if(title.startsWith('HDA')||title.startsWith('HISTÓRIA'))out.hda=value
  else if(title.startsWith('ADMISSÃO'))out.admissoes.push({local:title.replace(/^ADMISSÃO\s*[-—:]?\s*/,'').trim(),texto:value})
  else if(title.startsWith('EVOLUÇÃO'))out.evolucao=value
  else if(title.startsWith('EXAME'))out.exameFisico=value
 }
 return out
}
function textoEvolucaoDoDocumento(texto:string){
 const linhas=texto.replace(/\r\n/g,'\n').split('\n')
 const normal=(linha:string)=>linha.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleUpperCase('pt-BR')
 const inicio=linhas.findIndex(linha=>/^EVOLUCAO(?: CLINICA| DIARIA)?(?:\s*[—-]\s*\d{2}\/\d{2}\/\d{4})?$/.test(normal(linha)))
 if(inicio>=0){
  const fim=linhas.findIndex((linha,i)=>i>inicio&&/^(?:EXAME FISICO|LABORATORIO|EXAMES DE IMAGEM|PENDENCIAS|CONDUTA)(?:\s*[—-].*)?$/.test(normal(linha)))
  return linhas.slice(inicio+1,fim<0?linhas.length:fim).join('\n').trim()
 }
 if(/^EVOLUÇÃO MÉDICA\s*[-—]/im.test(texto))return ''
 return texto.trim()
}
export function EvolucaoClinicaP6({s,update,hoje,hospital,profissional}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string;hospital:string;profissional:string;premium?:boolean}){
 const st=s as Estado,historico=st.evolucoesEstruturadasP6||[],admissoes=st.admissoesP6||[],exames=st.examesFisicosP6||[]
 const ultima=historico.at(-1),ultimoExame=exames.at(-1),exameLegado=!ultimoExame&&ultima?.exameFisico?{...lerExame(ultima.exameFisico),data:ultima.data}:null,exameVisivel=ultimoExame||exameLegado
 const [aba,setAba]=useState<'hda'|'admissao'|'evolucao'|'exame'|null>(null)
 const [hda,setHda]=useState(st.hdaP6||'')
 const [evolucao,setEvolucao]=useState('')
 const [exameDraft,setExameDraft]=useState(ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||''))
 const [editandoExame,setEditandoExame]=useState(false)
 const [local,setLocal]=useState(''),[data,setData]=useState(hoje),[admissao,setAdmissao]=useState('')
 const [colado,setColado]=useState(''),[aviso,setAviso]=useState(''),[mostrarHistorico,setMostrarHistorico]=useState(false),[importar,setImportar]=useState(false)
 const [pdfEditorAberto,setPdfEditorAberto]=useState(false),[pdfDraft,setPdfDraft]=useState('')
 const salvarHda=()=>{update(prev=>({...prev,hdaP6:hda.trim(),hdaDataP6:(prev as Estado).hdaDataP6||hoje} as LeitoState));setAviso('HDA SALVA NO LEITO')}
 const salvarEvolucao=()=>{if(!evolucao.trim()&&!st.hdaP6?.trim()&&!admissoes.some(a=>a.texto.trim())){setAviso('NÃO HÁ CONTEÚDO PARA SALVAR; PREENCHA HDA, ADMISSÃO OU EVOLUÇÃO');return}const texto=evolucao.trim()||montarDocumentoEvolucao(st.hdaP6||'',st.hdaDataP6||'',admissoes,hoje);update(prev=>{const atuais=(prev as Estado).evolucoesEstruturadasP6||[];return {...prev,evolucoesEstruturadasP6:[...atuais.filter(x=>x.data!==hoje),{data:hoje,hda:(prev as Estado).hdaP6||'',evolucao:texto,exameFisico:''}]} as LeitoState});setEvolucao(texto);setAviso('DOCUMENTO DA EVOLUÇÃO DE '+fmt(hoje)+' SALVO NO HISTÓRICO')}
 const adicionarAdmissao=()=>{if(!local.trim()||!data||!admissao.trim()){setAviso('INFORME SETOR, DATA E TEXTO DA ADMISSÃO');return}update(prev=>({...prev,admissoesP6:[...((prev as Estado).admissoesP6||[]),{id:Date.now().toString(),local:local.trim(),data,texto:admissao.trim()}]} as LeitoState));setAdmissao('');setLocal('');setData(hoje);setAviso('ADMISSÃO REGISTRADA NO HISTÓRICO')}
 const editarExame=()=>{setExameDraft(ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||''));setEditandoExame(true)}
 const salvarExame=()=>{if(!SEGMENTOS.some(seg=>exameDraft[seg.key].trim())){setAviso('PREENCHA AO MENOS UM SEGMENTO DO EXAME FÍSICO');return}update(prev=>{const lista=(prev as Estado).examesFisicosP6||[],registro={id:Date.now().toString(),data:hoje,...exameDraft};const existentes=lista.filter(x=>x.data!==hoje);return {...prev,examesFisicosP6:[...existentes,registro]} as LeitoState});setEditandoExame(false);setAviso('EXAME FÍSICO DE '+fmt(hoje)+' SALVO')}
 const separar=()=>{const x=extrair(colado);if(!x){setAviso('NÃO ENCONTREI OS TÍTULOS HDA, ADMISSÃO, EVOLUÇÃO OU EXAME FÍSICO');return}if(x.hda){setHda(x.hda);setAba('hda')}if(x.evolucao){setEvolucao(x.evolucao);setAba('evolucao')}if(x.exameFisico){setExameDraft(lerExame(x.exameFisico));setEditandoExame(true);setAba('exame')}if(x.admissoes.length){setLocal(x.admissoes[0].local);setAdmissao(x.admissoes.map(a=>a.texto).join('\n\n'));setAba('admissao')}setAviso('TEXTO SEPARADO PARA REVISÃO; SALVE CADA REGISTRO')}
 const documentoInicial=()=>montarDocumentoEvolucao(st.hdaP6||'',st.hdaDataP6||'',admissoes,hoje)
 const documentoCompleto=()=>montarEvolucaoP6(st,hoje,'UTI',textoEvolucaoDoDocumento(evolucao)).map(sec=>[sec.heading,...sec.lines].filter(Boolean).join('\n')).join('\n\n')
 const abrirEvolucao=()=>{if(aba==='evolucao'){setAba(null);return}setEvolucao(atual=>atual.trim()?atual:documentoInicial());setAba('evolucao')}
 const copiar=async()=>{const completo=documentoCompleto();setEvolucao(completo);try{await navigator.clipboard.writeText(completo);setAviso('EVOLUÇÃO COMPLETA GERADA E COPIADA')}catch{setAviso('EVOLUÇÃO COMPLETA GERADA; COPIE O TEXTO DA CAIXA')}}
 const abrirEditorPdf=()=>{setPdfDraft(evolucao.trim()||documentoInicial());setPdfEditorAberto(true)}
 const gerarPdfEvolucao=()=>{const blocos=pdfDraft.split(/\n{2,}/).map(bloco=>bloco.trim()).filter(Boolean);const secoes=blocos.map(bloco=>{const linhas=bloco.split(/\r?\n/),heading=linhas.shift()||'EVOLUÇÃO CLÍNICA';return {heading:heading.toLocaleUpperCase('pt-BR'),lines:linhas.map(l=>l.trim()).filter(Boolean)}});const identidade=[s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',[s.idade?String(s.idade)+' ANOS':'',s.prontuario?'PRONTUÁRIO '+s.prontuario:'',st.leito?'LEITO '+String(st.leito):'',fmt(hoje)].filter(Boolean).join(' | '),'HOSPITAL: '+(hospital||'NÃO INFORMADO')];downloadTextPdf('evolucao-clinica-'+(s.nomeCompleto||'paciente').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-'),'EVOLUÇÃO CLÍNICA — '+(hospital||'HOSPITAL'),[{heading:'IDENTIFICAÇÃO DO PACIENTE',lines:identidade},...secoes,{heading:'MÉDICO RESPONSÁVEL / CARIMBO',lines:[profissional||'MÉDICO RESPONSÁVEL','____________________________________________________________'] }]);setPdfEditorAberto(false);setAviso('PDF DA EVOLUÇÃO GERADO')}
 const area='mt-1 block w-full rounded-md border bg-background p-2 text-sm'
 return <div className="space-y-3 px-2 pb-2 text-sm">
  <div className="flex flex-wrap gap-2" aria-label="Seções da evolução clínica">
   <button type="button" aria-pressed={aba==='hda'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='hda'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='hda'?null:'hda')}>HDA</button>
   <button type="button" aria-pressed={aba==='admissao'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='admissao'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='admissao'?null:'admissao')}>ADMISSÃO</button>
   <button type="button" aria-pressed={aba==='evolucao'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='evolucao'?'bg-primary text-primary-foreground':'')} onClick={abrirEvolucao}>EVOLUÇÃO</button>
   <button type="button" aria-pressed={aba==='exame'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='exame'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='exame'?null:'exame')}>EXAME FÍSICO</button>
  </div>
  {aba==='hda'&&<div className="space-y-3 rounded-md border p-3">
   <label className="block font-semibold">HDA<textarea className={area} rows={4} value={hda} onChange={e=>setHda(e.target.value)} placeholder="História da doença atual"/></label>
   <button type="button" className="rounded-md border px-3 py-2" onClick={salvarHda}>SALVAR HDA</button>
  </div>}
  {aba==='admissao'&&<div className="space-y-2 rounded-md border p-3"><strong>ADMISSÕES NO SETOR — HISTÓRICO</strong>{admissoes.map(a=><article key={a.id} className="rounded border p-2"><strong>{a.local.toLocaleUpperCase('pt-BR')} — {fmt(a.data)}</strong><p className="whitespace-pre-wrap">{a.texto}</p></article>)}<div className="grid grid-cols-2 gap-2"><label>SETOR<input type="text" className={area} value={local} onChange={e=>setLocal(e.target.value)} placeholder="UTI ADULTO"/></label><label>DATA<input type="date" className={area} value={data} onChange={e=>setData(e.target.value)}/></label></div><label className="block">TEXTO DA ADMISSÃO<textarea className={area} rows={4} value={admissao} onChange={e=>setAdmissao(e.target.value)} placeholder="Registro da admissão no setor"/></label><button type="button" className="rounded-md border px-3 py-2" onClick={adicionarAdmissao}>REGISTRAR ADMISSÃO</button></div>}
  {aba==='evolucao'&&<div className="flex min-h-[78vh] flex-col space-y-2 rounded-md border p-3"><label className="flex min-h-0 flex-1 flex-col font-semibold">DOCUMENTO DA EVOLUÇÃO — {fmt(hoje)}<textarea className={area+' min-h-[62vh] flex-1 resize-y leading-relaxed'} rows={24} value={evolucao} onChange={e=>setEvolucao(e.target.value)} placeholder={'EVOLUÇÃO — '+fmt(hoje)}/></label><p className="text-xs text-muted-foreground">Documento único com HDA salva, admissões registradas e evolução do dia. Nenhum outro tópico do leito é inserido automaticamente.</p><div className="flex flex-wrap gap-2"><button type="button" className="rounded-md border border-emerald-600 px-3 py-2" onClick={copiar}>COPIAR EVOLUÇÃO COMPLETA</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>{const anterior=ultima?.evolucao||st.evolucoesClinicasP6?.at(-1)?.texto||'';setEvolucao(anterior);setAviso(anterior?'ÚLTIMA EVOLUÇÃO CARREGADA PARA EDIÇÃO':'NÃO HÁ EVOLUÇÃO ANTERIOR; DOCUMENTO COM HDA E ADMISSÕES MANTIDO')}}>REPLICAR A ÚLTIMA</button><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvarEvolucao}>SALVAR EVOLUÇÃO ATUAL</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrarHistorico(!mostrarHistorico)}>HISTÓRICO ({historico.length+(st.evolucoesClinicasP6||[]).length})</button><button type="button" className="rounded-md border border-primary px-3 py-2 font-semibold" onClick={abrirEditorPdf}>GERAR PDF EDITÁVEL</button></div>{mostrarHistorico&&<div className="max-h-64 space-y-2 overflow-y-auto">{historico.map((x,i)=><article key={i} className="flex flex-wrap items-start gap-2 rounded border p-2"><div className="min-w-0 flex-1"><strong>{fmt(x.data)}</strong><p className="whitespace-pre-wrap">{x.evolucao}</p></div><button type="button" className="shrink-0 rounded-md border px-3 py-2" onClick={()=>{setEvolucao(x.evolucao);setAviso('EVOLUÇÃO DE '+fmt(x.data)+' CARREGADA PARA EDIÇÃO')}}>REPLICAR</button></article>)}{(st.evolucoesClinicasP6||[]).map((x,i)=><article key={'legado'+i} className="flex flex-wrap items-start gap-2 rounded border p-2"><div className="min-w-0 flex-1"><strong>{fmt(x.data)}</strong><p className="whitespace-pre-wrap">{x.texto}</p></div><button type="button" className="shrink-0 rounded-md border px-3 py-2" onClick={()=>{setEvolucao(x.texto);setAviso('EVOLUÇÃO DE '+fmt(x.data)+' CARREGADA PARA EDIÇÃO')}}>REPLICAR</button></article>)}</div>}</div>}{pdfEditorAberto&&<div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-labelledby="p6-evolucao-pdf-titulo"><div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-background shadow-2xl"><header className="shrink-0 bg-teal-800 px-5 py-4 text-white"><div className="flex items-center justify-between gap-3"><div><h3 id="p6-evolucao-pdf-titulo" className="text-lg font-bold">{(hospital||'HOSPITAL').toLocaleUpperCase('pt-BR')} — EVOLUÇÃO CLÍNICA</h3><p className="mt-1 text-sm">{(s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR')} · {s.idade?String(s.idade)+' ANOS · ':''}{s.prontuario?'PRONTUÁRIO '+s.prontuario+' · ':''}LEITO {String(st.leito||'—')} · {fmt(hoje)}</p></div><button type="button" aria-label="Fechar revisão do PDF" className="rounded border border-white/50 px-3 py-1 text-xl" onClick={()=>setPdfEditorAberto(false)}>×</button></div></header><div className="min-h-0 flex-1 overflow-y-auto p-4"><p className="mb-2 text-xs text-muted-foreground">Os dados do paciente e do hospital ficam fixos. Revise e edite o conteúdo clínico antes de gerar o PDF.</p><textarea aria-label="Conteúdo editável da evolução em PDF" rows={20} value={pdfDraft} onChange={e=>setPdfDraft(e.target.value)} className="min-h-[55vh] w-full resize-y rounded-md border bg-background p-4 text-sm leading-relaxed"/><div className="mt-3 border-t pt-3 text-sm"><strong>{profissional||'MÉDICO RESPONSÁVEL'}</strong><div className="mt-5 h-10 border-b border-dashed"/><span className="text-xs text-muted-foreground">ÁREA PARA CARIMBO E ASSINATURA</span></div></div><footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t bg-muted/40 p-3"><button type="button" className="rounded-md border px-4 py-2" onClick={()=>setPdfEditorAberto(false)}>Cancelar</button><button type="button" className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground" onClick={gerarPdfEvolucao}>SALVAR E GERAR PDF</button></footer></div></div>}
  {aba==='exame'&&<div className="space-y-3 rounded-md border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong>EXAME FÍSICO {exameVisivel?'— '+fmt(exameVisivel.data):'— AINDA NÃO REGISTRADO'}</strong>{!editandoExame&&<button type="button" className="rounded-md border px-3 py-2" onClick={editarExame}>{exameVisivel?'EDITAR EXAME':'PREENCHER EXAME'}</button>}</div>{editandoExame?<div className="space-y-2">{SEGMENTOS.map(seg=><label key={seg.key} className="block font-semibold">{seg.label}<textarea className={area} rows={2} value={exameDraft[seg.key]} onChange={e=>setExameDraft(prev=>({...prev,[seg.key]:e.target.value}))}/></label>)}<div className="flex flex-wrap gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvarExame}>SALVAR EXAME DE HOJE — {fmt(hoje)}</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setEditandoExame(false)}>CANCELAR</button></div></div>:exameVisivel?<div className="space-y-2">{SEGMENTOS.filter(seg=>exameVisivel[seg.key]?.trim()).map(seg=><p key={seg.key} className="whitespace-pre-wrap"><strong>{seg.label}:</strong> {exameVisivel[seg.key]}</p>)}</div>:<p className="text-muted-foreground">Nenhum exame físico salvo. Ele permanece assim até você preencher e salvar.</p>}</div>}
  {importar&&<div className="space-y-2 rounded-md border p-3"><strong>IMPORTAR TEXTO CLÍNICO PARA REVISÃO</strong><textarea className={area} rows={5} value={colado} onChange={e=>setColado(e.target.value)} placeholder="Cole texto com títulos HDA, ADMISSÃO, EVOLUÇÃO e EXAME FÍSICO"/><button type="button" className="rounded-md border px-3 py-2" onClick={separar}>SEPARAR PARA EDIÇÃO</button></div>}
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setImportar(!importar)}>{importar?'FECHAR IMPORTAÇÃO':'IMPORTAR TEXTO'}</button></div>
  {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 </div>
}


