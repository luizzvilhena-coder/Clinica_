'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {currentLab} from '@/lib/lab-history'
import {PROTOCOLOS_MACEDO,type ProtocoloPaciente} from '@/lib/protocolos-macedo'
import {DETALHES_PROTOCOLOS} from '@/lib/protocolos-macedo-detalhes'
import {ProtocolosClinicos,type Registro} from './protocolos-avancados/ProtocolosClinicos'
import {PROTOCOLS} from './protocolos-avancados/engine'
import {ultimaAvaliacao} from './protocolos-avancados/legacy-adapter'

const nome=(tipo:string)=>PROTOCOLOS_MACEDO.find(x=>x.id===tipo)?.nome||PROTOCOLS[tipo]?.name||tipo
const data=(iso:string)=>{const d=new Date(iso);return Number.isNaN(d.valueOf())?iso:d.toLocaleString('pt-BR')}
const normal=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const numero=(valor:string|number|undefined)=>{const x=String(valor??'').replace(',','.').trim();return x&&Number.isFinite(Number(x))?x:''}

/** Somente valores medidos e explícitos do leito entram como ponto de partida; nunca supõe normalidade. */
function dadosDoLeito(s:LeitoState):Record<string,string>{
 const lab=currentLab(s),ultPa=s.paAfericoes?.at(-1),ultFc=s.fcAfericoes?.at(-1)
 const valores:Record<string,string>={
  weight:numero(s.peso),age:numero(s.idade),sbp:numero(ultPa?.pas),dbp:numero(ultPa?.pad),
  hr:numero(ultFc),spo:numero(s.spo2),rr:numero(s.fr),temp:numero(s.temp),
  glucose:numero(s.glicemiaValor),lactate:numero(s.lactato),
  creat:numero(lab.creat),na:numero(lab.sodio),k:numero(lab.potassio),urea:numero(lab.ureia),
 }
 return Object.fromEntries(Object.entries(valores).filter(([,v])=>v))
}

