'use client'
import './login.css'
import {LoginBackground} from '@/components/login-background'
import {limparZoomSessao} from '@/lib/zoom-sessao'
import {useEffect,useState,type FormEvent,type InputHTMLAttributes} from 'react'
import {Activity,Eye,EyeOff} from 'lucide-react'
import {CONFIG_PROFISSIONAL as config} from '@/lib/config-profissional'
import {UFS_BRASIL,idadeProfissional,destinoAposLogin} from '@/lib/profissionais'
import {CHAVE_LOCAL_PLANTAO,gravarLocalPlantao} from '@/lib/local-plantao'
import {LOCAIS_PLANTAO_P6,localPlantaoP6} from '@/lib/hospitais-documentos-p6'
import {CHAVE_CONFIRMACAO_PLANTAO,plantaoAtual} from '@/lib/plantao-atual'
import {atualizarProfissionalDaSessao} from '@/lib/profissional-cliente'
type Etapa='login'|'premium'|'recebido'|'login-codigo'|'codigo-login'|'retomar'|'recuperar-admin'|'cadastro'|'codigo'|'perfil'|'recuperar'|'nova-senha'|'visualizacao'|'legado'
const campo='mt-1 w-full min-w-0 rounded-lg border border-blue-400 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500'
const entradaExata={autoCapitalize:'none',autoCorrect:'off',spellCheck:false} as const
function CampoSenha({id,rotulo,ajuda,...props}:InputHTMLAttributes<HTMLInputElement>&{id:string;rotulo:string;ajuda?:string}){
 const [visivel,setVisivel]=useState(false)
 const acao=visivel?'Ocultar':'Mostrar'
 return <div className="text-sm font-semibold">
  <label htmlFor={id}>{rotulo}</label>
  <div className="login-senha">
   <input {...props} {...entradaExata} id={id} type={visivel?'text':'password'} className={campo}/>
   <button type="button" aria-label={acao+' '+rotulo.toLocaleLowerCase('pt-BR')} aria-controls={id} title={acao+' senha'} onClick={()=>setVisivel(v=>!v)}>
    {visivel?<EyeOff aria-hidden="true" size={19}/>:<Eye aria-hidden="true" size={19}/>}
   </button>
  </div>
  {ajuda&&<span className="mt-1 block text-xs font-normal text-slate-600">{ajuda}</span>}
 </div>
}
export default function LoginPage(){
 const [manterConectado,setManterConectado]=useState(false)
 const [administracao,setAdministracao]=useState(false)
 const [localEscolhido,setLocalEscolhido]=useState(false)
 const [etapa,setEtapa]=useState<Etapa>('login'),[hospital,setHospital]=useState<string>(config.hospitalPadrao),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[premiumPassword,setPremiumPassword]=useState(''),[metodoRecebido,setMetodoRecebido]=useState<'codigo'|'confirmado'>('codigo'),[confirmacao,setConfirmacao]=useState(''),[codigo,setCodigo]=useState(''),[codigoCadastro,setCodigoCadastro]=useState(''),[nomeCompleto,setNomeCompleto]=useState(''),[nomeProfissional,setNomeProfissional]=useState(''),[crmNumero,setCrmNumero]=useState(''),[crmUf,setCrmUf]=useState('PA'),[nascimento,setNascimento]=useState(''),[cpf,setCpf]=useState(''),[cns,setCns]=useState(''),[finalidade,setFinalidade]=useState<'cadastro'|'recuperar'>('cadastro'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[legado,setLegado]=useState(false),[perfilComSenhaExistente,setPerfilComSenhaExistente]=useState(false)
 useEffect(()=>{try{sessionStorage.removeItem('p6:boas-vindas-concluidas')}catch{}setAdministracao(destinoAposLogin(new URLSearchParams(location.search).get('next'))==='/admin');fetch('/api/auth?config=1',{cache:'no-store'}).then(r=>r.json()).then(d=>setLegado(!d.individualObrigatorio)).catch(()=>{});fetch('/api/auth',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.aguardandoCodigo){setEmail(d.email||'');setFinalidade(d.finalidade==='recuperar'?'recuperar':'cadastro');setEtapa(d.finalidade==='login'?'codigo-login':'codigo')}if(d.completarPerfil||d.redefinirSenha){setEmail(d.email||'');setPerfilComSenhaExistente(!!d.senhaExistente);setEtapa(d.redefinirSenha?'nova-senha':'perfil')}}).catch(()=>{});if(config.localEditavel)setHospital(sessionStorage.getItem(CHAVE_LOCAL_PLANTAO)||'')},[])
 useEffect(()=>{
  const params=new URLSearchParams(window.location.hash.slice(1))
  if(params.has('error')){window.history.replaceState(null,'',window.location.pathname+window.location.search);setError(params.get('error_code')==='otp_expired'?'Este link já foi usado ou expirou. Use uma nova confirmação do e-mail mais recente.':'O Supabase recusou a confirmação do e-mail.');return}
  if(!params.has('access_token')||!params.has('refresh_token'))return
  const retorno=window.location.href
  window.history.replaceState(null,'',window.location.pathname+window.location.search)
  setBusy(true);setError('')
  void fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'verificar-codigo',codigo:retorno})}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível confirmar o e-mail.');if(d.loginConcluido){await entrar();return}setEtapa(d.redefinirSenha?'nova-senha':'perfil')}).catch(e=>setError(e instanceof Error?e.message:'Solicite outra confirmação pelo aplicativo.')).finally(()=>setBusy(false))
 },[])
 const mudar=(e:Etapa)=>{setEtapa(e);setManterConectado(false);setError('');setPassword('');setPremiumPassword('');setConfirmacao('');setCodigo('');setMetodoRecebido('codigo');if(e!=='perfil')setPerfilComSenhaExistente(false)}
 const enviar=async(body:object)=>{const r=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,manterConectado})}),d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível continuar.');return d}

 const entrar=async()=>{const s=await atualizarProfissionalDaSessao();if(!s)throw Error('Não foi possível confirmar a sessão. Entre novamente.');limparZoomSessao(sessionStorage);if(!administracao)gravarLocalPlantao(localStorage,sessionStorage,hospital,'login',localEscolhido);localStorage.setItem('uti-painel:modo',s.modo==='visualizacao'?'visualizacao':'plantao');sessionStorage.setItem(CHAVE_CONFIRMACAO_PLANTAO,plantaoAtual().chave);sessionStorage.setItem('p6:avisos-login',Date.now().toString(36));location.replace(destinoAposLogin(new URLSearchParams(location.search).get('next')))}
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{
  if(etapa==='recebido'){
   if(metodoRecebido==='confirmado'){
    const d=await enviar({acao:'continuar-cadastro',email:email.trim().toLowerCase(),password})
    if(d.loginConcluido){await entrar();return}
    setEmail(d.email||email);setPerfilComSenhaExistente(!!d.senhaExistente);setPassword('');setEtapa('perfil')
   }else{
    const pendente=await enviar({acao:'retomar-cadastro',email:email.trim().toLowerCase(),codigoCadastro})
    setEmail(pendente.email||email);setFinalidade(pendente.finalidade==='recuperar'?'recuperar':'cadastro')
    const d=await enviar({acao:'verificar-codigo',codigo})
    setCodigo('');setPassword('')
    if(d.loginConcluido){await entrar();return}
    setEtapa(d.redefinirSenha?'nova-senha':'perfil')
   }
  }else if(etapa==='login-codigo'){
   await enviar({acao:'enviar-codigo',finalidade:'login',email:email.trim().toLowerCase()});setEtapa('codigo-login')
  }else if(etapa==='codigo-login'){
   await enviar({acao:'verificar-codigo',codigo});setCodigo('');await entrar()
  }else if(['login','premium','visualizacao','legado'].includes(etapa)){
   const login=await enviar({acao:etapa==='premium'?'login':etapa,email:email.trim().toLowerCase(),password,profissional:nomeProfissional,...(etapa==='premium'?{abrirPremium:true,premiumPassword}:{})})
   setPremiumPassword('')
   if(login.completarPerfil){setEmail(login.email||email);setPerfilComSenhaExistente(!!login.senhaExistente);setEtapa('perfil');setPassword('');return}
   await entrar()
  }else if(etapa==='retomar'){
   const continuacao=await enviar({acao:'continuar-cadastro',email:email.trim().toLowerCase(),password})
   if(continuacao.loginConcluido){await entrar();return}
   setEmail(continuacao.email||email);setPerfilComSenhaExistente(!!continuacao.senhaExistente)
   setPassword('');setConfirmacao('');setEtapa('perfil')
  }else if(etapa==='recuperar-admin'){
   const liberado=await enviar({acao:'verificar-codigo',metodo:'otp-admin',email:email.trim().toLowerCase(),codigo})
   setCodigo('');setPassword('');setConfirmacao('');setPerfilComSenhaExistente(false)
   setEtapa(liberado.redefinirSenha?'nova-senha':'perfil')
  }else if(etapa==='cadastro'||etapa==='recuperar'){
   const f=etapa==='recuperar'?'recuperar':'cadastro';await enviar({acao:'enviar-codigo',email:email.trim().toLowerCase(),codigoCadastro,finalidade:f});setFinalidade(f);setEtapa('codigo')
  }else if(etapa==='codigo'){
   await enviar({acao:'verificar-codigo',codigo});setPassword('');setConfirmacao('');setCodigo('');setEtapa(finalidade==='recuperar'?'nova-senha':'perfil')
  }else{
   const precisaSenha=etapa==='nova-senha'||!perfilComSenhaExistente
   if(precisaSenha&&password!==confirmacao)throw Error('As senhas precisam ser iguais.')
   await enviar({acao:etapa==='perfil'?'concluir-cadastro':'redefinir-senha',...(precisaSenha?{password}:{}),nomeCompleto,nomeProfissional,crmNumero,crmUf,dataNascimento:nascimento,cpf,cns})
   setPassword('');setConfirmacao('');setPerfilComSenhaExistente(false);setEtapa('login')
   setError('Cadastro concluído. Entre com seu e-mail e a senha da sua conta.')
  }
 }catch(e){setError(e instanceof Error?e.message:'Não foi possível concluir.')}finally{setBusy(false)}}
 const senhaNova=(etapa==='perfil'&&!perfilComSenhaExistente)||etapa==='nova-senha',idade=idadeProfissional(nascimento)
 const titulo={login:'Entrar',premium:'Entrar no aplicativo e na área Premium',recebido:'Já recebi o e-mail','login-codigo':'Entrar por código de e-mail','codigo-login':'Confirmar código de acesso',retomar:'Concluir cadastro','recuperar-admin':'Recuperar cadastro com código',cadastro:'Criar conta',codigo:'Confirmar e-mail',perfil:'Cadastro profissional',recuperar:'Recuperar senha','nova-senha':'Definir nova senha',visualizacao:'Apenas visualização',legado:'Acesso atual por senha'}[etapa]
 const nomeSugerido=()=>{const partes=nomeCompleto.trim().split(/\s+/);setNomeProfissional([partes[0],partes.length>1?partes.at(-1):''].filter(Boolean).join(' '))}
 return <main className="login-shell"><LoginBackground/><section className={'login-panel'+(etapa==='perfil'?' login-panel-profile':'')}>
 <header className="bg-blue-700 px-6 py-5 text-white"><Activity className="mb-2 size-8" aria-hidden="true"/><p className="text-xs font-semibold">{config.rotulo}</p><h1 className="text-xl font-bold">{config.titulo}</h1><p className="mt-1 text-sm">{titulo}</p></header>
 <form data-preservar-minusculas onSubmit={submit} className="space-y-4 p-5 sm:p-6" data-p6-acoes="bloco">
 {!administracao&&['login','premium','recebido','login-codigo','visualizacao','legado'].includes(etapa)&&<label className="block text-sm font-semibold">Local do plantão — opcional<select aria-label="Local do plantão" className={campo} disabled={!config.localEditavel} value={localPlantaoP6(hospital)?.nome||''} onChange={e=>{setHospital(e.target.value);setLocalEscolhido(true)}}><option value="">Selecione o local</option>{LOCAIS_PLANTAO_P6.map(h=><option key={h.cnes} value={h.nome}>{h.local}</option>)}</select></label>}
 {['login','premium','recebido','login-codigo','cadastro','recuperar','retomar','recuperar-admin'].includes(etapa)&&<label className="block text-sm font-semibold">E-mail<input className={campo} type="email" {...entradaExata} required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>}
 {etapa==='premium'&&<p className="text-sm text-slate-600">Use a senha da sua conta no aplicativo e a senha da área Premium para liberar os dois acessos.</p>}
 {etapa==='recebido'&&<>
  <label className="block text-sm font-semibold">Confirmação do e-mail<select className={campo} value={metodoRecebido} onChange={e=>setMetodoRecebido(e.target.value as 'codigo'|'confirmado')}><option value="codigo">Tenho um código ou link</option><option value="confirmado">Já cliquei no link de confirmação</option></select></label>
  {metodoRecebido==='codigo'?<>
   <label className="block text-sm font-semibold">Código ou link do e-mail<input className={campo} required autoComplete="one-time-code" {...entradaExata} value={codigo} onChange={e=>setCodigo(e.target.value)} placeholder="Cole o código ou o link recebido"/></label>
   <details className="text-sm text-slate-600"><summary className="cursor-pointer">Solicitei em outro navegador</summary><label className="mt-2 block font-semibold">Código de cadastro<input className={campo} type="password" {...entradaExata} autoComplete="off" value={codigoCadastro} onChange={e=>setCodigoCadastro(e.target.value)}/></label><p className="mt-1 text-xs">Use a senha atual do aplicativo para retomar o cadastro.</p></details>
  </>:<p className="text-sm text-slate-600">Continue com a senha da sua conta. Se o link já autenticou este navegador, pode deixar a senha em branco.</p>}
 </>}
 {etapa==='cadastro'&&<label className="block text-sm font-semibold">Código de cadastro<input className={campo} type="password" {...entradaExata} required autoComplete="off" value={codigoCadastro} onChange={e=>setCodigoCadastro(e.target.value)}/><span className="mt-1 block text-xs font-normal text-slate-600">Use a senha atual do aplicativo. Ela é pedida só na criação da conta.</span></label>}
 {(etapa==='codigo'||etapa==='codigo-login')&&<><p className="text-sm">Confira o e-mail enviado para <b>{email}</b>.</p><label className="block text-sm font-semibold">Código de confirmação<input className={campo} required autoComplete="one-time-code" {...entradaExata} value={codigo} onChange={e=>setCodigo(e.target.value)} placeholder="Código, link do e-mail ou retorno em localhost"/></label><p className="text-xs text-slate-600">Se o e-mail tiver um botão Sign In, copie o link desse botão sem abri-lo e cole aqui. Um endereço contendo otp_expired já é um retorno de erro e não confirma o cadastro.</p></>}
 {etapa==='retomar'&&<p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">Se já confirmou o e-mail, use o mesmo endereço e a senha da conta. Não será enviado outro link. Se ainda houver uma sessão válida neste navegador, a senha não é necessária.</p>}
 {etapa==='recuperar-admin'&&<>
   <p className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">Use um código temporário de recuperação gerado pelo administrador do projeto no Supabase. Não precisa receber e-mail nem lembrar a senha anterior.</p>
   <label className="block text-sm font-semibold">Código temporário<input className={campo} required autoComplete="one-time-code" {...entradaExata} inputMode="numeric" value={codigo} onChange={e=>setCodigo(e.target.value)} placeholder="Cole aqui o código do Supabase"/></label>
   <p className="text-xs text-slate-600">Gere o código no seu computador, com a chave secreta do projeto. Nunca cole essa chave aqui.</p>
 </>}
 {etapa==='perfil'&&<>{perfilComSenhaExistente&&<p className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-950">E-mail e senha já autenticados. Preencha seus dados profissionais; não é necessário receber outro e-mail nem definir outra senha.</p>}<div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="block text-sm font-semibold sm:col-span-2">Nome completo<input className={campo} required autoComplete="name" value={nomeCompleto} onChange={e=>setNomeCompleto(e.target.value)} onBlur={()=>{if(!nomeProfissional)nomeSugerido()}}/></label><label className="block text-sm font-semibold sm:col-span-2" data-p6-acoes="bloco">Nome e sobrenome para exibição<input className={campo} required value={nomeProfissional} onChange={e=>setNomeProfissional(e.target.value)}/><button type="button" className="mt-1 text-xs text-blue-700 underline" onClick={nomeSugerido} data-p6-acao="secundaria">Usar primeiro nome e último sobrenome</button></label><label className="block text-sm font-semibold">Número do CRM<input className={campo} required inputMode="numeric" value={crmNumero} onChange={e=>setCrmNumero(e.target.value.replace(/\D/g,''))}/></label><label className="block text-sm font-semibold">UF do CRM<select className={campo} required value={crmUf} onChange={e=>setCrmUf(e.target.value)}>{UFS_BRASIL.map(([uf,nome])=><option key={uf} value={uf}>{uf} — {nome}</option>)}</select></label><label className="block text-sm font-semibold">Data de nascimento<input className={campo} type="date" required autoComplete="bday" max={new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})} value={nascimento} onChange={e=>setNascimento(e.target.value)}/></label><div className="self-end rounded-lg border border-blue-300 bg-blue-50 px-3 py-3 text-sm">Idade: <b>{idade===null?'—':idade+' anos'}</b></div><label className="block text-sm font-semibold">CPF — opcional<input className={campo} inputMode="numeric" maxLength={14} value={cpf} onChange={e=>setCpf(e.target.value)}/></label><label className="block text-sm font-semibold">Cartão SUS — opcional<input className={campo} inputMode="numeric" maxLength={18} value={cns} onChange={e=>setCns(e.target.value)}/></label></div><p className="text-xs text-slate-600">CPF e Cartão SUS não são obrigatórios e não aparecem na identificação do plantão.</p></>}
 {etapa==='legado'&&<label className="block text-sm font-semibold">Profissional responsável<input className={campo} required value={nomeProfissional} onChange={e=>setNomeProfissional(e.target.value)}/></label>}
 {(['login','premium','visualizacao','legado','retomar'].includes(etapa)||etapa==='recebido'&&metodoRecebido==='confirmado'||senhaNova)&&
  <CampoSenha key={etapa} id="senha-conta" rotulo={senhaNova?'Sua senha própria':etapa==='visualizacao'||etapa==='legado'?'Senha do aplicativo':'Senha da sua conta no aplicativo'}
   required={etapa!=='retomar'&&etapa!=='recebido'} minLength={senhaNova?10:undefined} maxLength={128} autoComplete={senhaNova?'new-password':'current-password'}
   value={password} onChange={e=>setPassword(e.target.value)} ajuda={senhaNova?'De 10 a 128 caracteres, com letras e números.':undefined}/>}
 {etapa==='premium'&&<CampoSenha id="senha-premium" rotulo="Senha da área Premium" required autoComplete="off" maxLength={1024} value={premiumPassword} onChange={e=>setPremiumPassword(e.target.value)}/>}
 {senhaNova&&<CampoSenha id="senha-confirmacao" rotulo="Confirmar senha" required minLength={10} maxLength={128} autoComplete="new-password" value={confirmacao} onChange={e=>setConfirmacao(e.target.value)}/>}
 {(['login','premium','visualizacao','legado'].includes(etapa)||((etapa==='retomar'||etapa==='recebido'&&metodoRecebido==='confirmado')&&password.length>0))&&
  <div className="login-permanencia">
   <label><input type="checkbox" autoComplete="off" checked={manterConectado} disabled={busy} onChange={e=>setManterConectado(e.target.checked)} aria-describedby="ajuda-permanencia"/>Manter conectado</label>
   <p id="ajuda-permanencia">Use apenas em aparelho pessoal. Em aparelho compartilhado, toque em Sair ao terminar.</p>
  </div>}
 {error&&<p role="status" className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm">{error}</p>}
 <button type="submit" disabled={busy} className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white disabled:opacity-50" data-p6-acao="principal">{busy?'Aguarde…':etapa==='premium'?'Entrar no aplicativo + Premium':etapa==='recebido'?'Continuar':etapa==='login-codigo'?'Enviar código':etapa==='codigo-login'?'Entrar com código':etapa==='recuperar-admin'?'Validar código e continuar':etapa==='retomar'?'Concluir cadastro':etapa==='codigo'?'Confirmar código':etapa==='cadastro'||etapa==='recuperar'?'Enviar código':etapa==='perfil'?'Finalizar cadastro profissional':senhaNova?'Salvar cadastro / senha':'Entrar'}</button>
 <nav aria-label="Opções de acesso" className="grid grid-cols-2 gap-2 text-center text-sm text-blue-800">
  {etapa==='login'?<>
   <button type="button" disabled={busy} className="rounded-lg border border-blue-200 px-2 py-2" onClick={()=>mudar('cadastro')} data-p6-acao="secundaria">Criar nova conta</button>
   <button type="button" disabled={busy} className="rounded-lg border border-blue-200 px-2 py-2" onClick={()=>mudar('recebido')} data-p6-acao="secundaria">Já recebi o e-mail</button>
   <button type="button" disabled={busy} className="rounded-lg border border-blue-200 px-2 py-2" onClick={()=>mudar('recuperar')} data-p6-acao="secundaria">Recuperar senha</button>
   <button type="button" disabled={busy} className="rounded-lg border border-blue-300 bg-blue-50 px-2 py-2 font-semibold" onClick={()=>mudar('premium')} data-p6-acao="secundaria">Entrar na área Premium</button>
  </>:<>
   <button type="button" disabled={busy} className="col-span-2 py-1" onClick={()=>mudar('login')} data-p6-acao="secundaria">Voltar ao login</button>
   {['cadastro','recuperar'].includes(etapa)&&<button type="button" disabled={busy} className="col-span-2 py-1" onClick={()=>mudar('recebido')} data-p6-acao="secundaria">Já recebi o e-mail</button>}
   {etapa==='codigo-login'&&<button type="button" disabled={busy} className="col-span-2 py-1" onClick={()=>mudar('login-codigo')} data-p6-acao="secundaria">Solicitar outro código</button>}
   {etapa==='codigo'&&<button type="button" disabled={busy} className="col-span-2 py-1" onClick={()=>mudar(finalidade==='recuperar'?'recuperar':'cadastro')} data-p6-acao="secundaria">Solicitar outro código</button>}
  </>}
 </nav>

 {etapa==='recuperar'&&<details className="text-center text-sm text-slate-600" data-p6-acoes="bloco"><summary className="cursor-pointer">Tenho um código de recuperação</summary><button type="button" disabled={busy} className="mt-2" onClick={()=>mudar('recuperar-admin')} data-p6-acao="secundaria">Usar código temporário</button></details>}

 <a href="/admin" className="block text-center text-sm font-semibold text-blue-800">Administração</a>
 </form></section></main>
}


