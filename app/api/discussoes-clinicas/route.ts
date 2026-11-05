import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { validPremiumCookie } from '@/lib/premium-auth'
import { chavePacienteIA, listarDiscussoesIA, salvarDiscussaoIA, type IdentificacaoIA } from '@/lib/discussoes-clinicas'

export const runtime='nodejs'
const cache={ 'Cache-Control':'no-store' }

async function premium() {
  return validPremiumCookie((await cookies()).get('p6_premium')?.value)
}
export async function POST(req:NextRequest){
  if(!await premium())return NextResponse.json({error:'Acesso Premium necessário'},{status:403,headers:cache})
  try{
    const body=await req.json() as {identificacao?:IdentificacaoIA;leito?:unknown;origem?:unknown;analise?:unknown}
    const chave=chavePacienteIA(body.identificacao||{})
    if(!chave)return NextResponse.json({error:'Informe nome completo e data de nascimento ou prontuário na identificação do leito para salvar as análises.'},{status:422,headers:cache})
    const leito=Number(body.leito)
    if(!Number.isInteger(leito)||leito<1||leito>20)return NextResponse.json({error:'Leito inválido'},{status:400,headers:cache})
    const analise=typeof body.analise==='string'?body.analise.trim():''
    if(!analise||analise.length>100000)return NextResponse.json({error:'Análise vazia ou extensa demais'},{status:400,headers:cache})
    // Salvamento manual é apenas para respostas trazidas do Gemini.
    if(body.origem!=='gemini')return NextResponse.json({error:'Origem inválida; respostas OpenAI são gravadas no servidor de análise.'},{status:400,headers:cache})
    const salvo=await salvarDiscussaoIA({chave,leito,origem:'gemini',modelo:'Gemini (importação manual)',analise})
    return NextResponse.json({ok:true,id:salvo.id,criado_em:salvo.criado_em},{headers:cache})
  }catch{return NextResponse.json({error:'Não foi possível salvar no Supabase. Preserve o texto e tente novamente.'},{status:500,headers:cache})}
}
export async function GET(req:NextRequest){
  if(!await premium())return NextResponse.json({error:'Acesso Premium necessário'},{status:403,headers:cache})
  try{
    const nomeCompleto=req.nextUrl.searchParams.get('nomeCompleto')||''
    const dataNascimento=req.nextUrl.searchParams.get('dataNascimento')||''
    const prontuario=req.nextUrl.searchParams.get('prontuario')||''
    const chave=chavePacienteIA({nomeCompleto,dataNascimento,prontuario})
    if(!chave)return NextResponse.json({registros:[],aviso:'Identificação incompleta para consultar histórico.'},{headers:cache})
    const registros=await listarDiscussoesIA(chave)
    return NextResponse.json({registros},{headers:cache})
  }catch{return NextResponse.json({error:'Falha ao consultar histórico de análises no Supabase.'},{status:500,headers:cache})}
}
