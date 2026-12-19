import {createClient,type Session} from '@supabase/supabase-js'
import type {NextRequest,NextResponse} from 'next/server'
import {lerAcesso,loginIndividualObrigatorio,type ContextoProfissional} from './acesso-assinado'
import type {PerfilProfissional} from './profissionais'
export const COOKIES_PROFISSIONAL={acesso:'clinica_access',renovacao:'clinica_refresh',cadastro:'clinica_cadastro'} as const
export function clienteAutenticacao(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;if(!url||!key)throw Error('Autenticação Supabase não configurada.');return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})}
const opcoes={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'}
export function gravarSessao(res:NextResponse,sessao:Session){res.cookies.set(COOKIES_PROFISSIONAL.acesso,sessao.access_token,{...opcoes,maxAge:sessao.expires_in||3600});res.cookies.set(COOKIES_PROFISSIONAL.renovacao,sessao.refresh_token,{...opcoes,maxAge:60*60*24*30});res.cookies.set('clinica_auth','',{...opcoes,maxAge:0});res.cookies.set('clinica_mode','profissional',{...opcoes,maxAge:60*60*24*30})}
export function limparSessao(res:NextResponse){
 for(const cnes of ['2694778','2337339'])res.cookies.set('ec_imagem_'+cnes,'',{...opcoes,path:'/api/imagem-mobilemed',maxAge:0})
 for(const nome of [...Object.values(COOKIES_PROFISSIONAL),'clinica_auth','clinica_mode','p6_premium'])res.cookies.set(nome,'',{...opcoes,maxAge:0})}
export function cookieCadastro(res:NextResponse,valor:string){res.cookies.set(COOKIES_PROFISSIONAL.cadastro,valor,{...opcoes,maxAge:1800})}
export function perfilDaLinha(r:Record<string,unknown>):PerfilProfissional{return{id:String(r.id),nomeCompleto:String(r.nome_completo),nomeProfissional:String(r.nome_profissional),crmNumero:String(r.crm_numero),crmUf:String(r.crm_uf),dataNascimento:String(r.data_nascimento||''),cpf:String(r.cpf||''),cns:String(r.cns||'')}}
// Compartilhar apenas a renovação em curso do mesmo cookie. Um leito
// não deve invalidar a renovação iniciada por outro na mesma sessão.
type Renovacao={sessao:Session|null;motivo?:string}
const renovacoes=new Map<string,{tarefa:Promise<Renovacao>;ate:number}>()
const motivos=new WeakMap<NextRequest,string>()
export function motivoSessao(req:NextRequest){
 return motivos.get(req)||(req.cookies.get(COOKIES_PROFISSIONAL.renovacao)?.value?'recusada':
  req.cookies.get(COOKIES_PROFISSIONAL.acesso)?.value?'semRenovacao':'semCookie')
}
async function renovarAcesso(token:string){
 const agora=Date.now()
 for(const [chave,item] of renovacoes)if(item.ate<=agora)renovacoes.delete(chave)
 const emCurso=renovacoes.get(token)
 if(emCurso)return emCurso.tarefa
 if(renovacoes.size>=512)throw Error('Serviço de sessão ocupado')
 // O cliente da renovação muda de sessão. Manter isolada a consulta do perfil.
 const tarefa=clienteAutenticacao().auth.refreshSession({refresh_token:token}).then(({data,error})=>{
  if(error&&(!error.status||error.status>=500||error.status===429))throw Error('Serviço de sessão indisponível')
  if(error){
   const codigo=error.code||''
   if(['session_not_found','session_expired','refresh_token_not_found','refresh_token_already_used'].includes(codigo))
    return {sessao:null,motivo:codigo}
   if(error.status===408||error.status===409||error.status===425)throw Error('Renovação temporariamente indisponível')
   return {sessao:null,motivo:'recusada'}
  }
  if(!data.session)throw Error('Renovação sem resposta')
  return {sessao:data.session,motivo:undefined}
 })
 const item={tarefa,ate:Infinity}
 renovacoes.set(token,item)
 try{
  const resultado=await tarefa
  // A requisição seguinte pode ter saído antes de o navegador aplicar os
  // cookies da primeira. Compartilhar esse resultado por dez segundos.
  item.ate=Date.now()+10000
  return resultado
 }catch(e){if(renovacoes.get(token)===item)renovacoes.delete(token);throw e}
}
function pertoDoVencimento(token:string){
 // Consultado apenas após getUser validar o acesso. A data serve só para agendamento.
 try{
  const parte=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
  const exp=Number(JSON.parse(atob(parte.padEnd(Math.ceil(parte.length/4)*4,'='))).exp)
  return Number.isFinite(exp)&&exp*1000-Date.now()<240000
 }catch{return false}
}
// Reutilizar a validação só dentro da própria requisição. O GET de
// cadastro e a consulta do contexto podem ler o mesmo cookie uma vez.
const porRequisicao=new WeakMap<NextRequest,ReturnType<typeof validarProfissional>>()
export function sessaoProfissional(req:NextRequest){
 const anterior=porRequisicao.get(req)
 if(anterior)return anterior
 const atual=validarProfissional(req)
 porRequisicao.set(req,atual)
 return atual
}
async function validarProfissional(req:NextRequest){
 const db=clienteAutenticacao(),acesso=req.cookies.get(COOKIES_PROFISSIONAL.acesso)?.value,renovacao=req.cookies.get(COOKIES_PROFISSIONAL.renovacao)?.value
 const atual=acesso?await db.auth.getUser(acesso):null
 if(atual?.error&&(!atual.error.status||atual.error.status>=500||atual.error.status===429))throw Error('Serviço de sessão indisponível')
 let usuario=atual?.data.user||null,sessao:Session|null=null
 const caminho=req.nextUrl.pathname
 const consulta=caminho==='/api/auth'&&req.headers.get('x-eclinic-consulta')==='1'
 // A cultura também renova um acesso vencido durante a própria consulta.
 const verificar=consulta&&req.headers.get('x-eclinic-aguardar')==='1'
 const antecipar=consulta&&!!usuario&&!!acesso&&pertoDoVencimento(acesso)
 if(renovacao&&!verificar&&(!usuario||antecipar)){
  const {sessao:nova,motivo}=await renovarAcesso(renovacao)
  if(motivo)motivos.set(req,motivo)
  if(nova&&(!usuario||nova.user.id===usuario.id)){
   const confirmada=await db.auth.getUser(nova.access_token)
   if(confirmada.error&&(!confirmada.error.status||confirmada.error.status>=500||confirmada.error.status===429))throw Error('Serviço de sessão indisponível')
   if(confirmada.data.user?.id===nova.user.id){
    sessao=nova
    usuario=confirmada.data.user
   }
  }
 }
 if(!usuario)return null
 if(!usuario.email_confirmed_at){motivos.set(req,'perfil');return null}
 const r=await db.from('clinica_profissionais').select('*').eq('id',usuario.id).maybeSingle();if(r.error)throw Error('Não foi possível consultar o cadastro profissional.')
 if(!r.data||r.data.ativo!==true)motivos.set(req,'perfil')
 if(r.data&&r.data.ativo!==true)return null
 return {acessos:{administrador:r.data?.administrador===true,premiumAutomatico:r.data?.premium_automatico===true,setoresPermitidos:Array.isArray(r.data?.setores_permitidos)?r.data.setores_permitidos as string[]:null},db,usuario,perfil:r.data?perfilDaLinha(r.data):null,sessao,acesso:sessao?.access_token||acesso||'',renovacao:sessao?.refresh_token||renovacao||''}
}
export async function contextoSessao(req:NextRequest):Promise<{contexto:ContextoProfissional;sessao:Session|null}|null>{
 if(req.cookies.has(COOKIES_PROFISSIONAL.acesso)||req.cookies.has(COOKIES_PROFISSIONAL.renovacao)){
  const s=await sessaoProfissional(req);if(s?.perfil){const {id,nomeCompleto,nomeProfissional,crmNumero,crmUf}=s.perfil;return {contexto:{...s.acessos,modo:'profissional',autor:{id,nomeCompleto,nomeProfissional,crmNumero,crmUf},exp:Date.now()+60000},sessao:s.sessao}}
 }
 const cookie=await lerAcesso<ContextoProfissional>(req.cookies.get('clinica_auth')?.value,'sessao-aplicativo')
 if(cookie&&!loginIndividualObrigatorio()&&(cookie.modo==='visualizacao'||cookie.modo==='legado'))return {contexto:{...cookie,exp:Date.now()+60000},sessao:null}
 return null
}
