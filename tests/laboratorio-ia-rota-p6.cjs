const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {texto,resposta}=require('./fixtures/laudo-laboratorio-ia-p6.cjs')
const {assinarAcesso}=load('lib/acesso-assinado'),{POST}=load('app/api/importar-laboratorio-p6/route')
test('rota exige sessão; usa IA autenticada e rejeita resposta parcial sem salvar dados',async()=>{
 const fetchAnterior=global.fetch,chaveAnterior=process.env.OPENAI_API_KEY,sessaoAnterior=process.env.CLINICA_SESSION_SECRET
 process.env.CLINICA_SESSION_SECRET='segredo-ficticio-apenas-para-este-teste';process.env.OPENAI_API_KEY='chave-ficticia-nao-usada-em-rede'
 let chamadas=0,modo='ok'
 global.fetch=async(url,options)=>{
  chamadas++;assert.equal(url,'https://api.openai.com/v1/chat/completions')
  const envio=JSON.parse(options.body);assert.equal(envio.response_format.type,'json_object');assert.ok(envio.messages[0].content.includes('COLETA'))
  if(modo==='quota')return new Response('{}',{status:429})
  return Response.json({choices:[{finish_reason:modo==='parcial'?'length':'stop',message:{content:JSON.stringify(resposta)}}]})
 }
 async function request(autenticada=true){
  const headers={'Content-Type':'application/json',Origin:'https://laboratorio.test'}
  if(autenticada)headers['x-clinica-contexto']=await assinarAcesso({modo:'profissional',autor:null,exp:Date.now()+60000,metodo:'POST',caminho:'/api/importar-laboratorio-p6'},'contexto-rota')
  return POST(new Request('https://laboratorio.test/api/importar-laboratorio-p6',{method:'POST',headers,body:JSON.stringify({texto})}))
 }
 try{
  assert.equal((await request(false)).status,401);assert.equal(chamadas,0)
  const ok=await request();assert.equal(ok.status,200);assert.equal(ok.headers.get('cache-control'),'no-store');assert.equal((await ok.json()).blocos.find(b=>b.values.creat).values.creat,'1,6')
  modo='parcial';assert.equal((await request()).status,502)
  modo='quota';assert.equal((await request()).status,429)
  delete process.env.OPENAI_API_KEY;const indisponivel=await request();assert.equal(indisponivel.status,503);assert.ok((await indisponivel.json()).error.includes('preservado'))
 }finally{global.fetch=fetchAnterior;if(chaveAnterior===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=chaveAnterior;if(sessaoAnterior===undefined)delete process.env.CLINICA_SESSION_SECRET;else process.env.CLINICA_SESSION_SECRET=sessaoAnterior}
})
