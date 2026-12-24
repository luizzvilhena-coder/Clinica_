import {metadadosPublicosP6,mudarMetadadosP6,CHAVE_PORTAIS} from '@/lib/metadados-portais-server-p6'
import {setorAtual} from '@/lib/setor-api'
import {painelPrivado} from '@/lib/painel-privado'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
async function GETAutenticado(req:Request){
 if(painelPrivado(setorAtual(req)))return NextResponse.json({dados:null},{headers:{"Cache-Control":"no-store"}})
 try{
  const {data,error}=await supabaseServer().from('uti_painel_metadados').select('dados').eq('id',1).maybeSingle()
  if(error)throw error
  return NextResponse.json({dados:metadadosPublicosP6(data?.dados||null)},{headers:{'Cache-Control':'no-store'}})
 }catch{return NextResponse.json({error:'Metadados indisponíveis'},{status:503})}
}
async function PUTAutenticado(req:Request){
 try{
  const {dados}=await req.json()
  if(painelPrivado(setorAtual(req)))return NextResponse.json({ok:true})
  if(!dados||typeof dados.hospital!=='string'||typeof dados.setor!=='string'||!dados.plantao||typeof dados.plantao.data!=='string'||typeof dados.plantao.turno!=='string')return NextResponse.json({error:'Dados inválidos'},{status:400})
  await mudarMetadadosP6(anterior=>({...metadadosPublicosP6(dados),[CHAVE_PORTAIS]:anterior[CHAVE_PORTAIS]}),supabaseServer())
  return NextResponse.json({ok:true})
 }catch{return NextResponse.json({error:'Falha ao salvar'},{status:503})}
}


export const GET=comAutorRota(GETAutenticado)
export const PUT=comAutorRota(PUTAutenticado)
