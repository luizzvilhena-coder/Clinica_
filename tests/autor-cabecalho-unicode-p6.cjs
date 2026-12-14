const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const {AsyncLocalStorage}=require('node:async_hooks')
const fonte=fs.readFileSync('lib/contexto-profissional-server.ts','utf8')
const js=ts.transpileModule(fonte,{compilerOptions:{module:1,target:99}}).outputText
const modulo={exports:{}}
const contextos=new Map()
const req=p=>{
 if(p==='node:async_hooks')return {AsyncLocalStorage}
 if(p==='next/server')return {NextResponse:{json:(body,op)=>Response.json(body,op)}}
 if(p==='./acesso-assinado')return {lerAcesso:async token=>contextos.get(token)||null,mesmaOrigem:()=>true}
 throw Error('Import inesperado: '+p)
}
new Function('module','exports','require',js)(modulo,modulo.exports,req)
const {cabecalhosAutor,comAutorRota}=modulo.exports
function contexto(nome,id='medico'){
 return {modo:'profissional',autor:{id,nomeCompleto:nome,nomeProfissional:nome,crmNumero:'20344',crmUf:'PA'},metodo:'GET',caminho:'/api/leito'}
}
async function executar(c,token='teste',pausa=0){
 contextos.set(token,c)
 const rota=comAutorRota(async()=>{await new Promise(r=>setTimeout(r,pausa));return Response.json(cabecalhosAutor())})
 const res=await rota(new Request('https://app.invalid/api/leito',{headers:{'x-clinica-contexto':token}}))
 assert.equal(res.status,200)
 const h=await res.json(),valor=new Headers(h).get('x-clinica-autor')
 assert.match(valor,/^[\x20-\x7e]+$/)
 return JSON.parse(valor)
}
;(async()=>{
 assert.deepEqual(cabecalhosAutor(),{})
 for(const nome of ['Luiz Vilhena','André Sousa','João Conceição','Łukasz 李 🩺']){
  const c=contexto(nome),autor=await executar(c)
  assert.deepEqual(autor,{id:'medico',nome,nomeProfissional:nome,crmNumero:'20344',crmUf:'PA',modo:'profissional'})
 }
 const visitante=await executar({modo:'visualizacao',autor:null,metodo:'GET',caminho:'/api/leito'})
 assert.equal(visitante.nome,'Visualização')
 const [a,b]=await Promise.all([executar(contexto('André','a'),'a',10),executar(contexto('João','b'),'b')])
 assert.equal(a.id,'a');assert.equal(a.nome,'André');assert.equal(b.id,'b');assert.equal(b.nome,'João')
 assert.deepEqual(cabecalhosAutor(),{})
 const bloqueada=comAutorRota(async()=>Response.json({ok:true}))
 assert.equal((await bloqueada(new Request('https://app.invalid/api/leito'))).status,401)
 console.log('OK: identificação em ASCII no transporte, nomes preservados com acentos/Unicode e contextos concorrentes isolados.')
})().catch(e=>{console.error(e);process.exitCode=1})
