const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {fluxos,indice}=load('lib/fluxos-clinicos/catalogo.ts')
const {protocolosCondutas}=load('lib/condutas-especificas/index.ts')
const {filtrarFluxos}=load('components/uti/fluxos-clinicos-p6.tsx')
const ids=new Map(fluxos.map(f=>[f.id,f]))

test('cobertura do catálogo adulto, identificadores únicos e índice sem fichas completas',()=>{
  assert.equal(ids.size,fluxos.length)
  assert.ok(ids.size>=172)
  for (const p of protocolosCondutas) assert.ok(ids.has(p.id),p.id)
  for (const resumo of indice) {
    assert.deepEqual(Object.keys(resumo).sort(),['aliases','categoria','etapas','id','termos','titulo'])
    assert.equal(resumo.etapas,ids.get(resumo.id).passos.length)
  }
})

for(const f of fluxos) test('ramos alcançáveis com saída e referência · '+f.id,()=>{
  assert.ok(f.avaliacao.length && f.alertas.length && f.fontes.length)
  for(const s of [...f.fontes,...f.fontesFluxo]) assert.equal(new URL(s.url).protocol,'https:')
  const vistos=new Set(), finais=new Set()
  function verificar(n){
    assert.ok(Number.isInteger(n) && n>=1 && n<=f.passos.length)
    if(vistos.has(n))return
    vistos.add(n)
    const p=f.passos[n-1]
    assert.ok(p.titulo.trim() && p.acoes.length && p.acoes.every(t=>t.trim()))
    assert.equal(!!p.pergunta,p.opcoes.length>0)
    assert.equal(new Set(p.opcoes.map(o=>o[0])).size,p.opcoes.length)
    if(!p.pergunta) finais.add(n)
    for(const [r,d] of p.opcoes){assert.ok(r.trim());assert.notEqual(n,d);verificar(d)}
  }
  verificar(1)
  assert.equal(vistos.size,f.passos.length)
  assert.ok(finais.size>=2)
  for(let i=0;i<f.passos.length;i++)f.passos.forEach((p,j)=>{
    if(p.opcoes.some(o=>finais.has(o[1])))finais.add(j+1)
  })
  assert.equal(finais.size,f.passos.length,'nenhum ciclo fechado sem saída')
})

test('siglas, sintomas, acentos, especialidade e fármacos',()=>{
  for(const [q,id] of Object.entries({NAC:'intoxicacao-paracetamol',paracetamol:'intoxicacao-paracetamol',AAS:'intoxicacao-salicilatos',LRA:'lesao-renal-aguda',creatinina:'lesao-renal-aguda',TEP:'tep','choque septico':'infeccao-sepse',hematuria:'glomerulonefrite',anuria:'lesao-renal-aguda','potassio alto':'hipercalemia',litio:'intoxicacao-litio'}))
    assert.equal(filtrarFluxos(indice,'',q)[0]?.id,id,q)
  assert.equal(filtrarFluxos(indice,'Renal e eletrólitos','paracetamol').length,0)
  assert.equal(filtrarFluxos(indice,'','zzzzzzz').length,0)
  assert.ok(filtrarFluxos(indice,'','cobra').length>=4)
  assert.ok(filtrarFluxos(indice,'','noradrenalina').length>0)
})

test('paracetamol separa janelas, reação e encerramento, sem concluir por tempo',()=>{
  const p=ids.get('intoxicacao-paracetamol').passos
  assert.deepEqual(p[0].opcoes.map(o=>o[1]),[2,3,4,9])
  assert.match(p[3].acoes.join(' '),/Não aplicar o nomograma/)
  assert.equal(p[4].opcoes.find(o=>o[0].includes('Reação'))[1],10)
  assert.match(p[7].acoes.join(' '),/INR <2/)
  assert.ok(p[7].opcoes.find(o=>o[0].includes('faltam'))[1]===12)
  assert.match(p[11].acoes[0],/Manter/)
})
test('somente leitura do conteúdo, sem vínculo de respostas com prontuário',()=>{
  const tela=fs.readFileSync('components/uti/fluxos-clinicos-p6.tsx','utf8')
  assert.doesNotMatch(tela,/localStorage|sessionStorage|LeitoState|method:|supabase|fluxos-clinicos\/catalogo/)
  const card=fs.readFileSync('components/uti/leito-card.tsx','utf8')
  assert.match(card,/premium&&setor!=='Pediatria'.*<18/)
  assert.match(card,/key=\{identidadeAtualEditor\}[\s\S]{0,310}<FluxosClinicosP6\/>/)
})

test('rota exige autenticação e Premium, não expõe fichas pelo índice ou ID inválido',async()=>{
  const mod={}
  let envolvida=false
  const js=ts.transpileModule(fs.readFileSync('app/api/fluxos-clinicos/route.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText
  new Function('exports','require',js)(mod,nome=>({
    'next/server':{NextResponse:Response},
    '@/lib/contexto-profissional-server':{comAutorRota:fn=>{envolvida=true;return fn}},
    '@/lib/premium-auth':{acessoPremiumAtual:v=>v==='simulado'},
    '@/lib/fluxos-clinicos/catalogo':{fluxos,indice},
  })[nome])
  const get=(cookie,id)=>mod.GET({cookies:{get:k=>k==='p6_premium'?{value:cookie}:undefined},nextUrl:new URL('https://exemplo.test/'+(id?'?id='+id:''))})
  assert.ok(envolvida)
  assert.equal((await get(undefined)).status,403)
  assert.equal((await get('invalido','hipercalemia')).status,403)
  const r=await get('simulado')
  assert.match(r.headers.get('cache-control'),/private, no-store/)
  assert.equal((await r.json()).indice.length,fluxos.length)
  assert.equal((await get('simulado','desconhecido')).status,404)
  assert.equal((await (await get('simulado','hipercalemia')).json()).fluxo.id,'hipercalemia')
})