export function ProtocolosMacedo({s,update,profissional,somenteLeitura=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;profissional:string;somenteLeitura?:boolean}){
 const [busca,setBusca]=useState('')
 const [listaAberta,setListaAberta]=useState(false)
 const [selecionado,setSelecionado]=useState('')
 const [versao,setVersao]=useState(0)
 const registros=s.protocolosMacedo||[]
 const ativos=registros.filter(x=>x.status==='ativo')
 const encerrados=registros.filter(x=>x.status!=='ativo'&&x.status!=='descartado')
 const atual=registros.find(x=>x.id===selecionado)
 const disponiveis=PROTOCOLOS_MACEDO.filter(x=>normal(x.nome+' '+x.busca).includes(normal(busca)))
 const entrar=(tipo:string)=>{
  if(tipo==='delirium'){
   const el=document.querySelector<HTMLDetailsElement>('[id$="-topico-3"]')
   if(el){el.open=true;el.scrollIntoView({behavior:'smooth',block:'start'})}
   setListaAberta(false);setBusca('')
   return
  }
  const existente=ativos.find(x=>x.tipo===tipo)
  if(existente){setSelecionado(existente.id);setVersao(v=>v+1);setListaAberta(false);setBusca('');return}
  if(somenteLeitura||!PROTOCOLS[tipo])return
  const em=new Date().toISOString(),id=crypto.randomUUID()
  update(leito=>({...leito,protocolosMacedo:[...(leito.protocolosMacedo||[]),{
   id,tipo,status:'ativo',iniciadoEm:em,atualizadoEm:em,autor:profissional||'Não informado',
   etapaAtual:'0',registros:{},dados:{},series:{},eventos:[{em,autor:profissional||'Não informado',acao:'Protocolo iniciado'}],
  }]}))
  setSelecionado(id);setVersao(v=>v+1);setListaAberta(false);setBusca('')
 }
 const salvar=(registro:Registro)=>{
  if(!atual||atual.status!=='ativo'||somenteLeitura)return
  const em=new Date().toISOString(),chave='avaliacao_'+em.replace(/\W/g,'')+'_'+crypto.randomUUID().slice(0,8)
  update(leito=>({...leito,protocolosMacedo:(leito.protocolosMacedo||[]).map(p=>p.id!==atual.id?p:{
   ...p,atualizadoEm:em,etapaAtual:String(registro.etapa),
   registros:{...Object.fromEntries(Object.entries(p.registros).filter(([k])=>k!=='avaliacao_rascunho')),[chave]:{resposta:'Avaliação objetiva registrada',nota:JSON.stringify({versao:1,etapa:registro.etapa,valores:registro.valores,escores:registro.escores,eventos:registro.eventos}),em,autor:profissional||p.autor}},
   eventos:[...(p.eventos||[]),{em,autor:profissional||p.autor,acao:'Avaliação registrada'}],
  })}))
 }
 const salvarRascunho=(registro:Registro)=>{
  if(!atual||atual.status!=='ativo'||somenteLeitura)return
  const em=new Date().toISOString()
  update(leito=>({...leito,protocolosMacedo:(leito.protocolosMacedo||[]).map(p=>p.id!==atual.id?p:{
   ...p,atualizadoEm:em,etapaAtual:String(registro.etapa),
   registros:{...p.registros,avaliacao_rascunho:{resposta:'Rascunho automático',nota:JSON.stringify({versao:1,etapa:registro.etapa,valores:registro.valores,escores:registro.escores,eventos:registro.eventos}),em,autor:profissional||p.autor}},
  })}))
 }
 const fechar=(p:ProtocoloPaciente)=>{
  if(somenteLeitura||p.status!=='ativo'||!window.confirm('Concluir '+nome(p.tipo)+'? A avaliação continuará no histórico.'))return
  const em=new Date().toISOString()
  update(leito=>({...leito,protocolosMacedo:(leito.protocolosMacedo||[]).map(x=>x.id!==p.id?x:{...x,status:'concluido',encerradoEm:em,atualizadoEm:em,eventos:[...(x.eventos||[]),{em,autor:profissional||p.autor,acao:'Protocolo concluído'}]})}))
  setSelecionado('');setVersao(v=>v+1)
 }
 const excluir=(p:ProtocoloPaciente)=>{
  if(somenteLeitura||!window.confirm('Excluir definitivamente este registro de '+nome(p.tipo)+'? Esta ação remove também as avaliações e não poderá ser desfeita.'))return
  update(leito=>({...leito,protocolosMacedo:(leito.protocolosMacedo||[]).filter(x=>x.id!==p.id)}))
  if(selecionado===p.id)setSelecionado('')
  setVersao(v=>v+1)
 }
 const previa=atual?ultimaAvaliacao(atual):null
 const inicial:Partial<Registro>|undefined=atual?{
  id:atual.id,tipo:atual.tipo,autor:atual.autor,inicio:atual.iniciadoEm,
  etapa:previa?.etapa??(Number(atual.etapaAtual)||0),
  valores:previa?.valores??dadosDoLeito(s),escores:previa?.escores??{},eventos:previa?.eventos??[],
 }:undefined
 return <div className="space-y-3 px-3 pb-3 text-sm">
  <div className="rounded border bg-background p-2">
   <button type="button" aria-expanded={listaAberta} aria-controls="lista-protocolos-macedo" onClick={()=>setListaAberta(x=>!x)} className="flex w-full items-center justify-between rounded border px-3 py-2 text-left text-sm font-semibold"><span>{atual?nome(atual.tipo):'Selecionar protocolo clínico'}</span><span aria-hidden="true">{listaAberta?'▴':'▾'}</span></button>
   {listaAberta&&<div id="lista-protocolos-macedo" className="mt-2 space-y-1"><input autoFocus className="w-full rounded border bg-background p-2 text-sm" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar SCA, AVC, choque..." aria-label="Buscar protocolo"/><div className="max-h-56 space-y-1 overflow-y-auto overscroll-contain">{disponiveis.map(p=><button key={p.id} type="button" disabled={somenteLeitura&&p.id!=='delirium'} onClick={()=>entrar(p.id)} className="block w-full rounded border bg-background px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50">{p.nome}{p.id==='delirium'&&<span className="block text-xs text-muted-foreground">Abre o CAM-ICU já existente</span>}</button>)}{!disponiveis.length&&<p className="p-2 text-xs text-muted-foreground">Nenhum protocolo encontrado.</p>}</div></div>}
  </div>
  {!!ativos.length&&<div className="space-y-1 rounded border p-2"><b className="text-xs">Em andamento</b>{ativos.map(p=><div key={p.id} className="flex flex-wrap items-center gap-1"><button type="button" className={'flex-1 rounded border p-2 text-left text-xs '+(selecionado===p.id?'bg-primary text-primary-foreground':'')} onClick={()=>{setSelecionado(p.id);setVersao(v=>v+1)}}>{nome(p.tipo)} · {data(p.atualizadoEm)}</button><button type="button" disabled={somenteLeitura} onClick={()=>excluir(p)} className="rounded border px-2 py-2 text-xs disabled:opacity-50" aria-label={'Descartar teste de '+nome(p.tipo)}>Descartar teste</button></div>)}</div>}
  {atual?.status==='ativo'&&PROTOCOLS[atual.tipo]&&<section className="space-y-2">
   <a className="inline-block text-xs text-primary underline" href={PROTOCOLOS_MACEDO.find(x=>x.id===atual.tipo)?.fonte} target="_blank" rel="noopener noreferrer">Consultar fonte clínica de {nome(atual.tipo)}</a>
   <ProtocolosClinicos key={atual.id+'-'+versao} tipoInicial={atual.tipo} profissional={profissional} somenteLeitura={somenteLeitura} initial={inicial} onSave={salvar} onDraft={salvarRascunho}/>
   {!!Object.values(atual.dados||{}).filter(Boolean).length&&<details className="rounded border p-2 text-xs"><summary className="cursor-pointer font-semibold">Dados preservados da versão anterior</summary><div className="mt-2 space-y-1">{Object.entries(atual.dados||{}).filter(([,v])=>v).map(([k,v])=>{const [blocoId,campoId]=k.split('.');const campo=DETALHES_PROTOCOLOS[atual.tipo]?.find(b=>b.id===blocoId)?.campos.find(c=>c.id===campoId);return <p key={k}><b>{campo?.rotulo||k}:</b> {v}</p>})}</div></details>}
   <button type="button" disabled={somenteLeitura} className="rounded border px-3 py-2 text-xs disabled:opacity-50" onClick={()=>fechar(atual)}>Concluir e arquivar no histórico</button>
  </section>}
  {!!encerrados.length&&<details className="rounded border p-2"><summary className="cursor-pointer text-xs font-semibold">Histórico de protocolos concluídos ({encerrados.length})</summary>
   <div className="mt-2 space-y-1">{encerrados.map(p=><div key={p.id} className="flex items-center gap-1"><button type="button" onClick={()=>{setSelecionado(p.id);setVersao(v=>v+1)}} className="flex-1 rounded border p-2 text-left text-xs">{nome(p.tipo)} · {p.autor} · {data(p.atualizadoEm)}</button><button type="button" disabled={somenteLeitura} onClick={()=>excluir(p)} className="rounded border p-2 text-xs disabled:opacity-50">Excluir</button></div>)}</div>
  </details>}
  {registros.some(x=>x.status==='descartado')&&!somenteLeitura&&<button type="button" className="text-xs underline" onClick={()=>{if(!window.confirm('Excluir definitivamente os protocolos descartados neste leito? Os registros não poderão ser recuperados.'))return;update(leito=>({...leito,protocolosMacedo:(leito.protocolosMacedo||[]).filter(x=>x.status!=='descartado')}));if(atual?.status==='descartado')setSelecionado('')}}>Excluir descartados antigos deste leito</button>}
  {atual?.status!=='ativo'&&atual&&<div className="rounded border p-2 text-xs"><b>{nome(atual.tipo)} · {atual.status}</b><p>{atual.autor} · {data(atual.atualizadoEm)}</p><details className="mt-1"><summary>Ver avaliações anteriores ({Object.keys(atual.registros||{}).length})</summary><div className="mt-2 space-y-1">{Object.values(atual.registros||{}).map((r,i)=><p key={i} className="rounded border p-2">{data(r.em)} · {r.autor} · {r.resposta}</p>)}</div></details></div>}
 </div>
}
