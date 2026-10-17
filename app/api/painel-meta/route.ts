import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
export async function GET(){
 try{
  const {data,error}=await supabaseServer().from('uti_painel_metadados').select('dados').eq('id',1).maybeSingle()
  if(error)throw error
  return NextResponse.json({dados:data?.dados||null},{headers:{'Cache-Control':'no-store'}})
 }catch{return NextResponse.json({error:'Metadados indisponíveis'},{status:503})}
}
export async function PUT(req:Request){
 try{
  const {dados}=await req.json()
  if(!dados||typeof dados.hospital!=='string'||typeof dados.setor!=='string'||!dados.plantao||typeof dados.plantao.data!=='string'||typeof dados.plantao.turno!=='string')return NextResponse.json({error:'Dados inválidos'},{status:400})
  const {error}=await supabaseServer().from('uti_painel_metadados').upsert({id:1,dados:{...dados,hospital:'PSM Roberto Macedo',setor:'Sala Vermelha'}})
  if(error)throw error
  return NextResponse.json({ok:true})
 }catch{return NextResponse.json({error:'Falha ao salvar'},{status:503})}
}
