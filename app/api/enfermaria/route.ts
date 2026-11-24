import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextRequest,NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
const valido=(n:number)=>Number.isInteger(n)&&n>=1&&n<=10
async function GETAutenticado(req:NextRequest){try{
const n=Number(req.nextUrl.searchParams.get('numero'));if(!valido(n))return NextResponse.json({error:'Leito inválido'},{status:400})
const {data,error}=await supabaseServer().from('p6_enfermaria_leitos').select('numero,dados,versao,updated_at').eq('numero',n).maybeSingle()
if(error)throw error;return NextResponse.json(data||{numero:n,dados:null,versao:0},{headers:{'Cache-Control':'no-store'}})
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}
async function PUTAutenticado(req:Request){try{
const {numero,dados,versao}=await req.json();if(!valido(numero)||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0)return NextResponse.json({error:'Dados inválidos'},{status:400})
const db=supabaseServer()
if(versao===0){const {data,error}=await db.from('p6_enfermaria_leitos').insert({numero,dados,versao:1}).select('versao').single();if(error){if(error.code==='23505')return NextResponse.json({error:'conflito'},{status:409});throw error}return NextResponse.json(data)}
const {data,error}=await db.from('p6_enfermaria_leitos').update({dados,versao:versao+1,updated_at:new Date().toISOString()}).eq('numero',numero).eq('versao',versao).select('versao').maybeSingle()
if(error)throw error;if(!data)return NextResponse.json({error:'conflito'},{status:409});return NextResponse.json(data)
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}
async function DELETEAutenticado(req:NextRequest){try{
const numero=Number(req.nextUrl.searchParams.get('numero'));const versao=Number(req.nextUrl.searchParams.get('versao'));if(!valido(numero)||!Number.isInteger(versao)||versao<1)return NextResponse.json({error:'Parâmetros inválidos'},{status:400})
const {data,error}=await supabaseServer().rpc('p6_enfermaria_arquivar_leito',{p_numero:numero,p_versao:versao});if(error)throw error;if(data?.error)return NextResponse.json(data,{status:409});return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}


export const GET=comAutorRota(GETAutenticado)
export const PUT=comAutorRota(PUTAutenticado)
export const DELETE=comAutorRota(DELETEAutenticado)
