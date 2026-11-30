import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {clienteAutenticacao} from '@/lib/autenticacao-profissional'
import {CHAVE_SETORES_VISIVEIS_P6,setoresDisponiveisP6,lerSetoresVisiveisP6,validarSetoresVisiveisP6} from '@/lib/preferencia-setores-p6'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
async function preferencias(req:NextRequest){
 const autor=contextoAutorAtual()
 if(!autor?.autor?.id||autor.modo!=='profissional')return reply({error:'Entre na sua conta profissional.'},403)
 const disponiveis=setoresDisponiveisP6(autor.administrador===true,autor.setoresPermitidos)
 const db=clienteAutenticacao(),id=autor.autor.id
 try{
  if(req.method==='GET'){
   const {data,error}=await db.auth.admin.getUserById(id)
   if(error||!data.user)throw Error('Falha ao consultar preferência.')
   return reply({disponiveis,visiveis:lerSetoresVisiveisP6(data.user.user_metadata?.[CHAVE_SETORES_VISIVEIS_P6],disponiveis)})
  }
  const body=await req.json(),visiveis=validarSetoresVisiveisP6(body.visiveis,disponiveis)
  if(!visiveis)return reply({error:'Selecione ao menos um setor permitido.'},400)
  const {data,error}=await db.auth.admin.updateUserById(id,{user_metadata:{[CHAVE_SETORES_VISIVEIS_P6]:visiveis}})
  if(error||!data.user||JSON.stringify(data.user.user_metadata?.[CHAVE_SETORES_VISIVEIS_P6])!==JSON.stringify(visiveis))throw Error('Falha ao confirmar preferência.')
  return reply({disponiveis,visiveis})
 }catch{return reply({error:'Não foi possível consultar ou salvar seus setores.'},503)}
}
export const GET=comAutorRota(preferencias)
export const PATCH=comAutorRota(preferencias)
