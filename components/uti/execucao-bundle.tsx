'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {CAMPOS_EXECUCAO_BUNDLE,STATUS_EXECUCAO,prefixoExecucao,confirmarExecucaoBundle,desfazerExecucaoBundle} from '@/lib/execucao-bundle'
import {Field,Grid,SelectInput,TextArea,TextInput} from './form'
import {ControleLimpavel} from './selecao-limpavel'
export function ExecucaoBundle({item,dados,dado,contexto='',s,update,chave,profissional=''}:{item:string;dados:Record<string,string>;dado:(k:string,v:string)=>void;contexto?:string;s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;chave:string;profissional?:string}){
 const [aviso,setAviso]=useState('')
 const aplicar=(fn:(s:LeitoState)=>LeitoState)=>{try{fn(s);let falhou=false;update(st=>{try{return fn(st)}catch(e){falhou=true;setAviso(e instanceof Error?e.message:'Confira os dados.');return st}});if(!falhou)setAviso('Registro confirmado no prontuário; acompanhe o salvamento automático.')}catch(e){setAviso(e instanceof Error?e.message:'Confira os dados.')}}
 const registros=(s.bundleUtiP6?.plantoes?.[chave]?.execucoes||[]).filter(r=>r.item===item&&r.contexto===contexto)
 const campos=CAMPOS_EXECUCAO_BUNDLE[item];if(!campos)return null
 const p=prefixoExecucao(item,contexto),status=dados[p+'status']||''
 return <details className="rounded border p-2"><summary className="cursor-pointer font-semibold">Execução, resposta e reavaliação</summary><div className="space-y-2 pt-2" data-p6-acoes="bloco">
 <Field label="Situação da ação"><SelectInput placeholder="Sem registro" value={status} options={STATUS_EXECUCAO} onChange={v=>dado(p+'status',v)}/></Field>
 {status&&status!=='Realizada'&&<Field label="Motivo / impedimento"><TextArea value={dados[p+'motivo']||''} onChange={v=>dado(p+'motivo',v)}/></Field>}
 <Grid>{campos.filter(c=>!c.key.startsWith('interrupcao')||c.key==='interrupcao'||dados[p+'interrupcao']==='Sim'||!campos.some(x=>x.key==='interrupcao')).map(c=><Field key={c.key} label={c.label}>{c.opcoes?<SelectInput placeholder="Sem registro" value={dados[p+c.key]||''} options={c.opcoes} onChange={v=>dado(p+c.key,v)}/>:c.tipo==='area'?<TextArea value={dados[p+c.key]||''} onChange={v=>dado(p+c.key,v)}/>:c.tipo==='time'||c.tipo==='datetime-local'?<ControleLimpavel type={c.tipo} aria-label={c.label} className="p6-field-control block h-10 w-full min-w-0 rounded border bg-card px-2" value={dados[p+c.key]||''} onChange={e=>dado(p+c.key,e.target.value)}/>:<TextInput type={c.tipo||'text'} value={dados[p+c.key]||''} onChange={v=>dado(p+c.key,v)}/>}</Field>)}</Grid>
 <Field label="Resposta observada"><TextArea value={dados[p+'resposta']||''} onChange={v=>dado(p+'resposta',v)}/></Field>
 <Field label="Quando / como reavaliar"><TextInput value={dados[p+'reavaliar']||''} onChange={v=>dado(p+'reavaliar',v)}/></Field>
 <button type="button" className="rounded border bg-primary px-3 py-2 text-primary-foreground" onClick={()=>{const id=crypto.randomUUID();aplicar(st=>confirmarExecucaoBundle(st,chave,item,contexto,profissional,id))}} data-p6-acao="principal">Confirmar registro da execução{item==='bundle-cabeceira'?' e atualizar ângulo realizado':''}</button>
 {aviso&&<p role="status">{aviso}</p>}
 {!!registros.length&&<details><summary>Histórico de execuções ({registros.length})</summary><div className="space-y-2 pt-2">{registros.slice().reverse().map(r=><div key={r.id} className="rounded border p-2" data-p6-acoes="bloco"><b>{new Date(r.em).toLocaleString('pt-BR',{timeZone:'America/Belem'})} · {r.profissional}{r.desfeitoEm?' · Desfeito':''}</b>{Object.entries(r.dados).filter(([,v])=>v.trim()).map(([k,v])=><p key={k}>{CAMPOS_EXECUCAO_BUNDLE[item]?.find(c=>p+c.key===k)?.label||({'status':'Situação','motivo':'Motivo','resposta':'Resposta','reavaliar':'Reavaliar'} as Record<string,string>)[k.slice(p.length)]||k.slice(p.length)}: {v}</p>)}{!r.desfeitoEm&&<button type="button" className="rounded border px-2 py-1" onClick={()=>aplicar(st=>desfazerExecucaoBundle(st,chave,r.id))} data-p6-acao="perigo">Desfazer confirmação</button>}</div>)}</div></details>}
 </div></details>
}
