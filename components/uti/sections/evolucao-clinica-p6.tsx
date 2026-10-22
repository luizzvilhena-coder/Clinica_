'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import { montarEvolucaoP6 } from '../documentos-evolucao-p6'
import { downloadEvolucaoModeloPdf, downloadTextPdf } from '@/lib/pdf-download'

export type AdmissaoP6={id:string;local:string;data:string;texto:string}
export type EvolucaoP6={data:string;hda:string;evolucao:string;exameFisico:string}
type Estado=LeitoState&{hdaP6?:string;admissoesP6?:AdmissaoP6[];evolucoesEstruturadasP6?:EvolucaoP6[];evolucoesClinicasP6?:{data:string;texto:string}[];leito?:number}
export const EXAME_MODELO='GERAL:\nNEURO:\nAP:\nAC:\nABD:\nEXT:\nPELE/ANEXOS:'
const normal=(v:string)=>v.replace(/\r\n/g,'\n').trim()
function extrair(texto:string){
 const raw=texto.replace(/\r\n/g,'\n')
 const re=/^\s*(HDA|HISTÓRIA DA DOENÇA ATUAL|ADMISSÃO(?:\s*[-—:]\s*[^\n]+)?|EVOLUÇÃO(?:\s+CLÍNICA|\s+DIÁRIA)?|EXAME FÍSICO)\s*[:—-]?\s*$/gim
 const matches=[...raw.matchAll(re)]
 const out:{hda:string;admissoes:{local:string;texto:string}[];evolucao:string;exameFisico:string}={hda:'',admissoes:[],evolucao:'',exameFisico:''}
 if(!matches.length)return null
 for(let i=0;i<matches.length;i++){
  const titulo=matches[i][1].toUpperCase(),inicio=matches[i].index!+matches[i][0].length,fim=i+1<matches.length?matches[i+1].index!:raw.length
  const valor=normal(raw.slice(inicio,fim))
  if(titulo.startsWith('HDA')||titulo.startsWith('HISTÓRIA'))out.hda=valor
  else if(titulo.startsWith('ADMISSÃO'))out.admissoes.push({local:titulo.replace(/^ADMISSÃO\s*[-—:]?\s*/,'').trim(),texto:valor})
  else if(titulo.startsWith('EVOLUÇÃO'))out.evolucao=valor
  else if(titulo.startsWith('EXAME'))out.exameFisico=valor
 }
 return out
}
export function EvolucaoClinicaP6({s,update,hoje,premium=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;hoje:string;premium?:boolean}){
 const st=s as Estado,historico=st.evolucoesEstruturadasP6||[],admissoes=st.admissoesP6||[]
 const ultima=historico.at(-1)
 const [hda,setHda]=useState(st.hdaP6||'')
 const [evolucao,setEvolucao]=useState(ultima?.evolucao||'')
 const [exame,setExame]=useState(ultima?.exameFisico||EXAME_MODELO)
 const [local,setLocal]=useState(''),[data,setData]=useState(hoje),[admissao,setAdmissao]=useState('')
 const [colado,setColado]=useState(''),[aviso,setAviso]=useState(''),[mostrar,setMostrar]=useState(false),[segmentado,setSegmentado]=useState(false)
 const salvar=()=>{update(prev=>({...prev,hdaP6:hda,evolucoesEstruturadasP6:[...((prev as Estado).evolucoesEstruturadasP6||[]),{data:hoje,hda,evolucao,exameFisico:exame}]} as LeitoState));setAviso('EVOLUÇÃO SALVA NO LEITO')}
 const adicionar=()=>{if(!local.trim()||!data||!admissao.trim()){setAviso('INFORME LOCAL, DATA E TEXTO DA ADMISSÃO');return}update(prev=>({...prev,admissoesP6:[...((prev as Estado).admissoesP6||[]),{id:Date.now().toString(),local:local.trim(),data,texto:admissao.trim()}]} as LeitoState));setAdmissao('');setAviso('ADMISSÃO ADICIONADA')}
 const separar=()=>{const x=extrair(colado);if(!x){setAviso('NÃO FORAM ENCONTRADOS TÍTULOS HDA, ADMISSÃO, EVOLUÇÃO OU EXAME FÍSICO. NENHUM CAMPO FOI ALTERADO.');return}if(x.hda)setHda(x.hda);if(x.evolucao)setEvolucao(x.evolucao);if(x.exameFisico)setExame(x.exameFisico);if(x.admissoes.length){setLocal(x.admissoes[0].local);setAdmissao(x.admissoes.map(a=>a.texto).join('\n\n'));}setSegmentado(true);setAviso('TEXTO SEPARADO PARA REVISÃO. CONFIRA E SALVE CADA REGISTRO; NADA FOI SALVO AUTOMATICAMENTE.')}
 const textoCompleto=()=>montarEvolucaoP6(s,hoje,'UTI').map(sec=>[sec.heading,...sec.lines.map(line=>'- '+line)].join('\n')).join('\n\n')
 const copiarEvolucaoCompleta=async()=>{try{await navigator.clipboard.writeText(textoCompleto());setAviso('EVOLUÇÃO COMPLETA COPIADA')}catch{setAviso('NÃO FOI POSSÍVEL COPIAR AUTOMATICAMENTE; SELECIONE O TEXTO NA PRÉVIA')}}
 const gerarPdfEvolucaoCompleta=()=>downloadEvolucaoModeloPdf('evolucao-completa-leito-'+String(s.nomeCompleto||'paciente').toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf',{nomeCompleto:s.nomeCompleto,idade:s.idade,prontuario:s.prontuario,sexo:s.sexo,peso:s.peso,admissaoHospital:s.admissaoHospital,admissaoSetor:s.admissaoSetor,diag:s.diag},Number((s as Estado).leito||0),hoje,'UTI',montarEvolucaoP6(s,hoje,'UTI'))
 const area='mt-1 w-full rounded-md border bg-background p-2 text-sm'
 return <div className="space-y-3 px-2 pb-2 text-sm">
  <div className="rounded-md border p-2"><strong>EVOLUÇÃO EM TEXTO ÚNICO</strong><textarea className={area} rows={4} style={{fieldSizing:"content",minHeight:110,maxHeight:"65vh"}} value={colado} onChange={e=>setColado(e.target.value)} placeholder="HDA:\n...\n\nADMISSÃO — UTI:\n...\n\nEVOLUÇÃO:\n...\n\nEXAME FÍSICO:\nGERAL: ..."/>{premium&&<button type="button" className="rounded-md border px-3 py-2" onClick={separar}>SEGMENTAR EVOLUÇÃO PARA EDITAR</button>}{!premium&&<button type="button" className="rounded-md border px-3 py-2" onClick={()=>{const x=extrair(colado);if(x){separar()}else{setEvolucao(colado);setSegmentado(true);setAviso("TEXTO LIVRE CARREGADO PARA REVISÃO E SALVAMENTO")}}}>EDITAR E SALVAR TEXTO</button>}<p className="text-xs text-muted-foreground">A separação reconhece títulos explícitos. Confira todos os campos antes de salvar; dados de outros tópicos não são importados automaticamente.</p></div>
  {segmentado&&<><label className="block font-semibold">HDA<textarea className={area} rows={4} value={hda} onChange={e=>setHda(e.target.value)}/></label>
  <div className="space-y-2 rounded-md border p-2"><strong>ADMISSÕES — HISTÓRICO INDEPENDENTE</strong>{admissoes.map(a=><div key={a.id} className="rounded border p-2"><strong>{a.local.toUpperCase()} — {a.data}</strong><p className="whitespace-pre-wrap">{a.texto}</p></div>)}<div className="grid grid-cols-2 gap-2"><label>LOCAL/SETOR<input className={area} value={local} onChange={e=>setLocal(e.target.value)} placeholder="UTI ADULTO"/></label><label>DATA<input type="date" className={area} value={data} onChange={e=>setData(e.target.value)}/></label></div><textarea className={area} rows={4} value={admissao} onChange={e=>setAdmissao(e.target.value)} placeholder="TEXTO DA NOVA ADMISSÃO"/><button type="button" className="rounded-md border px-3 py-2" onClick={adicionar}>SALVAR NOVA ADMISSÃO</button></div>
  <label className="block font-semibold">EVOLUÇÃO DIÁRIA<textarea className={area} rows={6} value={evolucao} onChange={e=>setEvolucao(e.target.value)}/></label>
  <label className="block font-semibold">EXAME FÍSICO<textarea className={area+' font-mono'} rows={8} value={exame} onChange={e=>setExame(e.target.value)}/></label>
  </>}<div className="flex flex-wrap gap-2"><button type="button" className="rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={()=>{if(!segmentado&&colado.trim()){const x=extrair(colado);if(x){setAviso("SEGMENTE E CONFIRA O TEXTO ANTES DE SALVAR");return}setEvolucao(colado);update(prev=>({...prev,evolucoesEstruturadasP6:[...((prev as Estado).evolucoesEstruturadasP6||[]),{data:hoje,hda,evolucao:colado,exameFisico:exame}]} as LeitoState));setAviso("TEXTO SALVO NO LEITO");return}salvar()}}>SALVAR EVOLUÇÃO</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>{if(ultima){setHda(ultima.hda);setEvolucao(ultima.evolucao);setExame(ultima.exameFisico)}else if(st.evolucoesClinicasP6?.length){setEvolucao(st.evolucoesClinicasP6.at(-1)!.texto)}setAviso('ÚLTIMA EVOLUÇÃO CARREGADA PARA EDIÇÃO')}}>REPETIR ÚLTIMA</button><button type="button" className="rounded-md border border-emerald-600 px-3 py-2" onClick={copiarEvolucaoCompleta}>COPIAR EVOLUÇÃO COMPLETA</button><button type="button" className="rounded-md border border-emerald-600 px-3 py-2" onClick={gerarPdfEvolucaoCompleta}>GERAR PDF DA EVOLUÇÃO</button><button type="button" className="rounded-md border px-3 py-2" onClick={()=>setMostrar(!mostrar)}>HISTÓRICO ({historico.length})</button></div>
  {aviso&&<p role="status" className="text-xs text-muted-foreground">{aviso}</p>}
  {mostrar&&<div className="space-y-2">{historico.map((x,i)=><div key={i} className="rounded-md border p-2"><strong>{x.data}</strong><p className="whitespace-pre-wrap">{x.evolucao}</p><button type="button" className="underline" onClick={()=>{setHda(x.hda);setEvolucao(x.evolucao);setExame(x.exameFisico)}}>REUTILIZAR</button></div>)}{(st.evolucoesClinicasP6||[]).map((x,i)=><div key={'legado'+i} className="rounded-md border p-2"><strong>EVOLUÇÃO ANTERIOR — {x.data}</strong><p className="whitespace-pre-wrap">{x.texto}</p><button type="button" className="underline" onClick={()=>setEvolucao(x.texto)}>REUTILIZAR</button></div>)}</div>}
 </div>
}
