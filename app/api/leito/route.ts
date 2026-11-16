import {setorAtual,setorSolicitado,leitoExtra} from '@/lib/setor-api'
import { NextRequest, NextResponse } from 'next/server'
import { supabaseServer } from '@/lib/supabase-server'
import { guardarHistoricoUnico } from '@/lib/historico-unico'
async function generation(){const {data,error}=await supabaseServer().from('uti_painel_estado').select('geracao').eq('id',1).single();if(error)throw error;return Number(data.geracao)}
export async function GET(req:NextRequest){if(req.nextUrl.searchParams.has('setor')&&!setorSolicitado(req))return NextResponse.json({error:'Setor inválido'},{status:400});if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req));try{const db=supabaseServer();const todos=req.nextUrl.searchParams.get('todos')==='1';if(todos){const [{data,error},g]=await Promise.all([db.from('uti_leitos').select('numero,dados,saved_at,versao,updated_at').order('numero',{ascending:true}),generation()]);if(error)throw error;return NextResponse.json({leitos:data||[],geracao:g},{headers:{'Cache-Control':'no-store'}})}const numero=Number(req.nextUrl.searchParams.get('numero'));if(!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Leito inválido'},{status:400});const [{data,error},g]=await Promise.all([db.from('uti_leitos').select('numero,dados,saved_at,versao,updated_at').eq('numero',numero).maybeSingle(),generation()]);if(error)throw error;return NextResponse.json(data ? {...data,geracao:g} : {numero,dados:null,saved_at:null,versao:0,updated_at:null,geracao:g},{headers:{'Cache-Control':'no-store'}})}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}}
export async function PUT(req:Request){
  if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para vincular o salvamento ao setor correto.'},{status:409})
 if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req))
 try{
  const {numero,dados,savedAt,versao,geracao,hospital,data:plantaoData,turno}=await req.json()
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0||!Number.isInteger(geracao)||geracao<1)
    return NextResponse.json({error:'Dados, versão ou geração inválidos'},{status:400})
  const db=supabaseServer()
  const {data,error}=await db.rpc('p6_salvar_leito',{
    p_numero:numero,p_dados:dados,p_saved_at:Number(savedAt)||Date.now(),p_versao:versao,p_geracao:geracao
  })
  if(error)throw error
  if(data?.error)return NextResponse.json(data,{status:data.error==='painel_atualizado'?410:409})
  // Arquivar apenas uma versão confirmada, não a cópia possivelmente antiga do cliente.
  let historicoSincronizado=true
  if(typeof dados.nomeCompleto==='string' && dados.nomeCompleto.trim()){
    const {data:atual,error:erroLeitura}=await db.from('uti_leitos')
      .select('dados,versao').eq('numero',numero).maybeSingle()
    if(erroLeitura){historicoSincronizado=false}
    else if(atual?.dados && Number(atual.versao)===Number(data.versao)){
      try { await guardarHistoricoUnico(db,numero,atual.dados,String(hospital||''),String(plantaoData||''),String(turno||'')) }
      catch { historicoSincronizado=false }
    }
  }
  return NextResponse.json({...(data && typeof data==='object' ? data : {}),historicoSincronizado},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}
export async function DELETE(req:NextRequest){if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para vincular o salvamento ao setor correto.'},{status:409});if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req));try{
if(req.nextUrl.searchParams.get('todos')==='1'){const geracao=Number(req.nextUrl.searchParams.get('geracao'));if(!Number.isInteger(geracao)||geracao<1)return NextResponse.json({error:'Geração obrigatória'},{status:400});const {data,error}=await supabaseServer().rpc('p6_novo_painel',{p_geracao:geracao,p_hospital:req.nextUrl.searchParams.get('hospital')||'',p_data:req.nextUrl.searchParams.get('data')||'',p_turno:req.nextUrl.searchParams.get('turno')||''});if(error)throw error;if(data?.error)return NextResponse.json(data,{status:409});return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})}const numero=Number(req.nextUrl.searchParams.get('numero'));const geracao=Number(req.nextUrl.searchParams.get('geracao'));if(!Number.isInteger(numero)||numero<1||numero>10||!Number.isInteger(geracao))return NextResponse.json({error:'Leito ou geração inválida'},{status:400});if(geracao!==await generation())return NextResponse.json({error:'painel_atualizado'},{status:410});const {data,error}=await supabaseServer().rpc('p6_arquivar_limpar_leito',{p_numero:numero,p_geracao:geracao,p_hospital:req.nextUrl.searchParams.get('hospital')||'',p_data:req.nextUrl.searchParams.get('data')||'',p_turno:req.nextUrl.searchParams.get('turno')||''});if(error)throw error;if(data?.error)return NextResponse.json(data,{status:409});return NextResponse.json(data)}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}}
