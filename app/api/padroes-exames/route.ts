import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {clienteAutenticacao} from '@/lib/autenticacao-profissional'
import {CHAVE_PADROES_EXAMES_P6,lerPadroesExamesP6,validarPadraoExamesP6,acrescentarPadraoExamesP6,mesmosPadroesExamesP6} from '@/lib/padroes-exames-p6'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
async function preferencias(req:NextRequest){
 const autor=contextoAutorAtual()
 if(!autor?.autor?.id||autor.modo!=='profissional')return reply({error:'Entre na sua conta profissional para salvar padrões de exames.'},403)
 try{
  const db=clienteAutenticacao(),id=autor.autor.id,{data,error}=await db.auth.admin.getUserById(id)
  if(error||!data.user)throw Error('Não foi possível consultar seus padrões.')
  const atuais=lerPadroesExamesP6(data.user.user_metadata?.[CHAVE_PADROES_EXAMES_P6])
  if(req.method==='GET')return reply({padroes:atuais})
  const body=await req.json(),padrao=validarPadraoExamesP6(body.padrao)
  if(!padrao)return reply({error:'Informe um nome e selecione os exames do padrão.'},400)
  const padroes=acrescentarPadraoExamesP6(atuais,padrao),salvo=await db.auth.admin.updateUserById(id,{user_metadata:{[CHAVE_PADROES_EXAMES_P6]:padroes}})
  if(salvo.error||!salvo.data.user||!mesmosPadroesExamesP6(salvo.data.user.user_metadata?.[CHAVE_PADROES_EXAMES_P6],padroes))throw Error('O banco ainda não confirmou o padrão. Tente novamente.')
  return reply({padroes})
 }catch(e){return reply({error:e instanceof Error?e.message:'Não foi possível salvar o padrão.'},503)}
}
export const GET=comAutorRota(preferencias)
export const PATCH=comAutorRota(preferencias)
