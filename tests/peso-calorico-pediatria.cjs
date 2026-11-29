const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {pesoCaloricoPediatrico:calc}=load('lib/peso-calorico-pediatria.ts')
for(const [peso,pcal,ml] of [['3',3,300],['10',10,1000],['15',12.5,1250],['20',15,1500],['25',16,1600],['12,5',11.25,1125],['100',31,3100]]){const r=calc(peso);assert.equal(r.pcal,pcal);assert.equal(r.manutencaoMlDia,ml)}
for(const x of ['',undefined,'15 kg','2.9','101',NaN,Infinity,'1e1'])assert.equal(calc(x),null)
console.log('OK: PCAL e referência hídrica derivados do peso real, faixas e decimais.')
