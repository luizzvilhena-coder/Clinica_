const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'), ts=require('typescript')
const {NextRequest}=require('next/server')
const load=require('./helpers/carregar-ts.cjs')()
const {rotaSetor}=load('lib/setores-p6')
const origem='https://p6.example.invalid'
const autor='11111111-1111-1111-1111-111111111111'
const outro='22222222-2222-2222-2222-222222222222'
const painel=(nome,id=autor)=>'UTI privada:'+id+':33333333-3333-3333-3333-333333333333:'+encodeURIComponent(nome)
const conta={autor:{id:autor},modo:'profissional',administrador:true,setoresPermitidos:null}
function modulo(arquivo,deps){
 const m={exports:{}}
 const js=ts.transpileModule(fs.readFileSync(arquivo,'utf8'),{fileName:arquivo,compilerOptions:{module:1,target:99,jsx:4}}).outputText
 new Function('module','exports','require',js)(m,m.exports,p=>deps[p]||(p.startsWith('@/')?load(p.slice(2)):require(p)))
 return m.exports
}
const requisicao=(caminho,salvo,opts={})=>new NextRequest(new URL(caminho,origem),{...opts,headers:{...(salvo?{cookie:'app_setor_p6='+encodeURIComponent(salvo)}:{}),...opts.headers}})
async function inicio(req){
 const Page=modulo('app/page.tsx',{'next/headers':{cookies:async()=>req.cookies},'next/navigation':{redirect:url=>{throw Object.assign(Error('redirect'),{url})}},'@/components/uti/painel':{Painel:()=>null}}).default
 try{return (await Page({searchParams:Promise.resolve(Object.fromEntries(req.nextUrl.searchParams))})).props.setor}
 catch(e){if(e.url)return e.url;throw e}
}
function ambiente(contexto,paineis=[],erro=false){
 const auth=load('lib/autenticacao-profissional')
 const linhas=paineis.map(setor=>({setor}))
 auth.clienteAutenticacao=()=>({from(tabela){
  assert.equal(tabela,'p6_paineis_privados')
  return {select(colunas){
   assert.equal(colunas,'setor')
   return {eq(campo,id){
    assert.equal(campo,'dono_id');assert.equal(id,autor)
    const resposta=(lista)=>({error:erro?{}:null,data:erro?null:lista})
    return {in:async(k,nomes)=>resposta(linhas.filter(l=>nomes.includes(l.setor))),order:async()=>resposta(linhas)}
   }}
  }}
 }})
 auth.contextoSessao=async()=>contexto?{contexto,sessao:{}}:null
 auth.gravarSessao=r=>r.headers.set('x-teste-renovou','sim')
 const acesso=load('lib/acesso-assinado')
 acesso.assinarAcesso=async()=>'contexto-sintetico'
 return modulo('middleware.ts',{}).middleware
}
test('reabre a mesma chave privada gravada pelo seletor, sem decodificar duas vezes',async()=>{
 for(const nome of ['UTI Teste','UTI São José','UTI Ala A/B','UTI & pós-op','UTI 100%','UTI %20','UTI+']){
  const setor=painel(nome),middleware=ambiente(conta,[setor])
  const req=requisicao('/',setor)
  assert.equal(req.cookies.get('app_setor_p6').value,setor)
  assert.equal((await middleware(req)).status,200)
  const destino=await inicio(req)
  assert.equal(destino,rotaSetor('/',setor))
  const segunda=requisicao(destino,setor)
  assert.equal((await middleware(segunda)).status,200)
  assert.equal(await inicio(segunda),setor)
 }
})

