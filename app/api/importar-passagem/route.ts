import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

const allowOrigin = 'https://clinica-ten-navy.vercel.app'
const cors = {
  'Access-Control-Allow-Origin': allowOrigin,
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}
async function OPTIONSAutenticado(){ return new NextResponse(null,{status:204,headers:cors}) }
async function POSTAutenticado(req:Request){
  try{
    const origin=req.headers.get('origin')||''
    if(origin!==allowOrigin)return NextResponse.json({error:'Origem não autorizada'},{status:403,headers:cors})
    const body=await req.json()
    const leitos=Array.isArray(body?.leitos)?body.leitos:[]
    const db=supabaseServer()
    let importados=0
    for(const item of leitos){
      const numero=Number(item?.numero)
      if(!Number.isInteger(numero)||numero<1||numero>10||!item?.dados)continue
      const incoming=Number(item.savedAt||Date.now())
      const {data:old,error:readError}=await db.from('uti_leitos').select('saved_at,versao').eq('numero',numero).maybeSingle()
      if(readError)throw readError
      const existing=Number(old?.saved_at||0)
      if(existing>incoming)continue
      const {error}=await db.from('uti_leitos').upsert({numero,dados:item.dados,saved_at:incoming,versao:Number(old?.versao||0)+1,updated_at:new Date().toISOString()},{onConflict:'numero'})
      if(error)throw error
      importados++
    }
    return NextResponse.json({ok:true,importados},{headers:cors})
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro ao importar'},{status:500,headers:cors})}
}


export const OPTIONS=comAutorRota(OPTIONSAutenticado)
export const POST=comAutorRota(POSTAutenticado)
