'use client'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {Activity,ArrowRight,Eye,EyeOff,LockKeyhole,ShieldCheck,HeartPulse} from 'lucide-react'
export function LoginMedico(){
 const router=useRouter()
 const [senha,setSenha]=useState('')
 const [mostrar,setMostrar]=useState(false)
 const [erro,setErro]=useState('')
 const [busy,setBusy]=useState(false)
 async function entrar(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();if(busy)return;setBusy(true);setErro('')
 try{
 const res=await fetch('/api/premium',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:senha}),cache:'no-store'})
 const data=await res.json()
 if(!res.ok){setErro(data.error||'Senha inválida');return}
 setSenha('');router.refresh()
 }catch{setErro('Não foi possível conectar ao servidor. Tente novamente.')}finally{setBusy(false)}
 }
 return <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#071729] px-4 py-10 text-white">
 <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{background:'radial-gradient(ellipse at 25% 15%,rgba(8,145,178,.24),transparent 50%),radial-gradient(ellipse at 80% 80%,rgba(37,99,235,.19),transparent 48%)'}}/>
 <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-12 h-80 w-80 rounded-full border border-cyan-300/10"/>
 <div aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-10 h-80 w-80 rounded-full border border-blue-300/10"/>
 <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-white/[.07] shadow-2xl backdrop-blur-xl md:grid-cols-2">
 <section className="hidden flex-col justify-between border-r border-white/10 bg-gradient-to-br from-cyan-500/15 to-blue-900/20 p-10 md:flex">
 <div className="flex items-center gap-3"><div className="rounded-xl bg-cyan-400/15 p-3"><HeartPulse className="text-cyan-300" size={30}/></div><span className="text-3xl font-black tracking-tight">NEXT<span className="text-cyan-300">PEP</span></span></div>
 <div className="relative flex min-h-64 items-center justify-center"><div className="absolute h-60 w-60 rounded-full border border-cyan-300/20"/><div className="absolute h-44 w-44 rounded-full border border-cyan-300/20"/><div className="rounded-3xl border border-cyan-200/20 bg-white/10 p-10 shadow-2xl"><Activity size={100} strokeWidth={1.25} className="text-cyan-200"/></div></div>
 <div><p className="text-xl font-semibold">Prontuário e cuidado, em sintonia.</p><p className="mt-2 text-sm text-slate-300">Seu ambiente médico, organizado para o plantão.</p></div>
 </section>
 <section className="px-6 py-10 sm:px-10 sm:py-14">
 <div className="mb-9 flex items-center gap-3 md:hidden"><HeartPulse className="text-cyan-300" size={31}/><span className="text-3xl font-black tracking-tight">NEXT<span className="text-cyan-300">PEP</span></span></div>
 <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-200"><ShieldCheck size={14}/> AMBIENTE MÉDICO</div>
 <h1 className="text-3xl font-bold tracking-tight">Bem-vindo de volta</h1><p className="mt-2 text-sm text-slate-300">Informe sua senha habitual para acessar o P6.</p>
 <form onSubmit={entrar} className="mt-9 space-y-5"><label htmlFor="senha-p6" className="block text-sm font-semibold">Senha de acesso</label><div className="flex items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 focus-within:border-cyan-300"><LockKeyhole size={18} className="shrink-0 text-cyan-200"/><input id="senha-p6" type={mostrar?'text':'password'} autoComplete="current-password" autoFocus required className="min-w-0 flex-1 bg-transparent py-4 text-base text-white outline-none placeholder:text-slate-400" placeholder="Digite sua senha" value={senha} onChange={e=>setSenha(e.target.value)}/><button type="button" aria-label={mostrar?'Ocultar senha':'Mostrar senha'} onClick={()=>setMostrar(v=>!v)} className="p-2 text-slate-300">{mostrar?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
 {erro&&<p role="alert" className="text-sm text-rose-300">{erro}</p>}
 <button disabled={busy} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-4 font-bold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-60">{busy?'Verificando...':'Entrar no prontuário'}<ArrowRight size={19}/></button></form>
 <p className="mt-9 border-t border-white/10 pt-6 text-center text-xs text-slate-400">NEXTPEP · Ambiente Médico · Acesso restrito</p>
 </section></div></main>
}
