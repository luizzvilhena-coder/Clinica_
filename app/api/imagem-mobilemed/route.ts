import {NextRequest,NextResponse} from 'next/server'
import {contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {setorSolicitado} from '@/lib/setor-api'
import {identidadePortal,pacienteValido,type Estudo} from '@/lib/portal-imagem'
import {controleDeConsultas,falhaPortal,abrirPortal,lerMobilemed} from '@/lib/mobilemed-server'
import {comAutorMobilemed,contaMobilemed} from '@/lib/mobilemed-acesso-server'

export const runtime='nodejs'
export const preferredRegion='gru1'
export const maxDuration=90
const resposta=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const reservar=controleDeConsultas()
async function consultar(req:NextRequest){
 const autor=contextoAutorAtual()
 const setor=setorSolicitado(req)
 if(!setor||autor?.modo!=='profissional'||!autor.autor?.id||req.headers.get('origin')!==req.nextUrl.origin)return resposta({erro:'acesso'},403)
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>5000)return resposta({erro:'dados'},400)
 const {numero,cnes,identidade,aba,concluidos}=await req.json().catch(()=>null)||{}
 if(!Number.isInteger(numero)||numero<1||numero>10||(cnes!=='2694778'&&cnes!=='2337339'))return resposta({erro:'dados'},400)
 if(!autor.administrador)return resposta({erro:'acesso'},403)
 const vinculo=JSON.stringify([cnes,autor.autor.id,setor,numero,identidade])
 const acesso=contaMobilemed(cnes)
 if(!acesso)return resposta({erro:'configuracao'},503)
 const vaga=reservar(vinculo,aba,req.signal)
 if(!vaga)return resposta({erro:'ocupado'},429)
 const fim=Date.now()+68000
 let etapa='leito'
 const passo=(nome:string)=>{etapa=nome}
 try{
  const db=supabaseServer()
  async function paciente(){
   let consulta=db.from(setor==='UTI'?'uti_leitos':'p6_setor_leitos').select('dados').eq('numero',numero)
   if(setor!=='UTI')consulta=consulta.eq('setor',setor)
   const {data,error}=await consulta.maybeSingle()
   if(error)throw Error('banco')
   const p=data?.dados
   return p&&pacienteValido(p)&&identidadePortal(p)===identidade?p:null
  }
  const p=await paciente()
  if(!p)return resposta({erro:'leito'},409)
  if(vaga.interrompida())return resposta({erro:'tempo'},408)
  const {browser,page}=await abrirPortal('laudos.mobilemed.com.br',passo)
  const fechar=()=>{void browser.close().catch(()=>{})}
  vaga.vincular(fechar)
  if(vaga.interrompida())return resposta({erro:'rede'},408)
  try{
   const estudos:Estudo[]=[]
   const anteriores=new Set<string>(Array.isArray(concluidos)?concluidos.filter(k=>typeof k==='string'&&/^mm-(?:p-)?[a-f0-9]{24}(?:-[a-f0-9]{12})?$/.test(k)).slice(0,48):[])
   const resultado=await lerMobilemed(page,acesso,p,cnes,passo,estudos,anteriores,fim).catch(e=>{
    if(!estudos.length||e instanceof Error&&['origem','unidade','divergente','ambiguo'].includes(e.message))throw e
    return {estudos,validouUnidade:true,parcial:true,retomar:true}
   })
   if(!await paciente())return resposta({erro:'leito'},409)
   const res=resposta(resultado)
   res.headers.set('x-eclinic-autor',autor.autor.id)
   return res
  }finally{
   vaga.encerrar()
  }
 }catch(erro){
  const falha=falhaPortal(erro,etapa)
  console.warn('mobilemed_consulta',JSON.stringify({codigo:falha.codigo}))
  return resposta(falha,502)
 }
 finally{vaga.encerrar()}
}
export const POST=comAutorMobilemed(consultar)
