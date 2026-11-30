'use client'
import {useEffect,useState} from 'react'
import {rotuloLeitoP6} from '@/lib/setores-p6'
import {TODOS_LEITOS_P6,validarLeitosVisiveisP6} from '@/lib/preferencia-leitos-p6'
export async function carregarPreferenciaLeitos(setor:string,signal?:AbortSignal){
 const r=await fetch('/api/preferencia-leitos?setor='+encodeURIComponent(setor),{cache:'no-store',signal})
 const d=await r.json()
 const lista=validarLeitosVisiveisP6(d.leitos)
 if(!r.ok||!lista)throw Error(d.error||'Não foi possível carregar os leitos.')
 return lista
}
export function PreferenciaLeitos({setor,onSaved}:{setor:string;onSaved?:(lista:number[])=>void}){
 const [leitos,setLeitos]=useState<number[]>([...TODOS_LEITOS_P6]),[pronto,setPronto]=useState(false),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 useEffect(()=>{const ctrl=new AbortController();setPronto(false);setAviso('');carregarPreferenciaLeitos(setor,ctrl.signal).then(v=>{if(!ctrl.signal.aborted){setLeitos(v);setPronto(true)}}).catch(e=>{if(!ctrl.signal.aborted)setAviso(e.message)});return()=>ctrl.abort()},[setor])
 const salvar=async()=>{
  if(!pronto||!leitos.length||salvando)return
  setSalvando(true);setAviso('')
  try{
   const r=await fetch('/api/preferencia-leitos?setor='+encodeURIComponent(setor),{method:'PATCH',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({leitos})})
   const d=await r.json(),lista=validarLeitosVisiveisP6(d.leitos)
   if(!r.ok||!lista)throw Error(d.error||'Não foi possível salvar.')
   setLeitos(lista);onSaved?.(lista);setAviso('Preferência salva na sua conta.')
  }catch(e){setAviso(e instanceof Error?e.message:'Falha ao salvar.')}finally{setSalvando(false)}
 }
 return <div className="min-w-0 rounded-lg border p-3 text-sm">
  <strong>Meus leitos visíveis · {setor}</strong>
  <p className="my-1 text-xs">Escolha os leitos que deseja visualizar. A seleção vale para todos os seus dispositivos e não altera os prontuários.</p>
  {pronto?<><div className="my-2 grid grid-cols-5 gap-1">{TODOS_LEITOS_P6.map(n=><label key={n} className="flex items-center justify-center gap-1 rounded border px-1 py-2"><input type="checkbox" disabled={salvando} checked={leitos.includes(n)} onChange={e=>{setAviso('');setLeitos(v=>e.target.checked?[...v,n].sort((a,b)=>a-b):v.filter(x=>x!==n))}}/>{rotuloLeitoP6(setor,n)}</label>)}</div><div className="flex flex-wrap items-center gap-2"><button type="button" disabled={salvando} onClick={()=>setLeitos([...TODOS_LEITOS_P6])} className="rounded border px-2 py-1.5">Mostrar todos</button><button type="button" disabled={salvando||!leitos.length} onClick={()=>void salvar()} className="rounded bg-primary px-3 py-1.5 font-semibold text-primary-foreground disabled:opacity-50">{salvando?'Salvando…':'Salvar meus leitos'}</button></div>{!leitos.length&&<p className="text-xs">Selecione pelo menos um leito.</p>}</>:!aviso?<p>Carregando preferência…</p>:null}
  {aviso&&<p role="status" className="mt-2 text-xs">{aviso}</p>}
 </div>
}
