const {test}=require('node:test')
const assert=require('node:assert/strict')
const carregar=require('./helpers/carregar-ts.cjs')
const {NextRequest}=require('next/server')
const {filaConsultasExamesP6}=carregar()('lib/consultas-exames-cliente-p6')
test('vinte consultas automáticas fazem no máximo três chamadas durante a falha e retomam após o intervalo',async()=>{
 let tempo=0,chamadas=0
 const fila=filaConsultasExamesP6(()=>tempo)
 const iniciar=()=>fila.executar(()=>true,async()=>{chamadas++;return new Response(null,{status:503})})
 await Promise.all(Array.from({length:20},iniciar))
 assert.equal(chamadas,3)
 for(const ms of [10000,20000,40000,60000,60000]){
  assert.equal(fila.espera(),ms)
  assert.equal(await iniciar(),null)
  tempo+=ms
  assert.equal((await iniciar()).status,503)
 }
 assert.equal(await fila.executar(()=>false,async()=>new Response()),null)
 const manual=await fila.executar(()=>true,async()=>new Response(),true)
 assert.equal(manual.status,200)
 assert.equal(fila.espera(),0)
})
test('a pausa de exames vale só para a sessão afetada e não impede a abertura do painel',async()=>{
 const load=carregar()
 let n=0
 load('lib/autenticacao-profissional').contextoSessao=async()=>{n++;throw Error('indisponível')}
 const {middleware}=load('middleware')
 const req=(path,acesso)=>new NextRequest('https://p6.example.invalid'+path,{headers:{cookie:'clinica_access='+acesso}})
 for(let i=0;i<10;i++)assert.equal((await middleware(req('/api/exames-automaticos','a'))).status,503)
 assert.equal(n,1)
 await middleware(req('/api/exames-automaticos','b'))
 await middleware(req('/','a'))
 assert.equal(n,3)
})
