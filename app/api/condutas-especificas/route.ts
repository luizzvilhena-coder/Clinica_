import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {validPremiumCookie} from '@/lib/premium-auth'
import {protocolosCondutas} from '@/lib/condutas-especificas'

async function GETAutenticado(req:NextRequest){
  const headers={'Cache-Control':'private, no-store','Vary':'Cookie'}
  if(!validPremiumCookie(req.cookies.get('p6_premium')?.value))return NextResponse.json({error:'Desbloqueie a Área Premium para consultar as condutas.'},{status:403,headers})
  return NextResponse.json({protocolos:protocolosCondutas},{headers})
}

export const GET=comAutorRota(GETAutenticado)
