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
    const {numero,dados,savedAt,modifiedAt} = await req.json()
    if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object') return NextResponse.json({error:'Dados inválidos'},{status:400})
    const db = supabaseServer()
    const {data:old,error:readError}=await db.from('uti_leitos').select('saved_at,versao,updated_at').eq('numero',numero).maybeSingle()
    if(readError) throw readError
    const incomingCreated=Number(savedAt)||Date.now()
    const incomingModified=Number(modifiedAt)||incomingCreated
    const existingModified=old?.updated_at ? new Date(old.updated_at).getTime() : 0
    if(existingModified>incomingModified) return NextResponse.json({ok:true,kept:'remote',saved_at:old?.saved_at,updated_at:old?.updated_at})
    const created=old?.saved_at ? Math.min(Number(old.saved_at),incomingCreated) : incomingCreated
    const {data,error}=await db.from('uti_leitos').upsert({numero,dados,saved_at:created,versao:Number(old?.versao||0)+1,updated_at:new Date(incomingModified).toISOString()},{onConflict:'numero'}).select('numero,saved_at,versao,updated_at').single()
    if(error) throw error
    return NextResponse.json({ok:true,...data})
  } catch(e) {return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}

export async function DELETE(req:NextRequest){
  try {
    const numero=Number(req.nextUrl.searchParams.get('numero'))
    if(!Number.isInteger(numero)||numero<1||numero>10) return NextResponse.json({error:'Leito inválido'},{status:400})
    const {error}=await supabaseServer().from('uti_leitos').delete().eq('numero',numero)
    if(error)throw error
    return NextResponse.json({ok:true})
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}
