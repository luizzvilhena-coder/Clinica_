'use client'
import {assinaturaProfissional,type AutorProfissional,type ModoAcesso} from './profissionais'
export type IdentidadeCliente={modo:ModoAcesso;perfil:AutorProfissional|null;profissional:string;administrador?:boolean}
let atual:IdentidadeCliente|null=null
export const profissionalDaSessao=()=>atual
export const prepararProfissionalDaSessao=(v:IdentidadeCliente|null)=>{atual=v}
export function definirProfissionalDaSessao(v:IdentidadeCliente|null){atual=v;if(typeof window!=='undefined'){window.dispatchEvent(new Event('clinica:profissional'));if(v)localStorage.setItem('uti-painel:profissional',v.perfil?.nomeProfissional||v.profissional||'')}}
export function nomeAssinaturaDocumento(fallback=''){return assinaturaProfissional(atual?.perfil,fallback)}
// As leituras de /api/auth podem substituir o mesmo cookie de renovação.
// A fila local atende também navegadores sem a API de bloqueio entre abas.
let filaSessao:Promise<void>=Promise.resolve()
export function comRenovacaoExclusiva<T>(executar:()=>Promise<T>):Promise<T>{
 const tarefa=()=>navigator.locks?
  navigator.locks.request('eclinic-consultas',{signal:AbortSignal.timeout(24000)},executar):executar()
 const ativa=filaSessao.then(tarefa)
 filaSessao=ativa.then(()=>{},()=>{})
 return ativa
}
export async function atualizarProfissionalDaSessao(){
 return comRenovacaoExclusiva(async()=>{
  const r=await fetch('/api/auth',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(12000)})
  const d=await r.json()
  if(r.ok&&d.ok&&d.modo){
   const v={modo:d.modo,perfil:d.perfil||null,profissional:d.profissional||'',administrador:d.administrador===true}
   definirProfissionalDaSessao(v)
   return v
  }
  // Falhas de rede ou do serviço não encerram a identidade já carregada.
  if(r.status===401||r.status===403)definirProfissionalDaSessao(null)
  return null
 })
}

/** Usa a identidade já autenticada, sem consultar nomes no banco. */
export function rotuloProfissionalDaSessaoP6(fallback=''){
 const perfil=atual?.perfil,nome=perfil?.nomeProfissional||atual?.profissional||fallback
 return perfil?.crmNumero&&perfil.crmUf?nome+' · CRM '+perfil.crmUf.toUpperCase()+' '+perfil.crmNumero:nome
}
