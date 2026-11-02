'use client'
import {useState,type ChangeEvent} from 'react'
import type {LeitoState} from '@/lib/uti'
import {PROTOCOLOS_MACEDO,APOIO_PROTOCOLO,definicaoProtocolo,type ProtocoloPaciente} from '@/lib/protocolos-macedo'
import {DETALHES_PROTOCOLOS,CAMPOS_ESCORE,calcularApoio,type CampoClinico,type BlocoClinico} from '@/lib/protocolos-macedo-detalhes'

const mostrarData=(iso:string)=>{try{return new Date(iso).toLocaleString('pt-BR')}catch{return iso}}
const normalizar=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()

function Campo({campo,valor,onChange,desabilitado}:{campo:CampoClinico;valor:string;onChange:(v:string)=>void;desabilitado:boolean}){
 const comum={id:campo.id,disabled:desabilitado,value:valor,onChange:(e:ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>onChange(e.target.value),className:'mt-1 w-full rounded border bg-background px-2 py-2 text-sm disabled:opacity-60'}
 return <label className="block min-w-0 text-xs font-medium">{campo.rotulo}{campo.unidade&&<span className="ml-1 font-normal text-muted-foreground">({campo.unidade})</span>}
  {campo.tipo==='selecao'?<select {...comum}><option value="">Não informado</option>{campo.opcoes?.map(x=><option key={x} value={x}>{x}</option>)}</select>:campo.tipo==='longo'?<textarea {...comum} rows={3}/>:<input {...comum} type={campo.tipo==='datahora'?'datetime-local':'text'} inputMode={campo.tipo==='numero'?'decimal':undefined}/>}
  {campo.ajuda&&<span className="block font-normal text-muted-foreground">{campo.ajuda}</span>}
 </label>
}

export function ProtocolosMacedo({s,update,profissional,somenteLeitura=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;profissional:string;somenteLeitura?:boolean}){
 const [busca,setBusca]=useState('')
 const [selecionado,setSelecionado]=useState('')
 const [blocoSelecionado,setBlocoSelecionado]=useState('')
 const [seriesDraft,setSeriesDraft]=useState<Record<string,Record<string,string>>>({})
 const [edicaoSerie,setEdicaoSerie]=useState<Record<string,number>>({})
 const [motivo,setMotivo]=useState('')
 const registros=s.protocolosMacedo||[]
 const ativo=registros.find(p=>p.id===selecionado)
 const def=ativo?definicaoProtocolo(ativo.tipo):undefined
 const blocos=ativo?DETALHES_PROTOCOLOS[ativo.tipo]||[]:[]
 const bloco=blocos.find(x=>x.id===blocoSelecionado)||blocos[0]
 const encontrados=PROTOCOLOS_MACEDO.filter(p=>normalizar(p.nome+' '+p.busca).includes(normalizar(busca)))
 const mudar=(id:string,fn:(p:ProtocoloPaciente)=>ProtocoloPaciente)=>update(st=>({...st,protocolosMacedo:(st.protocolosMacedo||[]).map(p=>p.id===id?fn(p):p)}))
 const evento=(acao:string,blocoId?:string)=>({em:new Date().toISOString(),autor:profissional||'Não informado',acao,bloco:blocoId})
 const iniciar=(tipo:string)=>{
  const existente=registros.find(p=>p.tipo===tipo&&p.status==='ativo')
  if(existente){setSelecionado(existente.id);setBlocoSelecionado(existente.etapaAtual);return}
  const p=definicaoProtocolo(tipo);if(!p||!window.confirm('Iniciar '+p.nome+' neste paciente? O protocolo ativo aparecerá nas Condutas.'))return
  const agora=new Date().toISOString(),id=crypto.randomUUID(),primeiro=DETALHES_PROTOCOLOS[tipo]?.[0]?.id||p.etapas[0].id
  update(st=>({...st,protocolosMacedo:[...(st.protocolosMacedo||[]),{id,tipo,status:'ativo',iniciadoEm:agora,atualizadoEm:agora,autor:profissional||'Não informado',etapaAtual:primeiro,registros:{},dados:{},series:{},eventos:[{em:agora,autor:profissional||'Não informado',acao:'Protocolo iniciado'}]}]}))
  setSelecionado(id);setBlocoSelecionado(primeiro);setMotivo('')
 }
 const abrir=(p:ProtocoloPaciente,x:BlocoClinico)=>{setBlocoSelecionado(x.id);if(p.status==='ativo'&&!somenteLeitura)mudar(p.id,v=>({...v,etapaAtual:x.id,atualizadoEm:new Date().toISOString()}))}
 const atualizarCampo=(p:ProtocoloPaciente,chave:string,valor:string)=>mudar(p.id,v=>({...v,atualizadoEm:new Date().toISOString(),dados:{...(v.dados||{}),[chave]:valor}}))
 const atualizarSerie=(blocoId:string,campo:string,valor:string)=>setSeriesDraft(v=>({...v,[blocoId]:{...(v[blocoId]||{}),[campo]:valor}}))
 const salvarSerie=(p:ProtocoloPaciente,x:BlocoClinico)=>{
  const item=seriesDraft[x.id]||{};if(!Object.values(item).some(v=>v.trim()))return
  const pos=edicaoSerie[x.id];const acao=pos===undefined?'Registro seriado adicionado':'Registro seriado corrigido'
  mudar(p.id,v=>{const serie=[...(v.series?.[x.id]||[])];if(pos===undefined)serie.push(item);else serie[pos]=item;return {...v,etapaAtual:x.id,atualizadoEm:new Date().toISOString(),series:{...(v.series||{}),[x.id]:serie},eventos:[...(v.eventos||[]),evento(acao,x.id)]}})
  setSeriesDraft(v=>({...v,[x.id]:{}}));setEdicaoSerie(v=>{const a={...v};delete a[x.id];return a})
 }
 const apagarSerie=(p:ProtocoloPaciente,x:BlocoClinico,pos:number)=>{
  if(!window.confirm('Remover este registro da série?'))return
  mudar(p.id,v=>({...v,atualizadoEm:new Date().toISOString(),series:{...(v.series||{}),[x.id]:(v.series?.[x.id]||[]).filter((_,i)=>i!==pos)},eventos:[...(v.eventos||[]),evento('Registro seriado removido',x.id)]}))
 }
 const encerrar=(status:'concluido'|'descartado'|'interrompido')=>{
  if(!ativo||!motivo.trim())return
  const dados=Object.values(ativo.dados||{}).some(Boolean)||Object.values(ativo.series||{}).some(v=>v.length)
  if(status==='concluido'&&!dados)return
  if(status==='concluido'&&ativo.tipo==='me'&&['prerequisitos.lesao','exames.medico1','exames.medico2','apneia.resultado','complementar.laudo','complementar.termo'].some(k=>!ativo.dados?.[k]))return
  const agora=new Date().toISOString()
  mudar(ativo.id,p=>({...p,status,encerradoEm:agora,atualizadoEm:agora,motivo:motivo.trim(),eventos:[...(p.eventos||[]),evento('Protocolo '+status+': '+motivo.trim())]}));setMotivo('')
 }
 const campoGrid=(campos:CampoClinico[],valor:(campo:CampoClinico)=>string,alterar:(campo:CampoClinico,v:string)=>void,desabilitado:boolean)=>
  <div className="grid gap-2 sm:grid-cols-2">{campos.map(c=><Campo key={c.id} campo={c} valor={valor(c)} onChange={v=>alterar(c,v)} desabilitado={desabilitado}/>)}</div>
 const resultados=ativo?calcularApoio(ativo.tipo,ativo.dados||{}):[]
 return <div className="space-y-3 px-3 pb-3 text-sm">
  <p className="text-xs text-muted-foreground">Ficha clínica do paciente, com dados, séries e decisões próprias de cada quadro. Confira os cálculos e as fontes antes de registrar a conduta.</p>
  <label className="block text-xs font-semibold">Pesquisar protocolo<input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="SCA, TEP, sepse, choque..." className="mt-1 w-full rounded border bg-background p-2"/></label>
  <div className="grid max-h-44 grid-cols-1 gap-1 overflow-auto sm:grid-cols-2">{encontrados.map(p=><button type="button" key={p.id} disabled={somenteLeitura} className="rounded border p-2 text-left disabled:opacity-60" onClick={()=>iniciar(p.id)}>{p.nome}<span className="block text-[10px] text-muted-foreground">{p.versao}</span></button>)}</div>
  {!!registros.length&&<div className="flex flex-wrap gap-1">{registros.map(p=><button type="button" key={p.id} onClick={()=>{setSelecionado(p.id);setBlocoSelecionado(p.etapaAtual);setMotivo('')}} className={'rounded border px-2 py-1 text-xs '+(p.id===selecionado?'bg-primary text-primary-foreground':'')}>{definicaoProtocolo(p.tipo)?.nome||p.tipo} · {p.status}</button>)}</div>}
  {ativo&&def&&<section className="space-y-3 rounded border border-primary/30 bg-primary/5 p-3">
   <header className="flex flex-wrap items-start justify-between gap-1"><div><strong>{def.nome}</strong><p className="text-xs">Iniciado {mostrarData(ativo.iniciadoEm)} · {ativo.autor} · {ativo.status}</p></div><a href={def.fonte} target="_blank" rel="noopener noreferrer" className="text-xs underline">Fonte: {def.versao}</a></header>
   <div className="flex gap-1 overflow-x-auto pb-1" aria-label="Partes do protocolo">{blocos.map((x,i)=>{const preenchido=Object.keys(ativo.dados||{}).some(k=>k.startsWith(x.id+'.')&&ativo.dados?.[k])||Boolean(ativo.series?.[x.id]?.length);return <button type="button" key={x.id} onClick={()=>abrir(ativo,x)} className={'shrink-0 rounded border px-2 py-2 text-xs '+(x.id===bloco?.id?'bg-primary text-primary-foreground':'bg-background')}>{i+1}. {x.titulo}{preenchido?' ✓':''}</button>})}</div>
   {bloco&&<div className="space-y-3 rounded border bg-background p-3"><h3 className="font-bold">{bloco.titulo}</h3><p className="text-xs text-muted-foreground">{bloco.orientacao}</p>{bloco.atencao&&<p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-950">{bloco.atencao}</p>}
    {bloco.serie?<><div className="space-y-1">{(ativo.series?.[bloco.id]||[]).map((item,i)=><div key={i} className="rounded border p-2 text-xs"><div className="flex items-start justify-between gap-2"><b>Registro {i+1}</b>{ativo.status==='ativo'&&!somenteLeitura&&<span className="flex gap-2"><button type="button" className="underline" onClick={()=>{setSeriesDraft(v=>({...v,[bloco.id]:{...item}}));setEdicaoSerie(v=>({...v,[bloco.id]:i}))}}>Editar</button><button type="button" className="underline" onClick={()=>apagarSerie(ativo,bloco,i)}>Remover</button></span>}</div><p className="whitespace-pre-wrap">{bloco.campos.filter(c=>item[c.id]).map(c=>c.rotulo+': '+item[c.id]+(c.unidade?' '+c.unidade:'')).join(' · ')}</p></div>)}</div>
     {ativo.status==='ativo'&&!somenteLeitura&&<div className="space-y-2 rounded border p-2">{campoGrid(bloco.campos,c=>seriesDraft[bloco.id]?.[c.id]||'',(c,v)=>atualizarSerie(bloco.id,c.id,v),false)}<div className="flex gap-2"><button type="button" onClick={()=>salvarSerie(ativo,bloco)} disabled={!Object.values(seriesDraft[bloco.id]||{}).some(Boolean)} className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-40">{edicaoSerie[bloco.id]===undefined?'Adicionar registro':'Salvar correção'}</button>{edicaoSerie[bloco.id]!==undefined&&<button type="button" className="rounded border px-2 text-xs" onClick={()=>{setSeriesDraft(v=>({...v,[bloco.id]:{}}));setEdicaoSerie(v=>{const a={...v};delete a[bloco.id];return a})}}>Cancelar</button>}</div></div>}</>:
     campoGrid(bloco.campos,c=>ativo.dados?.[bloco.id+'.'+c.id]||'',(c,v)=>atualizarCampo(ativo,bloco.id+'.'+c.id,v),somenteLeitura||ativo.status!=='ativo')}
    {ativo.status==='ativo'&&blocos.indexOf(bloco)<blocos.length-1&&<button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>abrir(ativo,blocos[blocos.indexOf(bloco)+1])}>Próxima parte →</button>}
   </div>}
   {!!CAMPOS_ESCORE[ativo.tipo]?.length&&<details className="rounded border bg-background p-2"><summary className="cursor-pointer font-bold">Escores e cálculos do protocolo</summary><div className="mt-2 space-y-3">{CAMPOS_ESCORE[ativo.tipo].map(x=><section key={x.titulo} className="rounded border p-2"><b className="text-xs">{x.titulo}</b><p className="text-xs text-muted-foreground">{x.fonte}</p>{campoGrid(x.campos,c=>ativo.dados?.[c.id]||'',(c,v)=>atualizarCampo(ativo,c.id,v),somenteLeitura||ativo.status!=='ativo')}</section>)}{resultados.map(x=><p key={x.titulo} className="rounded border border-primary/30 bg-primary/5 p-2 text-xs"><b>{x.titulo}: {x.valor}</b><span className="block">{x.explicacao}</span></p>)}{!resultados.length&&<p className="text-xs text-muted-foreground">Preencha todos os componentes para exibir o resultado; nenhum campo ausente é tratado como zero.</p>}</div></details>}
   {APOIO_PROTOCOLO[ativo.tipo]&&<details className="rounded border bg-background p-2"><summary className="cursor-pointer font-bold">Referência rápida · avaliação, exames e cuidados</summary><div className="mt-2 grid gap-2 sm:grid-cols-2">{(['avaliar','exames','escores','tempos'] as const).map(k=><section key={k} className="rounded border p-2 text-xs"><b>{k==='avaliar'?'Avaliar':k==='exames'?'Exames':k==='escores'?'Escores e critérios':'Horários'}</b><ul className="mt-1 list-disc space-y-1 pl-4">{APOIO_PROTOCOLO[ativo.tipo][k].map(x=><li key={x}>{x}</li>)}</ul></section>)}</div></details>}
   {!!Object.keys(ativo.registros||{}).length&&<details className="rounded border bg-background p-2"><summary className="cursor-pointer text-xs">Registros do roteiro anterior</summary><ul className="mt-2 space-y-1 text-xs">{Object.entries(ativo.registros).map(([k,v])=><li key={k}>{k}: {v.resposta} · {mostrarData(v.em)} · {v.autor}{v.nota&&<p className="whitespace-pre-wrap">{v.nota}</p>}</li>)}</ul></details>}
   {!!ativo.eventos?.length&&<details className="rounded border bg-background p-2"><summary className="cursor-pointer text-xs">Cronologia do protocolo ({ativo.eventos.length})</summary><ol className="mt-2 space-y-1 text-xs">{ativo.eventos.map((ev,i)=><li key={i}>{mostrarData(ev.em)} · {ev.autor} · {ev.acao}{ev.bloco?' ('+blocos.find(b=>b.id===ev.bloco)?.titulo+')':''}</li>)}</ol></details>}
   {ativo.status==='ativo'&&!somenteLeitura&&<div className="space-y-1 border-t pt-2"><label className="block text-xs font-medium">Decisão e motivo para encerrar<input value={motivo} onChange={e=>setMotivo(e.target.value)} placeholder="Conclusão clínica, diagnóstico afastado ou motivo da interrupção" className="mt-1 w-full rounded border bg-background p-2"/></label><div className="flex flex-wrap gap-1">{(['concluido','descartado','interrompido'] as const).map(x=><button type="button" key={x} disabled={!motivo.trim()} onClick={()=>encerrar(x)} className="rounded border px-2 py-1 text-xs disabled:opacity-40">{x==='concluido'?'Concluir':x==='descartado'?'Descartar':'Interromper'}</button>)}</div></div>}
  </section>}
 </div>
}
