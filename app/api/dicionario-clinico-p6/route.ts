import {NextResponse} from 'next/server'
import {comAutorRota,contextoAutorAtual} from '@/lib/contexto-profissional-server'
import {supabaseServer} from '@/lib/supabase-server'
import {categoriaDicionarioP6,canonicoDicionarioP6,catalogoDicionarioP6,termoSeguroDicionarioP6,categoriaCadastroP6,chaveCadastroP6,canonicoCadastroP6} from '@/lib/dicionario-clinico-p6'
const reply=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}})
const tabela='clinica_dicionario_p6'
async function GETAutenticado(){
 const id=contextoAutorAtual()?.autor?.id
 if(!id)return reply({aliases:[]})
 try{const {data,error}=await supabaseServer().from(tabela).select('topico,termo,canonico,status').eq('profissional_id',id).eq('status','confirmado').limit(2000);if(error)throw error;return reply({aliases:data||[]})}catch{return reply({aliases:[]},503)}
}
async function POSTAutenticado(req:Request){
 const id=contextoAutorAtual()?.autor?.id
 if(!id)return reply({error:'Acesso profissional necessário.'},403)
 try{
  const raw=await req.text();if(raw.length>512)return reply({error:'Somente um termo clínico isolado.'},400)
  const b=JSON.parse(raw)
  if(b.acao==='cadastrar'){
   const topico=categoriaCadastroP6(typeof b.topico==='string'?b.topico:'')
   const termo=chaveCadastroP6(typeof b.termo==='string'?b.termo:'')
   const canonico=canonicoCadastroP6(topico,typeof b.canonico==='string'?b.canonico:'')
   if(!topico||!termo||!canonico||b.confirmado!==true)return reply({error:'Confirme um nome de catálogo isolado, sem dados do paciente.'},400)
   const db=supabaseServer(),key={profissional_id:id,topico,termo}
   const anterior=await db.from(tabela).select('canonico,status').match(key).maybeSingle()
   if(anterior.error)throw anterior.error
   if(anterior.data?.status==='confirmado'&&anterior.data.canonico!==canonico)return reply({error:'Já existe associação diferente para esse termo.'},409)
   const registro={...key,canonico,status:'confirmado',atualizado_em:new Date().toISOString()}
   const salvo=anterior.data?await db.from(tabela).update(registro).match(key).eq('status',anterior.data.status).select('termo').maybeSingle():await db.from(tabela).insert(registro).select('termo').single()
   if(salvo.error||!salvo.data)throw salvo.error||Error('Cadastro não confirmado.')
   return reply({alias:{topico,termo,canonico,status:'confirmado'}})
  }
  const topico=categoriaDicionarioP6(typeof b.topico==='string'?b.topico:''),termo=typeof b.termo==='string'?b.termo:''
  if(!termoSeguroDicionarioP6(topico,termo))return reply({alias:null})
  const db=supabaseServer(),buscar=()=>db.from(tabela).select('topico,termo,canonico,status,atualizado_em').eq('profissional_id',id).eq('topico',topico).eq('termo',termo).maybeSingle()
  const encontrado=await buscar();if(encontrado.error)throw encontrado.error
  const antigo=encontrado.data
  if(b.acao==='corrigir'){
   const canonico=canonicoDicionarioP6(topico,typeof b.canonico==='string'?b.canonico:'')
   if(!canonico||antigo?.status==='confirmado'&&antigo.canonico!==canonico)return reply({error:'Confira a associação na administração.'},400)
   const {error}=await db.from(tabela).upsert({profissional_id:id,topico,termo,canonico,status:'confirmado',atualizado_em:new Date().toISOString()},{onConflict:'profissional_id,topico,termo'})
   if(error)throw error;return reply({ok:true})
  }
  if(b.acao==='confirmar'){
   const canonico=canonicoDicionarioP6(topico,typeof b.canonico==='string'?b.canonico:'')
   if(!antigo||!canonico||!['sugerido','confirmado'].includes(antigo.status)||antigo.canonico!==canonico)return reply({error:'Confirme uma associação reconhecida antes de salvar.'},400)
   const {error}=await db.from(tabela).update({status:'confirmado',atualizado_em:new Date().toISOString()}).eq('profissional_id',id).eq('topico',topico).eq('termo',termo).eq('canonico',canonico).in('status',['sugerido','confirmado'])
   if(error)throw error;return reply({ok:true})
  }
  if(b.acao==='rejeitar'){
   await db.from(tabela).update({status:'bloqueado',canonico:null,atualizado_em:new Date().toISOString()}).eq('profissional_id',id).eq('topico',topico).eq('termo',termo).eq('status','sugerido')
   return reply({ok:true})
  }
  if(b.acao!=='consultar')return reply({error:'Ação inválida.'},400)
  if(antigo)return reply({alias:['sugerido','confirmado'].includes(antigo.status)&&canonicoDicionarioP6(topico,antigo.canonico||'')?antigo:null})
  const key=process.env.OPENAI_API_KEY;if(!key)return reply({alias:null})
  const claim=await db.from(tabela).insert({profissional_id:id,topico,termo,status:'consultando'})
  if(claim.error){if(claim.error.code==='23505')return reply({alias:null});throw claim.error}
  const atualizar=async(canonico:string|null,status:string)=>db.from(tabela).update({canonico,status,atualizado_em:new Date().toISOString()}).eq('profissional_id',id).eq('topico',topico).eq('termo',termo).eq('status','consultando')
  try{
   const limite=await db.rpc('clinica_reservar_consulta_dicionario_p6')
   if(limite.error||limite.data!==true){await db.from(tabela).delete().eq('profissional_id',id).eq('topico',topico).eq('termo',termo).eq('status','consultando');return reply({alias:null})}
   const options=catalogoDicionarioP6(topico)
   const modelo=process.env.OPENAI_DICTIONARY_MODEL||'gpt-4o-mini'
   const dia=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
   const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(8000),body:JSON.stringify({model:modelo,temperature:0,max_tokens:80,store:false,response_format:{type:'json_object'},messages:[{role:'system',content:'Normalize apenas a abreviação clínica para uma opção exata do catálogo fornecido. Se ambígua, desconhecida ou incerta, devolva {"canonico":null}. Não infira dose, data, diagnóstico, resultado ou paciente. JSON somente.'},{role:'user',content:JSON.stringify({categoria:topico,termo,opcoes:options})}]})})
   if(!r.ok)throw Error('IA indisponível')
   const json=await r.json()
   const entrada=Number(json.usage?.prompt_tokens),saida=Number(json.usage?.completion_tokens)
   if(Number.isSafeInteger(entrada)&&entrada>=0&&Number.isSafeInteger(saida)&&saida>=0)await db.rpc('clinica_registrar_tokens_dicionario_p6',{p_dia:dia,p_modelo:modelo,p_entrada:entrada,p_saida:saida})
   const parsed=JSON.parse(json.choices?.[0]?.message?.content||'{}'),canonico=canonicoDicionarioP6(topico,typeof parsed.canonico==='string'?parsed.canonico:'')
   const saved=await atualizar(canonico||null,canonico?'sugerido':'bloqueado');if(saved.error)throw saved.error
   return reply({alias:canonico?{topico,termo,canonico,status:'sugerido'}:null})
  }catch{await atualizar(null,'bloqueado');return reply({alias:null})}
 }catch{return reply({alias:null},503)}
}
export const GET=comAutorRota(GETAutenticado)
export const POST=comAutorRota(POSTAutenticado)
