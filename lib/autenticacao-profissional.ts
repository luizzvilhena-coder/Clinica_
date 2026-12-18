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
export async function sessaoProfissional(req:NextRequest){
 const db=clienteAutenticacao(),acesso=req.cookies.get(COOKIES_PROFISSIONAL.acesso)?.value,renovacao=req.cookies.get(COOKIES_PROFISSIONAL.renovacao)?.value
 let usuario=acesso?(await db.auth.getUser(acesso)).data.user:null,sessao:Session|null=null
 if(!usuario&&renovacao){const r=await db.auth.refreshSession({refresh_token:renovacao});if(!r.error&&r.data.session){sessao=r.data.session;usuario=(await db.auth.getUser(sessao.access_token)).data.user}}
 if(!usuario?.email_confirmed_at)return null
 const r=await db.from('clinica_profissionais').select('*').eq('id',usuario.id).maybeSingle();if(r.error)throw Error('Não foi possível consultar o cadastro profissional.')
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
