const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const load=require('./helpers/carregar-ts.cjs')();
const {protocolosCondutas:ps}=load('lib/condutas-especificas/index.ts');
const {REGIMES_PEDIATRICOS_CONDUTAS:regimes}=load('lib/condutas-especificas/pediatria.ts');
const {filtrarCondutas,textoConduta}=load('lib/condutas-especificas/consulta.ts');
assert.ok(ps.length>=100,'cobertura de todos os grupos solicitados');
assert.equal(new Set(ps.map(p=>p.id)).size,ps.length,'IDs únicos');
for(const p of ps){
 for(const k of ['id','titulo','categoria','contexto','revisadoEm'])assert.ok(typeof p[k]==='string'&&p[k].trim(),p.id+': '+k);
 for(const k of ['avaliacao','conduta','alertas','fontes'])assert.ok(Array.isArray(p[k])&&p[k].length>0,p.id+': '+k);
 for(const m of p.medicacoes)for(const k of ['nome','dose','via','intervalo','diluicao','observacoes'])assert.ok(typeof m[k]==='string'&&m[k].trim(),p.id+': medicamento sem '+k);
 for(const f of p.fontes){assert.equal(new URL(f.url).protocol,'https:',p.id+': fonte segura');assert.ok(f.titulo&&f.ano)}
 assert.equal(p.revisadoEm,'2026-11-26');
}
for(const termo of ['sepse','SDRA','TEP','HELLP','hiponatremia','hipercalemia','coma','metanol','lítio','dengue','eclâmpsia','paliativos','pancreatite','endocardite','queimado','subaracnoidea','botrópico','candid','miastênica'])assert.ok(filtrarCondutas(ps,termo).length,termo+' pesquisável');
const primeiro=ps[0];assert.equal(filtrarCondutas(ps,'',primeiro.categoria).every(p=>p.categoria===primeiro.categoria),true);
assert.equal(filtrarCondutas(ps,'zzzznaoexiste').length,0);
assert.deepEqual(filtrarCondutas(ps,'LITIO').map(p=>p.id),filtrarCondutas(ps,'lítio').map(p=>p.id));
for(const p of ps.filter(p=>p.medicacoes.length)){const t=textoConduta(p);assert.ok(t.includes('Preparo / diluição:'));assert.ok(t.includes(p.fontes[0].url));assert.ok(t.includes('revisar indicação'))}
const {DetalheConduta,DetalhePediatrico,CondutasEspecificas}=load('components/uti/condutas-especificas.tsx');
const escolhido=ps.find(p=>p.medicacoes.length);
const html=renderToStaticMarkup(React.createElement(DetalheConduta,{protocolo:escolhido,regimesPediatricos:regimes}));
for(const texto of ['Dose','Via','Intervalo / duração','Preparo / diluição','Cuidados e ajustes','Diretrizes, bulas'])assert.ok(html.includes(texto));
assert.ok(renderToStaticMarkup(React.createElement(CondutasEspecificas,{idade:'12'})).includes('protocolos pediátricos'));
assert.ok(html.includes('Adulto: '));assert.ok(html.includes('Dose pediátrica'),'calculadora ao lado da dose adulta');
const meningite=ps.find(p=>p.id==='infeccao-meningite'),pediatricoHtml=renderToStaticMarkup(React.createElement(DetalhePediatrico,{protocolo:meningite,regimesPediatricos:regimes}));
assert.ok(pediatricoHtml.includes('Dose pediátrica'));assert.ok(pediatricoHtml.includes('Ceftriaxona'));
assert.ok(!pediatricoHtml.includes('Copiar referência'));
assert.ok(!pediatricoHtml.includes('Adulto: '));
assert.ok(!pediatricoHtml.includes(meningite.contexto));
assert.ok(!pediatricoHtml.includes(meningite.medicacoes[0].dose),'consulta infantil não oferece dose adulta');
assert.ok(!pediatricoHtml.includes('Vancomicina'),'não apresenta medicamento sem esquema pediátrico validado aqui');
const {topicosLaterais}=load('components/uti/navegacao-topicos.tsx');
const normal=topicosLaterais('UTI',true),premium=topicosLaterais('UTI',true,true);
assert.ok(!normal.some(p=>p.id==='condutas-especificas'));
const pos=premium.findIndex(p=>p.id==='condutas-especificas');assert.equal(premium[pos-1].id,'plano');
// Real cookie verification; the existing professional-auth wrapper is intercepted only to expose this handler.
const secretAnterior=process.env.PREMIUM_PASSWORD;process.env.PREMIUM_PASSWORD='senha-sintetica-de-teste';
const auth=load('lib/premium-auth.ts');let wrapped=false;
const route={};new Function('exports','require',ts.transpileModule(fs.readFileSync('app/api/condutas-especificas/route.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(route,k=>k==='@/lib/contexto-profissional-server'?{comAutorRota:fn=>{wrapped=true;return fn}}:k==='@/lib/premium-auth'?auth:k==='@/lib/condutas-especificas'?{protocolosCondutas:ps}:k==='@/lib/condutas-especificas/pediatria'?{REGIMES_PEDIATRICOS_CONDUTAS:regimes}:require(k));
(async()=>{try{
 assert.ok(wrapped,'acesso profissional preservado');
 for(const value of [undefined,'invalido']){const r=await route.GET({cookies:{get:()=>value?{value}:undefined}});assert.equal(r.status,403);const data=await r.json();assert.ok(!data.protocolos);assert.ok(!data.regimesPediatricos)}
 const r=await route.GET({cookies:{get:()=>({value:auth.signPremiumCookie()})}});assert.equal(r.status,200);const data=await r.json();assert.equal(data.protocolos.length,ps.length);assert.equal(data.regimesPediatricos.length,regimes.length);assert.match(r.headers.get('cache-control'),/private, no-store/);assert.equal(r.headers.get('vary'),'Cookie');
 console.log('OK: '+ps.length+' protocolos, campos/fontes, busca/siglas/acentos, navegação Premium, cálculo ao lado da dose adulta, consulta pediátrica sem condutas adultas e proteção real de cookie.');
}finally{if(secretAnterior===undefined)delete process.env.PREMIUM_PASSWORD;else process.env.PREMIUM_PASSWORD=secretAnterior}})().catch(e=>{console.error(e);process.exitCode=1});
