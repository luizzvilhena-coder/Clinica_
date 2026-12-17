import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {preservarRegistrosMedicosP6} from '@/lib/preservar-registros-medicos-p6'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {setorAtual,setorSolicitado,leitoExtra} from '@/lib/setor-api'
import { after, NextRequest, NextResponse } from 'next/server'
import {avisarGravacaoP6} from '@/lib/avisos-leitos-server-p6'
import {usaBundleUti} from '@/lib/bundle-uti'
import { supabaseServer } from '@/lib/supabase-server'
import { guardarHistoricoUnico } from '@/lib/historico-unico'
async function generation(){const {data,error}=await supabaseServer().from('uti_painel_estado').select('geracao').eq('id',1).single();if(error)throw error;return Number(data.geracao)}
async function GETAutenticado(req:NextRequest){if(req.nextUrl.searchParams.has('setor')&&!setorSolicitado(req))return NextResponse.json({error:'Setor inválido'},{status:400});if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req));try{const db=supabaseServer();const todos=req.nextUrl.searchParams.get('todos')==='1';if(todos){const [{data,error},g]=await Promise.all([db.from('uti_leitos').select('numero,dados,saved_at,versao,updated_at').order('numero',{ascending:true}),generation()]);if(error)throw error;return NextResponse.json({leitos:(data||[]).map(row=>({...row,dados:row.dados&&Object.keys(row.dados).length?row.dados:null})),geracao:g},{headers:{'Cache-Control':'no-store'}})}const numero=Number(req.nextUrl.searchParams.get('numero'));if(!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Leito inválido'},{status:400});const [{data,error},g]=await Promise.all([db.from('uti_leitos').select('numero,dados,saved_at,versao,updated_at').eq('numero',numero).maybeSingle(),generation()]);if(error)throw error;return NextResponse.json(data ? {...data,dados:data.dados&&Object.keys(data.dados).length?data.dados:null,geracao:g} : {numero,dados:null,saved_at:null,versao:0,updated_at:null,geracao:g},{headers:{'Cache-Control':'no-store'}})}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}}
async function PUTAutenticado(req:Request){
  if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para vincular o salvamento ao setor correto.'},{status:409})
 if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req))
 try{
  const {numero,dados,savedAt,versao,geracao,hospital,data:plantaoData,turno}=await req.json()
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0||!Number.isInteger(geracao)||geracao<1)
    return NextResponse.json({error:'Dados, versão ou geração inválidos'},{status:400})
  const db=supabaseServer()
  const {data:anterior,error:erroAnterior}=await db.from('uti_leitos').select('dados,versao').eq('numero',numero).maybeSingle()
  if(erroAnterior)throw erroAnterior
  const dadosProtegidos=anterior?.dados&&Number(anterior.versao)===versao?preservarRegistrosMedicosP6(anterior.dados,dados):dados
  const {data,error}=await db.rpc('p6_salvar_leito',{
    p_numero:numero,p_dados:dadosProtegidos,p_saved_at:Number(savedAt)||Date.now(),p_versao:versao,p_geracao:geracao
  })
  if(error)throw error
  if(data?.error)return NextResponse.json(data,{status:data.error==='painel_atualizado'?410:409})
  // Arquivar apenas uma versão confirmada, não a cópia possivelmente antiga do cliente.
  let historicoSincronizado=true,conteudoConfirmado=false
  if(typeof dados.nomeCompleto==='string' && dados.nomeCompleto.trim()){
    const {data:atual,error:erroLeitura}=await db.from('uti_leitos')
      .select('dados,versao').eq('numero',numero).maybeSingle()
    if(erroLeitura){historicoSincronizado=false}
    else if(atual?.dados && Number(atual.versao)===Number(data.versao)){
      // Reutiliza a leitura desta versão sem enviar o prontuário de volta ao cliente.
      conteudoConfirmado=mesmoConteudo(atual.dados,dados)
      try { await guardarHistoricoUnico(db,numero,atual.dados,String(hospital||''),String(plantaoData||''),String(turno||'')) }
      catch { historicoSincronizado=false }
    }
  }
  return NextResponse.json({...(data && typeof data==='object' ? data : {}),historicoSincronizado,conteudoConfirmado},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}
}
async function DELETEAutenticado(req:NextRequest){if(!setorSolicitado(req))return NextResponse.json({error:'Atualize a aba para vincular o salvamento ao setor correto.'},{status:409});if(setorAtual(req)!=='UTI')return leitoExtra(req,setorAtual(req));try{
if(req.nextUrl.searchParams.get('todos')==='1'){const geracao=Number(req.nextUrl.searchParams.get('geracao'));if(!Number.isInteger(geracao)||geracao<1)return NextResponse.json({error:'Geração obrigatória'},{status:400});const {data,error}=await supabaseServer().rpc('p6_novo_painel',{p_geracao:geracao,p_hospital:req.nextUrl.searchParams.get('hospital')||'',p_data:req.nextUrl.searchParams.get('data')||'',p_turno:req.nextUrl.searchParams.get('turno')||''});if(error)throw error;if(data?.error)return NextResponse.json(data,{status:409});return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})}const numero=Number(req.nextUrl.searchParams.get('numero'));
const geracao=Number(req.nextUrl.searchParams.get('geracao'));
const versao=Number(req.nextUrl.searchParams.get('versao'));
if(!Number.isInteger(numero)||numero<1||numero>10||!Number.isSafeInteger(geracao)||geracao<1||!Number.isSafeInteger(versao)||versao<0)
 return NextResponse.json({error:'Atualize o leito antes de liberá-lo.'},{status:400});
const {data,error}=await supabaseServer().rpc('p6_liberar_leito_sincronizado',{
 p_numero:numero,p_geracao:geracao,p_versao:versao,
 p_hospital:req.nextUrl.searchParams.get('hospital')||'',p_data:req.nextUrl.searchParams.get('data')||'',p_turno:req.nextUrl.searchParams.get('turno')||''
});
if(error)throw error;
if(data?.error)return NextResponse.json(data,{status:data.error==='painel_atualizado'?410:409});
return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}})
}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro'},{status:500})}}

export const GET=comAutorRota(GETAutenticado)
export const PUT=comAutorRota(async(req:Request)=>{
 const resposta=await PUTAutenticado(req)
 const setor=setorSolicitado(req)
 if(resposta.ok&&setor&&usaBundleUti(setor))after(()=>avisarGravacaoP6(setor))
 return resposta
})
export const DELETE=comAutorRota(DELETEAutenticado)

