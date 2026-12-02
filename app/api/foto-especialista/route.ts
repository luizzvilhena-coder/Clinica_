import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextRequest,NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {supabaseServer} from '@/lib/supabase-server'
import {setorAtual,setorSolicitado} from '@/lib/setor-api'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import type {LeitoState} from '@/lib/uti'
export const runtime='nodejs'

const BUCKET='p6-sinais-vitais-fotos'
const MAX=10*1024*1024
const formatos:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'}
const norm=(v:unknown)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase()

async function obterPaciente(req:NextRequest,numero:number){
 const setor=setorAtual(req),db=supabaseServer()
 if(!setorSolicitado(req))throw Error('Selecione o setor antes de gerenciar fotos.')
 const base=setor==='UTI'
  ?db.from('uti_leitos').select('dados').eq('numero',numero)
  :db.from('p6_setor_leitos').select('dados').eq('setor',setor).eq('numero',numero)
 const {data,error}=await base.maybeSingle()
 if(error)throw error
 return {db,paciente:data?.dados as LeitoState|undefined}
}
const falha=(mensagem:string,status:number)=>NextResponse.json({error:mensagem},{status,headers:{'Cache-Control':'no-store'}})
const numeroValido=(n:number)=>Number.isInteger(n)&&n>=1&&n<=10

async function POSTAutenticado(req:NextRequest){
 try{
  const form=await req.formData()
  const numero=Number(form.get('numero'))
  const nome=String(form.get('nomeCompleto')||'')
  const identidade=String(form.get('identidade')||'')
  const data=String(form.get('data')||'')
  if(!numeroValido(numero)||!nome.trim()||!identidade||!/^\d{4}-\d{2}-\d{2}$/.test(data))
    return falha('Paciente ou data inválidos.',400)
  const foto=form.get('foto')
  if(!(foto instanceof File)||foto.size<1||foto.size>MAX||!formatos[foto.type])
    return falha('Envie uma foto JPEG, PNG, WEBP ou HEIC de até 10 MB.',400)
  const {db,paciente}=await obterPaciente(req,numero)
  if(!paciente||norm(paciente.nomeCompleto)!==norm(nome)||identidadeCondutas(numero,setorAtual(req),paciente)!==identidade)
    return falha('O paciente não foi encontrado ou o leito mudou. Salve o prontuário e tente novamente.',409)
  const id=randomUUID()
  const caminho=`especialistas/${data.slice(0,4)}/${randomUUID()}.${formatos[foto.type]}`
  const {error}=await db.storage.from(BUCKET).upload(caminho,Buffer.from(await foto.arrayBuffer()),{
    upsert:false,contentType:foto.type,cacheControl:'0'
  })
  if(error)throw error
  return NextResponse.json({foto:{id,data,criadoEm:Date.now(),caminho,formato:foto.type}},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return falha(e instanceof Error?e.message:'Erro ao salvar foto.',500)}
}

async function GETAutenticado(req:NextRequest){
 try{
  const numero=Number(req.nextUrl.searchParams.get('numero'))
  const id=req.nextUrl.searchParams.get('id')
  if(!numeroValido(numero)||!id||!/^[0-9a-f-]{36}$/i.test(id))return falha('Foto inválida.',400)
  const {db,paciente}=await obterPaciente(req,numero)
  const avaliacaoId=req.nextUrl.searchParams.get('avaliacaoId')
  const foto=paciente?.avaliacoesEspecialistasP6?.find(a=>a.id===avaliacaoId)?.fotos?.find(f=>f.id===id)
  if(!foto||!/^especialistas\/\d{4}\/[0-9a-f-]+\.(?:jpg|png|webp|heic|heif)$/i.test(foto.caminho))
    return falha('Foto não encontrada no prontuário atual.',404)
  const {data,error}=await db.storage.from(BUCKET).download(foto.caminho)
  if(error||!data)return falha('Não foi possível abrir a foto.',404)
  return new Response(await data.arrayBuffer(),{
   status:200,
   headers:{'Content-Type':formatos[foto.formato]?foto.formato:'application/octet-stream','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff'}
  })
 }catch(e){return falha(e instanceof Error?e.message:'Erro ao abrir foto.',500)}
}


export const POST=comAutorRota(POSTAutenticado)
export const GET=comAutorRota(GETAutenticado)

async function DELETEAutenticado(req:NextRequest){
 try{
  const {numero,id,avaliacaoId,identidade}=await req.json()
  if(!numeroValido(numero)||typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id)||typeof avaliacaoId!=='string'||typeof identidade!=='string')return falha('Dados da foto inválidos.',400)
  const {db,paciente}=await obterPaciente(req,numero)
  if(!paciente||identidadeCondutas(numero,setorAtual(req),paciente)!==identidade)return falha('O paciente do leito mudou. Confira a avaliação.',409)
  const foto=paciente.avaliacoesEspecialistasP6?.find(a=>a.id===avaliacaoId)?.fotos?.find(f=>f.id===id)
  if(!foto||!/^especialistas\/\d{4}\/[0-9a-f-]+\.(?:jpg|png|webp|heic|heif)$/i.test(foto.caminho))return falha('Foto não encontrada nesta avaliação.',404)
  const {error}=await db.storage.from(BUCKET).remove([foto.caminho]);if(error)throw error
  return NextResponse.json({excluida:true,id},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return falha(e instanceof Error?e.message:'Erro ao excluir foto.',500)}
}
export const DELETE=comAutorRota(DELETEAutenticado)
