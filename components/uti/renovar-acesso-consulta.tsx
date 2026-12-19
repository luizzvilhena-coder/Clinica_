'use client'
import {useState,type FormEvent} from 'react'
import {comRenovacaoExclusiva,profissionalDaSessao} from '@/lib/profissional-cliente'
import {emailDaConsulta,retomarConsultas} from './consulta-portais'

export function RenovarAcessoConsulta(){
 const [aviso,informe]=useState('')
 const [ocupado,aguarde]=useState(false)
 const autor=profissionalDaSessao()?.perfil?.id
 if(!autor)return <p>Entre de novo no eClinic para confirmar a conta do plantão.</p>
 async function entrar(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  e.stopPropagation()
  if(ocupado)return
  const form=e.currentTarget
  aguarde(true)
  informe('')
  try{
   await comRenovacaoExclusiva(async()=>{
    if(!form.isConnected||profissionalDaSessao()?.perfil?.id!==autor)return
    const dados=new FormData(form)
    const res=await fetch('/api/auth',{method:'POST',credentials:'same-origin',cache:'no-store',
     headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),
     body:JSON.stringify({acao:'retomar-consulta',autor,email:dados.get('email'),password:dados.get('password')})})
    if(!res.ok){
     informe(res.status===401?'Confira o e-mail e a senha do eClinic.':res.status===403?'Use a mesma conta autorizada do plantão.':'Não foi possível confirmar o login agora.')
     return
    }
    if((await res.json()).ok===true){
     form.reset()
     retomarConsultas()
    }
   })
  }catch{informe('A confirmação não chegou. Tente novamente.')}
  finally{aguarde(false)}
 }
 return <details className="rounded border p-2">
  <summary className="cursor-pointer font-semibold text-primary">Entrar no eClinic sem sair do leito</summary>
  <form key={autor} className="mt-2 grid gap-2" onSubmit={entrar} autoComplete="on">
   <label>E-mail do eClinic<input required type="email" name="email" defaultValue={emailDaConsulta(autor)} autoComplete="username" autoCapitalize="none" className="block w-full rounded border bg-background p-2 text-base"/></label>
   <label>Senha do eClinic<input required type="password" name="password" autoComplete="current-password" className="block w-full rounded border bg-background p-2 text-base"/></label>
   {aviso&&<p role="alert">{aviso}</p>}
   <button type="submit" disabled={ocupado} className="justify-self-end rounded bg-primary px-3 py-2 text-primary-foreground">{ocupado?'Confirmando…':'Retomar consultas'}</button>
  </form>
 </details>
}
