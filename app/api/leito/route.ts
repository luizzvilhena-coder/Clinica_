import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  try {
    const numero = Number(req.nextUrl.searchParams.get('numero'))
    if (!Number.isInteger(numero) || numero < 1 || numero > 10) return NextResponse.json({error:'Leito inválido'},{status:400})
    const {data,error} = await supabaseServer().from('uti_leitos').select('numero,dados,saved_at,versao,updated_at').eq('numero',numero).maybeSingle()
    if(error) throw error
    return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})
  } catch(e) { return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500}) }
}

export async function PUT(req: Request) {
  try {
    const {numero,dados,savedAt,versao}=await req.json()
    if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0)
      return NextResponse.json({error:'Dados ou versão inválidos'},{status:400})
    const db=supabaseServer()
    if(versao===0){
      const {data:existing,error:readError}=await db.from('uti_leitos').select('numero,versao').eq('numero',numero).maybeSingle()
      if(readError)throw readError
      if(existing)return NextResponse.json({error:'Registro atualizado em outro dispositivo. Recarregue antes de salvar.'},{status:409})
      const {data,error}=await db.from('uti_leitos').insert({numero,dados,saved_at:Number(savedAt)||Date.now(),versao:1,updated_at:new Date().toISOString()}).select('numero,saved_at,versao,updated_at').single()
      if(error){if(error.code==='23505')return NextResponse.json({error:'Conflito de edição'},{status:409});throw error}
      return NextResponse.json({ok:true,...data})
    }
    const {data,error}=await db.from('uti_leitos').update({dados,versao:versao+1,updated_at:new Date().toISOString()}).eq('numero',numero).eq('versao',versao).select('numero,saved_at,versao,updated_at').maybeSingle()
    if(error)throw error
    if(!data)return NextResponse.json({error:'Registro alterado em outro dispositivo. Recarregue para evitar sobrescrever dados.'},{status:409})
    return NextResponse.json({ok:true,...data})
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}

export async function DELETE(req:NextRequest){
  try {
    if(req.nextUrl.searchParams.get('todos')==='1'){
      const {error}=await supabaseServer().from('uti_leitos').delete().gte('numero',1).lte('numero',10)
      if(error)throw error
      return NextResponse.json({ok:true,apagados:true},{headers:{'Cache-Control':'no-store'}})
    }
    const numero=Number(req.nextUrl.searchParams.get('numero'))
    if(!Number.isInteger(numero)||numero<1||numero>10) return NextResponse.json({error:'Leito inválido'},{status:400})
    const {error}=await supabaseServer().from('uti_leitos').delete().eq('numero',numero)
    if(error)throw error
    return NextResponse.json({ok:true})
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}
