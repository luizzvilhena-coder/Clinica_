import {NextRequest,NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
const valido=(n:number)=>Number.isInteger(n)&&n>=1&&n<=10
export async function GET(req:NextRequest){try{
const n=Number(req.nextUrl.searchParams.get('numero'));if(!valido(n))return NextResponse.json({error:'Leito inválido'},{status:400})
const {data,error}=await supabaseServer().from('p6_enfermaria_leitos').select('numero,dados,versao,updated_at').eq('numero',n).maybeSingle()
if(error)throw error;return NextResponse.json(data||{numero:n,dados:null,versao:0},{headers:{'Cache-Control':'no-store'}})
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}
export async function PUT(req:Request){try{
const {numero,dados,versao}=await req.json();if(!valido(numero)||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0)return NextResponse.json({error:'Dados inválidos'},{status:400})
const db=supabaseServer()
if(versao===0){const {data,error}=await db.from('p6_enfermaria_leitos').insert({numero,dados,versao:1}).select('versao').single();if(error){if(error.code==='23505')return NextResponse.json({error:'conflito'},{status:409});throw error}return NextResponse.json(data)}
const {data,error}=await db.from('p6_enfermaria_leitos').update({dados,versao:versao+1,updated_at:new Date().toISOString()}).eq('numero',numero).eq('versao',versao).select('versao').maybeSingle()
if(error)throw error;if(!data)return NextResponse.json({error:'conflito'},{status:409});return NextResponse.json(data)
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}
export async function DELETE(req:NextRequest){try{
const numero=Number(req.nextUrl.searchParams.get('numero'));const versao=Number(req.nextUrl.searchParams.get('versao'));if(!valido(numero)||!Number.isInteger(versao)||versao<1)return NextResponse.json({error:'Parâmetros inválidos'},{status:400})
const db=supabaseServer();const {data,error}=await db.from('p6_enfermaria_leitos').select('dados').eq('numero',numero).eq('versao',versao).maybeSingle();if(error)throw error;if(!data)return NextResponse.json({error:'conflito'},{status:409})
const {error:archError}=await db.from('p6_enfermaria_historico').insert({numero,dados:data.dados});if(archError)throw archError
const {data:deleted,error:delError}=await db.from('p6_enfermaria_leitos').delete().eq('numero',numero).eq('versao',versao).select('numero').maybeSingle();if(delError)throw delError;if(!deleted)return NextResponse.json({error:'conflito; histórico preservado'},{status:409})
return NextResponse.json({ok:true})
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}
