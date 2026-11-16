import {NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
export const setores=['UTI','Sala Vermelha','Sala Amarela','Enfermaria','Pediatria']
export const base='UTI'
export function setorAtual(req:Request,query=false){
 const url=new URL(req.url)
 const cookie=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('app_setor_p6='))
 let s=base
 try{s=decodeURIComponent(cookie?.slice('app_setor_p6='.length)||base)}catch{}
 if(query&&url.searchParams.has('setor'))s=url.searchParams.get('setor')||base
 return setores.includes(s)?s:base
}
const table='p6_setor_leitos',hist='p6_setor_historico',gen='uti_painel_estado'
const resp=(x:unknown)=>NextResponse.json(x,{headers:{'Cache-Control':'no-store'}})
const key=(d:any)=>{const n=String(d?.nomeCompleto||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();const id=String(d?.dataNascimento||d?.prontuario||'').trim();return n&&id?n+'|'+id:''}
async function epoch(db:ReturnType<typeof supabaseServer>){const r=await db.from(gen).select('geracao').eq('id',1).single();if(r.error)throw r.error;return Number(r.data.geracao)}
async function archive(db:ReturnType<typeof supabaseServer>,setor:string,numero:number,dados:any){const paciente_chave=key(dados);if(!paciente_chave)return;const r=await db.from(hist).upsert({setor,numero,paciente_chave,dados,salvo_em:new Date().toISOString()},{onConflict:'setor,paciente_chave'});if(r.error)throw r.error}
export async function leitoExtra(req:Request,setor:string){
 try{
 const db=supabaseServer(),url=new URL(req.url),g=await epoch(db)
 if(req.method==='GET'){
  if(url.searchParams.get('todos')==='1'){const r=await db.from(table).select('numero,dados,saved_at,versao,updated_at').eq('setor',setor).order('numero');if(r.error)throw r.error;return resp({leitos:r.data||[],geracao:g})}
  const n=Number(url.searchParams.get('numero'));if(!Number.isInteger(n)||n<1||n>10)return NextResponse.json({error:'Leito inválido'},{status:400})
  const r=await db.from(table).select('numero,dados,saved_at,versao,updated_at').eq('setor',setor).eq('numero',n).maybeSingle();if(r.error)throw r.error
  return resp(r.data?{...r.data,geracao:g}:{numero:n,dados:null,saved_at:null,versao:0,updated_at:null,geracao:g})
 }
 if(req.method==='PUT'){
  const {numero,dados,savedAt,versao,geracao}=await req.json()
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0)return NextResponse.json({error:'Dados inválidos'},{status:400})
  if(geracao!==g)return NextResponse.json({error:'painel_atualizado',geracao:g},{status:410})
  const r=versao===0?await db.from(table).insert({setor,numero,dados,saved_at:Number(savedAt)||Date.now(),versao:1}).select('versao,updated_at').maybeSingle():await db.from(table).update({dados,saved_at:Number(savedAt)||Date.now(),versao:versao+1,updated_at:new Date().toISOString()}).eq('setor',setor).eq('numero',numero).eq('versao',versao).select('versao,updated_at').maybeSingle()
  if(r.error)return NextResponse.json({error:r.error.code==='23505'?'conflito':r.error.message},{status:r.error.code==='23505'?409:500})
  if(!r.data)return NextResponse.json({error:'conflito'},{status:409})
  let historicoSincronizado=true;try{await archive(db,setor,numero,dados)}catch{historicoSincronizado=false}
  return resp({ok:true,versao:r.data.versao,updated_at:r.data.updated_at,geracao:g,historicoSincronizado})
 }
 if(req.method==='DELETE'){
  if(url.searchParams.get('todos')==='1')return NextResponse.json({error:'Encerre cada leito individualmente'},{status:400})
  const numero=Number(url.searchParams.get('numero'))
  if(!Number.isInteger(numero)||numero<1||numero>10||Number(url.searchParams.get('geracao'))!==g)return NextResponse.json({error:'Leito ou geração inválidos'},{status:409})
  const r=await db.from(table).select('dados').eq('setor',setor).eq('numero',numero).maybeSingle();if(r.error)throw r.error
  if(r.data?.dados)await archive(db,setor,numero,r.data.dados)
  const del=await db.from(table).delete().eq('setor',setor).eq('numero',numero);if(del.error)throw del.error
  return resp({ok:true,geracao:g})
 }
 return NextResponse.json({error:'Método inválido'},{status:405})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha no setor'},{status:500})}
}
export async function historicoExtra(req:Request,setor:string){
 try{
  const db=supabaseServer(),url=new URL(req.url),numero=Number(url.searchParams.get('numero'))
  if(req.method==='POST'){
   const b=await req.json(),n=Number(b.numero)
   if(!Number.isInteger(n)||n<1||n>10)return NextResponse.json({error:'Leito inválido'},{status:400})
   const r=await db.from(table).select('dados').eq('setor',setor).eq('numero',n).maybeSingle();if(r.error)throw r.error
   if(!r.data?.dados)return NextResponse.json({error:'Leito vazio'},{status:404})
   await archive(db,setor,n,r.data.dados)
   const found=await db.from(hist).select('id').eq('setor',setor).eq('paciente_chave',key(r.data.dados)).maybeSingle()
   return resp({id:found.data?.id||null})
  }
  if(req.method!=='GET'||!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Solicitação inválida'},{status:400})
  const id=url.searchParams.get('id')
  if(id){const r=await db.from(hist).select('dados,salvo_em').eq('setor',setor).eq('id',id).maybeSingle();if(r.error)throw r.error;if(!r.data)return NextResponse.json({error:'Prontuário não encontrado'},{status:404});return resp({dados:r.data.dados,origem:'historico_recente',salvo_em:r.data.salvo_em})}
  const r=await db.from(hist).select('id,numero,dados,salvo_em').eq('setor',setor).order('salvo_em',{ascending:false}).limit(200);if(r.error)throw r.error
  return resp((r.data||[]).map((x:any)=>({id:x.id,numero:x.numero,saps3Justificativas:Array.isArray(x.dados?.saps3Justificativas)?x.dados.saps3Justificativas:[],nomeCompleto:String(x.dados?.nomeCompleto||''),iniciais:String(x.dados?.iniciais||''),dataNascimento:String(x.dados?.dataNascimento||''),prontuario:String(x.dados?.prontuario||''),idade:String(x.dados?.idade||''),salvo_em:x.salvo_em,hospital:'',data_plantao:'',turno:''})))
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro no histórico do setor'},{status:500})}
}
