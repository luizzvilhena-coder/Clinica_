const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {laboratorioResumoPorDataP6}=load('lib/laboratorio-resumo-por-data-p6')
const coletas=[
 {date:'2026-12-24',horaColeta:'16:00',values:{outrosExames:[{nome:'TROPONINA',valor:'0,08 ng/mL'}]},text:'TROPONINA 0,08 ng/mL'},
 {date:'2026-12-24',horaColeta:'07:00',values:{hb:'10,0',potassio:'4,0',creat:'1,2'},text:'ROTINA'},
 {date:'2026-12-24',horaColeta:'18:00',values:{potassio:'4,7'},text:'CONTROLE'},
 {date:'2026-12-23',horaColeta:'07:00',values:{hb:'9,5',creat:'1,3'},text:'ROTINA ANTERIOR'}
]
const copia=JSON.stringify(coletas)
const r=laboratorioResumoPorDataP6(coletas)
assert.equal(r.length,2)
assert.equal(r[0].date,'2026-12-24')
assert.equal(r[0].values.hb,'10,0')
assert.equal(r[0].values.creat,'1,2')
assert.deepEqual(r[0].values.outrosExames,[{nome:'TROPONINA',valor:'0,08 ng/mL'}])
assert.match(r[0].values.potassio,/4,0 \(07:00\).*4,7 \(18:00\)/)
assert.equal(r[0].partesColeta.length,3)
assert.equal(r[1].values.hb,'9,5')
assert.equal(JSON.stringify(coletas),copia)
assert.equal(laboratorioResumoPorDataP6([coletas[1],coletas[1]])[0].values.potassio,'4,0')
console.log('OK laboratório por data inclui troponina separada, mantém valores repetidos com horários e preserva o histórico.')

