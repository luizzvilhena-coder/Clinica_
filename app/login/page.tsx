'use client'
import {FormEvent,useEffect,useState} from 'react'
const fotos=["https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=1600&q=85","https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=85","https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1600&q=85"]
export default function LoginPage(){
 const [password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[ativa,setAtiva]=useState(0)
 useEffect(()=>{const timer=window.setInterval(()=>setAtiva(v=>(v+1)%fotos.length),10000);return()=>window.clearInterval(timer)},[])
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})});if(r.ok){location.replace(new URLSearchParams(location.search).get('next')||'/');return}setError('Senha incorreta')}catch{setError('Falha de conexão')}finally{setBusy(false)}}
 return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 p-4 text-foreground">
 <div className="pointer-events-none absolute inset-0" aria-hidden="true">{fotos.map((foto,i)=><div key={foto} className="absolute inset-0 bg-cover bg-center transition-opacity duration-[1800ms] ease-in-out" style={{backgroundImage:'url('+foto+')',opacity:i===ativa?1:0}}/>)}</div>
 <div className="pointer-events-none absolute inset-0 bg-slate-950/55" aria-hidden="true"/>
 <form onSubmit={submit} className="relative z-10 w-full max-w-sm space-y-4 rounded-xl border border-white/30 bg-card/95 p-6 shadow-2xl backdrop-blur-md"><div><h1 className="text-xl font-bold">Clínica</h1><p className="mt-1 text-sm text-muted-foreground">Digite a senha para acessar o painel.</p></div><input autoFocus type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Senha" className="h-11 w-full rounded-md border border-input bg-background px-3"/>{error&&<p className="text-sm text-destructive">{error}</p>}<button disabled={busy||!password} className="h-11 w-full rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50">{busy?'Entrando…':'Entrar'}</button></form>
 </main>
}
