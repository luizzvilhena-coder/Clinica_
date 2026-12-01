import {NextRequest,NextResponse} from 'next/server'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {acessoPremiumAtual} from '@/lib/premium-auth'
import {mesmaMedicacaoIndicacaoP6} from '@/lib/medicamento-indicacoes-p6'
import {protocolosCondutas} from '@/lib/condutas-especificas'
import {REGIMES_PEDIATRICOS_CONDUTAS} from '@/lib/condutas-especificas/pediatria'

async function GETAutenticado(req:NextRequest){
  const headers={'Cache-Control':'private, no-store','Vary':'Cookie'}
  if(!acessoPremiumAtual(req.cookies.get('p6_premium')?.value))return NextResponse.json({error:'Desbloqueie a Área Premium para consultar as condutas.'},{status:403,headers})
  const params=req.nextUrl.searchParams
  if(params.get('catalogo')==='medicamentos')return NextResponse.json({nomes:[...new Set(protocolosCondutas.flatMap(p=>p.medicacoes.map(m=>m.nome)))]},{headers})
  const nome=params.get('medicamento')
  if(nome!==null){
   if(nome.length>250)return NextResponse.json({error:'Nome inválido.'},{status:400,headers})
   const protocolos=protocolosCondutas.map(p=>({...p,medicacoes:p.medicacoes.filter(m=>mesmaMedicacaoIndicacaoP6(nome,m.nome))})).filter(p=>p.medicacoes.length)
   return NextResponse.json({protocolos},{headers})
  }
  return NextResponse.json({protocolos:protocolosCondutas,regimesPediatricos:REGIMES_PEDIATRICOS_CONDUTAS},{headers})
}

export const GET=comAutorRota(GETAutenticado)
