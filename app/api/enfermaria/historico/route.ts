import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextRequest,NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
async function GETAutenticado(req:NextRequest){try{
const db=supabaseServer();const id=req.nextUrl.searchParams.get('id');const numero=Number(req.nextUrl.searchParams.get('numero'));const valid=Number.isInteger(numero)&&numero>=1&&numero<=10;
if(id){const {data,error}=await db.from('p6_enfermaria_historico').select('id,numero,dados,salvo_em').eq('id',id).maybeSingle();if(error)throw error;return data?NextResponse.json(data,{headers:{'Cache-Control':'no-store'}}):NextResponse.json({error:'Não encontrado'},{status:404})}
let q=db.from('p6_enfermaria_historico').select('id,numero,dados,salvo_em').order('salvo_em',{ascending:false}).limit(100);if(valid)q=q.eq('numero',numero);
const {data,error}=await q;if(error)throw error;return NextResponse.json((data||[]).map(x=>({id:x.id,numero:x.numero,salvo_em:x.salvo_em,nome:String(x.dados?.nome||x.dados?.nomeCompleto||''),dataNascimento:String(x.dados?.dataNascimento||'')})),{headers:{'Cache-Control':'no-store'}})
}catch(e){return NextResponse.json({error:String(e)},{status:500})}}


export const GET=comAutorRota(GETAutenticado)
