import {createCipheriv,createDecipheriv,randomBytes,hkdfSync} from 'node:crypto'
import type {AcessoPortal} from './mobilemed-server'

export const duracao=12*60*60
function chave(vinculo:string){
 const segredo=process.env.CLINICA_SESSION_SECRET||process.env.SUPABASE_SECRET_KEY
 if(!segredo)throw Error('Configuração de sessão')
 return Buffer.from(hkdfSync('sha256',segredo,'eclinic/portais/v1',vinculo,32))
}
export function selar(acesso:AcessoPortal,vinculo:string){
 const iv=randomBytes(12)
 const cifrar=createCipheriv('aes-256-gcm',chave(vinculo),iv)
 const dados=JSON.stringify({acesso,exp:Date.now()+duracao*1000})
 const corpo=Buffer.concat([cifrar.update(dados,'utf8'),cifrar.final()])
 return Buffer.concat([iv,cifrar.getAuthTag(),corpo]).toString('base64url')
}
export function abrir(valor:string|undefined,vinculo:string):AcessoPortal|null{
 if(!valor||valor.length>3000)return null
 try{
  const b=Buffer.from(valor,'base64url'),d=createDecipheriv('aes-256-gcm',chave(vinculo),b.subarray(0,12))
  d.setAuthTag(b.subarray(12,28))
  const dados=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString('utf8'))
  return dados.exp>Date.now()?dados.acesso:null
 }catch{return null}
}
