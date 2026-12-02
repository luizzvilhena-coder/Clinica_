// Run with: node scripts/test-atualizacao-ia-origem.cjs
// Isolated process; the provider and authentication context are simulated.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),ts=require('typescript')
const resolve=Module._resolveFilename
Module._resolveFilename=function(id,parent,...rest){return resolve.call(this,id.startsWith('@/')?path.join(root,id.slice(2)):id,parent,...rest)}
require.extensions['.ts']=(mod,file)=>mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,file)
const {localizarOrigemAtualizacaoIAP6:find,validarSugestoesAtualizacaoIAP6:validate}=require('../lib/atualizar-caso-ia-p6.ts')
assert.equal(find('Melhora\r\n  clínica','Melhora clínica'),'Melhora\r\n  clínica')
assert.equal(find('Na\u00a0 140 mmol/L','Na 140 mmol/L'),'Na\u00a0 140 mmol/L')
assert.equal(find('Infusa\u0303o 2 mg/h','Infusão 2 mg/h'),'Infusa\u0303o 2 mg/h')
assert.equal(find('Linha um\n\nLinha dois',' Linha um Linha dois '),'Linha um\n\nLinha dois')
for(const [text,quote] of [['K 3,5 mmol/L','K 35 mmol/L'],['BH -500 mL','BH 500 mL'],['Sem febre','Com febre'],['Dose 2 mg','Dose 2 mcg'],['Na 140 mmol/L','Na 141 mmol/L'],['Avaliado hoje','Avaliado ... hoje'],['Na 140 mmol/L','Na 140 mmol/l'],['Sódio normal','Sodio normal'],['A • B','A - B'],['Sem febre','']])assert.equal(find(text,quote),null)
const good={campo:'hdaP6',valor:'Melhora clínica',evidencia:'Melhora clínica'},bad={campo:'diag',valor:'Proposta pendente',evidencia:'Origem inventada'}
const pending=[],mixed=validate({sugestoes:[good,bad,null]},'Melhora\n  clínica',pending)
assert.equal(mixed.length,1);assert.equal(mixed[0].evidencia,'Melhora\n  clínica');assert.equal(pending.length,2);assert(pending[0].includes('Proposta pendente'))
const linkedPending=[],linked=validate({sugestoes:[{campo:'atbAtualP6',valor:'Sem antibióticos',evidencia:'Suspenso mero'},{campo:'atbPrevioP6',valor:'Meropenem prévio',evidencia:'Não consta'},good]},'Suspenso mero. Melhora clínica',linkedPending)
assert.deepEqual(linked.map(x=>x.campo),['hdaP6']);assert.equal(linkedPending.length,2)
const sameFieldPending=[]
assert.equal(validate({sugestoes:[good,{...good,evidencia:'Ausente'}]},'Melhora clínica',sameFieldPending).length,0)
assert.equal(validate({sugestoes:[good,good]},'Melhora clínica').length,1)
assert.equal(validate({sugestoes:[]},'Sem novidades').length,0)
assert.throws(()=>validate({},'novo'))
let premium=true,calls=0,providerResult={sugestoes:[good,bad],pendencias:['Conferir data']},finish='stop'
function mock(relative,exports){const filename=path.join(root,relative);require.cache[filename]={id:filename,filename,loaded:true,exports}}
mock('lib/contexto-profissional-server.ts',{comAutorRota:fn=>fn})
mock('lib/premium-auth.ts',{acessoPremiumAtual:()=>premium})
const {POST}=require('../app/api/atualizar-caso-ia-p6/route.ts'),{NextRequest}=require('next/server')
const originalFetch=global.fetch,originalKey=process.env.OPENAI_API_KEY
process.env.OPENAI_API_KEY='synthetic-test-key'
global.fetch=async()=>{calls++;return {ok:true,json:async()=>({choices:[{finish_reason:finish,message:{content:JSON.stringify(providerResult)}}]})}}
const request=(texto='Melhora\n  clínica')=>new NextRequest('http://localhost/api/atualizar-caso-ia-p6',{method:'POST',body:JSON.stringify({texto,atual:{nomeCompleto:'Paciente sintético',hdaP6:'História anterior'}})})
;(async()=>{
 premium=false;assert.equal((await POST(request())).status,403);assert.equal(calls,0)
 premium=true;assert.equal((await POST(request('x'.repeat(40001)))).status,413);assert.equal(calls,0)
 const response=await POST(request());assert.equal(response.status,200)
 const body=await response.json();assert.equal(body.sugestoes.length,1);assert.equal(body.sugestoes[0].evidencia,'Melhora\n  clínica');assert.equal(body.pendencias.length,2)
 providerResult={sugestoes:[bad]};const allInvalid=await POST(request());assert.equal(allInvalid.status,200);const review=await allInvalid.json();assert.equal(review.sugestoes.length,0);assert.equal(review.pendencias.length,1)
 finish='length';assert.equal((await POST(request())).status,502)
 console.log('PASS: source formatting/Unicode, clinical differences, mixed/invalid proposals, linked changes, exact quotes, deduplication, premium and response limits.')
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{global.fetch=originalFetch;if(originalKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=originalKey})
