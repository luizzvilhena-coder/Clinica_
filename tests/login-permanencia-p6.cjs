const {test}=require('node:test')
const assert=require('node:assert/strict')
const {NextRequest}=require('next/server')
const criarCarregador=require('./helpers/carregar-ts.cjs')

const origem='https://p6.example.invalid'
const email='teste@example.invalid',senha='TesteÓ9aZf !'
const sessao={access_token:'acesso-sintetico',refresh_token:'renovacao-sintetica',expires_in:1575}
const usuario={id:'teste',email,email_confirmed_at:'2026-01-01'}
const perfil={id:usuario.id,ativo:true}
const contexto={modo:'profissional',autor:{id:usuario.id},administrador:false}
function ambiente(){
 const load=criarCarregador()
 const auth=load('lib/autenticacao-profissional')
 auth.clienteAutenticacao=()=>({
  auth:{
   signInWithPassword:async dados=>dados.email===email&&dados.password===senha
    ?{data:{session:sessao,user:usuario}}:{data:{},error:{status:401}},
   admin:{signOut:async()=>({})},
  },
  from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:perfil})})})}),
 })
 auth.contextoSessao=async()=>({sessao,contexto})
 load('lib/acesso-assinado').assinarAcesso=async()=>'contexto-sintetico'
 load('lib/permissoes-setores').setoresNegados=async()=>false
 const api=load('app/api/auth/route')
 const {middleware}=load('middleware')
 return {api,middleware,auth}
}
function requisicao(method='GET',body,cookie='',path='/api/auth'){
 return new NextRequest(origem+path,{method,headers:{origin:origem,cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
}
function conferir(res,manter){
 for(const nome of ['clinica_access','clinica_refresh','clinica_mode','clinica_permanencia']){
  const c=res.cookies.get(nome)
  assert.ok(c,nome)
  assert.equal(c.httpOnly,true)
  assert.equal(c.sameSite,'lax')
  assert.equal(c.path,'/')
  if(manter)assert.equal(c.maxAge,nome==='clinica_access'?sessao.expires_in:30*86400)
  else{
   assert.equal(c.maxAge,undefined)
   assert.equal(c.expires,undefined)
  }
 }
 assert.equal(res.cookies.get('clinica_permanencia').value,manter?'manter':'sessao')
 assert.ok(!res.headers.get('set-cookie').includes(senha))
}

test('somente a escolha explícita mantém a sessão após o login, inclusive na renovação',async()=>{
 const {api,middleware}=ambiente()
 for(const escolha of [undefined,false,'false','true',true]){
  const res=await api.POST(requisicao('POST',{acao:'login',email,password:senha,manterConectado:escolha}))
  assert.equal(res.status,200)
  conferir(res,escolha===true)
  const cookie=res.cookies.getAll().filter(c=>c.value).map(c=>c.name+'='+c.value).join('; ')
  conferir(await api.GET(requisicao('GET',undefined,cookie)),escolha===true)
  conferir(await middleware(requisicao('GET',undefined,cookie,'/')),escolha===true)
  const saida=await api.DELETE(requisicao('DELETE',undefined,cookie))
  for(const nome of ['clinica_access','clinica_refresh','clinica_mode','clinica_permanencia','p6_premium'])
   assert.equal(saida.cookies.get(nome).maxAge,0)
 }
})
test('sessões anteriores mantêm o prazo original e uma preferência desconhecida não ativa a persistência',async()=>{
 const {api,auth}=ambiente()
 const antiga='clinica_mode=profissional; clinica_refresh=teste'
 conferir(await api.GET(requisicao('GET',undefined,antiga)),true)
 conferir(await api.GET(requisicao('GET',undefined,antiga+'; clinica_permanencia=desconhecida')),false)
 assert.equal(auth.manterSessaoProfissional(requisicao()),false)
})
test('a troca de caixa da senha não autentica nem gera cookies',async()=>{
 const {api}=ambiente()
 const r=await api.POST(requisicao('POST',{acao:'login',email,password:senha.toUpperCase(),manterConectado:true}))
 assert.equal(r.status,401)
 assert.equal(r.cookies.getAll().length,0)
})
