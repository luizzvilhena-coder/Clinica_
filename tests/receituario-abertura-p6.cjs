const assert=require('node:assert/strict'),test=require('node:test'),ts=require('typescript'),fs=require('node:fs')
const load=require('./helpers/carregar-ts.cjs')()
const {PDFDocument}=require('pdf-lib')
const id='01945023-bafb-4903-a251-457ff7e4c92b'
const autor={id,nomeCompleto:'Profissional de Teste',crmNumero:'111',crmUf:'PA'}
const dados={paciente:'Paciente Sintético',data:'2026-12-26',texto:'Teste de impressão',hospitalCnes:'2694778',fonte:100}
let salvo,falha=false
const db={from:()=>({insert(v){salvo=v;return this},select(){return this},eq(){return this},single(){return falha?{error:{code:'teste'}}:{data:{id}}},maybeSingle(){return {data:salvo}}})}
const rota={}
const code=ts.transpileModule(fs.readFileSync('app/api/receituario/route.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText
new Function('exports','require',code)(rota,k=>k==='next/server'?{NextResponse:Response}:k.endsWith('contexto-profissional-server')?{contextoAutorAtual:()=>({autor}),comAutorRota:f=>f}:k.endsWith('supabase-server')?{supabaseServer:()=>db}:load(k.slice(2)))
const emitir=(dados,accept='application/pdf')=>rota.POST(new Request('https://teste.invalid/api/receituario',{method:'POST',headers:{accept},body:JSON.stringify(dados)}))
test('POST emite PDF válido com as duas vias, permite reabrir e baixar pelo ID',async()=>{
 const r=await emitir(dados)
 assert.equal(r.status,200)
 assert.equal(r.headers.get('content-type'),'application/pdf')
 assert.equal(r.headers.get('x-receituario-id'),id)
 const doc=await PDFDocument.load(await r.arrayBuffer())
 assert.equal(doc.getPageCount(),1)
 assert.match(doc.getAuthor(),/CRM PA 111/)
 const outra=await rota.GET({nextUrl:new URL('https://teste.invalid/api/receituario?pdf='+id+'&baixar=1')})
 assert.match(outra.headers.get('content-disposition'),/attachment/)
 assert.equal((await PDFDocument.load(await outra.arrayBuffer())).getPageCount(),1)
})
test('mantém compatibilidade e não entrega PDF sem confirmação de gravação',async()=>{
 assert.equal((await (await emitir(dados,'application/json')).json()).id,id)
 assert.equal((await emitir({...dados,data:'2026-02-31'})).status,400)
 falha=true
 const r=await emitir(dados)
 assert.equal(r.status,503)
 assert.match((await r.json()).error,/histórico/)
})
test('prévia na tela sem abertura de aba provisória nem fechamento automático',()=>{
 const s=fs.readFileSync('components/uti/receituario-duas-vias.tsx','utf8')
 assert.doesNotMatch(s,/window\.open|\.close\(|about:blank|setTimeout/)
 assert.match(s,/iframe title="Prévia do receituário/)
 assert.match(s,/return\(\)=>URL.revokeObjectURL/)
 assert.match(s,/Abrir PDF \/ imprimir/)
})
