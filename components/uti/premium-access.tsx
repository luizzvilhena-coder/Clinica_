'use client'
import { useEffect, useState } from 'react'
export function usePremium(){const [premium,setPremium]=useState(false);useEffect(()=>{let alive=true;const refresh=()=>fetch('/api/premium',{cache:'no-store'}).then(r=>r.json()).then(j=>{if(alive)setPremium(j.premium===true)}).catch(()=>{if(alive)setPremium(false)});void refresh();window.addEventListener('p6:premium',refresh);return()=>{alive=false;window.removeEventListener('p6:premium',refresh)}},[]);return premium}
export function PremiumAccess(){
 const premium=usePremium()
 const [password,setPassword]=useState('')
 const [error,setError]=useState('')
 const [busy,setBusy]=useState(false)
 const [mostrar,setMostrar]=useState(false)
 const submit=async()=>{
  if(busy)return
  setBusy(true);setError('')
  try{
   const r=await fetch('/api/premium',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})})
   const j=await r.json()
   if(!r.ok){setError(j.error||'Acesso negado');return}
   setPassword('');window.dispatchEvent(new Event('p6:premium'))
  }catch{setError('Falha de conexão')}finally{setBusy(false)}
 }
 if(premium)return null
 return <div role="dialog" aria-modal="true" aria-label="NEXTPEP — Ambiente Médico" className="fixed inset-0 z-[200] flex min-h-dvh items-center justify-center overflow-y-auto bg-[#071729] px-4 py-8 text-white">
  <div aria-hidden="true" className="pointer-events-none fixed inset-0" style={{background:'radial-gradient(ellipse at 25% 15%,rgba(8,145,178,.24),transparent 50%),radial-gradient(ellipse at 80% 80%,rgba(37,99,235,.19),transparent 48%)'}}/>
  <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white/[.07] shadow-2xl backdrop-blur-xl md:grid-cols-2">
   <section className="hidden flex-col justify-between border-r border-white/10 bg-gradient-to-br from-cyan-500/15 to-blue-900/20 p-10 md:flex">
    <div className="flex items-center gap-3"><div className="rounded-xl bg-cyan-400/15 p-3"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#a5f3fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M3.8 12h4l2-3 3 6 2-3h5.3"/></svg></div><span className="text-3xl font-black tracking-tight">NEXT<span className="text-cyan-300">PEP</span></span></div>
    <div className="relative flex min-h-64 items-center justify-center"><div className="absolute h-60 w-60 rounded-full border border-cyan-300/20"/><div className="absolute h-44 w-44 rounded-full border border-cyan-300/20"/><div className="rounded-3xl border border-cyan-200/20 bg-white/10 p-10 shadow-2xl"><svg width="108" height="108" viewBox="0 0 24 24" fill="none" stroke="#a5f3fc" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></div></div>
    <div><p className="text-xl font-semibold">Prontuário e cuidado, em sintonia.</p><p className="mt-2 text-sm text-slate-300">Seu ambiente médico, organizado para o plantão.</p></div>
   </section>
   <section className="px-6 py-10 sm:px-10 sm:py-14">
    <div className="mb-9 flex items-center gap-3 md:hidden"><span className="text-3xl font-black tracking-tight">NEXT<span className="text-cyan-300">PEP</span></span></div>
    <div className="mb-6 inline-flex items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-200">✚ AMBIENTE MÉDICO</div>
    <h1 className="text-3xl font-bold tracking-tight">Bem-vindo de volta</h1><p className="mt-2 text-sm text-slate-300">Informe sua senha habitual para acessar o P6.</p>
    <form onSubmit={e=>{e.preventDefault();void submit()}} className="mt-9 space-y-5"><label htmlFor="senha-p6" className="block text-sm font-semibold">Senha de acesso</label><div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 focus-within:border-cyan-300"><span aria-hidden="true">🔒</span><input id="senha-p6" type={mostrar?'text':'password'} autoComplete="current-password" required className="min-w-0 flex-1 bg-transparent py-4 text-base text-white outline-none placeholder:text-slate-400" placeholder="Digite sua senha" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" aria-label={mostrar?'Ocultar senha':'Mostrar senha'} onClick={()=>setMostrar(v=>!v)} className="p-2 text-slate-300">{mostrar?'Ocultar':'Mostrar'}</button></div>
    {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
    <button disabled={busy} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-4 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60">{busy?'Verificando...':'Entrar no prontuário'} <span aria-hidden="true">→</span></button></form>
    <p className="mt-9 border-t border-white/10 pt-6 text-center text-xs text-slate-400">NEXTPEP · Ambiente Médico · Acesso restrito</p>
   </section>
  </div>
 </div>
}
