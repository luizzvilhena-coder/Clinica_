const {test}=require('node:test')
const assert=require('node:assert/strict')
const {NextRequest}=require('next/server')
const carregar=require('./helpers/carregar-ts.cjs')
function ambiente(validar){
 const load=carregar()
 const auth=load('lib/autenticacao-profissional')
 auth.contextoSessao=validar
 load('lib/acesso-assinado').assinarAcesso=async()=>'assinado'
 return {auth,mw:load('middleware').middleware,api:load('app/api/auth/route')}
}
const req=(path,token='teste',method='GET')=>new NextRequest('https://p6.example.invalid'+path,{method,headers:{cookie:'clinica_access='+token+'; clinica_refresh=renovar',accept:'text/html'}})
test('tempo esgotado cancela a consulta sem liberar dados, apagar cookies ou repetir gravações',async t=>{
 let abortos=0
 const {mw}=ambiente((_,sinal)=>new Promise(()=>sinal.addEventListener('abort',()=>abortos++)))
 const timer=global.setTimeout
 t.mock.method(global,'setTimeout',(fn,ms,...args)=>timer(fn,ms===10000?5:ms,...args))
 const pagina=await mw(req('/?setor=UTI'))
 assert.equal(pagina.status,503)
 assert.equal(pagina.cookies.getAll().length,0)
 assert.match(pagina.headers.get('cache-control'),/no-store/)
 assert.match(await pagina.text(),/location.reload/)
 for(const method of ['GET','PUT']){
  const api=await mw(req('/api/leito','teste',method))
  assert.equal(api.status,503)
  assert.equal(api.headers.has('x-middleware-next'),false)
  assert.match(api.headers.get('content-type'),/application\/json/)
  assert.equal(api.cookies.getAll().length,0)
 }
 assert.equal(abortos,3)
})
test('somente leituras simultâneas dos mesmos cookies compartilham a conferência, com setor validado a cada pedido',async()=>{
 let n=0
 const {mw}=ambiente(async()=>{n++;return {contexto:{modo:'profissional',setoresPermitidos:['UTI']},sessao:null}})
 const rs=await Promise.all([mw(req('/api/leito?setor=UTI')),mw(req('/api/leito?setor=Enfermaria')),mw(req('/api/leito','outra'))])
 assert.deepEqual(rs.map(r=>r.status),[200,403,200])
 assert.equal(n,2)
 await mw(req('/api/leito'))
 assert.equal(n,3)
})
test('indisponibilidade do login não aparece como senha inválida',async()=>{
 const {auth,api}=ambiente(async()=>null)
 auth.clienteAutenticacao=()=>({auth:{signInWithPassword:async()=>({data:{},error:{status:504}})}})
 const r=await api.POST(new NextRequest('https://p6.example.invalid/api/auth',{method:'POST',body:JSON.stringify({acao:'login',email:'teste@example.invalid',password:'exemplo'})}))
 assert.equal(r.status,503)
 assert.equal(r.cookies.getAll().length,0)
})
