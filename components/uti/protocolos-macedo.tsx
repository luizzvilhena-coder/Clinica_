'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {PROTOCOLOS_MACEDO,APOIO_PROTOCOLO,definicaoProtocolo,type ProtocoloPaciente} from '@/lib/protocolos-macedo'

function EscoresApoio({tipo,onInserir}:{tipo:string;onInserir:(texto:string)=>void}){
 const [heart,setHeart]=useState<Record<string,string>>({})
 const campos=['História','ECG','Idade','Fatores de risco','Troponina']
 const completo=campos.every(x=>heart[x]!==undefined)
 const total=campos.reduce((n,x)=>n+Number(heart[x]||0),0)
 if(tipo!=='sca'&&tipo!=='tep'&&tipo!=='hda'&&tipo!=='avc')return null
 return <details className="rounded border bg-background p-2 text-xs"><summary className="cursor-pointer font-bold">Escores — registrar componentes e interpretação</summary>
  {tipo==='sca'&&<div className="mt-2 space-y-2"><p>HEART apoia a avaliação inicial de dor torácica. Cada componente recebe 0, 1 ou 2 pontos conforme a diretriz; confira os critérios antes de atribuir. GRACE e TIMI têm finalidade prognóstica diferente e podem ser registrados na observação da etapa.</p><div className="grid gap-1 sm:grid-cols-2">{campos.map(x=><label key={x}>{x}<select aria-label={'HEART '+x} value={heart[x]??''} onChange={ev=>setHeart(v=>({...v,[x]:ev.target.value}))} className="ml-1 rounded border bg-background p-1"><option value="">—</option><option value="0">0</option><option value="1">1</option><option value="2">2</option></select></label>)}</div>{completo&&<p className="font-bold">HEART = {total}/10 · resultado de apoio, sujeito à avaliação clínica e à troponina seriada.</p>}<button type="button" disabled={!completo} onClick={()=>onInserir('HEART '+total+'/10 (História '+heart['História']+', ECG '+heart.ECG+', Idade '+heart.Idade+', Fatores de risco '+heart['Fatores de risco']+', Troponina '+heart.Troponina+').')} className="rounded border px-2 py-1 disabled:opacity-40">Inserir no registro da etapa</button></div>}
  {tipo==='tep'&&<p className="mt-2">Wells estima probabilidade pré-teste e orienta a escolha da investigação. PESI/sPESI estimam prognóstico depois da confirmação; registre componentes e resultado na etapa correspondente. Não interprete dímero D sem a probabilidade clínica.</p>}
  {tipo==='hda'&&<p className="mt-2">Registre os componentes do Glasgow-Blatchford antes da endoscopia. O Rockall completo inclui achados endoscópicos. O número isolado não substitui estabilidade e sangramento ativo.</p>}
  {tipo==='avc'&&<p className="mt-2">Registre itens e total do NIHSS após exame neurológico. O total descreve a gravidade do déficit; elegibilidade para reperfusão exige avaliação específica.</p>}
 </details>
}

