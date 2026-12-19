import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from './contexto-profissional-server'
import {acessoPremiumAtual} from './premium-auth'
import type {UnidadeImagem} from './portal-imagem'

export function contaMobilemed(cnes:UnidadeImagem){
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return null
 const unidade=cnes==='2694778'?'GUAMA':cnes==='2337339'?'PINOTTI':null
 if(!unidade)return null
 const prefixo='ECLINIC_IMAGEM_'+unidade
 const usuario=process.env[prefixo+'_USUARIO']?.trim(),senha=process.env[prefixo+'_SENHA']
 return usuario&&senha?{usuario,senha}:null
}

// Usar a autenticação normal do aplicativo; não há senha ou autorização adicional.
export function comAutorMobilemed(handler:(req:NextRequest)=>Promise<Response>){
 return comAutorRota(async(req:NextRequest)=>{
  const c=contextoAutorAtual()
  if(c?.modo!=='profissional'||!c.autor?.id||!c.administrador||!acessoPremiumAtual(req.cookies.get('p6_premium')?.value)){
   return NextResponse.json({erro:'acesso'},{status:403,headers:{'Cache-Control':'private, no-store'}})
  }
  return handler(req)
 })
}
