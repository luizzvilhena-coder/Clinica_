const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const {NextRequest}=require('next/server');
const fallback=process.cwd(),root=process.env.LOGIN_TARGET_ROOT||fallback;
const load=require('./helpers/carregar-ts.cjs')(fallback);
function modulo(file,imports={}){const source=fs.readFileSync(path.join(root,file),'utf8'),tree=ts.createSourceFile(file,source,99,true,file.endsWith('tsx')?4:3);assert.equal(tree.parseDiagnostics.length,0,file+' sem erro de sintaxe');const m={exports:{}};new Function('module','exports','require',ts.transpileModule(source,{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p.endsWith('.css')?{}:imports[p]||(p==='@/lib/local-plantao'?modulo('lib/local-plantao.ts'):null)||(p.startsWith('@/')?load(p.slice(2)):require(p)));return m.exports;}
const {assinarAcesso}=load('lib/acesso-assinado.ts');
const envKeys=['PREMIUM_PASSWORD','CLINICA_SESSION_SECRET','NODE_ENV'],previous=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
let active=true,registered=true,confirmed=true,credentialOK=true,authCalls=0;
const user={id:'id-sintetico',email:'teste@example.invalid',email_confirmed_at:'2026-11-27'},session={access_token:'acesso-sintetico',refresh_token:'renovacao-sintetica',expires_in:3600};
const db={auth:{signInWithPassword:async()=>{authCalls++;return credentialOK?{data:{user:{...user,email_confirmed_at:confirmed?user.email_confirmed_at:null},session},error:null}:{data:{},error:Object.assign(Error('inválido'),{status:400})}},setSession:async()=>({data:{session},error:null})},from(){return{select(){return this},eq(){return this},maybeSingle:async()=>({data:registered?{id:user.id,ativo:active}:null,error:null})}}};
const profissional={falhaTemporariaAuth:load('lib/autenticacao-profissional').falhaTemporariaAuth,clienteAutenticacao:()=>db,COOKIES_PROFISSIONAL:{cadastro:'clinica_cadastro'},gravarSessao:r=>r.cookies.set('clinica_access','sessao-sintetica',{httpOnly:true}),cookieCadastro:(r,v)=>r.cookies.set('clinica_cadastro',v),perfilDaLinha:x=>x,sessaoProfissional:async()=>null};
function req(body,origin='https://app.test'){return new NextRequest('https://app.test/api/auth',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});}
function treeNodes(node){if(!node||typeof node!=='object')return[];if(Array.isArray(node))return node.flatMap(treeNodes);return[node,...treeNodes(node.props?.children)];}
function textOf(node){if(node==null||typeof node==='boolean')return'';if(typeof node!=='object')return String(node);if(Array.isArray(node))return node.map(textOf).join('');return textOf(node.props?.children);}
(async()=>{try{
 process.env.PREMIUM_PASSWORD='premium-ficticio';process.env.CLINICA_SESSION_SECRET='assinatura-ficticia';process.env.NODE_ENV='production';
 const premium=modulo('lib/premium-auth.ts',{'./contexto-profissional-server':load('lib/contexto-profissional-server')});
 const api=modulo('app/api/auth/route.ts',{'@/lib/autenticacao-profissional':profissional,'@/lib/premium-auth':premium});
 const body={acao:'login',email:user.email,password:'conta-ficticia',abrirPremium:true,premiumPassword:'premium-ficticio'};
 let r=await api.POST(req(body));assert.equal(r.status,200);assert.equal((await r.json()).premium,true);assert.ok(r.cookies.get('clinica_access'));const cookie=r.cookies.get('p6_premium');assert.ok(premium.validPremiumCookie(cookie.value));assert.equal(cookie.httpOnly,true);assert.equal(cookie.secure,true);assert.equal(cookie.sameSite,'lax');assert.equal(cookie.maxAge,28800);
 r=await api.POST(req({...body,premiumPassword:'errada'}));assert.equal(r.status,401);assert.ok(!r.cookies.get('p6_premium'));assert.ok(!r.cookies.get('clinica_access'));
 for(const mutation of ['credential','inactive','unconfirmed']){
  credentialOK=mutation!=='credential';active=mutation!=='inactive';confirmed=mutation!=='unconfirmed';r=await api.POST(req(body));assert.ok([401,403].includes(r.status));assert.ok(!r.cookies.get('p6_premium'));assert.ok(!r.cookies.get('clinica_access'));
 }
 credentialOK=active=confirmed=true;
 r=await api.POST(req(body,'https://outro.test'));assert.equal(r.status,403);assert.ok(!r.cookies.get('p6_premium'));
 registered=false;r=await api.POST(req(body));assert.equal(r.status,200);assert.equal((await r.json()).completarPerfil,true);assert.ok(!r.cookies.get('p6_premium'));registered=true;
 r=await api.POST(req({acao:'login',email:user.email,password:'conta-ficticia'}));assert.equal(r.status,200);assert.equal((await r.json()).premium,false);assert.equal(r.cookies.get('p6_premium').maxAge,0);
 delete process.env.PREMIUM_PASSWORD;r=await api.POST(req(body));assert.equal(r.status,503);assert.ok(!r.cookies.get('clinica_access'));process.env.PREMIUM_PASSWORD='premium-ficticio';
 r=await api.POST(req({acao:'continuar-cadastro',email:user.email,password:'conta-ficticia'}));assert.equal(r.status,200);assert.equal((await r.json()).loginConcluido,true);assert.ok(r.cookies.get('clinica_access'));
 // Executa os handlers reais da página com hooks controlados: sem navegador nem dados reais.
 let states=[],cursor=0;const React=require('react');const hooks={...React,useEffect(){},useState(initial){const n=cursor++;if(!(n in states))states[n]=typeof initial==='function'?initial():initial;return[states[n],v=>states[n]=typeof v==='function'?v(states[n]):v];}};
 let calls=[],redirect='',failPremium=false;const saved={fetch:global.fetch,sessionStorage:global.sessionStorage,localStorage:global.localStorage,location:global.location};
 global.fetch=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body)});return{ok:!failPremium,json:async()=>failPremium?{error:'Senha Premium inválida'}:{ok:true}}};
 const valores=new Map();const storage={setItem(k,v){valores.set(k,v)},removeItem(k){valores.delete(k)}};global.sessionStorage=storage;global.localStorage=storage;global.location={search:'?next=%2F%3Fsetor%3DSala%2520Vermelha',replace:x=>redirect=x};
 if(fs.readFileSync(path.join(root,'app/login/page.tsx'),'utf8').includes("etapa==='login'")){
 const Page=modulo('app/login/page.tsx',{'react':hooks,'@/lib/profissional-cliente':{atualizarProfissionalDaSessao:async()=>({modo:'profissional'})}}).default;
 const montar=n=>{
  if(Array.isArray(n))return n.map(montar);
  if(!n||typeof n!=='object'||!n.props)return n;
  if(typeof n.type==='function'&&n.props.rotulo&&n.props.id)return montar(n.type(n.props));
  return {...n,props:{...n.props,children:montar(n.props.children)}};
 };
 const render=()=>{cursor=0;return montar(Page());};
 const button=(node,label)=>treeNodes(node).find(x=>x.type==='button'&&textOf(x)===label);
 const setField=(node,label,value)=>{const l=treeNodes(node).find(x=>x.type==='label'&&textOf(x).startsWith(label));assert.ok(l,label);const campo=l.props.htmlFor?treeNodes(node).find(x=>x.type==='input'&&x.props.id===l.props.htmlFor):treeNodes(l).find(x=>x.type==='input'||x.type==='select');assert.ok(campo,label);campo.props.onChange({target:{value}});};
 let ui=render(),nav=treeNodes(ui).find(x=>x.type==='nav'&&x.props['aria-label']==='Opções de acesso');assert.deepEqual(treeNodes(nav).filter(x=>x.type==='button').map(textOf),['Criar nova conta','Já recebi o e-mail','Recuperar senha','Entrar na área Premium']);
 button(ui,'Entrar na área Premium').props.onClick();ui=render();assert.ok(button(ui,'Entrar no aplicativo + Premium'));
 const locais=treeNodes(ui).filter(x=>x.type==='option').map(textOf)
 for(const nome of ['Mário Pinotti','Humberto Maradei Pereira (Guamá)','HPS Roberto Macedo'])assert.ok(locais.includes(nome))
 const local=load('lib/hospitais-documentos-p6').LOCAIS_PLANTAO_P6[2].nome;
 const manter=treeNodes(ui).find(x=>x.type==='input'&&x.props.type==='checkbox');
 assert.equal(manter.props.checked,false);manter.props.onChange({target:{checked:true}});
 setField(ui,'E-mail',user.email);setField(ui,'Local do plantão',local);setField(ui,'Senha da sua conta no aplicativo','conta-ficticia');setField(ui,'Senha da área Premium','premium-ficticio');ui=render();
 failPremium=true;await treeNodes(ui).find(x=>x.type==='form').props.onSubmit({preventDefault(){}});assert.equal(redirect,'');assert.ok(textOf(render()).includes('Senha Premium inválida'));
 failPremium=false;await treeNodes(render()).find(x=>x.type==='form').props.onSubmit({preventDefault(){}});assert.equal(calls.at(-1).body.acao,'login');assert.equal(calls.at(-1).body.abrirPremium,true);assert.equal(calls.at(-1).body.manterConectado,true);assert.equal(calls.at(-1).body.premiumPassword,'premium-ficticio');assert.equal(redirect,'/?setor=Sala%20Vermelha');assert.equal(valores.get('uti-painel:hospital'),local);
 button(render(),'Voltar ao login').props.onClick();button(render(),'Já recebi o e-mail').props.onClick();ui=render();assert.ok(textOf(ui).includes('Código ou link do e-mail'));setField(ui,'Confirmação do e-mail','confirmado');ui=render();assert.ok(textOf(ui).includes('Senha da sua conta no aplicativo'));
 button(ui,'Voltar ao login').props.onClick();button(render(),'Recuperar senha').props.onClick();assert.ok(button(render(),'Enviar código'));
 }
 Object.assign(global,saved);
 console.log('OK: quatro opções principais, formulário Premium, entrada conjunta, erros sem redirecionar, cookies protegidos, credenciais/perfil/origem inválidos bloqueados, confirmação recebida e recuperação acessíveis. Alvo: '+root);
}finally{for(const [k,v]of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v}}})().catch(e=>{console.error(e);process.exitCode=1});
