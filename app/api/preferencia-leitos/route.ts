import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {clienteAutenticacao} from '@/lib/autenticacao-profissional'
import {setorP6} from '@/lib/setores-p6'
import {chavePreferenciaLeitosP6,lerLeitosVisiveisP6,validarLeitosVisiveisP6} from '@/lib/preferencia-leitos-p6'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
async function preferencias(req:NextRequest){
 const autor=contextoAutorAtual(),setor=setorP6(req.nextUrl.searchParams.get('setor'))
 if(!autor?.autor?.id||autor.modo!=='profissional')return reply({error:'Entre na sua conta profissional para salvar preferências.'},403)
 if(!setor)return reply({error:'Setor inválido.'},400)
 // The middleware authorizes the requested sector. Metadata is never used for authorization.
 const db=clienteAutenticacao(),id=autor.autor.id,chave=chavePreferenciaLeitosP6(setor)
 try{
  if(req.method==='GET'){
   const {data,error}=await db.auth.admin.getUserById(id)
   if(error||!data.user)throw Error('Falha ao consultar preferência.')
   return reply({leitos:lerLeitosVisiveisP6(data.user.user_metadata?.[chave])})
  }
  const body=await req.json(),leitos=validarLeitosVisiveisP6(body.leitos)
  if(!leitos)return reply({error:'Selecione pelo menos um leito válido.'},400)
  const {data,error}=await db.auth.admin.updateUserById(id,{user_metadata:{[chave]:leitos}})
  if(error||!data.user||JSON.stringify(validarLeitosVisiveisP6(data.user.user_metadata?.[chave]))!==JSON.stringify(leitos))throw Error('Falha ao confirmar preferência.')
  return reply({leitos})
 }catch{return reply({error:'Não foi possível consultar ou salvar seus leitos. Tente novamente.'},503)}
}
export const GET=comAutorRota(preferencias)
export const PATCH=comAutorRota(preferencias)
