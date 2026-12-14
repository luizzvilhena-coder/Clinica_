import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextRequest,NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
import {documentoEvolucoesValido} from '@/lib/documento-evolucoes'
import {setorP6} from '@/lib/setores-p6'
export const runtime='nodejs'
const headers={'Cache-Control':'no-store'}
const responder=(body:unknown,status=200)=>NextResponse.json(body,{status,headers})
function escopo(req:NextRequest){const setor=setorP6(req.nextUrl.searchParams.get('setor')||'UTI');return setor?'evolucoes:p6:'+setor:null}
function autorizado(req:NextRequest,escrita=false){return req.cookies.get('clinica_auth')?.value==='ok'&&(!escrita||req.cookies.get('clinica_mode')?.value!=='visualizacao')}
function falha(erro:unknown){
 const mensagem=erro instanceof Error?erro.message:erro&&typeof erro==='object'&&'message' in erro?String(erro.message):'Não foi possível acessar a edição salva.'
 return mensagem.includes('CONFLITO_VERSAO')?responder({error:'Outra aba salvou uma edição mais recente. Sua cópia foi preservada. Abra a última salva antes de substituir.'},409):responder({error:mensagem},500)
}
async function GETAutenticado(req:NextRequest){
 if(!autorizado(req))return responder({error:'Faça login no painel para consultar a última edição.'},401)
 const chave=escopo(req);if(!chave)return responder({error:'Setor inválido.'},400)
 try{
  const {data,error}=await supabaseServer().from('passagem_editavel_atual').select('documento,revisao,atualizado_em').eq('escopo',chave).maybeSingle()
  if(error)throw error
  return responder({documento:data?.documento||null,revisao:data?.revisao||0,atualizado_em:data?.atualizado_em||null})
 }catch(e){return falha(e)}
}
async function POSTAutenticado(req:NextRequest){
 if(!autorizado(req,true))return responder({error:'Acesso de edição necessário para salvar.'},403)
 const chave=escopo(req);if(!chave)return responder({error:'Setor inválido.'},400)
 try{
  const raw=await req.text();if(raw.length>550000)return responder({error:'Documento extenso demais; limite de 550 KB.'},413)
  let body;try{body=JSON.parse(raw)}catch{return responder({error:'Documento inválido.'},400)}
  if(!body||!documentoEvolucoesValido(body.documento)||!Number.isSafeInteger(body.revisao)||body.revisao<0)return responder({error:'Documento ou revisão inválidos.'},400)
  const {data,error}=await supabaseServer().rpc('guardar_passagem_editavel',{p_escopo:chave,p_documento:body.documento,p_revisao:body.revisao,p_versao:false,p_motivo:'evolucoes'})
  if(error)throw error
  if(!Number.isSafeInteger(data)||data<=body.revisao)throw Error('O banco não confirmou a edição salva.')
  return responder({ok:true,revisao:data,atualizado_em:new Date().toISOString()})
 }catch(e){return falha(e)}
}

export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
