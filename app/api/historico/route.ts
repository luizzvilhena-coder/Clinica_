import {comAutorRota} from '@/lib/contexto-profissional-server'
import {setorAtual,setorSolicitado,historicoExtra} from '@/lib/setor-api'
import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import {normalizarNomePaciente,normalizarNascimento} from '@/lib/historico-pacientes'
import { chavePaciente, guardarHistoricoUnico } from '@/lib/historico-unico'

type PatientData=Record<string,unknown>
const valor=(d:PatientData,k:string)=>String(d[k]??'').trim()
const nome=(d:PatientData)=>normalizarNomePaciente(valor(d,'nomeCompleto'))
function pacienteIgual(a:PatientData,b:PatientData,mesmoLeito=false){
 if(!nome(a)||nome(a)!==nome(b))return false
 const dataA=valor(a,'dataNascimento'),dataB=valor(b,'dataNascimento')
 if(dataA&&dataB)return (normalizarNascimento(dataA)||dataA)===(normalizarNascimento(dataB)||dataB)
 const prontA=valor(a,'prontuario'),prontB=valor(b,'prontuario')
 if(prontA&&prontB)return prontA===prontB
 return mesmoLeito&&!dataA&&!dataB&&!prontA&&!prontB
}

async function GETAutenticado(req:NextRequest){
 if(setorAtual(req)!=='UTI')return historicoExtra(req,setorAtual(req))
 try{
  const numero=Number(req.nextUrl.searchParams.get('numero'))
  if(!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Leito inválido'},{status:400})
  const db=supabaseServer()
  const id=req.nextUrl.searchParams.get('id')
  const admin=req.nextUrl.searchParams.get('admin')==='1'
  const controles=req.nextUrl.searchParams.get('controles')==='1'
  if(id){
   const {data,error}=await db.from('uti_historico').select('dados,salvo_em')
      .eq('id',id).eq('numero',numero).gt('expira_em',new Date().toISOString()).maybeSingle()
   if(error)throw error
   if(!data||data.dados?.ocultoHistorico)
     return NextResponse.json({error:'Histórico não encontrado'},{status:404})
   const base=data.dados as PatientData
   if(req.nextUrl.searchParams.get('versao')==='1')return NextResponse.json({dados:base,origem:'versao_arquivada',salvo_em:data.salvo_em},{headers:{'Cache-Control':'no-store'}})
   let maisNovo:{dados:PatientData;quando:number;origem:string}={
     dados:base,quando:new Date(data.salvo_em).getTime(),origem:'historico'
   }
   const [anteriores,leitos]=await Promise.all([
     db.from('uti_historico').select('numero,dados,salvo_em')
       .gt('expira_em',new Date().toISOString()).order('salvo_em',{ascending:false}).limit(200),
     db.from('uti_leitos').select('numero,dados,updated_at')
   ])
   if(anteriores.error)throw anteriores.error
   if(leitos.error)throw leitos.error
   for(const linha of anteriores.data||[]){
     if(!linha.dados||linha.dados.ocultoHistorico
       ||!pacienteIgual(base,linha.dados,Number(linha.numero)===numero))continue
     const quando=new Date(linha.salvo_em).getTime()
     if(quando>maisNovo.quando)maisNovo={dados:linha.dados,quando,origem:'historico_recente'}
   }
   for(const linha of leitos.data||[]){
     if(!linha.dados||!pacienteIgual(base,linha.dados,Number(linha.numero)===numero))continue
     const quando=new Date(linha.updated_at).getTime()
     if(quando>maisNovo.quando)maisNovo={dados:linha.dados,quando,origem:'leito_atual'}
   }
   return NextResponse.json({dados:maisNovo.dados,origem:maisNovo.origem},{headers:{'Cache-Control':'no-store'}})
  }
  // A consulta não apaga prontuários; a expiração é apenas filtro de leitura.
  const {data,error}=await db.from('uti_historico').select('id,numero,iniciais,hospital,data_plantao,turno,salvo_em,dados').eq('numero',numero).gt('expira_em',new Date().toISOString()).order('salvo_em',{ascending:false}).limit(100)
  if(error)throw error
  const unicos = new Map<string, any>()
  for (const linha of data || []) {
    if (!admin && linha.dados?.ocultoHistorico) continue
    const chave = chavePaciente(linha.dados || {}) || 'registro:' + linha.id
    if (!unicos.has(chave)) unicos.set(chave, linha)
  }
  return NextResponse.json(Array.from(unicos.values()).map(({dados,...item}: any)=>({...item,ocultoHistorico:!!dados?.ocultoHistorico,saps3Justificativas:Array.isArray(dados?.saps3Justificativas)?dados.saps3Justificativas:[],idade:String(dados?.idade||''),nomeCompleto:String(dados?.nomeCompleto||''),dataNascimento:String(dados?.dataNascimento||''),prontuario:String(dados?.prontuario||''),...(controles?{controles:(Array.isArray(dados?.p6ControlesHistorico)?dados.p6ControlesHistorico:[]).map((snapshot:any)=>({...snapshot,data:snapshot.data||item.data_plantao||''}))}:{})})),{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro no histórico'},{status:500})}
}
async function POSTAutenticado(req:Request){
 if(setorAtual(req)!=='UTI')return historicoExtra(req,setorAtual(req))
 try{
  const {numero,dados,hospital,data_plantao,turno}=await req.json()
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object')return NextResponse.json({error:'Registro inválido'},{status:400})
  const db=supabaseServer()
  const {data:atual,error:erroLeitura}=await db.from('uti_leitos')
    .select('dados').eq('numero',numero).maybeSingle()
  if(erroLeitura)throw erroLeitura
  // Nunca salvar um snapshot antigo da aba como se fosse o último do paciente.
  if(!atual?.dados||!pacienteIgual(atual.dados,dados as PatientData,true))
    return NextResponse.json({error:'Dados diferentes do paciente atual. Confirme o salvamento do leito.'},{status:409})
  const id=await guardarHistoricoUnico(db,numero,atual.dados as PatientData,String(hospital||''),String(data_plantao||''),String(turno||''))
  return NextResponse.json({id},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro ao arquivar'},{status:500})}
}

async function DELETEAutenticado(req:NextRequest){
 if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para consultar ou gravar no histórico do setor correto.'},{status:409})
 try{
  const {numero,id,password}=await req.json().catch(()=>({}))
  if(!Number.isInteger(numero)||numero<1||numero>10||typeof id!=='string'||!id||typeof password!=='string')return NextResponse.json({error:'Dados inválidos'},{status:400})
  const expected=process.env.APP_PASSWORD||''
  if(!expected)return NextResponse.json({error:'Senha administrativa não configurada'},{status:503})
  const hash=(value:string)=>Buffer.from(createHash('sha256').update(value).digest('hex'))
  if(!timingSafeEqual(hash(password),hash(expected)))return NextResponse.json({error:'Senha incorreta'},{status:403})
  const {data,error}=await supabaseServer().from(setorAtual(req)==='UTI'?'uti_historico':'p6_setor_historico').delete().eq('id',id).eq('numero',numero).eq(setorAtual(req)==='UTI'?'numero':'setor',setorAtual(req)==='UTI'?numero:setorAtual(req)).select('id')
  if(error)throw error
  if(!data?.length)return NextResponse.json({error:'Paciente não encontrado no histórico deste leito'},{status:404})
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro ao excluir histórico'},{status:500})}
}

async function PATCHAutenticado(req:NextRequest){
 if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para consultar ou gravar no histórico do setor correto.'},{status:409})
 try{
  const {numero,id,password,ocultar}=await req.json().catch(()=>({}))
  if(!Number.isInteger(numero)||numero<1||numero>10||typeof id!=='string'||!id||typeof password!=='string'||typeof ocultar!=='boolean')return NextResponse.json({error:'Dados inválidos'},{status:400})
  const expected=process.env.APP_PASSWORD||''
  if(!expected)return NextResponse.json({error:'Senha não configurada'},{status:503})
  const hash=(v:string)=>Buffer.from(createHash('sha256').update(v).digest('hex'))
  if(!timingSafeEqual(hash(password),hash(expected)))return NextResponse.json({error:'Senha incorreta'},{status:403})
  const db=supabaseServer()
  const {data,error}=await db.from(setorAtual(req)==='UTI'?'uti_historico':'p6_setor_historico').select('dados').eq('id',id).eq('numero',numero).eq(setorAtual(req)==='UTI'?'numero':'setor',setorAtual(req)==='UTI'?numero:setorAtual(req)).maybeSingle()
  if(error)throw error
  if(!data)return NextResponse.json({error:'Registro não encontrado'},{status:404})
  const {error:saveError}=await db.from(setorAtual(req)==='UTI'?'uti_historico':'p6_setor_historico').update({dados:{...data.dados,ocultoHistorico:ocultar}}).eq('id',id).eq('numero',numero).eq(setorAtual(req)==='UTI'?'numero':'setor',setorAtual(req)==='UTI'?numero:setorAtual(req))
  if(saveError)throw saveError
  return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha ao alterar histórico'},{status:500})}
}

export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
export const DELETE=comAutorRota(DELETEAutenticado)
export const PATCH=comAutorRota(PATCHAutenticado)
