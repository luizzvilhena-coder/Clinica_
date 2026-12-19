import {NextResponse,type NextRequest} from 'next/server'
import {comAutorRota,contextoAutorAtual} from './contexto-profissional-server'
import type {UnidadeImagem} from './portal-imagem'

// Somente no servidor de produção. Nenhuma unidade usa a conta de outra.
export function contaDoPortal(tipo:'IMAGEM'|'LAB',cnes:UnidadeImagem){
 if(process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')return null
 const hospital=cnes==='2694778'?'GUAMA':cnes==='2337339'?'PINOTTI':null
 if(!hospital)return null
 const chave='ECLINIC_'+tipo+'_'+hospital
 const usuario=process.env[chave+'_USUARIO']?.trim(),senha=process.env[chave+'_SENHA']
 return usuario&&senha?{usuario,senha}:null
}


// Os leitores usam o contexto autenticado das demais ações do aplicativo.
// As credenciais dos portais continuam no servidor, separadas por unidade.
export function comAutorConsulta(handler:(req:NextRequest)=>Promise<Response>){
 return async (req:NextRequest)=>{
  const falha=(status:number,erro:string,motivo?:string)=>NextResponse.json({erro,motivo},{status,headers:{'Cache-Control':'private, no-store'}})
  if(req.method!=='POST'||req.headers.get('origin')!==req.nextUrl.origin)return falha(403,'acesso')
  if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return falha(400,'dados')
  return comAutorRota(async(validada:NextRequest)=>{
   const c=contextoAutorAtual()
   if(c?.modo!=='profissional'||!c.autor?.id||!c.administrador)return falha(403,'acesso')
   return handler(validada)
  })(req)
 }
}
