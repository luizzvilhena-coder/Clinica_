import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextRequest,NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {supabaseServer} from '@/lib/supabase-server'
import {setorAtual} from '@/lib/setor-api'
import type {LeitoState} from '@/lib/uti'
export const runtime='nodejs'

const BUCKET='p6-sinais-vitais-fotos'
const MAX=10*1024*1024
const formatos:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'}
const norm=(v:unknown)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toUpperCase()

async function obterPaciente(req:NextRequest,numero:number){
 const setor=setorAtual(req),db=supabaseServer()
 const base=setor==='Enfermaria'&&req.nextUrl.searchParams.get('origem')==='enfermaria-legada'?db.from('p6_enfermaria_leitos').select('dados').eq('numero',numero):setor==='UTI'
  ?db.from('uti_leitos').select('dados').eq('numero',numero)
  :db.from('p6_setor_leitos').select('dados').eq('setor',setor).eq('numero',numero)
 const {data,error}=await base.maybeSingle()
 if(error)throw error
 return {db,paciente:data?.dados as LeitoState|undefined}
}
const falha=(mensagem:string,status:number)=>NextResponse.json({error:mensagem},{status,headers:{'Cache-Control':'no-store'}})
const campoFoto=(req:NextRequest)=>req.nextUrl.searchParams.get('tipo')==='glicemia'?'fotosGlicemiaP6':'fotosSinaisVitais'
const numeroValido=(n:number)=>Number.isInteger(n)&&n>=1&&n<=10

async function POSTAutenticado(req:NextRequest){
 try{
  const form=await req.formData()
  const numero=Number(form.get('numero'))
  const nome=String(form.get('nomeCompleto')||'')
  const nascimento=String(form.get('dataNascimento')||'')
  const data=String(form.get('data')||'')
  if(!numeroValido(numero)||!nome.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(nascimento)||!/^\d{4}-\d{2}-\d{2}$/.test(data))
    return falha('Paciente ou data inválidos.',400)
  const foto=form.get('foto')
  if(!(foto instanceof File)||foto.size<1||foto.size>MAX||!formatos[foto.type])
    return falha('Envie uma foto JPEG, PNG, WEBP ou HEIC de até 10 MB.',400)
  const {db,paciente}=await obterPaciente(req,numero)
  if(!paciente||norm(paciente.nomeCompleto)!==norm(nome)||paciente.dataNascimento!==nascimento)
    return falha('O paciente não foi encontrado ou o leito mudou. Salve o prontuário e tente novamente.',409)
  const id=randomUUID()
  const caminho=`controles/${data.slice(0,4)}/${randomUUID()}.${formatos[foto.type]}`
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
  const foto=paciente?.[campoFoto(req)]?.find(f=>f?.id===id)
  if(!foto||!/^controles\/\d{4}\/[0-9a-f-]+\.(?:jpg|png|webp|heic|heif)$/i.test(foto.caminho))
    return falha('Foto não encontrada no prontuário atual.',404)
  const {data,error}=await db.storage.from(BUCKET).download(foto.caminho)
  if(error||!data)return falha('Não foi possível abrir a foto.',404)
  return new Response(await data.arrayBuffer(),{
   status:200,
   headers:{'Content-Type':formatos[foto.formato]?foto.formato:'application/octet-stream','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff'}
  })
 }catch(e){return falha(e instanceof Error?e.message:'Erro ao abrir foto.',500)}
}


async function DELETEAutenticado(req:NextRequest){
 try{
  const {numero:rawNumero,id,nomeCompleto,dataNascimento}=await req.json()
  const numero=Number(rawNumero)
  if(!numeroValido(numero)||typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id)||typeof nomeCompleto!=='string'||typeof dataNascimento!=='string')
   return falha('Dados da foto inválidos.',400)
  const {db,paciente}=await obterPaciente(req,numero)
  if(!paciente||norm(paciente.nomeCompleto)!==norm(nomeCompleto)||paciente.dataNascimento!==dataNascimento)
   return falha('O paciente do leito mudou. Confira o prontuário antes de excluir.',409)
  const foto=Array.isArray(paciente[campoFoto(req)])?(paciente[campoFoto(req)]||[]).find(item=>item?.id===id):undefined
  if(!foto||!/^controles\/\d{4}\/[0-9a-f-]+\.(?:jpg|png|webp|heic|heif)$/i.test(foto.caminho))
   return falha('Foto não encontrada no histórico deste paciente.',404)
  const {error}=await db.storage.from(BUCKET).remove([foto.caminho])
  if(error)throw error
  return NextResponse.json({excluida:true,id},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return falha(e instanceof Error?e.message:'Erro ao excluir foto.',500)}
}

export const POST=comAutorRota(POSTAutenticado)
export const GET=comAutorRota(GETAutenticado)
export const DELETE=comAutorRota(DELETEAutenticado)
