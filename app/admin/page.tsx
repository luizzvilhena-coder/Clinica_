'use client'
import {AdminDicionarioP6} from '@/components/uti/admin-dicionario-p6'
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {PreferenciaSetores} from '@/components/uti/preferencia-setores'
type Prof={id:string;nome_completo:string;crm_numero:string;crm_uf:string;ativo:boolean;administrador:boolean;premium_automatico:boolean;setores_permitidos:string[]|null}
export default function Administracao(){
 const [pessoas,setPessoas]=useState<Prof[]>([]),[setores,setSetores]=useState<string[]>([]),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState('')
 const [senha,setSenha]=useState(''),[desbloqueando,setDesbloqueando]=useState(false),[acesso,setAcesso]=useState<{token:string;exp:number}|null>(null)
 const ativo=useRef<string|null>(null)
 const bloquear=(mensagem='')=>{ativo.current=null;setAcesso(null);setSenha('');setPessoas([]);setSetores([]);setSalvando('');setAviso(mensagem)}
 const desbloquear=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();if(desbloqueando||!senha)return
  setDesbloqueando(true);setAviso('')
  try{
   const r=await fetch('/api/admin/desbloquear',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({password:senha})})
   const d=await r.json()
   if(!r.ok||typeof d.token!=='string'||typeof d.exp!=='number')throw Error(d.error||'Acesso não autorizado.')
   ativo.current=d.token;setAcesso({token:d.token,exp:d.exp});setAviso('Carregando…')
  }catch(e){setAviso(e instanceof Error?e.message:'Falha ao desbloquear.')}finally{setSenha('');setDesbloqueando(false)}
 }
 useEffect(()=>{
  if(!acesso)return
  const token=acesso.token,controller=new AbortController()
  const expirar=()=>{if(ativo.current===token&&Date.now()>=acesso.exp)bloquear('Sessão administrativa expirada. Confirme a senha novamente.')}
  const timer=window.setTimeout(expirar,Math.max(0,acesso.exp-Date.now()))
  const sair=()=>{bloquear()}
  window.addEventListener('focus',expirar);window.addEventListener('pagehide',sair)
  fetch('/api/admin/profissionais',{cache:'no-store',headers:{'x-p6-admin-acesso':token},signal:controller.signal}).then(async r=>{
   const d=await r.json();if(ativo.current!==token)return
   if(r.status===401||r.status===403){bloquear(d.error||'Confirme a senha novamente.');return}
   if(!r.ok)throw Error(d.error||'Acesso não autorizado.')
   setPessoas(d.profissionais);setSetores(d.setores);setAviso('')
  }).catch(e=>{if(ativo.current===token&&!controller.signal.aborted)setAviso(e.message)})
  return()=>{controller.abort();window.clearTimeout(timer);window.removeEventListener('focus',expirar);window.removeEventListener('pagehide',sair)}
 },[acesso])
 const salvar=async(p:Prof)=>{
  const token=ativo.current;if(!token)return
  setSalvando(p.id);setAviso('')
  try{const r=await fetch('/api/admin/profissionais',{method:'PATCH',cache:'no-store',headers:{'Content-Type':'application/json','x-p6-admin-acesso':token},body:JSON.stringify({id:p.id,ativo:p.ativo,premiumAutomatico:p.premium_automatico,setores:p.setores_permitidos??setores})});const d=await r.json();if(ativo.current!==token)return;if(r.status===401||r.status===403){bloquear(d.error||'Confirme a senha novamente.');return}if(!r.ok)throw Error(d.error);setAviso('Permissões salvas para '+p.nome_completo+'.')}catch(e){if(ativo.current===token)setAviso(e instanceof Error?e.message:'Falha ao salvar.')}finally{if(ativo.current===token)setSalvando('')}
 }
 const editar=(id:string,campos:Partial<Prof>)=>setPessoas(ps=>ps.map(p=>p.id===id?{...p,...campos}:p))
 if(!acesso)return <main className="min-h-screen bg-slate-50 p-4 text-slate-900"><div className="mx-auto mt-12 max-w-md rounded-xl border bg-white p-5 shadow-sm"><h1 className="text-xl font-bold">Área administrativa protegida</h1><p className="my-3 text-sm">Confirme a senha da área Premium para administrar os profissionais.</p><form className="space-y-3" onSubmit={desbloquear} data-p6-acoes="bloco"><label className="block text-sm font-semibold">Senha Premium<input aria-label="Senha Premium administrativa" type="password" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={1024} value={senha} onChange={e=>setSenha(e.target.value)} className="mt-1 w-full rounded border px-3 py-2"/></label>{aviso&&<p role="alert" className="text-sm text-red-700">{aviso}</p>}<button type="submit" disabled={desbloqueando||!senha} className="w-full rounded bg-blue-700 px-3 py-2 font-semibold text-white disabled:opacity-50" data-p6-acao="principal">{desbloqueando?'Verificando…':'Desbloquear administração'}</button></form><a href="/" className="mt-4 inline-block text-sm underline">Voltar ao aplicativo</a></div></main>
 return <main className="min-h-screen bg-slate-50 p-4 text-slate-900"><div className="mx-auto max-w-4xl"><header className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-bold">Administração de profissionais</h1><div className="flex gap-2"><button type="button" onClick={()=>bloquear()} className="rounded border bg-white px-3 py-2" data-p6-acao="perigo">Bloquear</button><a href="/" onClick={()=>bloquear()} className="rounded border bg-white px-3 py-2">Voltar ao aplicativo</a></div></header><p className="mb-4 text-sm">O cadastro dá acesso normalmente, sem aprovação. Quando quiser, escolha os setores de cada profissional e salve. As alterações são verificadas pelo servidor a cada acesso.</p>{aviso&&<p role="status" className="mb-4 rounded border bg-white p-3">{aviso}</p>}<AdminDicionarioP6 token={acesso.token}/><div className="space-y-4">{pessoas.map(p=><section key={p.id} className="rounded-xl border bg-white p-4" data-p6-acoes="bloco"><h2 className="font-bold">{p.nome_completo}</h2><p className="text-sm text-slate-600">CRM {p.crm_uf} {p.crm_numero}</p>{p.administrador?<><p className="mt-2 font-semibold text-blue-800">Sua conta administradora · acesso a todos os setores{p.premium_automatico?' · Premium automático':''}</p><div className="mt-3"><PreferenciaSetores/></div></>:<><label className="my-3 flex items-center gap-2"><input type="checkbox" checked={p.ativo} onChange={e=>editar(p.id,{ativo:e.target.checked})}/>Conta ativa</label><label className="my-3 flex items-center gap-2"><input type="checkbox" checked={p.premium_automatico===true} onChange={e=>editar(p.id,{premium_automatico:e.target.checked})}/>Liberar Premium automaticamente ao entrar</label><div className="grid gap-2 sm:grid-cols-2">{setores.map(s=><label key={s} className="flex items-center gap-2 rounded border p-2 text-sm"><input type="checkbox" checked={p.setores_permitidos===null||p.setores_permitidos.includes(s)} onChange={e=>{const atuais=p.setores_permitidos??setores;editar(p.id,{setores_permitidos:e.target.checked?[...new Set([...atuais,s])]:atuais.filter(x=>x!==s)})}}/>{s}</label>)}</div><button disabled={!!salvando} onClick={()=>void salvar(p)} className="mt-3 rounded bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50" data-p6-acao="principal">{salvando===p.id?'Salvando…':'Salvar permissões'}</button></>}</section>)}</div></div></main>
}
