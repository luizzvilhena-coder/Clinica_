'use client'
import {assinaturaProfissional,type AutorProfissional,type ModoAcesso} from './profissionais'
export type IdentidadeCliente={modo:ModoAcesso;perfil:AutorProfissional|null;profissional:string;administrador?:boolean}
let atual:IdentidadeCliente|null=null
export const profissionalDaSessao=()=>atual
export const prepararProfissionalDaSessao=(v:IdentidadeCliente|null)=>{atual=v}
export function definirProfissionalDaSessao(v:IdentidadeCliente|null){atual=v;if(typeof window!=='undefined'){window.dispatchEvent(new Event('clinica:profissional'));if(v)localStorage.setItem('uti-painel:profissional',v.perfil?.nomeProfissional||v.profissional||'')}}
export function nomeAssinaturaDocumento(fallback=''){return assinaturaProfissional(atual?.perfil,fallback)}
export async function atualizarProfissionalDaSessao(){const r=await fetch('/api/auth',{cache:'no-store'});const d=await r.json();if(r.ok&&d.ok&&d.modo){const v={modo:d.modo,perfil:d.perfil||null,profissional:d.profissional||'',administrador:d.administrador===true};definirProfissionalDaSessao(v);return v}definirProfissionalDaSessao(null);return null}

/** Usa a identidade já autenticada, sem consultar nomes no banco. */
export function rotuloProfissionalDaSessaoP6(fallback=''){
 const perfil=atual?.perfil,nome=perfil?.nomeProfissional||atual?.profissional||fallback
 return perfil?.crmNumero&&perfil.crmUf?nome+' · CRM '+perfil.crmUf.toUpperCase()+' '+perfil.crmNumero:nome
}
