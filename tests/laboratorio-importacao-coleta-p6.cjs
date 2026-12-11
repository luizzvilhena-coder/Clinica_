const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {separarLabGasoP6:ler,salvarLabGasoP6:salvar,labGasoSalvoP6:confirmar}=load('lib/laboratorio-gasometria-p6.ts')

const hemo='HEMOGRAMA\nHemoglobina: 10,8 g/dL 12 a 16\nPlaquetas: 136.000 /mm³ 150.000 a 450.000'
const laudo=`Data/Hora da coleta: 08/12/2026 às 06:50
${hemo}
CREATININA SÉRICA
Amostra: Soro    Coleta: 09/12/2026 - 19:22
Resultado: 113 µmol/L
Valores de referência: 44 a 104 µmol/L
Resultados anteriores: 06/12/2026 - 80
UREIA
Amostra: Soro    Coleta: 10/12/2026 - 20:15
Valores de referência: 10 a 50 mg/dL
Resultado: 53 mg/dL
SÓDIO
Amostra: Soro    Data de coleta: 10/12/2026 20:15
Resultado (mEq/L): 139
POTÁSSIO
Material: Soro
[Data da coleta: 10/12/2026 20:15]
Resultado.....: 4,4 mEq/L
MAGNÉSIO
Amostra: Soro
Data da coleta: 10/12/2026 20:15
Resultado:
1,95 mg/dL
`
for(const texto of [laudo,laudo.replace(/\n/g,'\r\n'),laudo.replace(/ /g,'\u00a0')]){
 const blocos=ler(texto,2026)
 assert.deepEqual(blocos.map(b=>[b.date,b.horaColeta,b.values]),[
  ['2026-12-08','06:50',{hb:'10,8',plaquetas:'136.000'}],
  ['2026-12-09','19:22',{creat:'113 µmol/L'}],
  ['2026-12-10','20:15',{ureia:'53',sodio:'139',potassio:'4,4',magnesio:'1,95'}],
 ])
 const antigo={id:'anterior',date:'2026-12-09',values:{creat:'0,95'},text:'CR 0,95'}
 const reaberto=JSON.parse(JSON.stringify(salvar({labHistory:[antigo]},blocos)))
 assert.ok(blocos.every(b=>confirmar(reaberto,b)))
 assert.deepEqual(reaberto.labHistory.find(b=>b.id==='anterior'),antigo)
}
const autonomia=ler(`Coleta: 08/12/2026
${hemo}
UREIA
Amostra: Soro
Liberação: 09/12/2026 02:05
Resultado: 55 mg/dL
Resultados anteriores: 03/12/2026 - 66
POTÁSSIO
Amostra: soro
Coleta: 31/11/2026
Valores de referência: 3,5 a 5,1 mEq/L
`,2026)
assert.ok(autonomia.some(b=>b.date==='2026-12-08'&&b.values.hb==='10,8'))
assert.ok(autonomia.some(b=>!b.date&&b.values.ureia==='55'))
assert.ok(autonomia.every(b=>!b.values.potassio))
assert.equal(salvar({labHistory:[]},autonomia).labHistory.length,1)
const tabela=ler('Data da coleta: 08/12/2026\nExame | Resultado | Unidade | Referência\nUreia | 41 | mg/dL | 10 a 50\nSódio | 138 | mEq/L | 135 a 145',2026)
assert.deepEqual(tabela.map(b=>[b.date,b.values]),[['2026-12-08',{ureia:'41',sodio:'138'}]])
const tabelaComAmostra=ler('Coleta: 09/12/2026\nExame | Resultado | Amostra | Valor de referência\nCreatinina | 112 µmol/L | Soro | 50 a 110 µmol/L\nUreia | 49 mg/dL | Soro | 10 a 50 mg/dL',2026)
assert.deepEqual(tabelaComAmostra.map(b=>[b.date,b.values]),[['2026-12-09',{creat:'112 µmol/L',ureia:'49'}]])
const urinaria=ler('CREATININA\nAmostra: Urina\nColeta: 09/12/2026\nResultado: 90 mg/dL\nUREIA\nAmostra: Soro\nColeta: 09/12/2026\nResultado: 54 mg/dL',2026)
assert.ok(urinaria.every(b=>!b.values.creat))
assert.ok(urinaria.some(b=>b.values.ureia==='54'))
console.log('OK: laudos mistos, datas, referência e persistência no histórico.')
