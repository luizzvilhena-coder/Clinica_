import {mesmoConteudo} from './confirmar-salvamento'
import {preservarRegistrosMedicosP6} from './preservar-registros-medicos-p6'
import {NextResponse} from 'next/server'
import {supabaseServer} from '@/lib/supabase-server'
import { setorP6 } from '@/lib/setores-p6'
export { setores } from '@/lib/setores-p6'
export const base='UTI'
export function setorSolicitado(req: Request) {
  const url = new URL(req.url)
  if (url.searchParams.has('setor')) return setorP6(url.searchParams.get('setor'))
  try {
    const origem = new URL(req.headers.get('referer') || '')
    if (origem.origin === url.origin) return setorP6(origem.searchParams.get('setor'))
  } catch {}
  return null
}

export function setorAtual(req: Request, _query = false) {
  const solicitado = setorSolicitado(req)
  if (solicitado) return solicitado
  const cookie = (req.headers.get('cookie') || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('app_setor_p6='))
  try { return setorP6(decodeURIComponent(cookie?.slice('app_setor_p6='.length) || '')) ?? base }
  catch { return base }
}

const table='p6_setor_leitos',hist='p6_setor_historico',gen='uti_painel_estado'
const resp=(x:unknown)=>NextResponse.json(x,{headers:{'Cache-Control':'no-store'}})
const key=(d:any,setor:string)=>{const n=String(d?.nomeCompleto||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();const idade=String(d?.idade??'').trim();const id=/^UTI 2(?: - |$)/.test(setor)?(/^\d{1,3}$/.test(idade)&&Number(idade)<=130?'idade:'+Number(idade):''):String(d?.dataNascimento||d?.prontuario||'').trim();return n&&id?n+'|'+id:''}
async function epoch(db:ReturnType<typeof supabaseServer>){const r=await db.from(gen).select('geracao').eq('id',1).single();if(r.error)throw r.error;return Number(r.data.geracao)}
async function archive(db:ReturnType<typeof supabaseServer>,setor:string,numero:number,dados:any){
 const paciente_chave=key(dados,setor);if(!paciente_chave)return
 const anterior=await db.from(hist).select('dados').eq('setor',setor).eq('paciente_chave',paciente_chave).maybeSingle();if(anterior.error)throw anterior.error
 const preservados=anterior.data?.dados?preservarRegistrosMedicosP6(anterior.data.dados,dados):dados
 const r=await db.from(hist).upsert({setor,numero,paciente_chave,dados:preservados,salvo_em:new Date().toISOString()},{onConflict:'setor,paciente_chave'});if(r.error)throw r.error
}
export async function leitoExtra(req:Request,setor:string){
 try{
 const db=supabaseServer(),url=new URL(req.url),g=await epoch(db)
 if(req.method==='GET'){
  if(url.searchParams.get('todos')==='1'){const r=await db.from(table).select('numero,dados,saved_at,versao,updated_at').eq('setor',setor).order('numero');if(r.error)throw r.error;return resp({leitos:r.data||[],geracao:g})}
  const n=Number(url.searchParams.get('numero'));if(!Number.isInteger(n)||n<1||n>10)return NextResponse.json({error:'Leito inválido'},{status:400})
  const r=await db.from(table).select('numero,dados,saved_at,versao,updated_at').eq('setor',setor).eq('numero',n).maybeSingle();if(r.error)throw r.error
  return resp(r.data?{...r.data,dados:Object.keys(r.data.dados||{}).length?r.data.dados:null,geracao:g}:{numero:n,dados:null,saved_at:null,versao:0,updated_at:null,geracao:g})
 }
 if(req.method==='PUT'){
  const corpo=await req.json(),{numero,savedAt,versao,geracao}=corpo
  let {dados}=corpo
  if(!Number.isInteger(numero)||numero<1||numero>10||!dados||typeof dados!=='object'||!Number.isInteger(versao)||versao<0)return NextResponse.json({error:'Dados inválidos'},{status:400})
  if(geracao!==g)return NextResponse.json({error:'painel_atualizado',geracao:g},{status:410})
  if(versao>0){const anterior=await db.from(table).select('dados').eq('setor',setor).eq('numero',numero).eq('versao',versao).maybeSingle();if(anterior.error)throw anterior.error;if(anterior.data?.dados)dados=preservarRegistrosMedicosP6(anterior.data.dados,dados)}
  const r=versao===0?await db.from(table).insert({setor,numero,dados,saved_at:Number(savedAt)||Date.now(),versao:1}).select('versao,updated_at,dados').maybeSingle():await db.from(table).update({dados,saved_at:Number(savedAt)||Date.now(),versao:versao+1,updated_at:new Date().toISOString()}).eq('setor',setor).eq('numero',numero).eq('versao',versao).select('versao,updated_at,dados').maybeSingle()
  if(r.error)return NextResponse.json({error:r.error.code==='23505'?'conflito':r.error.message},{status:r.error.code==='23505'?409:500})
  if(!r.data)return NextResponse.json({error:'conflito'},{status:409})
  let historicoSincronizado=true;try{await archive(db,setor,numero,dados)}catch{historicoSincronizado=false}
  return resp({ok:true,versao:r.data.versao,updated_at:r.data.updated_at,geracao:g,historicoSincronizado,conteudoConfirmado:mesmoConteudo(r.data.dados,corpo.dados)})
 }
 if(req.method==='DELETE'){
  if(url.searchParams.get('todos')==='1')return NextResponse.json({error:'Encerre cada leito individualmente'},{status:400})
  const numero=Number(url.searchParams.get('numero'))
  if(!Number.isInteger(numero)||numero<1||numero>10||Number(url.searchParams.get('geracao'))!==g)return NextResponse.json({error:'Leito ou geração inválidos'},{status:409})
  const versao=Number(url.searchParams.get('versao'))
  if(!Number.isSafeInteger(versao)||versao<1)return NextResponse.json({error:'Atualize o leito antes de liberá-lo.'},{status:409})
  const atual=await db.from(table).select('dados').eq('setor',setor).eq('numero',numero).eq('versao',versao).maybeSingle()
  if(atual.error)throw atual.error
  if(!atual.data)return NextResponse.json({error:'O leito foi alterado. Atualize antes de liberá-lo.'},{status:409})
  const {data,error}=await db.rpc('p6_limpar_leito_setor',{
   p_setor:setor,p_numero:numero,p_versao:versao,p_geracao:g,p_paciente_chave:key(atual.data.dados,setor)
  })
  if(error)throw error
  if(!data?.ok)return NextResponse.json({error:'O leito foi alterado. Atualize antes de liberá-lo.'},{status:409})
  return resp({ok:true,versao:data.versao,geracao:g})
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
   if(/^UTI 2(?: - |$)/.test(setor)&&!key(r.data.dados,setor))return NextResponse.json({error:'Informe o nome completo e a idade em anos.'},{status:400})
   if(key(b.dados,setor)!==key(r.data.dados,setor))return NextResponse.json({error:'O paciente do leito mudou. Atualize a aba.'},{status:409})
   await archive(db,setor,n,r.data.dados)
   const found=await db.from(hist).select('id').eq('setor',setor).eq('paciente_chave',key(r.data.dados,setor)).maybeSingle()
   return resp({id:found.data?.id||null})
  }
  if(req.method!=='GET'||!Number.isInteger(numero)||numero<1||numero>10)return NextResponse.json({error:'Solicitação inválida'},{status:400})
  const id=url.searchParams.get('id')
  if(id){const r=await db.from(hist).select('dados,salvo_em').eq('setor',setor).eq('id',id).maybeSingle();if(r.error)throw r.error;if(!r.data)return NextResponse.json({error:'Prontuário não encontrado'},{status:404});return resp({dados:r.data.dados,origem:'historico_recente',salvo_em:r.data.salvo_em})}
  const r=await db.from(hist).select('id,numero,dados,salvo_em').eq('setor',setor).order('salvo_em',{ascending:false}).limit(200);if(r.error)throw r.error
  return resp((r.data||[]).map((x:any)=>({id:x.id,numero:x.numero,saps3Justificativas:Array.isArray(x.dados?.saps3Justificativas)?x.dados.saps3Justificativas:[],nomeCompleto:String(x.dados?.nomeCompleto||''),iniciais:String(x.dados?.iniciais||''),dataNascimento:String(x.dados?.dataNascimento||''),prontuario:String(x.dados?.prontuario||''),idade:String(x.dados?.idade||''),salvo_em:x.salvo_em,hospital:'',data_plantao:'',turno:''})))
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Erro no histórico do setor'},{status:500})}
}

