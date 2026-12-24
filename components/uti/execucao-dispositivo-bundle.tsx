'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {registrarAcaoDispositivo,desfazerAcaoDispositivo} from '@/lib/execucao-dispositivo-bundle'
import {Field,Grid,SelectInput,TextInput,TextArea} from './form'
import {ControleLimpavel} from './selecao-limpavel'
export function ExecucaoDispositivoBundle({s,update,id,hoje,profissional}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;id?:string;hoje:string;profissional:string}){
 const [aviso,setAviso]=useState('');const m=id?s.bundleUtiP6?.dispositivos?.[id]||{}:{}
 const mudar=(patch:Partial<typeof m>)=>{if(id)update(prev=>({...prev,bundleUtiP6:{...prev.bundleUtiP6,dispositivos:{...prev.bundleUtiP6?.dispositivos,[id]:{...prev.bundleUtiP6?.dispositivos?.[id],...patch}}}}))}
 const aplicar=(fn:(s:LeitoState)=>LeitoState)=>{try{fn(s);let falhou=false;update(prev=>{try{return fn(prev)}catch(e){falhou=true;setAviso(e instanceof Error?e.message:'Confira os dados.');return prev}});if(!falhou)setAviso('Registrado no prontuário; acompanhe o salvamento automático.')}catch(e){setAviso(e instanceof Error?e.message:'Confira os dados.')}}
 if(!id)return <details><summary>Ações registradas dos dispositivos</summary><div className="space-y-2 p-2">{(s.bundleUtiP6?.acoesDispositivos||[]).slice().reverse().map(a=><div key={a.id} className="rounded border p-2" data-p6-acoes="bloco"><p>{a.nome} · {a.acao} · {a.data} {a.hora} · {a.profissional}{a.desfeitoEm?' · Desfeito':''}</p>{!a.desfeitoEm&&<button type="button" className="rounded border px-2 py-1" onClick={()=>aplicar(st=>desfazerAcaoDispositivo(st,a.id))} data-p6-acao="perigo">Desfazer registro da ação</button>}</div>)}{aviso&&<p role="status">{aviso}</p>}</div></details>
 return <details className="rounded border p-2"><summary>Registrar ação executada</summary><div className="space-y-2 pt-2" data-p6-acoes="bloco"><Grid>
 <Field label="Situação da ação"><SelectInput value={m.execucaoStatus||''} options={['Realizada','Não realizada','Impossibilitada']} onChange={execucaoStatus=>mudar({execucaoStatus})}/></Field>
 <Field label="Ação efetivamente realizada"><SelectInput value={m.execucaoAcao||''} options={['Reavaliação','Curativo','Troca','Retirada']} onChange={execucaoAcao=>mudar({execucaoAcao})}/></Field>
 <Field label="Data da execução"><TextInput type="date" value={m.execucaoData??''} onChange={execucaoData=>mudar({execucaoData})}/></Field>
 <Field label="Hora da execução"><ControleLimpavel type="time" value={m.execucaoHora||''} onChange={e=>mudar({execucaoHora:e.target.value})}/></Field>
 <Field label="Responsável pela execução"><TextInput value={m.execucaoResponsavel??profissional} onChange={execucaoResponsavel=>mudar({execucaoResponsavel})}/></Field>
 </Grid><Field label="Resposta / impedimento / reavaliação"><TextArea value={m.execucaoResposta||''} onChange={execucaoResposta=>mudar({execucaoResposta})}/></Field>
 <button type="button" className="rounded border bg-primary px-3 py-2 text-primary-foreground" disabled={m.execucaoStatus!=='Realizada'} onClick={()=>{const registroId=crypto.randomUUID();aplicar(st=>registrarAcaoDispositivo(st,id,m.execucaoAcao||'',m.execucaoData||'',m.execucaoHora||'',m.execucaoResponsavel??profissional,hoje,registroId))}} data-p6-acao="principal">Confirmar ação realizada{m.execucaoAcao==='Retirada'?' e atualizar dispositivo':''}</button>
 {aviso&&<p role="status">{aviso}</p>}</div></details>
}
