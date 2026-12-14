const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {texto}=require('./fixtures/laudo-laboratorio-completo-local-p6.cjs')
const {assinarAcesso}=load('lib/acesso-assinado'),{POST}=load('app/api/importar-laboratorio-p6/route')
test('rota de compatibilidade exige sessão e lê todos os exames sem OpenAI ou qualquer fetch',async()=>{
 const fetchAnterior=global.fetch,chaveAnterior=process.env.OPENAI_API_KEY,sessaoAnterior=process.env.CLINICA_SESSION_SECRET
 process.env.CLINICA_SESSION_SECRET='segredo-ficticio-apenas-para-este-teste';delete process.env.OPENAI_API_KEY
 let chamadas=0
 global.fetch=async()=>{chamadas++;throw Error('Não deve chamar API externa')}
 async function request(autenticada=true,fonte=texto){
  const headers={'Content-Type':'application/json',Origin:'https://laboratorio.test'}
  if(autenticada)headers['x-clinica-contexto']=await assinarAcesso({modo:'profissional',autor:null,exp:Date.now()+60000,metodo:'POST',caminho:'/api/importar-laboratorio-p6'},'contexto-rota')
  return POST(new Request('https://laboratorio.test/api/importar-laboratorio-p6',{method:'POST',headers,body:JSON.stringify({texto:fonte})}))
 }
 try{
  assert.equal((await request(false)).status,401)
  const ok=await request();assert.equal(ok.status,200);assert.equal(ok.headers.get('cache-control'),'no-store')
  const b=(await ok.json()).blocos;assert.equal(b.length,1);assert.equal(b[0].values.pcr,'61,66');assert.equal(b[0].values.creat,'0,5');assert.equal(b[0].values.ureia,'22');assert.equal(b[0].date,'2026-12-08')
  assert.equal((await request(true,'')).status,400)
  assert.equal((await request(true,'x'.repeat(100001))).status,413)
  const vazio=await request(true,'VALORES DE REFERÊNCIA\nCreatinina: 0,7\nUreia: 10');assert.equal(vazio.status,422);assert.match((await vazio.json()).error,/preservado/)
  assert.equal(chamadas,0)
 }finally{global.fetch=fetchAnterior;if(chaveAnterior===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=chaveAnterior;if(sessaoAnterior===undefined)delete process.env.CLINICA_SESSION_SECRET;else process.env.CLINICA_SESSION_SECRET=sessaoAnterior}
})
