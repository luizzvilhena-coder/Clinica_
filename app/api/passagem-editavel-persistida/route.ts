import {comAutorRota} from '@/lib/contexto-profissional-server'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import {setorP6} from '@/lib/setores-p6'

export const runtime='nodejs'
const noCache={'Cache-Control':'no-store'}
function escopoAtual(req:NextRequest){const setor=setorP6(req.nextUrl.searchParams.get('setor')||'UTI');return setor?'passagem:p6:'+setor:null}

function autorizado(req:NextRequest, escrita=false) {
  if(req.cookies.get('clinica_auth')?.value!=='ok')return false
  if(escrita && req.cookies.get('clinica_mode')?.value==='visualizacao')return false
  return true
}
function documentoValido(v:unknown): v is {title:string;beds:unknown[];filename:string;premium?:boolean} {
  if(!v||typeof v!=='object'||Array.isArray(v))return false
  const d=v as Record<string,unknown>
  return typeof d.title==='string'&&d.title.length<=600&&
    typeof d.filename==='string'&&d.filename.length<=300&&
    Array.isArray(d.beds)&&d.beds.length<=20&&
    d.beds.every(b=>b && typeof b==='object'&&
      typeof (b as {title?:unknown}).title==='string'&&
      Array.isArray((b as {columns?:unknown}).columns))
}
function responderErro(e:unknown,status=500){
  const m=e instanceof Error?e.message:e&&typeof e==='object'&&'message' in e&&typeof e.message==='string'?e.message:'Falha de acesso ao Supabase'
  const conflito=m.includes('CONFLITO_VERSAO')
  return NextResponse.json({error:conflito?'A passagem foi salva por outra aba. Sua edição local foi preservada: copie-a antes de atualizar.':m},{status:conflito?409:status,headers:noCache})
}
async function GETAutenticado(req:NextRequest) {
  if(!autorizado(req))return NextResponse.json({error:'Faça login no painel para consultar a passagem.'},{status:401,headers:noCache})
  const escopo=escopoAtual(req)
  if(!escopo)return NextResponse.json({error:'Setor inválido.'},{status:400,headers:noCache})
  try {
    const db=supabaseServer()
    if(req.nextUrl.searchParams.get('historico')==='1'){
      const {data,error}=await db.from('passagem_editavel_versoes')
        .select('id,documento,revisao,motivo,criado_em').eq('escopo',escopo)
        .order('id',{ascending:false}).limit(30)
      if(error)throw error
      return NextResponse.json({versoes:data||[]},{headers:noCache})
    }
    const {data,error}=await db.from('passagem_editavel_atual')
      .select('documento,revisao,atualizado_em').eq('escopo',escopo).maybeSingle()
    if(error)throw error
    return NextResponse.json({documento:data?.documento||null,revisao:data?.revisao||0,atualizado_em:data?.atualizado_em||null},{headers:noCache})
  }catch(e){return responderErro(e)}
}
async function POSTAutenticado(req:NextRequest) {
  if(!autorizado(req,true))return NextResponse.json({error:'Acesso de edição necessário.'},{status:403,headers:noCache})
  const escopo=escopoAtual(req)
  if(!escopo)return NextResponse.json({error:'Setor inválido.'},{status:400,headers:noCache})
  try {
    const raw=await req.text()
    if(raw.length>550000)return NextResponse.json({error:'Passagem extensa demais; limite de 550 KB.'},{status:413,headers:noCache})
    const body=JSON.parse(raw) as {documento?:unknown;revisao?:unknown;registrarVersao?:unknown;motivo?:unknown}
    if(!documentoValido(body.documento))return NextResponse.json({error:'Estrutura da passagem inválida.'},{status:400,headers:noCache})
    const rev=Number(body.revisao)
    if(!Number.isSafeInteger(rev)||rev<0)return NextResponse.json({error:'Revisão inválida.'},{status:400,headers:noCache})
    const {data,error}=await supabaseServer().rpc('guardar_passagem_editavel',{
      p_escopo:escopo,p_documento:body.documento,p_revisao:rev,
      p_versao:body.registrarVersao===true,
      p_motivo:typeof body.motivo==='string'?body.motivo.slice(0,36):'salvar'
    })
    if(error)throw error
    if(!Number.isSafeInteger(data)||data<=rev)throw Error('O Supabase não confirmou a nova revisão.')
    const {data:check,error:checkError}=await supabaseServer().from('passagem_editavel_atual').select('revisao').eq('escopo',escopo).maybeSingle()
    if(checkError||check?.revisao!==data)throw Error('O banco não confirmou a revisão após a gravação.')
    return NextResponse.json({ok:true,revisao:data},{headers:noCache})
  }catch(e){return responderErro(e)}
}

export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
