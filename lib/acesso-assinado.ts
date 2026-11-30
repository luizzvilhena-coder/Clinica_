import type {AutorProfissional,ModoAcesso} from './profissionais'
import {CONFIG_PROFISSIONAL} from './config-profissional'
export type ContextoProfissional={modo:ModoAcesso;autor:AutorProfissional|null;nomeLegado?:string;administrador?:boolean;premiumAutomatico?:boolean;setoresPermitidos?:string[]|null;exp:number;metodo?:string;caminho?:string}
const encoder=new TextEncoder()
const b64=(v:Uint8Array)=>btoa(Array.from(v,b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const unb64=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
export const senhaAplicativo=()=>CONFIG_PROFISSIONAL.app==='p6'?(process.env.APP_PASSWORD||''):(process.env.ENFERMARIA_PASSWORD||process.env.APP_PASSWORD||'')
export const loginIndividualObrigatorio=()=>true
async function chave(){const secret=process.env.CLINICA_SESSION_SECRET||process.env.SUPABASE_SECRET_KEY;if(!secret)throw Error('Sessão do aplicativo não configurada.');return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
export async function assinarAcesso<T extends object>(dados:T,finalidade:string){const valor=b64(encoder.encode(JSON.stringify(dados)));return valor+'.'+b64(new Uint8Array(await crypto.subtle.sign('HMAC',await chave(),encoder.encode(finalidade+':'+valor))))}
export async function lerAcesso<T extends {exp:number}>(valor:string|undefined,finalidade:string):Promise<T|null>{
 try{if(!valor||valor.length>8000)return null;const [json,assinatura,extra]=valor.split('.');if(!json||!assinatura||extra)return null
 if(!await crypto.subtle.verify('HMAC',await chave(),unb64(assinatura),encoder.encode(finalidade+':'+json)))return null
 const dados=JSON.parse(new TextDecoder().decode(unb64(json)));return Number.isFinite(dados.exp)&&dados.exp>Date.now()?dados:null}catch{return null}
}
export async function conferirSenhaAplicativo(v:unknown){if(typeof v!=='string'||!senhaAplicativo())return false;const k=await chave(),esperado=await crypto.subtle.sign('HMAC',k,encoder.encode('senha:'+senhaAplicativo()));return crypto.subtle.verify('HMAC',k,esperado,encoder.encode('senha:'+v))}
export function mesmaOrigem(req:Request){const origem=req.headers.get('origin');return !origem||origem===new URL(req.url).origin}