export function ProtocolosMacedo({s,update,profissional,somenteLeitura=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;profissional:string;somenteLeitura?:boolean}){
 const [busca,setBusca]=useState('')
 const [selecionado,setSelecionado]=useState('')
 const [nota,setNota]=useState('')
 const [resposta,setResposta]=useState('')
 const [motivo,setMotivo]=useState('')
 const registros=s.protocolosMacedo||[]
 const ativo=registros.find(p=>p.id===selecionado)
 const def=ativo?definicaoProtocolo(ativo.tipo):undefined
 const etapa=def?.etapas.find(x=>x.id===ativo?.etapaAtual)
 const ultima=def?.etapas.at(-1)
 const podeConcluir=Boolean(ultima&&ativo?.registros[ultima.id]&&!/pendente|indefinid/i.test(ativo.registros[ultima.id].resposta))
 const encontrados=PROTOCOLOS_MACEDO.filter(p=>(p.nome+' '+p.busca).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(busca.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()))
 const mudar=(id:string,fn:(p:ProtocoloPaciente)=>ProtocoloPaciente)=>update(st=>({...st,protocolosMacedo:(st.protocolosMacedo||[]).map(p=>p.id===id?fn(p):p)}))
 const iniciar=(tipo:string)=>{
  const existente=registros.find(p=>p.tipo===tipo&&p.status==='ativo')
  if(existente){setSelecionado(existente.id);return}
  const p=definicaoProtocolo(tipo);if(!p)return
  if(!window.confirm('Iniciar '+p.nome+' neste paciente? O protocolo ficará ativo nas Condutas até você encerrá-lo.'))return
  const agora=new Date().toISOString(),id=crypto.randomUUID()
  update(st=>({...st,protocolosMacedo:[...(st.protocolosMacedo||[]),{id,tipo,status:'ativo',iniciadoEm:agora,atualizadoEm:agora,autor:profissional||'Não informado',etapaAtual:p.etapas[0].id,registros:{}}]}))
  setSelecionado(id);setNota('');setResposta('')
 }
 const registrar=()=>{
  if(!ativo||!def||!etapa||!resposta)return
  const agora=new Date().toISOString(),proximo=etapa.proximos?.[resposta]||def.etapas[def.etapas.findIndex(x=>x.id===etapa.id)+1]?.id||etapa.id
  mudar(ativo.id,p=>({...p,atualizadoEm:agora,etapaAtual:proximo,registros:{...p.registros,[etapa.id]:{resposta,nota:nota.trim(),em:agora,autor:profissional||'Não informado'}}}))
  setNota('');setResposta('')
 }
 const encerrar=(status:'concluido'|'descartado'|'interrompido')=>{
  if(!ativo||!motivo.trim())return
  if(status==='concluido'&&(!podeConcluir||(ativo.tipo==='me'&&def?.etapas.some(x=>!ativo.registros[x.id]||/pendente/i.test(ativo.registros[x.id].resposta)))))return
  const agora=new Date().toISOString()
  mudar(ativo.id,p=>({...p,status,encerradoEm:agora,atualizadoEm:agora,motivo:motivo.trim()}));setMotivo('')
 }
 return <div className="space-y-3 px-3 pb-3 text-sm">
  <p className="text-xs text-muted-foreground">Busque um protocolo e confirme o início neste paciente. Cada resposta fica registrada com profissional e horário; nenhuma etapa é executada automaticamente.</p>
  <label className="block text-xs font-semibold">Pesquisar protocolo<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome ou sigla: SCA, TEP, sepse..." className="mt-1 w-full rounded border bg-background p-2"/></label>
  <div className="grid max-h-44 grid-cols-1 gap-1 overflow-auto sm:grid-cols-2">{encontrados.map((p,i)=><button type="button" key={p.id} disabled={somenteLeitura} className={"rounded border p-2 text-left font-semibold transition-colors hover:border-sky-500 disabled:opacity-60 "+(i%2===0?"border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100":"border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-100")} onClick={()=>iniciar(p.id)}>{p.nome}<span className="block text-[10px] text-muted-foreground">{p.versao}</span></button>)}</div>
  {!!registros.length&&<div className="flex flex-wrap gap-1">{registros.map(p=><button type="button" key={p.id} onClick={()=>{setSelecionado(p.id);setResposta('');setNota('')}} className={'rounded border px-2 py-1 text-xs '+(p.id===selecionado?'bg-primary text-primary-foreground':'')}>{definicaoProtocolo(p.tipo)?.nome||p.tipo} · {p.status}</button>)}</div>}
  {ativo&&def&&<div className="space-y-2 rounded border border-sky-300 bg-slate-50 p-3 dark:border-sky-800 dark:bg-slate-900">
   <div className="flex flex-wrap items-center justify-between gap-1"><strong>{def.nome}</strong><a href={def.fonte} target="_blank" rel="noopener noreferrer" className="text-xs underline">Fonte: {def.versao}</a></div>
   <p className="text-xs">Iniciado: {new Date(ativo.iniciadoEm).toLocaleString('pt-BR')} · {ativo.autor} · {ativo.status}</p>
   {APOIO_PROTOCOLO[ativo.tipo]&&<details className="rounded border bg-background p-2" open><summary className="cursor-pointer font-bold">Guia clínico · avaliação, exames, escores e horários</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{(['avaliar','exames','escores','tempos'] as const).map((k,i)=><section key={k} className={"rounded border p-2 text-xs "+(i%2===0?"bg-white dark:bg-slate-950":"bg-sky-100 dark:bg-sky-950/60")}><b>{k==='avaliar'?'O que avaliar':k==='exames'?'Exames e resultados':k==='escores'?'Escores e significado':'Marcos de tempo'}</b><ul className="mt-1 list-disc space-y-1 pl-4">{APOIO_PROTOCOLO[ativo.tipo][k].map(x=><li key={x}>{x}</li>)}</ul></section>)}</div></details>}
   <EscoresApoio key={ativo.id} tipo={ativo.tipo} onInserir={texto=>setNota(v=>(v? v+'\n':'')+texto)}/>
   <ol className="space-y-1 text-xs">{def.etapas.map((x,i)=><li key={x.id} className={"rounded border p-1.5 "+(i%2===0?"bg-white dark:bg-slate-950":"bg-sky-100 dark:bg-sky-950/60")}><b>{x.titulo}</b> · {ativo.registros[x.id]?ativo.registros[x.id].resposta+' — '+new Date(ativo.registros[x.id].em).toLocaleString('pt-BR')+' · '+ativo.registros[x.id].autor:x.id===etapa?.id?'Etapa atual':'Não registrada'}{ativo.registros[x.id]?.nota&&<p className="whitespace-pre-wrap">{ativo.registros[x.id].nota}</p>}</li>)}</ol>
   {ativo.status==='ativo'&&etapa&&<div className="space-y-2 rounded border bg-background p-2"><b>{etapa.titulo}</b><p>{etapa.pergunta}</p><p className="text-xs text-muted-foreground">Responda com base na avaliação atual. Anote o resultado, unidade, horário e justificativa antes de confirmar.</p>{etapa.detalhe&&<p className="text-xs text-muted-foreground">{etapa.detalhe}</p>}<select aria-label="Resposta da etapa" value={resposta} disabled={somenteLeitura} onChange={e=>setResposta(e.target.value)} className="w-full rounded border bg-background p-2"><option value="">Selecione a resposta</option>{etapa.opcoes.map(x=><option key={x}>{x}</option>)}</select><textarea aria-label="Evidência e observações da etapa" value={nota} disabled={somenteLeitura} onChange={e=>setNota(e.target.value)} placeholder="Resultado, horário, fonte do dado, justificativa ou pendência" className="min-h-20 w-full rounded border bg-background p-2"/><div className="flex flex-wrap gap-2"><button type="button" disabled={!resposta||somenteLeitura} onClick={registrar} className="rounded bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50">Confirmar etapa</button><button type="button" disabled={somenteLeitura||!ativo.registros[etapa.id]&&Object.keys(ativo.registros).length===0} onClick={()=>{const anteriores=Object.entries(ativo.registros).sort((a,b)=>b[1].em.localeCompare(a[1].em));const anterior=anteriores.find(([id])=>id!==etapa.id)?.[0];if(anterior)mudar(ativo.id,p=>({...p,etapaAtual:anterior}))}} className="rounded border px-3 py-2 disabled:opacity-40">Voltar e revisar</button></div></div>}
   {ativo.status==='ativo'&&!somenteLeitura&&<div className="space-y-1 border-t pt-2"><input aria-label="Motivo de encerramento" value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder="Motivo e decisão clínica para encerrar" className="w-full rounded border bg-background p-2"/><div className="flex flex-wrap gap-1">{(['concluido','descartado','interrompido'] as const).map(x=><button type="button" key={x} disabled={!motivo.trim()||(x==='concluido'&&(!podeConcluir||(ativo.tipo==='me'&&def.etapas.some(y=>!ativo.registros[y.id]||/pendente/i.test(ativo.registros[y.id].resposta)))))} onClick={()=>encerrar(x)} className="rounded border px-2 py-1 text-xs disabled:opacity-40">{x==='concluido'?'Concluir':x==='descartado'?'Descartar':'Interromper'}</button>)}</div></div>}
  </div>}
 </div>
}
