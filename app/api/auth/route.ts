import {conferirSenhaPremium,premiumSecret,gravarAcessoPremium} from '@/lib/premium-auth'
import {lerConfirmacaoEmail} from '@/lib/confirmacao-email'
import {NextRequest,NextResponse} from 'next/server'
import {assinarAcesso,conferirSenhaAplicativo,lerAcesso,loginIndividualObrigatorio,mesmaOrigem,type ContextoProfissional} from '@/lib/acesso-assinado'
import {clienteAutenticacao,COOKIES_PROFISSIONAL,contextoSessao,motivoSessao,cookieCadastro,gravarSessao,limparSessao,sessaoProfissional,perfilDaLinha} from '@/lib/autenticacao-profissional'
import {validarPerfilProfissional,validarSenhaProfissional} from '@/lib/profissionais'
type Bilhete={email:string;finalidade:'cadastro'|'recuperar';metodo?:'senha-existente';exp:number}
const resposta=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}})
const emailValido=(v:unknown):v is string=>typeof v==='string'&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
/** Somente uma sessão Supabase autenticada pode completar um perfil pendente.
 * Conhecer o e-mail ou a senha coletiva do aplicativo não dá acesso à conta. */
async function liberarCadastro(email:string,sessao:import('@supabase/supabase-js').Session,senhaExistente:boolean){
 const r=resposta({ok:true,completarPerfil:true,senhaExistente,email})
 gravarSessao(r,sessao)
 cookieCadastro(r,await assinarAcesso({email,finalidade:'cadastro',
  ...(senhaExistente?{metodo:'senha-existente' as const}:{}),exp:Date.now()+1800000
 },'cadastro-profissional'))
 return r
}
export async function GET(req:NextRequest){
 try{
  if(req.nextUrl.searchParams.has('documentoProfissional')){
   const propriaSessao=await sessaoProfissional(req)
   if(!propriaSessao?.perfil)return resposta({error:'Sessão profissional necessária.'},401)
   const r=resposta({cpf:propriaSessao.perfil.cpf||''})
   if(propriaSessao.sessao)gravarSessao(r,propriaSessao.sessao)
   return r
  }
  if(req.nextUrl.searchParams.has('config'))return resposta({individualObrigatorio:loginIndividualObrigatorio()})
  const s=await contextoSessao(req)
  // Não chamar refreshSession pela segunda vez com o mesmo cookie em uma consulta.
  if(req.headers.get('x-eclinic-consulta')==='1'){
   if(!s){
    const motivo=motivoSessao(req)
    return resposta({ok:false,motivo},motivo==='perfil'?403:401)
   }
   // A identidade já foi validada nesta requisição. Retornar somente o
   // próprio e-mail confirmado à tela de consulta do administrador.
   const propria=s.contexto.administrador&&s.contexto.modo==='profissional'?await sessaoProfissional(req):null
   const email=propria&&propria.usuario.id===s.contexto.autor?.id?propria.usuario.email:undefined
   const r=resposta({ok:true,modo:s.contexto.modo,administrador:s.contexto.administrador===true,autor:s.contexto.autor?.id,email})
   if(s.sessao)gravarSessao(r,s.sessao)
   return r
  }
  if(s){const r=resposta({ok:true,modo:s.contexto.modo,administrador:s.contexto.administrador===true,perfil:s.contexto.autor,profissional:s.contexto.autor?.nomeProfissional||s.contexto.nomeLegado||''});if(s.sessao)gravarSessao(r,s.sessao);return r}
  const parcial=await sessaoProfissional(req)
  if(parcial){
   const bilhete=await lerAcesso<Bilhete>(req.cookies.get(COOKIES_PROFISSIONAL.cadastro)?.value,'cadastro-profissional')
   if(bilhete&&bilhete.email===parcial.usuario.email){
    const r=resposta({ok:true,completarPerfil:!parcial.perfil,redefinirSenha:bilhete.finalidade==='recuperar',senhaExistente:bilhete.metodo==='senha-existente',email:bilhete.email})
    if(parcial.sessao)gravarSessao(r,parcial.sessao)
    return r
   }
   if(!parcial.perfil&&parcial.usuario.email){
    const ativada=await parcial.db.auth.setSession({access_token:parcial.acesso,refresh_token:parcial.renovacao})
    if(ativada.data.session)return liberarCadastro(parcial.usuario.email.toLowerCase(),ativada.data.session,false)
   }
  }
  const pendente=await lerAcesso<Bilhete>(req.cookies.get(COOKIES_PROFISSIONAL.cadastro)?.value,'cadastro-profissional')
  if(pendente)return resposta({ok:true,aguardandoCodigo:true,email:pendente.email,finalidade:pendente.finalidade})
  return resposta({ok:false},401)
 }catch{return resposta({error:'Não foi possível conferir o acesso.'},503)}
}
export async function POST(req:NextRequest){
 if(!mesmaOrigem(req))return resposta({error:'Origem inválida.'},403)
 try{
  const body=await req.json(),acao=String(body.acao||'legado')
  if(acao==='visualizacao'||acao==='legado'){
   const modo=acao==='visualizacao'||body.modo==='visualizacao'?'visualizacao':'legado'
   if(loginIndividualObrigatorio())return resposta({error:'Entre com sua conta profissional.'},403)
   if(!await conferirSenhaAplicativo(body.password))return resposta({error:'Confira a senha de acesso.'},401)
   const nome=typeof body.profissional==='string'?body.profissional.trim().slice(0,160):''
   if(modo==='legado'&&!nome)return resposta({error:'Informe o profissional responsável.'},400)
   const r=resposta({ok:true,modo,profissional:nome});limparSessao(r)
   const c:ContextoProfissional={modo,autor:null,nomeLegado:nome,exp:Date.now()+24*60*60*1000}
   r.cookies.set('clinica_auth',await assinarAcesso(c,'sessao-aplicativo'),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:86400})
   r.cookies.set('clinica_mode',modo==='visualizacao'?'visualizacao':'plantao',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:86400});return r
  }
  if(acao==='login'||acao==='retomar-consulta'){
   if(!emailValido(body.email)||typeof body.password!=='string')return resposta({error:'Confira seu e-mail e senha.'},400)
   const retomar=acao==='retomar-consulta'
   if(retomar&&(typeof body.autor!=='string'||!body.autor))return resposta({error:'Conta do plantão não identificada.'},400)
   const abrirPremium=!retomar&&body.abrirPremium===true
   const db=clienteAutenticacao(),{data,error}=await db.auth.signInWithPassword({email:body.email.trim().toLowerCase(),password:body.password})
   if(error||!data.session||!data.user?.email_confirmed_at)return resposta({error:'E-mail ou senha inválidos, ou e-mail ainda não confirmado.'},401)
   const perfil=await db.from('clinica_profissionais').select('*').eq('id',data.user.id).maybeSingle()
   if(perfil.error)throw Error('Não foi possível consultar o cadastro profissional.')
   if(retomar){
    if(data.user.id!==body.autor||perfil.data?.id!==body.autor||perfil.data?.ativo!==true||perfil.data?.administrador!==true)
     return resposta({error:'Use a mesma conta do eClinic que abriu este plantão.'},403)
    const r=resposta({ok:true})
    gravarSessao(r,data.session)
    return r
   }
   if(!perfil.data)return liberarCadastro(data.user.email!.toLowerCase(),data.session,true)
   if(!perfil.data.ativo)return resposta({error:'Esta conta está inativa. Solicite a liberação ao administrador.'},403)
   const automatico=perfil.data.premium_automatico===true
   if(abrirPremium&&!automatico&&!premiumSecret())return resposta({error:'Acesso Premium não configurado no servidor.'},503)
   if(abrirPremium&&!automatico&&!conferirSenhaPremium(body.premiumPassword))return resposta({error:'Confira a senha da área Premium.'},401)
   const r=resposta({ok:true,modo:'profissional',perfil:perfilDaLinha(perfil.data),premium:automatico||abrirPremium,premiumAutomatico:automatico});gravarSessao(r,data.session)
   if(abrirPremium&&!automatico)gravarAcessoPremium(r)
   else r.cookies.set('p6_premium','',{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:0})
   return r
  }
  if(acao==='continuar-cadastro'){
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():''
   const senha=typeof body.password==='string'?body.password:''
   let usuario:import('@supabase/supabase-js').User|null=null
   let sessao:import('@supabase/supabase-js').Session|null=null
   let senhaExistente=false
   if(senha){
    if(!emailValido(email))return resposta({error:'Informe o e-mail confirmado.'},400)
    const login=await clienteAutenticacao().auth.signInWithPassword({email,password:senha})
    if(login.error||!login.data.user?.email_confirmed_at||!login.data.session)
     return resposta({error:'E-mail ou senha inválidos. Para continuar sem outro e-mail, use a senha da conta já confirmada.'},401)
    usuario=login.data.user;sessao=login.data.session;senhaExistente=true
   }else{
    const anterior=await sessaoProfissional(req)
    if(!anterior||(email&&email!==anterior.usuario.email?.toLowerCase()))
     return resposta({error:'Não encontrei uma sessão válida neste navegador. Informe a senha da conta para continuar sem outro e-mail.'},401)
    usuario=anterior.usuario
    const restaurar=await anterior.db.auth.setSession({access_token:anterior.acesso,refresh_token:anterior.renovacao})
    sessao=restaurar.data.session
   }
   if(!usuario?.email_confirmed_at||!usuario.email||!sessao)return resposta({error:'Confirme sua identidade para continuar.'},401)
   const perfil=await clienteAutenticacao().from('clinica_profissionais').select('id,ativo').eq('id',usuario.id).maybeSingle()
   if(perfil.error)throw Error('Não foi possível conferir o cadastro profissional.')
   if(perfil.data){
    if(!perfil.data.ativo)return resposta({error:'Esta conta está inativa. Solicite a liberação ao administrador.'},403)
    const r=resposta({ok:true,loginConcluido:true});gravarSessao(r,sessao);return r
   }
   return liberarCadastro(usuario.email.toLowerCase(),sessao,senhaExistente)
  }
  if(acao==='retomar-cadastro'){
   const pendente=await lerAcesso<Bilhete>(req.cookies.get(COOKIES_PROFISSIONAL.cadastro)?.value,'cadastro-profissional')
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():''
   if(pendente&&(!email||email===pendente.email))return resposta({ok:true,email:pendente.email,finalidade:pendente.finalidade})
   if(!emailValido(email))return resposta({error:'Informe o e-mail usado no cadastro para continuar.'},400)
   if(!await conferirSenhaAplicativo(body.codigoCadastro))return resposta({error:'Informe o código de cadastro (senha atual do aplicativo) para retomar a confirmação já recebida.'},403)
   const r=resposta({ok:true,email,finalidade:'cadastro'})
   cookieCadastro(r,await assinarAcesso({email,finalidade:'cadastro',exp:Date.now()+1800000},'cadastro-profissional'))
   return r
  }
  if(acao==='enviar-codigo'){
   if(!emailValido(body.email))return resposta({error:'Informe um e-mail válido.'},400)
   const email=body.email.trim().toLowerCase(),finalidade=body.finalidade==='recuperar'?'recuperar':'cadastro'
   if(finalidade==='cadastro'&&!await conferirSenhaAplicativo(body.codigoCadastro))return resposta({error:'Confira o código de cadastro (senha atual do aplicativo).'},403)
   const {error}=await clienteAutenticacao().auth.signInWithOtp({email,options:{shouldCreateUser:finalidade==='cadastro',emailRedirectTo:new URL('/login',process.env.NEXT_PUBLIC_SITE_URL||'https://clinica-p6.vercel.app').href}})
   if(error){const mensagem=error.code==='over_email_send_rate_limit'?'O limite de envio de e-mails do projeto foi atingido. No serviço padrão do Supabase são 2 e-mails por hora; aguarde a liberação antes de reenviar.':error.status===429?'Aguarde pelo menos 60 segundos entre solicitações de confirmação.':'O Supabase não conseguiu enviar a confirmação. Confira o envio de e-mail do projeto.';return resposta({error:mensagem},error.status===429?429:503)}
   const r=resposta({ok:true,email});cookieCadastro(r,await assinarAcesso({email,finalidade,exp:Date.now()+1800000},'cadastro-profissional'));return r
  }
  if(acao==='verificar-codigo'){
   const bilhete=await lerAcesso<Bilhete>(req.cookies.get(COOKIES_PROFISSIONAL.cadastro)?.value,'cadastro-profissional')
   // Código de recovery emitido pela administração do Supabase, não por
   // uma rota pública do P6. O próprio Auth verifica esse OTP e o email.
   const admin=body.metodo==='otp-admin'
   const emailAdmin=typeof body.email==='string'?body.email.trim().toLowerCase():''
   if(!bilhete&&!admin)return resposta({error:'Solicite novamente o código de confirmação.'},401)
   if(admin&&!emailValido(emailAdmin))return resposta({error:'Informe o e-mail da conta confirmada.'},400)
   const confirmacao=lerConfirmacaoEmail(String(body.codigo||''),process.env.NEXT_PUBLIC_SUPABASE_URL||'',new URL(req.url).origin)
   if(admin&&confirmacao.tipo!=='codigo')return resposta({error:'Informe somente o código temporário de recuperação do Supabase.'},400)
   const db=clienteAutenticacao()
   const resultado=confirmacao.tipo==='sessao'
    ?await db.auth.setSession({access_token:confirmacao.acesso,refresh_token:confirmacao.renovacao})
    :await db.auth.verifyOtp(confirmacao.tipo==='hash'
     ?{token_hash:confirmacao.tokenHash,type:'email'}
     :{email:admin?emailAdmin:bilhete!.email,token:confirmacao.token,type:admin?'recovery':'email'})
   const {data,error}=resultado
   const usuario=data.session?(await db.auth.getUser(data.session.access_token)).data.user:null
   const emailEsperado=admin?emailAdmin:bilhete!.email
   if(error||!data.session||!usuario||usuario.email?.toLowerCase()!==emailEsperado||!usuario.email_confirmed_at)
    return resposta({error:'Código inválido ou expirado. Gere outro código pelo Supabase.'},401)
   const existente=await db.from('clinica_profissionais').select('id').eq('id',usuario.id).maybeSingle()
   if(existente.error)throw Error('Não foi possível conferir o cadastro.')
   const finalidade=admin?(existente.data?'recuperar':'cadastro'):bilhete!.finalidade
   if(!admin&&finalidade==='cadastro'&&existente.data)return resposta({error:'Esta conta já tem cadastro. Entre com sua senha ou use Recuperar senha.'},409)
   if(!admin&&finalidade==='recuperar'&&!existente.data)return resposta({error:'Esta conta ainda não possui cadastro profissional.'},403)
   const r=resposta({ok:true,completarPerfil:finalidade==='cadastro',redefinirSenha:finalidade==='recuperar'})
   gravarSessao(r,data.session)
   if(admin)cookieCadastro(r,await assinarAcesso({email:emailEsperado,finalidade,exp:Date.now()+1800000},'cadastro-profissional'))
   return r
  }
  if(acao==='concluir-cadastro'||acao==='redefinir-senha'){
   const s=await sessaoProfissional(req),bilhete=await lerAcesso<Bilhete>(req.cookies.get(COOKIES_PROFISSIONAL.cadastro)?.value,'cadastro-profissional')
   if(!s||!bilhete||bilhete.email!==s.usuario.email)return resposta({error:'Confirme o e-mail antes de continuar.'},401)
   if(acao==='concluir-cadastro'&&(bilhete.finalidade!=='cadastro'||s.perfil))return resposta({error:'Use o login da conta já cadastrada.'},409)
   if(acao==='redefinir-senha'&&(bilhete.finalidade!=='recuperar'||!s.perfil))return resposta({error:'Confirme a recuperação de senha.'},403)
   const senhaExistente=acao==='concluir-cadastro'&&bilhete.metodo==='senha-existente'
   const password=senhaExistente?null:validarSenhaProfissional(body.password)
   const perfil=acao==='concluir-cadastro'?validarPerfilProfissional(body):null
   const ativada=await s.db.auth.setSession({access_token:s.acesso,refresh_token:s.renovacao})
   if(ativada.error||!ativada.data.session)throw Error('Sua sessão expirou. Use Concluir cadastro e entre com sua senha.')
   if(password){
    const alteracao=await s.db.auth.updateUser({password})
    if(alteracao.error)throw Error('Não foi possível definir a senha. Confira os requisitos e tente novamente.')
   }
   if(perfil){const r=await clienteAutenticacao().from('clinica_profissionais').insert({id:s.usuario.id,nome_completo:perfil.nomeCompleto,nome_profissional:perfil.nomeProfissional,crm_numero:perfil.crmNumero,crm_uf:perfil.crmUf,data_nascimento:perfil.dataNascimento,cpf:perfil.cpf||null,cns:perfil.cns||null,ativo:true});if(r.error)throw Error('Não foi possível concluir o cadastro. Tente novamente ou entre se já foi concluído.')}
   const atual=await s.db.auth.getSession();if(!atual.data.session)throw Error('Entre com sua nova senha para continuar.')
   const r=resposta({ok:true});gravarSessao(r,atual.data.session);cookieCadastro(r,'');return r
  }
  return resposta({error:'Operação inválida.'},400)
 }catch(e){return resposta({error:e instanceof Error?e.message:'Não foi possível concluir a operação.'},400)}
}
export async function DELETE(req:NextRequest){
 if(!mesmaOrigem(req))return resposta({error:'Origem inválida.'},403)
 const token=req.cookies.get(COOKIES_PROFISSIONAL.acesso)?.value
 if(token){try{await clienteAutenticacao().auth.admin.signOut(token,'local')}catch{}}
 const r=resposta({ok:true});limparSessao(r);return r
}
