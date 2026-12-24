'use client'
import {useEffect,useState} from 'react'
import {nomeSetorP6} from '@/lib/setores-p6'
export type PreferenciaSetoresP6={disponiveis:string[];visiveis:string[]}
async function resposta(r:Response):Promise<PreferenciaSetoresP6>{
 const d=await r.json()
 if(!r.ok||!Array.isArray(d.disponiveis)||!Array.isArray(d.visiveis))throw Error(d.error||'Não foi possível carregar os setores.')
 return {disponiveis:d.disponiveis,visiveis:d.visiveis}
}
export async function carregarPreferenciaSetores(signal?:AbortSignal){return resposta(await fetch('/api/preferencia-setores',{cache:'no-store',signal}))}
export function PreferenciaSetores({onSaved,cabecalho=true}:{onSaved?:(v:PreferenciaSetoresP6)=>void;cabecalho?:boolean}){
 const [dados,setDados]=useState<PreferenciaSetoresP6|null>(null),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{const c=new AbortController();carregarPreferenciaSetores(c.signal).then(v=>{if(!c.signal.aborted)setDados(v)}).catch(e=>{if(!c.signal.aborted)setAviso(e.message)});return()=>c.abort()},[])
 const salvar=async()=>{
  if(!dados?.visiveis.length||salvando)return
  setSalvando(true);setAviso('')
  try{
   const v=await resposta(await fetch('/api/preferencia-setores',{method:'PATCH',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({visiveis:dados.visiveis})}))
   setDados(v);onSaved?.(v);setAviso('Setores salvos na sua conta.')
  }catch(e){setAviso(e instanceof Error?e.message:'Falha ao salvar.')}finally{setSalvando(false)}
 }
 return <section className="min-w-0 rounded-lg border p-3 text-sm" aria-label="Meus setores visíveis">
 {cabecalho&&<strong>Meus setores visíveis</strong>}<p className="my-1 text-xs">Escolha os setores que aparecem no seletor do aplicativo em todos os seus dispositivos. Isso não muda suas permissões.</p>
 {dados?<><div className="my-2 grid gap-1 sm:grid-cols-2">{dados.disponiveis.map(s=><label key={s} className="flex items-center gap-2 rounded border p-2"><input type="checkbox" disabled={salvando} checked={dados.visiveis.includes(s)} onChange={e=>{setAviso('');const marcado=e.target.checked;setDados(v=>v?{...v,visiveis:marcado?[...v.visiveis,s]:v.visiveis.filter(x=>x!==s)}:v)}}/>{s==='UTI'?'UTI / UTI 1':nomeSetorP6(s)}</label>)}</div><div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={salvando} className="rounded border px-2 py-1" onClick={()=>setDados(v=>v?{...v,visiveis:v.disponiveis}:v)} data-p6-acao="secundaria">Mostrar todos</button><button type="button" disabled={salvando||!dados.visiveis.length} className="rounded border bg-primary px-3 py-1 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void salvar()} data-p6-acao="principal">{salvando?'Salvando…':'Salvar meus setores'}</button></div></>:!aviso?<p>Carregando…</p>:null}
 {aviso&&<p role="status" className="mt-2 text-xs">{aviso}</p>}</section>
}
