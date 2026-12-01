'use client'
import {useEffect,useState} from 'react'
import type {MedicacaoConduta,ProtocoloConduta} from '@/lib/condutas-especificas/types'
import {antibioticoNoInicioP6} from '@/lib/antibioticos-alias-p6'
import {rotaSetor} from '@/lib/setores-p6'

export type ReferenciaDoseP6={dose:string;via:string;aprazamento:string;diluicao:string;modoAdministracao:string}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
const termo=(s:string)=>s.replace(/^\s*(?:ANTIBI[ÓO]TICO|PROFILAXIA)\s*:\s*/i,'').trim()
function corresponde(texto:string,nome:string){
 const t=termo(texto),a=norm(t),b=norm(nome),alias=antibioticoNoInicioP6(t)
 return !!a&&!!b&&(a===b||a.startsWith(b+' ')||b.startsWith(a+' ')&&a.length>=4||!!alias&&norm(alias.nome)===b)
}
export function DoseEspecificaPrescricao({medicamento,setor,onAplicar}:{medicamento:string;setor:string;onAplicar:(ref:ReferenciaDoseP6)=>void}){
 const [aberto,setAberto]=useState(false),[protocolos,setProtocolos]=useState<ProtocoloConduta[]>([]),[erro,setErro]=useState(''),[carregando,setCarregando]=useState(false)
 const [selecao,setSelecao]=useState<{p:ProtocoloConduta;m:MedicacaoConduta}|null>(null),[draft,setDraft]=useState<ReferenciaDoseP6|null>(null),[confirmado,setConfirmado]=useState(false)
 useEffect(()=>{setAberto(false);setSelecao(null);setDraft(null);setConfirmado(false)},[medicamento,setor])
 useEffect(()=>{if(!aberto)return;const c=new AbortController();setErro('');setCarregando(true);fetch(rotaSetor('/api/condutas-especificas',setor),{cache:'no-store',signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok||!Array.isArray(d.protocolos))throw Error(d.error||'Não foi possível consultar as condutas.');setProtocolos(d.protocolos)}).catch(e=>{if(!c.signal.aborted)setErro(e.message)}).finally(()=>{if(!c.signal.aborted)setCarregando(false)});return()=>c.abort()},[aberto,setor])
 if(setor==='Pediatria'||!medicamento.trim()||/^(?:DIETA|HIDRATA[ÇC][ÃA]O|HEMODI[AÁ]LISE)\b/i.test(medicamento.trim()))return null
 const opcoes=protocolos.flatMap(p=>p.medicacoes.filter(m=>corresponde(medicamento,m.nome)).map(m=>({p,m})))
 const escolher=(p:ProtocoloConduta,m:MedicacaoConduta)=>{
  setSelecao({p,m});setConfirmado(false)
  const via=norm(m.via),sigla=/^(?:EV|IV|INTRAVENOSA|ENDOVENOSA)$/.test(via)?'EV':/^(?:VO|ORAL|VIA ORAL)$/.test(via)?'VO':/^(?:IM|INTRAMUSCULAR)$/.test(via)?'IM':/^(?:SC|SUBCUTANEA)$/.test(via)?'SC':m.via
  setDraft({dose:m.dose,via:sigla,aprazamento:m.intervalo,diluicao:m.diluicao,modoAdministracao:[m.observacoes,'Indicação de referência: '+p.titulo].filter(Boolean).join(' · ')})
 }
 return <div className="w-full space-y-2 rounded border border-primary/30 bg-card p-2 text-xs normal-case">
  <button type="button" className="w-full rounded border px-3 py-2 text-left font-bold text-primary" onClick={()=>setAberto(v=>!v)}>Ver dose específica por indicação {aberto?'▴':'▾'}</button>
  {aberto&&<>{carregando?<p role="status">Consultando protocolos cadastrados…</p>:erro?<p role="alert">{erro}</p>:opcoes.length===0?<p>Nenhuma dose específica cadastrada para esta medicação.</p>:<>
   <p>Escolha a indicação clínica correspondente; não há escolha automática de dose.</p>
   <div className="max-h-52 space-y-1 overflow-y-auto">{opcoes.map(({p,m},i)=><button key={p.id+'-'+i} type="button" className={'block w-full rounded border p-2 text-left '+(selecao?.p.id===p.id&&selecao.m===m?'border-primary bg-primary/10':'')} onClick={()=>escolher(p,m)}><b>{p.titulo}</b><span className="block">{m.nome} · {m.dose}</span></button>)}</div>
   {selecao&&draft&&<div className="space-y-2 rounded border p-2"><b>{selecao.p.titulo}</b><p>{selecao.p.contexto}</p>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{([['dose','Dose'],['via','Via'],['aprazamento','Intervalo / duração'],['diluicao','Preparo / diluição'],['modoAdministracao','Orientações / cuidados']] as const).map(([k,label])=><label key={k} className="block font-semibold">{label}<textarea rows={k==='modoAdministracao'?3:2} value={draft[k]} onChange={e=>{setDraft(v=>v?{...v,[k]:e.target.value}:v);setConfirmado(false)}} className="block w-full rounded border bg-background p-1 font-normal"/></label>)}</div>
    <p className="font-medium">Confira indicação, apresentação, alergias, idade, peso, função renal/hepática, doses condicionais e compatibilidade. Ajuste a referência para a ordem real antes de aplicar; não copie alternativas ou faixas sem individualizar.</p>
    <details><summary>Alertas e fontes da conduta</summary>{selecao.p.alertas.map((a,i)=><p key={i}>{a}</p>)}{selecao.p.fontes.map((f,i)=><a key={i} href={f.url} target="_blank" rel="noreferrer" className="block underline">{f.titulo} · {f.ano}</a>)}</details>
    <label className="flex items-start gap-2"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/>Confirmei a indicação e individualizei dose, via, intervalo e preparo para este paciente.</label>
    <button type="button" className="rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-40" disabled={!confirmado||!draft.dose.trim()||!draft.via.trim()} onClick={()=>{onAplicar(draft);setAberto(false);setSelecao(null);setDraft(null);setConfirmado(false)}}>Copiar para este item da prescrição</button>
   </div>}
  </>}</>}
 </div>
}
