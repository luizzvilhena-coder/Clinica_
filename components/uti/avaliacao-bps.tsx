'use client'
import {useEffect,useRef,useState} from 'react'
import type {SectionProps} from './types'
import {ITENS_BPS,totalBps,registrarBps,orientacaoBps,orientacaoRass,type ItensBps} from '@/lib/avaliacao-bps'
import {emVentilacaoMecanica} from '@/lib/revisao-ventilatoria'
import {identidadeCondutas} from '@/lib/identidade-condutas'
const vazio=():ItensBps=>({face:'',membros:'',ventilacao:''})
export function AvaliacaoBps({s,update,numero=0,setor='UTI',profissional='',confirmarSalvamento}:Pick<SectionProps,'s'|'update'|'numero'|'setor'|'profissional'|'confirmarSalvamento'>){
 const [itens,setItens]=useState(vazio),[elegivel,setElegivel]=useState(false),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const identidade=identidadeCondutas(numero,setor,s),total=totalBps(itens),adulto=setor!=='Pediatria'&&(!String(s.idade||'').trim()||Number(s.idade)>=18),aplicavel=adulto&&emVentilacaoMecanica(s)
 const identidadeAtiva=useRef(identidade);identidadeAtiva.current=identidade
 useEffect(()=>setElegivel(false),[aplicavel])
 useEffect(()=>{setItens(vazio());setElegivel(false);setAviso('');setSalvando(false)},[identidade])
 const confirmar=async()=>{
  if(salvando||!aplicavel||!elegivel||total===null)return
  const id=crypto.randomUUID(),em=new Date().toISOString();let aplicado=false
  setSalvando(true);setAviso('')
  try{update(atual=>{if(identidadeCondutas(numero,setor,atual)!==identidade)return atual;const novo=registrarBps(atual,itens,elegivel,profissional,em,id);aplicado=novo!==atual;return novo})
   if(!aplicado){setAviso('O contexto mudou. Confira o paciente e a ventilação.');return}
   const ok=confirmarSalvamento?await confirmarSalvamento(atual=>!!atual.avaliacoesBpsP6?.some(a=>a.id===id)):false
   if(identidadeAtiva.current!==identidade)return
   setAviso(ok?'BPS confirmado e salvo no banco.':'BPS confirmado no prontuário; aguardando confirmação do salvamento automático.')
  }catch{if(identidadeAtiva.current===identidade)setAviso('Não foi possível confirmar o salvamento. Confira antes de repetir.')}finally{if(identidadeAtiva.current===identidade)setSalvando(false)}
 }
 if(!emVentilacaoMecanica(s))return null
 return <section aria-label="Avaliação BPS no bundle" className="space-y-2 rounded border bg-card p-2 text-xs">
  <div className="flex items-center justify-between gap-2"><b>DOR · BPS</b><span>BPS registrado: <b>{s.bps||'—'}</b></span></div>
  <details><summary className="cursor-pointer font-semibold">Consultar e pontuar BPS</summary><div className="space-y-2 pt-2" data-p6-acoes="bloco">
   <p>BPS para adulto em ventilação invasiva, sem autorrelato confiável e com comportamentos observáveis. Se consegue comunicar dor, preferir autorrelato; sem VM invasiva, utilizar escala apropriada.</p>
   <div className="grid gap-2 md:grid-cols-3">{ITENS_BPS.map(item=><fieldset key={item.id} className="min-w-0 rounded border p-2"><legend className="px-1 font-semibold">{item.nome}</legend>{item.opcoes.map((texto,i)=><label key={i} className="flex min-h-10 cursor-pointer items-start gap-2 rounded px-1 py-2"><input type="radio" name={'bps-'+numero+'-'+item.id} checked={itens[item.id]===String(i+1)} onClick={()=>{setItens(v=>({...v,[item.id]:v[item.id]===String(i+1)?'':String(i+1)}));setElegivel(false);setAviso('')}} onChange={()=>{}}/><span><b>{i+1}</b> · {texto}</span></label>)}</fieldset>)}</div>
   <output className="block rounded border bg-primary/5 p-2 font-semibold">{total===null?'Selecione os três itens.':'BPS calculado: '+total+'/12 · prévia ainda não confirmada'}</output>
   {!aplicavel&&<p role="status">BPS invasiva não aplicável ao suporte ou à faixa etária registrada. A tabela permanece disponível para consulta.</p>}
   <label className="flex items-start gap-2"><input type="checkbox" disabled={!aplicavel} checked={elegivel} onChange={e=>setElegivel(e.target.checked)}/><span>Confirmei adulto, ausência de autorrelato confiável e comportamentos observáveis, sem bloqueio neuromuscular ou outro impedimento à avaliação.</span></label>
   <button type="button" disabled={salvando||!aplicavel||!elegivel||total===null} onClick={()=>void confirmar()} className="rounded border bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{salvando?'Confirmando…':'Confirmar BPS no prontuário'}</button>
   {total!==null&&aplicavel&&<p>{orientacaoBps(total)}</p>}
   <details><summary className="cursor-pointer">Fontes</summary><a className="block underline" href="https://sccm.org/SCCM/media/SCCM/PDFs/Pain-Behavioral-Pain-Scale_1.pdf" target="_blank" rel="noreferrer">BPS · Payen / SCCM</a><a className="block underline" href="https://sccm.org/clinical-resources/guidelines/guidelines/guidelines-for-the-prevention-and-management-of-pa" target="_blank" rel="noreferrer">PADIS · avaliação e tratamento da dor</a></details>
  </div></details>{aviso&&<p role="status">{aviso}</p>}
  {s.bps&&aplicavel&&<details><summary className="cursor-pointer font-semibold">Orientações para reavaliação</summary><p className="pt-1">{orientacaoBps(Number(s.bps))} Conferir também o RASS atual e a meta individual registrada; dor e sedação são avaliações distintas.</p>{orientacaoRass(s.rass,s.p6Integracoes?.rassMeta||'')&&<p className="pt-1">{orientacaoRass(s.rass,s.p6Integracoes?.rassMeta||'')}</p>}</details>}
 </section>
}
