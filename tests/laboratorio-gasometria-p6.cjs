const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
const cache={}
function load(p){if(cache[p])return cache[p];const m=cache[p]={};new Function('exports','require',ts.transpileModule(fs.readFileSync('lib/'+p+'.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(m,q=>q==='./uti'?{ANTIBIOTICOS:[],DVAS:[]}:load(q.slice(2)));return m}
const g=load('gasometria'),l=load('laboratorio-gasometria-p6')
const texto='GASOMETRIA ARTERIAL: PH 7,522 / PCO2 40,0 / PO2 175,1 / HCO3 33,1 / TCO2 34,3 / BE +10,2 / SAT O2 99,7%.'
const r=g.separarGasometrias(texto,2026)
assert.equal(r.gasometrias.length,1)
assert.deepEqual(r.gasometrias[0].valores,{ph:'7,522',pco2:'40,0',po2:'175,1',hco3:'33,1',be:'+10,2'})
assert.deepEqual(r.gasometrias[0].complementares,{tco2:'34,3',satO2:'99,7'})
assert.equal(r.gasometrias[0].tipo,'arterial')
const b=l.separarLabGasoP6(texto,2026)[0];assert.equal(b.date,'');assert.equal(l.temResultadosLabGasoP6(b),true);assert.equal(l.datasLabGasoValidasP6(b),false)
b.date='2026-12-01'
const original={labHistory:[{date:b.date,text:'Hb 10',values:{hb:'10'}}],gaso:{},outrosLaboratorios:texto}
const salvo=l.salvarLabGasoP6(original,[b]);assert.equal(salvo.labHistory[0].values.hb,'10');assert.equal(salvo.gaso.ph,'7,522');assert.equal(l.labGasoSalvoP6(salvo,b),true)
const misto=g.separarGasometrias('01/12/2026: Hb 10 | '+texto+' | Cr 1,2',2026)
assert(misto.restante.includes('Cr 1,2'));assert.equal(misto.gasometrias[0].data,'2026-12-01')
assert.equal(l.datasLabGasoValidasP6({...b,date:'2026-02-31'}),false)
console.log('OK: gasometria arterial, 7 valores, data, preservação de laboratório e confirmação.')
