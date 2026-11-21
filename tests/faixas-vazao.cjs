const fs=require('fs'),path=require('path'),assert=require('assert/strict'),ts=require('typescript');const root=path.resolve(__dirname,'..');const lib={};new Function('exports',ts.transpileModule(fs.readFileSync(root+'/lib/preparos-infusao.ts','utf8'),{compilerOptions:{target:99,module:1}}).outputText)(lib);
const perto=(v,e)=>assert.ok(v!==null&&Math.abs(v-e)<1e-9,String(v)+' ≠ '+e);
// Regression: user's 65 kg / fentanyl 20 mcg/mL. AMIB dose table, not its ready-made dilution table.
const f=lib.referenciaSedo('fentanil');perto(lib.vazaoReferencia(f.min,'20','65',f.factor,f.peso),2.275);perto(lib.vazaoReferencia(f.max,'20','65',f.factor,f.peso),32.5);perto(lib.doseSedo('fentanil','20','10','65'),200/65);assert.ok(lib.doseSedo('fentanil','20','10','65')<f.max);
assert.deepEqual(lib.referenciaSedo('fentanil','cec'),f,'old source selection cannot silently override AMIB');
perto(lib.vazaoReferencia(f.max,'40','65',1,true),16.25);perto(lib.vazaoReferencia(f.max,'20','130',1,true),65);
const sedo={fentanil:[.7,10],midazolam:[.02,.1],propofol:[5,50],precedex:[.2,.7],morfina:[2,30]};
for(const [k,esperado]of Object.entries(sedo)){const cfg=lib.referenciaSedo(k);assert.deepEqual([cfg.min,cfg.max],esperado);for(const dose of esperado){const conc=lib.padraoInfusao(k).conc;const ml=lib.vazaoReferencia(dose,conc,'65',cfg.factor,cfg.peso);perto(lib.dosePorVazao(String(ml),conc,'65',cfg.factor,cfg.peso),dose)}}
const dva={noradrenalina:[.01,3],adrenalina:[.01,.1],vasopressina:[.01,.06],dopamina:[1,50],dobutamina:[2,40]};
for(const [k,esperado]of Object.entries(dva)){const ref=lib.referenciaDva(k);assert.deepEqual([ref.min,ref.max],esperado);assert.match(ref.nome,/2021.*COVID/);for(const d of esperado){const conc=lib.padraoInfusao(k).conc||'1000',porPeso=k!=='vasopressina';const ml=lib.vazaoReferencia(d,conc,'65',60,porPeso);perto(lib.dosePorVazao(String(ml),conc,'65',60,porPeso),d)}}
perto(lib.vazaoReferencia(.01,'0.2','',60,false),3);perto(lib.vazaoReferencia(.06,'0.2','',60,false),18);
assert.equal(lib.vazaoReferencia(5,'20','',1,true),null);assert.equal(lib.vazaoReferencia(5,'0','65',1,true),null);assert.equal(lib.dosePorVazao('','20','65',1,true),null);perto(lib.dosePorVazao('2,5','20','65',1,true),50/65);
assert.equal(lib.referenciaSedo('ketamina').max,undefined,'AMIB dextrocetamine range cannot be assumed for an unconfirmed product');assert.equal(lib.referenciaDva('nipride'),undefined);assert.equal(lib.referenciaDva('nitroglicerina'),undefined);assert.equal(lib.unidadeDoseDva('nitroglicerina'),'mcg/min');
console.log('OK: AMIB dose tables, fentanyl 65 kg, all inverse conversions, changed weight/dilution, unsupported sources and drugs, missing/invalid inputs.');
