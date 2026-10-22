'use client'
import {useMemo, useState} from 'react'
import type {LeitoState} from '@/lib/uti'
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
export function EvolucaoClinicaP6({s,update,hoje}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string;premium?:boolean}){
 const st=s as Estado,historico=st.evolucoesEstruturadasP6||[],admissoes=st.admissoesP6||[],exames=st.examesFisicosP6||[]
 const ultima=historico.at(-1),ultimoExame=exames.at(-1),exameLegado=!ultimoExame&&ultima?.exameFisico?{...lerExame(ultima.exameFisico),data:ultima.data}:null,exameVisivel=ultimoExame||exameLegado
 const [aba,setAba]=useState<'hda'|'evolucao'|'exame'|null>(null)
 const [hda,setHda]=useState(st.hdaP6||'')
 const [evolucao,setEvolucao]=useState('')
 const [exameDraft,setExameDraft]=useState(ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||''))
 const [editandoExame,setEditandoExame]=useState(false)
 const [local,setLocal]=useState(''),[data,setData]=useState(hoje),[admissao,setAdmissao]=useState('')
 const [colado,setColado]=useState(''),[aviso,setAviso]=useState(''),[mostrarHistorico,setMostrarHistorico]=useState(false),[importar,setImportar]=useState(false)
 const textoCompleto=useMemo(()=>montarEvolucaoP6(s,hoje,'UTI').map(sec=>sec.heading+'\n'+sec.lines.join('\n')).join('\n\n'),[s,hoje])
 const salvarHda=()=>{update(prev=>({...prev,hdaP6:hda.trim(),hdaDataP6:(prev as Estado).hdaDataP6||hoje} as LeitoState));setAviso('HDA SALVA NO LEITO')}
 const salvarEvolucao=()=>{if(!evolucao.trim()){setAviso('ESCREVA A EVOLUÇÃO OU USE REPETIR ÚLTIMA');return}update(prev=>({...prev,evolucoesEstruturadasP6:[...((prev as Estado).evolucoesEstruturadasP6||[]),{data:hoje,hda:(prev as Estado).hdaP6||'',evolucao:evolucao.trim(),exameFisico:''}]} as LeitoState));setAviso('EVOLUÇÃO DO DIA SALVA NO LEITO')}
 const adicionarAdmissao=()=>{if(!local.trim()||!data||!admissao.trim()){setAviso('INFORME SETOR, DATA E TEXTO DA ADMISSÃO');return}update(prev=>({...prev,admissoesP6:[...((prev as Estado).admissoesP6||[]),{id:Date.now().toString(),local:local.trim(),data,texto:admissao.trim()}]} as LeitoState));setAdmissao('');setLocal('');setData(hoje);setAviso('ADMISSÃO REGISTRADA NO HISTÓRICO')}
 const editarExame=()=>{setExameDraft(ultimoExame?{geral:ultimoExame.geral,neurologico:ultimoExame.neurologico,cardiovascular:ultimoExame.cardiovascular,respiratorio:ultimoExame.respiratorio,abdominal:ultimoExame.abdominal,geniturinario:ultimoExame.geniturinario,extremidades:ultimoExame.extremidades}:lerExame(ultima?.exameFisico||''));setEditandoExame(true)}
 const salvarExame=()=>{if(!SEGMENTOS.some(seg=>exameDraft[seg.key].trim())){setAviso('PREENCHA AO MENOS UM SEGMENTO DO EXAME FÍSICO');return}update(prev=>{const lista=(prev as Estado).examesFisicosP6||[],registro={id:Date.now().toString(),data:hoje,...exameDraft};const existentes=lista.filter(x=>x.data!==hoje);return {...prev,examesFisicosP6:[...existentes,registro]} as LeitoState});setEditandoExame(false);setAviso('EXAME FÍSICO DE '+fmt(hoje)+' SALVO')}
 const separar=()=>{const x=extrair(colado);if(!x){setAviso('NÃO ENCONTREI OS TÍTULOS HDA, ADMISSÃO, EVOLUÇÃO OU EXAME FÍSICO');return}if(x.hda){setHda(x.hda);setAba('hda')}if(x.evolucao){setEvolucao(x.evolucao);setAba('evolucao')}if(x.exameFisico){setExameDraft(lerExame(x.exameFisico));setEditandoExame(true);setAba('exame')}if(x.admissoes.length){setLocal(x.admissoes[0].local);setAdmissao(x.admissoes.map(a=>a.texto).join('\n\n'));setAba('hda')}setAviso('TEXTO SEPARADO PARA REVISÃO; SALVE CADA REGISTRO')}
 const copiar=async()=>{try{await navigator.clipboard.writeText(textoCompleto);setAviso('EVOLUÇÃO COMPLETA COPIADA')}catch{setAviso('NÃO FOI POSSÍVEL COPIAR AUTOMATICAMENTE')}}
 const area='mt-1 block w-full rounded-md border bg-background p-2 text-sm'
 return <div className="space-y-3 px-2 pb-2 text-sm">
  <div className="flex flex-wrap gap-2" aria-label="Seções da evolução clínica">
   <button type="button" aria-pressed={aba==='hda'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='hda'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='hda'?null:'hda')}>HDA</button>
   <button type="button" aria-pressed={aba==='evolucao'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='evolucao'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='evolucao'?null:'evolucao')}>EVOLUÇÃO</button>
   <button type="button" aria-pressed={aba==='exame'} className={'rounded-md border px-3 py-2 font-semibold '+(aba==='exame'?'bg-primary text-primary-foreground':'')} onClick={()=>setAba(aba==='exame'?null:'exame')}>EXAME FÍSICO</button>
  </div>
  {aba==='hda'&&<div className="space-y-3 rounded-md border p-3">
   <label className="block font-semibold">HDA<textarea className={area} rows={4} value={hda} onChange={e=>setHda(e.target.value)} placeholder="História da doença atual"/></label>
   <button type="button" className="rounded-md border px-3 py-2" onClick={salvarHda}>SALVAR HDA</button>
   <section className="space-y-2 border-t pt-3"><strong>ADMISSÕES NO SETOR — HISTÓRICO</strong>{admissoes.map(a=><article key={a.id} className="rounded border p-2"><strong>{a.local.toLocaleUpperCase('pt-BR')} — {fmt(a.data)}</strong><p className="whitespace-pre-wrap">{a.texto}</p></article>)}<div className="grid grid-cols-2 gap-2"><label>SETOR<input type="text" className={area} value={local} onChange={e=>setLocal(e.target.value)} placeholder="UTI ADULTO"/></label><label>DATA<input type="date" className={area} value={data} onChange={e=>setData(e.target.value)}/></label></div><label className="block">TEXTO DA ADMISSÃO<textarea className={area} rows={4} value={admissao} onChange={e=>setAdmissao(e.target.value)} placeholder="Registro da admissão no setor"/></label><button type="button" className="rounded-md border px-3 py-2" onClick={adicionarAdmissao}>REGISTRAR ADMISSÃO</button></section>
  </div>}
  {aba==='evolucao'&&<div className="space-y-2 rounded-md border p-3"><label className="block font-semibold">EVOLUÇÃO CLÍNICA — {fmt(hoje)}<textarea className={area} rows={6} value={evolucao} onChange={e=>setEvolucao(e.target.value)} placeholder="Nova evolução em branco. Use Repetir última para carregar a evolução anterior e editá-la."/></label><div className="flex flex-wrap gap-2"><button type="button" className="rounded-md border px-3 py-2" onClick={()=>{const anterior=ultima?.evolucao||st.evolucoesClinicasP6?.at(-1)?.texto||'';setEvolucao(anterior);setAviso(anterior?'ÚLTIMA EVOLUÇÃO CARREGADA PARA EDIÇÃO':'NÃO HÁ EVOLUÇÃO ANTERIOR; CAMPO MANTIDO EM BRANCO')}}>REPETIR ÚLTIMA</button><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvarEvolucao}>SALVAR EVOLUÇÃO DO DIA</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrarHistorico(!mostrarHistorico)}>HISTÓRICO ({historico.length+(st.evolucoesClinicasP6||[]).length})</button></div>{mostrarHistorico&&<div className="space-y-2">{historico.map((x,i)=><article key={i} className="rounded border p-2"><strong>{fmt(x.data)}</strong><p className="whitespace-pre-wrap">{x.evolucao}</p></article>)}{(st.evolucoesClinicasP6||[]).map((x,i)=><article key={'legado'+i} className="rounded border p-2"><strong>{fmt(x.data)}</strong><p className="whitespace-pre-wrap">{x.texto}</p></article>)}</div>}</div>}
  {aba==='exame'&&<div className="space-y-3 rounded-md border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong>EXAME FÍSICO {exameVisivel?'— '+fmt(exameVisivel.data):'— AINDA NÃO REGISTRADO'}</strong>{!editandoExame&&<button type="button" className="rounded-md border px-3 py-2" onClick={editarExame}>{exameVisivel?'EDITAR EXAME':'PREENCHER EXAME'}</button>}</div>{editandoExame?<div className="space-y-2">{SEGMENTOS.map(seg=><label key={seg.key} className="block font-semibold">{seg.label}<textarea className={area} rows={2} value={exameDraft[seg.key]} onChange={e=>setExameDraft(prev=>({...prev,[seg.key]:e.target.value}))}/></label>)}<div className="flex flex-wrap gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={salvarExame}>SALVAR EXAME DE HOJE — {fmt(hoje)}</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setEditandoExame(false)}>CANCELAR</button></div></div>:exameVisivel?<div className="space-y-2">{SEGMENTOS.filter(seg=>exameVisivel[seg.key]?.trim()).map(seg=><p key={seg.key} className="whitespace-pre-wrap"><strong>{seg.label}:</strong> {exameVisivel[seg.key]}</p>)}</div>:<p className="text-muted-foreground">Nenhum exame físico salvo. Ele permanece assim até você preencher e salvar.</p>}</div>}
  {importar&&<div className="space-y-2 rounded-md border p-3"><strong>IMPORTAR TEXTO CLÍNICO PARA REVISÃO</strong><textarea className={area} rows={5} value={colado} onChange={e=>setColado(e.target.value)} placeholder="Cole texto com títulos HDA, ADMISSÃO, EVOLUÇÃO e EXAME FÍSICO"/><button type="button" className="rounded-md border px-3 py-2" onClick={separar}>SEPARAR PARA EDIÇÃO</button></div>}
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded-md border border-emerald-600 px-3 py-2" onClick={copiar}>COPIAR EVOLUÇÃO COMPLETA</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setImportar(!importar)}>{importar?'FECHAR IMPORTAÇÃO':'IMPORTAR TEXTO'}</button></div>
  {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
 </div>
}

