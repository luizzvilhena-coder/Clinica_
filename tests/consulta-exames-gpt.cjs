const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {validarDocumentosGpt,resultadosDocumentosGpt,instrucoesConsultaGpt}=load('lib/consulta-gpt-documentos')
const {autorizacaoPortalGpt,respostaAutenticacaoGpt}=load('lib/consulta-gpt-autorizacoes')
const {NextRequest}=require('next/server')
const p={nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-01',prontuario:'123'}
const doc={titulo:'Bioquímica',data:'2026-12-18',hora:'07:00',pedido:'P123',cabecalho:'Paciente: Pessoa Fictícia\nNascimento: 01/02/1990',texto:'Coleta: 18/12/2026 07:00\nCreatinina: 1,2 mg/dL\nSódio: 136 mmol/L',situacao:'liberado'}
const retorno=(documentos=[doc])=>({unidadeObservada:'Guamá',completa:true,motivo:'',documentos})
const clonar=x=>JSON.parse(JSON.stringify(x))

function validar(){
 const r=validarDocumentosGpt(retorno(),p,'2694778','2026-12-19')
 const labs=resultadosDocumentosGpt('laboratorio',r.documentos,p,'2694778',true).blocos
 assert.equal(labs.length,1);assert.equal(labs[0].values.creat,'1,2');assert.equal(labs[0].date,doc.data)
 assert.equal(labs[0].leitura,doc.cabecalho+'\n'+doc.texto)
 const hemo={...doc,titulo:'Hemograma',texto:'Coleta: 18/12/2026 07:00\nHemoglobina: 8,1 g/dL\nPlaquetas: 110000 /mm3'}
 const todas=validarDocumentosGpt(retorno([doc,hemo]),p,'2694778','2026-12-19')
 assert.equal(resultadosDocumentosGpt('laboratorio',todas.documentos,p,'2694778',true).blocos.length,2)
 for(const alteracao of [
  {cabecalho:doc.cabecalho.replace('Fictícia','Fictícia Júnior')},
  {cabecalho:doc.cabecalho.replace('1990','1991')},
  {cabecalho:'Pessoa Fictícia · 01/02/1990'},
  {data:'2026-12-20'},
  {data:'2026-12-17'},
  {hora:'25:10'},
  {texto:''},
  {data:'2026-12-19',texto:doc.texto+'\nLiberação: 19/12/2026'},
 ])assert.throws(()=>validarDocumentosGpt(retorno([{...doc,...alteracao}]),p,'2694778','2026-12-19'))
 assert.throws(()=>validarDocumentosGpt({...retorno(),unidadeObservada:'Mário Pinotti'},p,'2694778','2026-12-19'))
 assert.throws(()=>validarDocumentosGpt(retorno(Array(31).fill(doc)),p,'2694778','2026-12-19'))
 const provisoria=validarDocumentosGpt(retorno([{...doc,texto:doc.texto+'\nLAUDO PRELIMINAR'}]),p,'2694778','2026-12-19')
 assert.equal(provisoria.documentos[0].situacao,'conferir')
 assert.equal(resultadosDocumentosGpt('laboratorio',provisoria.documentos,p,'2694778',true).blocos.length,0)
 const pendente=validarDocumentosGpt(retorno([{...doc,data:'',texto:'Aguardando coleta',situacao:'pendente'}]),p,'2694778','2026-12-19')
 assert.equal(resultadosDocumentosGpt('laboratorio',pendente.documentos,p,'2694778',true).blocos.length,0)
 const imagem={...doc,titulo:'TC de tórax',texto:'Data do exame: 18/12/2026\nAchados:\nDescrição fictícia.\nConclusão:\nConclusão fictícia.\nAssinado por médico fictício.'}
 const imagens=resultadosDocumentosGpt('imagem',[imagem],p,'2694778',true).estudos
 assert.equal(imagens[0].leitura,imagem.texto);assert.equal(imagens[0].conclusao,'Conclusão fictícia.')
 const cultura={...doc,titulo:'HEMOCULTURA',texto:'HEMOCULTURA\nMaterial: Sangue\nAmostra: 1\nColeta: 18/12/2026 07:00\nLiberação: 19/12/2026\nResultado: Sem crescimento'}
 const culturas=resultadosDocumentosGpt('culturas',[cultura],p,'2694778',true).blocos
 assert.equal(culturas.length,1);assert.equal(culturas[0].estado,'Resultado disponível')
 assert.equal(resultadosDocumentosGpt('culturas',[{...cultura,situacao:'pendente'}],p,'2694778',true).blocos[0].estado,'Pendente')
 assert.equal(resultadosDocumentosGpt('culturas',[{...cultura,situacao:'conferir'}],p,'2694778',true).blocos.length,0)
 const a={type:'computer_use_approval_request',request_id:'auth_1',request:{type:'browser_authentication',credential_origin:'https://dgs.shiftcloud.com.br',fields:[{id:'u',label:'Usuário',type:'text'},{id:'p',label:'Senha',type:'password'}]}}
 const cred={usuario:'usuario-ficticio',senha:'senha-ficticia'}
 assert.equal(respostaAutenticacaoGpt(a,'laboratorio',cred).fields[1].value,cred.senha)
 assert.equal(autorizacaoPortalGpt({...a,request:{...a.request,credential_origin:'https://dgs.shiftcloud.com.br.exemplo.invalid'}},'laboratorio'),undefined)
 assert.equal(respostaAutenticacaoGpt(a,'imagem',cred),undefined)
 assert.equal(respostaAutenticacaoGpt({...a,request:{...a.request,fields:[{id:'otp',label:'Código de verificação',type:'text'}]}},'laboratorio',cred),undefined)
 assert.equal(respostaAutenticacaoGpt({...a,request:{...a.request,fields:[{id:'n',label:'Nova senha',type:'password'}]}},'laboratorio',cred),undefined)
 assert(!instrucoesConsultaGpt('culturas').includes(cred.senha))
 console.log('OK · identidade exata, unidade, datas, coletas completas, laudo provisório e credenciais restritas ao portal')
}
function interfacePremium(){
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
 const ident=load('lib/profissional-cliente')
 ident.prepararProfissionalDaSessao({modo:'profissional',perfil:{id:'autor-ficticio'},administrador:true})
 let chamadas=0;global.fetch=async()=>{chamadas++;throw Error('Consulta automática indevida')}
 const props={s:{...p,culturas:{},labHistory:[],examesImagem:[]},numero:1,setor:'UTI',hospital:'Guamá',premium:true,onAdicionar(){},update(){},ocupadoEditor:false}
 for(const [file,nome] of [['portal-laboratorio','PortalLaboratorio'],['portal-culturas','PortalCulturas'],['portal-imagem','PortalImagem']]){
  const C=load('components/uti/'+file)[nome]
  assert(renderToStaticMarkup(React.createElement(C,props)).includes('Consultar com GPT'))
  assert.equal(renderToStaticMarkup(React.createElement(C,{...props,premium:false})), '')
 }
 assert.equal(chamadas,0)
 console.log('OK · botões só na Premium, nenhuma consulta paga ao renderizar, sem formulário extra do eClinic')
}
function carregarRota(stubs){
 const cache=new Map()
 function carregar(file){
  if(file in stubs)return stubs[file]
  const base=path.resolve(file.startsWith('@/')?file.slice(2):file)
  const resolved=[base,base+'.ts',base+'.tsx'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile())
  if(!resolved)throw Error(file)
  if(resolved.endsWith('.json'))return require(resolved)
  if(cache.has(resolved))return cache.get(resolved).exports
  const m={exports:{}};cache.set(resolved,m)
  const req=id=>id in stubs?stubs[id]:id.startsWith('.')?carregar(path.resolve(path.dirname(resolved),id)):id.startsWith('@/')?carregar(id):require(id)
  new Function('module','exports','require',ts.transpileModule(fs.readFileSync(resolved,'utf8'),{fileName:resolved,compilerOptions:{module:1,target:99,jsx:4,esModuleInterop:true}}).outputText)(m,m.exports,req)
  return m.exports
 }
 return carregar('app/api/consulta-exames-gpt/route.ts')
}
async function rota(){
 process.env.OPENAI_API_KEY='chave-openai-ficticia'
 process.env.CLINICA_SESSION_SECRET='segredo-exclusivo-do-teste'
 process.env.PREMIUM_PASSWORD='premium-ficticio'
 process.env.ECLINIC_LAB_GUAMA_USUARIO='usuario-ficticio'
 process.env.ECLINIC_LAB_GUAMA_SENHA='senha-ficticia'
 const {assinarAcesso}=load('lib/acesso-assinado')
 const {identidadePortal}=load('lib/portal-imagem')
 let paciente=p,session,acoes=[],chamadas=[],consultaId='11111111-1111-4111-8111-111111111111'
 const db={from(){return {select(){return this},eq(){return this},maybeSingle:async()=>({data:{dados:paciente},error:null})}}}
 const api=carregarRota({'@/lib/supabase-server':{supabaseServer:()=>db},'@/lib/setor-api':{setorSolicitado:req=>new URL(req.url).searchParams.get('setor')}})
 global.fetch=async(url,op)=>{
  assert(url.startsWith('https://api.openai.com/v1/agents/sessions'))
  assert.equal(op.headers.Authorization,'Bearer chave-openai-ficticia')
  assert.equal(op.redirect,'error')
  const body=op.body?JSON.parse(op.body):undefined
  chamadas.push({url,op,body})
  if(op.method==='DELETE'){session=undefined;return new Response(null,{status:204})}
  if(url.includes('/events')){acoes.push(...body.events);return new Response(null,{status:202})}
  if(url.includes('/items?'))return Response.json({data:[{type:'message',role:'assistant',phase:'final_answer',status:'completed',content:[{type:'output_text',text:JSON.stringify(retorno())}]}]})
  if(op.method==='POST'){
   assert(body.agent.tools.some(t=>t.type==='computer_use'))
   assert.equal(body.agent.multi_agent.enabled,false)
   assert.equal(body.spend_control.limit,50)
   assert.equal(body.environment.type,'openai_hosted')
   assert.deepEqual(body.environment.network.allowed_domains,['dgs.shiftcloud.com.br'])
   assert(!JSON.stringify(body).includes('senha-ficticia'))
   session={...body,id:'sess_ficticia',created_at:Math.floor(Date.now()/1000),status:'in_progress',required_actions:[],usage:{input_tokens:10,output_tokens:20,total_tokens:30}}
   return Response.json(session)
  }
  if(url.includes('?'))return Response.json({data:session?[session]:[]})
  return Response.json(session)
 }
 async function request(body={},opts={}){
  const method=opts.method||'POST',url='https://eclinic.invalid/api/consulta-exames-gpt?setor=UTI'
  const contexto={modo:'profissional',autor:{id:'autor-ficticio'},administrador:true,premiumAutomatico:true,exp:Date.now()+60000,metodo:method,caminho:'/api/consulta-exames-gpt',...opts.contexto}
  const headers={'origin':'https://eclinic.invalid','content-type':'application/json',...(opts.semAssinatura?{}:{'x-clinica-contexto':await assinarAcesso(contexto,'contexto-rota')})}
  const req=new NextRequest(url,{method,headers,...(method==='POST'?{body:JSON.stringify({numero:1,cnes:'2694778',tipo:'laboratorio',identidade:identidadePortal(p),consulta:consultaId,...body})}:{})})
  const r=await api[method](req);return {status:r.status,body:await r.json()}
 }
 assert.equal((await request({}, {semAssinatura:true})).status,401)
 assert.equal((await request({}, {contexto:{premiumAutomatico:false}})).status,403)
 assert.equal((await request({}, {contexto:{administrador:false}})).status,403)
 assert.equal(chamadas.length,0)
 assert.equal((await request({}, {method:'GET'})).body.estado,'pronto')
 const inicio=await request({acao:'iniciar'});assert.equal(inicio.status,200);assert(inicio.body.token)
 const token=inicio.body.token
 assert.equal(chamadas.filter(c=>c.op.method==='POST').length,1)
 const recuperar=await request({acao:'recuperar'});assert(recuperar.body.token)
 assert.equal(chamadas.filter(c=>c.op.method==='POST').length,1)
 assert.equal((await request({acao:'consultar',token:'forjado'})).status,403)
 assert.equal((await request({acao:'consultar',token,cnes:'2337339'})).status,403)
 assert.equal((await request({acao:'consultar',token},{contexto:{autor:{id:'outro'}}})).status,403)
 const a={type:'computer_use_approval_request',request_id:'autorizacao-ficticia',request:{type:'browser_authentication',credential_origin:'https://dgs.shiftcloud.com.br',fields:[{id:'u',label:'Usuário',type:'text'},{id:'p',label:'Senha',type:'password'}]}}
 session.status='requires_action';session.required_actions=[a]
 const espera=await request({acao:'consultar',token});assert.equal(espera.body.estado,'autorizacao');assert(!JSON.stringify(espera.body).includes('senha-ficticia'))
 assert.equal((await request({acao:'autorizar',token,autorizacao:a.request_id})).status,200)
 assert.equal(acoes.at(-1).response.fields[1].value,'senha-ficticia')
 assert.equal(acoes.at(-1).type,'agent.session.input.computer_use_approval_request_result')
 session.status='idle';session.required_actions=[]
 const concluida=await request({acao:'consultar',token});assert.equal(concluida.body.estado,'concluido');assert.equal(concluida.body.dados.blocos.length,1)
 paciente={...p,nomeCompleto:'Outra Pessoa Fictícia'}
 assert.equal((await request({acao:'consultar',token})).status,409)
 assert.equal((await request({acao:'cancelar',token})).body.estado,'cancelado')
 assert.equal(acoes.at(-1).type,'agent.session.input.cancel')
 assert(!session)
 console.log('OK · API protegida por Premium e autor, sessão recuperável, gasto limitado, autenticação dedicada, troca de paciente e limpeza')
}
validar();interfacePremium();rota().catch(e=>{console.error(e);process.exitCode=1})