test('uma aba na URL antiga recupera a chave e passa de novo pela conferência',async()=>{
 const salvo=painel('UTI Com Espaços'),antigo=rotaSetor('/',decodeURIComponent(salvo))
 const mw=ambiente(conta,[salvo])
 const r=await mw(requisicao(antigo,salvo))
 assert.equal(r.status,307)
 assert.equal(r.headers.get('x-teste-renovou'),'sim')
 const destino=new URL(r.headers.get('location'))
 assert.equal(destino.pathname,'/')
 assert.equal(destino.searchParams.get('setor'),salvo)
 assert.equal((await mw(requisicao(destino,salvo))).status,200)
 const revogado=ambiente(conta,[])
 const negado=await revogado(requisicao(destino,salvo))
 assert.equal(negado.headers.get('location'),origem+'/escolher-setor')
})
test('a escolha válida substitui o cookie antigo somente ao navegar, sem duplicar escapes',async()=>{
 const salvo=painel('UTI Ala B'),mw=ambiente(conta,[salvo])
 const link=rotaSetor('/',salvo)
 const navegacao={headers:{'sec-fetch-mode':'navigate'}}
 const r=await mw(requisicao(link,'UTI',navegacao))
 assert.equal(r.status,200)
 const valor=r.headers.get('set-cookie').split(';')[0]
 assert.equal(valor,'app_setor_p6='+encodeURIComponent(salvo))
 assert.equal(await inicio(new NextRequest(origem,{headers:{cookie:valor}})),link)
 const pre=await mw(requisicao(link,'UTI',{headers:{'sec-fetch-mode':'navigate',purpose:'prefetch'}}))
 assert.equal(pre.cookies.has('app_setor_p6'),false)
})
test('painel de outra conta, removido, indisponível ou nenhum setor liberado não prendem a abertura',async()=>{
 for(const [c,salvo,erro] of [[conta,painel('Outro',outro),false],[conta,painel('Removido'),false],[conta,painel('Erro'),true],[{...conta,administrador:false,setoresPermitidos:[]},'UTI',false]]){
  const mw=ambiente(c,[],erro)
  const r=await mw(requisicao('/',salvo))
  assert.equal(r.status,307)
  assert.equal(r.headers.get('location'),origem+'/escolher-setor')
  assert.equal(r.cookies.has('app_setor_p6'),false)
  assert.match(r.headers.get('cache-control'),/no-store/)
  const seletor=await mw(requisicao('/escolher-setor',salvo))
  assert.equal(seletor.status,200)
  assert.equal(seletor.headers.get('x-middleware-request-x-clinica-contexto'),'contexto-sintetico')
 }
})
test('APIs, administração, transferências e setores de terceiros continuam protegidos',async()=>{
 const outroSetor=painel('Outro',outro)
 const c={...conta,administrador:false,setoresPermitidos:['Enfermaria']}
 const mw=ambiente(c)
 for(const url of ['/api/leito?setor=UTI','/api/transferencia?setor=UTI','/admin',rotaSetor('/api/leito',outroSetor)]){
  const r=await mw(requisicao(url,'UTI'))
  assert.equal(r.status,403)
  assert.equal(r.headers.has('location'),false)
 }
 const r=await mw(requisicao('/api/transferencia?setor=Enfermaria','Enfermaria',{method:'POST',headers:{'Content-Type':'application/json',origin:origem},body:JSON.stringify({destinoSetor:'UTI'})}))
 assert.equal(r.status,403)
 assert.equal((await mw(requisicao('/?setor=Enfermaria','UTI'))).status,200)
 assert.equal((await mw(requisicao('/escolher-setor','UTI',{method:'POST'}))).status,403)
 assert.equal((await ambiente(conta)(requisicao(rotaSetor('/api/leito',outroSetor)))).status,403)
 const anonimo=ambiente(null)
 assert.equal((await anonimo(requisicao('/api/leito'))).status,401)
 assert.equal(new URL((await anonimo(requisicao('/escolher-setor'))).headers.get('location')).pathname,'/login')
})
test('o seletor lista apenas destinos autorizados e distingue falha de lista vazia',async()=>{
 const c={...conta,administrador:false,setoresPermitidos:['Enfermaria'],metodo:'GET',caminho:'/escolher-setor'}
 const html=async(contexto,linhas,erro=false)=>{
  ambiente(contexto,linhas,erro)
  const page=modulo('app/escolher-setor/page.tsx',{'next/headers':{headers:async()=>new Headers()},'@/lib/acesso-assinado':{lerAcesso:async()=>contexto},'next/navigation':{redirect:url=>{throw Error(url)}}})
  return require('react-dom/server').renderToStaticMarkup(await page.default())
 }
 const propria=painel('UTI São João')
 const tela=await html(c,[propria,painel('Alheio',outro)])
 assert.ok(tela.includes(rotaSetor('/',propria)))
 assert.match(tela,/UTI São João/)
 assert.match(tela,/Enfermaria/)
 assert.doesNotMatch(tela,/Alheio|Sala Vermelha|Pediatria|leito/i)
 const vazio={...c,setoresPermitidos:[]}
 assert.match(await html(vazio,[]),/Nenhum setor disponível/)
 assert.match(await html(vazio,[],true),/Tentar novamente/)
 await assert.rejects(html(null,[]),/login/)
 await assert.rejects(html({...c,caminho:'/outro'},[]),/login/)
})
