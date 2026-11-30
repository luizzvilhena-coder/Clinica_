import {useEffect,useRef,useState} from 'react'
import {categoriaDicionarioP6,termoDesconhecidoDicionarioP6,type AliasClinicoP6,aplicarAliasDicionarioP6} from './dicionario-clinico-p6'
export function useDicionarioClinicoP6(ativo=true){
 const [aliases,setAliases]=useState<AliasClinicoP6[]>([])
 const cache=useRef(new Map<string,Promise<AliasClinicoP6|null>>())
 useEffect(()=>{if(!ativo)return;const c=new AbortController();fetch('/api/dicionario-clinico-p6',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():{}).then(d=>{if(!c.signal.aborted&&Array.isArray(d.aliases))setAliases(d.aliases)}).catch(()=>{});return()=>c.abort()},[ativo])
 const consultar=(topico:string,linha:string)=>{
  const t=categoriaDicionarioP6(topico),termo=termoDesconhecidoDicionarioP6(t,linha)
  if(!ativo||!termo||aplicarAliasDicionarioP6(t,linha,aliases)!==linha)return Promise.resolve(null)
  const chave=t+'|'+termo
  if(!cache.current.has(chave))cache.current.set(chave,fetch('/api/dicionario-clinico-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'consultar',topico:t,termo})}).then(async r=>{if(!r.ok)return null;const d=await r.json();return d.alias||null}).catch(()=>null))
  return cache.current.get(chave)!
 }
 const confirmar=async(alias:AliasClinicoP6)=>{
  try{const r=await fetch('/api/dicionario-clinico-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'confirmar',topico:alias.topico,termo:alias.termo,canonico:alias.canonico})});if(!r.ok)return false
   setAliases(a=>[...a.filter(x=>x.topico!==alias.topico||x.termo!==alias.termo),{...alias,status:'confirmado'}]);return true
  }catch{return false}
 }
 const corrigir=async(alias:AliasClinicoP6)=>{
  try{const r=await fetch('/api/dicionario-clinico-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'corrigir',topico:alias.topico,termo:alias.termo,canonico:alias.canonico})});if(!r.ok)return false
   setAliases(a=>[...a.filter(x=>x.topico!==alias.topico||x.termo!==alias.termo),{...alias,status:'confirmado'}]);return true
  }catch{return false}
 }
 const rejeitar=(alias:AliasClinicoP6)=>{cache.current.set(alias.topico+'|'+alias.termo,Promise.resolve(null));void fetch('/api/dicionario-clinico-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'rejeitar',topico:alias.topico,termo:alias.termo})}).catch(()=>{})}
 return {aliases,consultar,confirmar,corrigir,rejeitar}
}
