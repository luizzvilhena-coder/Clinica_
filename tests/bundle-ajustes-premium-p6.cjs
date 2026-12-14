const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript')
const root=path.resolve(__dirname,'..'),cache=new Map()
function load(file){const base=path.resolve(root,file),f=[base,base+'.ts',base+'.tsx',base+'/index.ts'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());if(!f)throw Error(file);if(f.endsWith('.css'))return {};if(f.endsWith('.json'))return JSON.parse(fs.readFileSync(f,'utf8'));if(cache.has(f))return cache.get(f).exports;const m={exports:{}};cache.set(f,m);new Function('module','exports','require',ts.transpileModule(fs.readFileSync(f,'utf8'),{fileName:f,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.resolve(path.dirname(f),p)):require(p));return m.exports}
const {createLeito}=load('lib/uti'),{relatosClinicosBundleP6}=load('lib/relato-clinico-bundle-p6'),{topicosLaterais}=load('components/uti/navegacao-topicos')
function expression(file,name){const src=fs.readFileSync(path.join(root,file),'utf8'),ast=ts.createSourceFile(file,src,99,true,4);let result;function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)===name)result=n.initializer.getText(ast);ts.forEachChild(n,visit)}visit(ast);assert.ok(result,name);return result}
const key='2026-12-05:Diurno';let s={...createLeito(),cabeceiraGraus:'30'}
const ctx={chave:key,profissional:'Teste',update:f=>s=f(s),mudarPlantao:f=>{s={...s,bundleUtiP6:{...s.bundleUtiP6,plantoes:{[key]:f(s.bundleUtiP6?.plantoes?.[key]||{})}}}}};vm.createContext(ctx)
const run=expr=>vm.runInContext(ts.transpileModule('globalThis.__callback=('+expr+')',{compilerOptions:{target:99}}).outputText,ctx)
const mudar=run(expression('components/uti/sections/bundle-uti.tsx','mudarCabeceira'))
const dado=run(expression('components/uti/sections/bundle-uti.tsx','dado'))
mudar('45');dado('cabeceiraMotivo','Prevenção de aspiração / PAV')
assert.equal(s.bundleUtiP6.plantoes[key].checagens['bundle-cabeceira'].status,'realizado')
assert.equal(s.bundleUtiP6.plantoes[key].dados.cabeceiraAlvo,'45')
const relato=()=>relatosClinicosBundleP6(s,key).find(x=>x.id==='bundle-cabeceira').linhas.join(' ')
assert.match(relato(),/Ajusto cabeceira a 45°/);assert.match(relato(),/Prevenção de aspiração/)
mudar('22');assert.match(relato(),/22°/);mudar('0');assert.match(relato(),/0°/)
s={...createLeito(),cabeceiraGraus:'30'};dado('cabeceiraMotivo','Conforto / mobilização');assert.match(relato(),/Conforto \/ mobilização/)
// Execute the actual shared-culture control callback, preserving each antibiotic's other fields.
const source=fs.readFileSync(path.join(root,'components/uti/sections/integracoes-p6.tsx'),'utf8'),ast=ts.createSourceFile('atb.tsx',source,99,true,4);let callback
function visit(n){if(ts.isJsxSelfClosingElement(n)&&n.attributes.properties.some(p=>p.name?.getText(ast)==='nome'&&p.initializer?.text==='Avaliação de culturas'))callback=n.attributes.properties.find(p=>p.name?.getText(ast)==='onChange').initializer.expression.getText(ast);ts.forEachChild(n,visit)}visit(ast)
s={...createLeito(),atbSim:true,atbs:[{nome:'ATB A',data:'2026-12-01'},{nome:'ATB B',data:'2026-12-02'}],p6Integracoes:{atbRevisoes:{'ATB A-2026-12-01-0':{conduta:'Manter',renal:'Revisado',justificativa:'Indicação registrada',duracao:'7',culturas:''}}}}
const culturas=run(callback);culturas('Pendentes');assert.equal(s.p6Integracoes.atbRevisoes['ATB A-2026-12-01-0'].culturas,'Pendentes');assert.equal(s.p6Integracoes.atbRevisoes['ATB B-2026-12-02-1'].culturas,'Pendentes');assert.equal(s.p6Integracoes.atbRevisoes['ATB A-2026-12-01-0'].duracao,'7')
assert.equal((relatosClinicosBundleP6(s,key).find(x=>x.id==='21').linhas.join(' ').match(/Culturas pendentes/g)||[]).length,1)
culturas('Não solicitadas');assert.equal(s.p6Integracoes.culturasAtb,'Não solicitadas')
const normal=topicosLaterais('UTI',true,false).flatMap(t=>t.filhos||[t]);for(const id of ['6','9','21','10','18'])assert.ok(normal.some(t=>t.id===id));assert.ok(!normal.some(t=>t.id.startsWith('bundle-')))
const {gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo');s={...createLeito(),cabeceiraGraus:'45',bundleUtiP6:{plantoes:{[key]:{dados:{cabeceiraMotivo:'Conforto / mobilização'}}}}};assert.ok(!gerarTextoEvolucaoResumo(s,'2026-12-05','UTI','',false,{chaveBundle:key}).includes('# BUNDLE DE UTI'));assert.ok(gerarTextoEvolucaoResumo(s,'2026-12-05','UTI','',true,{chaveBundle:key}).includes('# BUNDLE DE UTI'))
s={...s,rass:'',sedoSim:true,p6Integracoes:{rassMeta:'-2'},bundleUtiP6:{plantoes:{[key]:{dados:{'condutaBundle:bundle-dor':'Mantenho a sedoanalgesia atual'}}}}};assert.ok(!relatosClinicosBundleP6(s,key).find(x=>x.id==='bundle-dor').linhas.join(' ').includes('meta de RASS'));s.rass='0';assert.ok(relatosClinicosBundleP6(s,key).find(x=>x.id==='bundle-dor').linhas.join(' ').includes('meta de RASS -2'))
console.log('OK: culturas compartilhadas editáveis, ângulos 45/22/0 e motivo sem confirmação extra, RASS sem alvo antigo, navegação e evolução normal sem bundle.')
