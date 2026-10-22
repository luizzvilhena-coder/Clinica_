import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'

export async function GET(req:NextRequest){
 try{
  const numero=Number(req.nextUrl.searchParams.get('numero'))
  if(!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Leito inválido'},{status:400})
  const db=supabaseServer()
  const id=req.nextUrl.searchParams.get('id')
  const admin=req.nextUrl.searchParams.get('admin')==='1'
  const controles=req.nextUrl.searchParams.get('controles')==='1'
  if(id){
   const {data,error}=await db.from('uti_historico').select('dados').eq('id',id).eq('numero',numero).gt('expira_em',new Date().toISOString()).maybeSingle()
   if(error)throw error
   return data&&!data.dados?.ocultoHistorico?NextResponse.json(data):NextResponse.json({error:'Histórico não encontrado'},{status:404})
  }
  await db.from('uti_historico').delete().lte('expira_em',new Date().toISOString())
  const {data,error}=await db.from('uti_historico').select('id,numero,iniciais,hospital,data_plantao,turno,salvo_em,dados').eq('numero',numero).gt('expira_em',new Date().toISOString()).order('salvo_em',{ascending:false}).limit(100)
  if(error)throw error
  return NextResponse.json((data||[]).filter(({dados})=>admin||!dados?.ocultoHistorico).map(({dados,...item})=>({...item,ocultoHistorico:!!dados?.ocultoHistorico,idade:String(dados?.idade||''),nomeCompleto:String(dados?.nomeCompleto||''),dataNascimento:String(dados?.dataNascimento||''),...(controles?{controles:(Array.isArray(dados?.p6ControlesHistorico)?dados.p6ControlesHistorico:[]).map((snapshot:any)=>({...snapshot,data:snapshot.data||item.data_plantao||''}))}:{})})),{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro no histórico'},{status:500})}
}
export async function POST(req:Request){
 try{
  const {numero,dados,hospital,data_plantao,turno}=await req.json()
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object')return NextResponse.json({error:'Registro inválido'},{status:400})
  const {data,error}=await supabaseServer().rpc('p6_guardar_historico',{p_numero:numero,p_dados:dados,p_hospital:String(hospital||''),p_data:String(data_plantao||''),p_turno:String(turno||'')})
  if(error)throw error
  return NextResponse.json({id:data})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro ao arquivar'},{status:500})}
}

export async function DELETE(req:NextRequest){
 try{
  const {numero,id,password}=await req.json().catch(()=>({}))
  if(!Number.isInteger(numero)||numero<1||numero>10||typeof id!=='string'||!id||typeof password!=='string')return NextResponse.json({error:'Dados inválidos'},{status:400})
  const expected=process.env.APP_PASSWORD||''
  if(!expected)return NextResponse.json({error:'Senha administrativa não configurada'},{status:503})
  const hash=(value:string)=>Buffer.from(createHash('sha256').update(value).digest('hex'))
  if(!timingSafeEqual(hash(password),hash(expected)))return NextResponse.json({error:'Senha incorreta'},{status:403})
  const {data,error}=await supabaseServer().from('uti_historico').delete().eq('id',id).eq('numero',numero).select('id')
  if(error)throw error
  if(!data?.length)return NextResponse.json({error:'Paciente não encontrado no histórico deste leito'},{status:404})
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro ao excluir histórico'},{status:500})}
}

export async function PATCH(req:NextRequest){
 try{
  const {numero,id,password,ocultar}=await req.json().catch(()=>({}))
  if(!Number.isInteger(numero)||numero<1||numero>10||typeof id!=='string'||!id||typeof password!=='string'||typeof ocultar!=='boolean')return NextResponse.json({error:'Dados inválidos'},{status:400})
  const expected=process.env.APP_PASSWORD||''
  if(!expected)return NextResponse.json({error:'Senha não configurada'},{status:503})
  const hash=(v:string)=>Buffer.from(createHash('sha256').update(v).digest('hex'))
  if(!timingSafeEqual(hash(password),hash(expected)))return NextResponse.json({error:'Senha incorreta'},{status:403})
  const db=supabaseServer()
  const {data,error}=await db.from('uti_historico').select('dados').eq('id',id).eq('numero',numero).maybeSingle()
  if(error)throw error
  if(!data)return NextResponse.json({error:'Registro não encontrado'},{status:404})
  const {error:saveError}=await db.from('uti_historico').update({dados:{...data.dados,ocultoHistorico:ocultar}}).eq('id',id).eq('numero',numero)
  if(saveError)throw saveError
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha ao alterar histórico'},{status:500})}
}

