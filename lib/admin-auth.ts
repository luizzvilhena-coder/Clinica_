import {assinarAcesso,lerAcesso} from './acesso-assinado'
export const ADMIN_TTL_MS=15*60*1000
const finalidade='p6-administracao-v1'
type AcessoAdmin={id:string;exp:number}
export async function emitirAcessoAdmin(id:string){
 if(!id)throw Error('Conta administradora não identificada.')
 const exp=Date.now()+ADMIN_TTL_MS
 return {token:await assinarAcesso({id,exp},finalidade),exp}
}
export async function validarAcessoAdmin(token:string|undefined,id:string){
 if(!id)return false
 const acesso=await lerAcesso<AcessoAdmin>(token,finalidade)
 return acesso?.id===id
}
