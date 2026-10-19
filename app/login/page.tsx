'use client'
import {FormEvent,useEffect,useState} from 'react'
import {Activity,Eye,EyeOff,LockKeyhole,Moon,Sun,ShieldCheck,UsersRound,TrendingUp,ArrowRight} from 'lucide-react'
const fotos=[
 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=1800&q=85',
 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1800&q=85',
 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1800&q=85'
]
export default function LoginPage(){
 const [password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [ativa,setAtiva]=useState(0),[visivel,setVisivel]=useState(false),[escuro,setEscuro]=useState(false)
 useEffect(()=>{const t=window.setInterval(()=>setAtiva(i=>(i+1)%fotos.length),10000);return()=>window.clearInterval(t)},[])
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password})});if(r.ok){location.replace(new URLSearchParams(location.search).get('next')||'/');return}setError('Senha incorreta')}catch{setError('Falha de conexão. Tente novamente.')}finally{setBusy(false)}}
 return <main className={`relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 transition-colors duration-300 ${escuro?'bg-slate-950 text-white':'bg-slate-50 text-slate-900'}`}>
  <div className="pointer-events-none absolute inset-0" aria-hidden="true">{fotos.map((foto,i)=><div key={foto} className="absolute inset-0 bg-cover bg-center transition-opacity duration-[1800ms] ease-in-out" style={{backgroundImage:`url("${foto}")`,opacity:i===ativa?1:0}}/>)}</div>
  <div className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${escuro?'bg-slate-950/65':'bg-white/75'}`}/>
  <button type="button" onClick={()=>setEscuro(x=>!x)} className={`absolute right-5 top-5 z-20 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium shadow-sm backdrop-blur-md ${escuro?'border-white/20 bg-slate-900/85 text-white':'border-white/80 bg-white/90 text-slate-600'}`}>{escuro?<Sun size={15}/>:<Moon size={15}/>} Modo {escuro?'claro':'escuro'}</button>
  <div className="relative z-10 grid w-full max-w-5xl items-center gap-12 md:grid-cols-[1fr_440px] md:gap-16">
   <section className="text-center md:text-left">
    <div className="inline-flex items-center gap-3"><Activity className="text-cyan-600" size={40} strokeWidth={2.5}/><span className={`text-4xl font-extrabold tracking-tight ${escuro?'text-white':'text-slate-800'}`}>P6<span className="text-cyan-600"> CLÍNICA</span></span></div>
    <p className={`mt-2 text-sm ${escuro?'text-slate-200':'text-slate-600'}`}>Ambiente profissional de cuidados intensivos</p>
    <div className="mt-12 hidden max-w-sm md:block"><div className="mb-4 h-1 w-12 rounded bg-cyan-500"/><p className={`text-3xl font-semibold leading-snug ${escuro?'text-white':'text-slate-700'}`}>Organização.<br/>Segurança.<br/>Eficiência para o cuidado.</p></div>
   </section>
   <form onSubmit={submit} className={`w-full rounded-3xl border px-7 py-9 shadow-2xl backdrop-blur-xl sm:px-10 ${escuro?'border-white/15 bg-slate-900/95':'border-white/90 bg-white/95'}`}>
    <p className="text-[11px] font-bold uppercase tracking-[.22em] text-cyan-600">Acesso seguro</p>
    <h1 className={`mt-3 text-2xl font-bold ${escuro?'text-white':'text-slate-800'}`}>Bem-vindo ao P6</h1>
    <p className={`mt-2 text-sm ${escuro?'text-slate-300':'text-slate-500'}`}>Digite sua senha para continuar.</p>
    <label htmlFor="senha" className={`mt-9 block text-sm font-semibold ${escuro?'text-slate-200':'text-slate-700'}`}>Senha</label>
    <div className={`mt-2 flex h-12 items-center rounded-xl border px-3 ${escuro?'border-slate-600 bg-slate-800':'border-slate-200 bg-white'}`}><LockKeyhole size={17} className="shrink-0 text-slate-400"/><input id="senha" autoFocus autoComplete="current-password" type={visivel?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha" className={`min-w-0 flex-1 bg-transparent px-3 text-sm outline-none ${escuro?'text-white placeholder:text-slate-400':'text-slate-800 placeholder:text-slate-400'}`}/><button type="button" onClick={()=>setVisivel(v=>!v)} aria-label={visivel?'Ocultar senha':'Mostrar senha'} className="text-slate-400 hover:text-cyan-600">{visivel?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
    {error&&<p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}
    <button disabled={busy||!password} className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:brightness-105 disabled:opacity-50">{busy?'Entrando…':<>Entrar <ArrowRight size={17}/></>}</button>
    <p className={`mt-5 text-center text-xs ${escuro?'text-slate-400':'text-slate-400'}`}>Acesso exclusivo a profissionais autorizados.</p>
   </form>
  </div>
  <div className={`absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-12 text-xs md:flex ${escuro?'text-slate-200':'text-slate-600'}`}><span className="flex items-center gap-2"><ShieldCheck size={17} className="text-cyan-600"/>Seguro</span><span className="flex items-center gap-2"><UsersRound size={17} className="text-cyan-600"/>Equipe</span><span className="flex items-center gap-2"><TrendingUp size={17} className="text-cyan-600"/>Evolução</span></div>
 </main>
}
