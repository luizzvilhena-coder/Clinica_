'use client'
import {salvarLabGasoP6,labGasoSalvoP6} from '@/lib/laboratorio-gasometria-p6'
import {useState,useRef} from 'react'
import {parseLabText} from '@/lib/lab-history'
import type {LeitoState} from '@/lib/uti'
export function LaboratorioRapido({onSaved}:{onSaved:()=>void}){
 const [leito,setLeito]=useState(''),[texto,setTexto]=useState(''),[data,setData]=useState(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}),[busy,setBusy]=useState(false),[msg,setMsg]=useState('')
 const tentativa=useRef({chave:'',id:''})
 const salvar=async()=>{
  if(!leito||!data||!texto.trim()){setMsg('Selecione o leito, a data e informe os exames.');return}
  const values=parseLabText(texto)
  if(!Object.keys(values).length){setMsg('Nenhum exame reconhecido. Confira o formato (ex.: Hb 8,2; Cr 1,6).');return}
  setBusy(true);setMsg('')
  try{
   const response=await fetch('/api/leito?numero='+leito,{cache:'no-store'})
   if(!response.ok)throw Error('Falha ao consultar o leito.')
   const remote=await response.json()
   const old=remote.dados as LeitoState|null
   if(!old?.nomeCompleto?.trim())throw Error('Leito sem paciente identificado. Cadastre o paciente primeiro.')
   const chave=JSON.stringify([leito,remote.geracao,old.nomeCompleto,old.dataNascimento,data,texto.trim()])
   if(!window.confirm('Salvar laboratório de '+data+' no leito '+leito+' — '+old.nomeCompleto+'?'))return
   if(tentativa.current.chave!==chave)tentativa.current={chave,id:crypto.randomUUID()}
   const bloco={id:tentativa.current.id,date:data,values,text:texto.trim()}
   const payload=salvarLabGasoP6(old,[bloco])
   const result=await fetch('/api/leito',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({numero:Number(leito),dados:payload,savedAt:Number(remote.saved_at)||Date.now(),versao:Number(remote.versao)||0,geracao:Number(remote.geracao)})})
   if(!result.ok)throw Error('Não foi possível salvar. O leito pode ter sido alterado em outro dispositivo; confira antes de repetir.')
   const leitura=await fetch('/api/leito?numero='+leito,{cache:'no-store'})
   const confirmado=leitura.ok?(await leitura.json()).dados:null
   if(!confirmado||confirmado.nomeCompleto!==old.nomeCompleto||confirmado.dataNascimento!==old.dataNascimento||!labGasoSalvoP6(confirmado,bloco))throw Error('O banco não confirmou a coleta. Tente novamente.')
   tentativa.current={chave:'',id:''}
   setMsg('Laboratório salvo para '+old.nomeCompleto+' (leito '+leito+').')
   setTexto('');onSaved()
  }catch(e){setMsg(e instanceof Error?e.message:'Erro ao salvar laboratório.')}finally{setBusy(false)}
 }
 return <section className="rounded-lg border border-sky-500/40 bg-card p-2 text-xs"><details><summary className="cursor-pointer font-bold">🧪 LABORATÓRIO RÁPIDO · PREMIUM</summary><div className="mt-2 space-y-2" data-p6-acoes="bloco"><div className="grid grid-cols-2 gap-2"><label>Leito<select aria-label="Leito para laboratório" className="mt-1 w-full rounded border bg-background p-2" value={leito} onChange={e=>setLeito(e.target.value)}><option value="">Selecione</option>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>Leito {i+1}</option>)}</select></label><label>Data da coleta<input aria-label="Data da coleta" type="date" className="mt-1 w-full rounded border bg-background p-2" value={data} onChange={e=>setData(e.target.value)}/></label></div><label className="block">Laboratório corrido<textarea rows={4} className="mt-1 w-full rounded border bg-background p-2" value={texto} onChange={e=>setTexto(e.target.value)} placeholder="Hb 8,2; Leuco 12500; Plaq 180000; Na 137; K 4,1; Cr 1,6"/></label><button type="button" disabled={busy} onClick={()=>void salvar()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">{busy?'Salvando...':'Salvar no leito'}</button>{msg&&<p role="status">{msg}</p>}<p className="text-[11px] text-muted-foreground">Salva diretamente no histórico do paciente cadastrado. Confirme nome e leito antes de gravar.</p></div></details></section>
}
