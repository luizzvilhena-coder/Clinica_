// Teste local. Nenhuma conta, chamada externa ou ficha real.
const assert = require('node:assert/strict')
const {NextRequest} = require('next/server')
const sdk = require('@supabase/supabase-js')
const origem='https://eclinic.example.invalid'
const pessoa={nomeCompleto:'Pessoa Fictícia',dataNascimento:'1990-02-01',admissaoHospital:'2026-01-01'}
const usuario={id:'profissional-ficticio',email:'teste@example.invalid',email_confirmed_at:'2026-01-01'}
const perfil={id:usuario.id,ativo:true,administrador:true,nome_completo:'Profissional Teste'}
let chamadas=0,renovacoes=0
process.env.NEXT_PUBLIC_SUPABASE_URL='https://example.invalid'
process.env.SUPABASE_SECRET_KEY=crypto.randomUUID()
process.env.CLINICA_SESSION_SECRET=crypto.randomUUID()
sdk.createClient=()=>({
 auth:{
  getUser:async chave=>chave==='atual'?{data:{user:usuario}}:{data:{user:null},error:{status:401}},
  refreshSession:async({refresh_token})=>{
   renovacoes++
   await new Promise(r=>setTimeout(r,40))
   if(refresh_token==='temporaria')return {error:{status:503}}
   if(refresh_token!=='renovavel')return {error:{status:400,code:'refresh_token_not_found'}}
   return {data:{session:{access_token:'atual',refresh_token:'nova',expires_in:3600,user:usuario}}}
  }
 },
 from(tabela){
  assert(['clinica_profissionais','uti_leitos'].includes(tabela))
  return {select(){return this},eq(){return this},async maybeSingle(){return {data:tabela==='clinica_profissionais'?perfil:{dados:pessoa}}}}
 }
})
const load=require('./helpers/carregar-ts.cjs')()
const {middleware}=load('middleware')
const auth=load('app/api/auth/route')
const login=load('lib/sessao-portal-server')
const autor=load('lib/contexto-profissional-server')
const {identidadePortal}=load('lib/portal-imagem')
const leitor=load('lib/mobilemed-server')
const lab=load('lib/diagnogest-server')
login.contaDoPortal=()=>({usuario:'simulado',senha:'simulada'})
leitor.abrirPortal=async()=>{
 assert.equal(autor.contextoAutorAtual()?.autor?.id,usuario.id)
 chamadas++
 return {browser:{close:async()=>{}},page:{}}
}
lab.lerDiagnogest=async()=>({blocos:[],estado:'sem-exames'})
leitor.lerMobilemed=async()=>({estudos:[],validouUnidade:true})
const rotas={lab:load('app/api/lab-diagnogest/route'),imagem:load('app/api/imagem-mobilemed/route')}
const enderecos={lab:'/api/lab-diagnogest',imagem:'/api/imagem-mobilemed'}
const atual='clinica_access=atual; clinica_refresh=renovavel'
const antigo='clinica_access=vencido; clinica_refresh=renovavel'
async function consulta(tipo,cookie,op={}){
 const headers=new Headers({'content-type':'application/json',origin:op.origin||origem,cookie,accept:op.stream?'application/x-ndjson':'application/json'})
 const url=origem+enderecos[tipo]+'?setor='+encodeURIComponent(op.setor||'UTI')+(op.culturas?'&culturas=1':'')
 const body=JSON.stringify({numero:1,cnes:'2694778',identidade:op.identidade||identidadePortal(pessoa)})
 const req=()=>new NextRequest(url,{method:'POST',headers,body})
 const m=await middleware(req())
 if(m.status!==200)return m
 for(const [k,v] of m.headers)if(k.startsWith('x-middleware-request-'))headers.set(k.slice('x-middleware-request-'.length),v)
 const r=await rotas[tipo].POST(req())
 if(r.status===200){
  if(op.stream){
   const linhas=(await r.text()).trim().split('\n').map(l=>JSON.parse(l))
   assert.equal(linhas.at(-1).status,200)
  }else assert(Array.isArray((await r.json())[tipo==='lab'?'blocos':'estudos']))
 }
 return r
}
async function principal(){
 const ok=await auth.GET(new NextRequest(origem+'/api/auth',{headers:{cookie:atual,'x-eclinic-consulta':'1'}}))
 assert.equal(ok.status,200)
 const dados=await ok.json()
 assert.equal(dados.autor,usuario.id)
 assert.equal(dados.email,usuario.email)
 assert.equal(ok.headers.get('cache-control'),'no-store')
 const validas=await Promise.all([consulta('lab',atual,{stream:true}),consulta('imagem',atual)])
 assert.deepEqual(validas.map(r=>r.status),[200,200])
 // O acesso venceu entre a verificação de login e a consulta. O cookie de renovação ainda é válido.
 const retomadas=await Promise.all([consulta('lab',antigo,{stream:true}),consulta('imagem',antigo)])
 console.log('Login',ok.status,'· laboratório e imagem após vencer o acesso',retomadas.map(r=>r.status))
 assert.deepEqual(retomadas.map(r=>r.status),[200,200])
 assert.equal(renovacoes,1)
 for(const r of retomadas){
  assert.match(r.headers.get('set-cookie')||'',/clinica_refresh=nova/)
  assert.match(r.headers.get('set-cookie')||'',/HttpOnly/i)
 }
 assert.equal((await consulta('lab',atual,{culturas:true})).status,200)
 assert.equal(chamadas,5)
 assert.equal((await consulta('lab','')).status,401)
 assert.equal((await consulta('imagem','clinica_refresh=encerrada')).status,401)
 assert.equal((await consulta('lab','clinica_refresh=temporaria')).status,503)
 assert.equal((await consulta('lab',atual,{identidade:'outra internação'})).status,409)
 assert.equal((await consulta('imagem',atual,{origin:'https://outra.example.invalid'})).status,403)
 const id='00000000-0000-0000-0000-000000000001'
 assert.equal((await consulta('lab',atual,{setor:'UTI privada:'+id+':'+id+':Outro'})).status,403)
 perfil.administrador=false
 const restrita=await auth.GET(new NextRequest(origem+'/api/auth',{headers:{cookie:atual,'x-eclinic-consulta':'1'}}))
 assert.equal((await restrita.json()).email,undefined)
 assert.equal((await consulta('lab',atual)).status,403)
 assert.equal((await consulta('imagem',atual)).status,403)
 assert.equal(chamadas,5)
 console.log('OK · credencial renovada, acesso e titularidade verificados antes dos leitores')
}
principal().catch(e=>{console.error(e);process.exitCode=1})
