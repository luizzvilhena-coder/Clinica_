import { NextRequest, NextResponse } from 'next/server'
import { comAutorRota } from '@/lib/contexto-profissional-server'
import { acessoPremiumAtual } from '@/lib/premium-auth'
import { fluxos, indice } from '@/lib/fluxos-clinicos/catalogo'

async function consultar(req:NextRequest) {
  const headers={'Cache-Control':'private, no-store', Vary:'Cookie'}
  if(!acessoPremiumAtual(req.cookies.get('p6_premium')?.value))
    return NextResponse.json({error:'Desbloqueie a Área Premium para ver os fluxos.'},{status:403,headers})
  const id=req.nextUrl.searchParams.get('id')
  if(id===null) return NextResponse.json({indice},{headers})
  const fluxo=fluxos.find(f=>f.id===id)
  if(!fluxo) return NextResponse.json({error:'Fluxo indisponível.'},{status:404,headers})
  return NextResponse.json({fluxo},{headers})
}

export const GET=comAutorRota(consultar)
