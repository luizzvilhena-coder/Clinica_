const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {separarLabGasoP6,textoResumoLabGasoP6,salvarLabGasoP6}=load('lib/laboratorio-gasometria-p6')

const cabecalho='LAUDO FICTÍCIO\nCadastro: 14/03/2026 - 12:00\nEmissão.: 15/03/2026 - 16:30'
const coleta='Coleta...: 14/03/2026 - 07:40'
const portal=(nome,resultado,coletaExame=coleta)=>[
 nome,'Material: Soro '+coletaExame,'Método: Colorimétrico Liberação: 15/03/2026 - 15:00',resultado,
 'Valores de referência: 2 a 99','Resultados anteriores: 13/03/2026 - 98,2','12/03/2026 - 97,1',
].join('\n')
const laudo=[
 cabecalho,
 'Hemácias: 3,12 milhões/mm³ 4,00 milhões/mm³ a 5,40 milhões/mm³',
 'Hemoglobina: 8,7 g/dL 11,6 g/dL a 15,6 g/dL',
 'Hematócrito: 26,4 % 36 % a 48 %',
 'Observações: Anisocitose ++',
 'LEUCOGRAMA Valores de referência:',
 'Leucócitos: 18.500 /mm³ 3.600 /mm³ a 11.000 /mm³',
 'Segmentados: 80 % 14.795 /mm³ 45,0 % a 70,0 % 1.500 /mm³ a 7.000 /mm³',
 'Blastos: 0,0 % 0 /mm³ 0,0 % a 0,0 %',
 'Página 1 de 4\f'+cabecalho,
 '.Linfócitos: 10 % 1.850 20,0 % a 50,0 % 1.000 /mm³ a 4.500 /mm³',
 'Linfócitos atípicos: 0,0 % 0 0,0 % a 0,0 %',
 'PLAQUETOGRAMA Valores de referência:',
 'Plaquetas: 245.000 /mm³ 150.000 /mm³ a 450.000 /mm³',
 'VPM: 9,8 fL 7,5 fL a 11,2 fL',
 'Página 2 de 4\f'+cabecalho,
 'CREATININA',
 'Material: Soro '+coleta,
 'Método: Enzimático Liberação: 15/03/2026 - 15:00',
 'Resultado: 1,8 mg/dL',
 'Resultados anteriores: 13/03/2026 - 3,52 | 12/03/2026 - 4,30',
 'TAXA DE FILTRAÇÃO',
 'GLOMERULAR',
 '32,4 ml/min/1,73m2',
 'Valores de referência: superior a 90 mL/min/1,73m2',
 'Resultados anteriores: 13/03/2026 - 13,1',
 '- Nota técnica: faixa para adultos acima de 90 mL/min/1,73m2.',
 'Página 3 de 4\f'+cabecalho,
 portal('MAGNÉSIO','Resultado:\n'+cabecalho+'\n1,85 mg/dL'),
 portal('POTÁSSIO','Resultado: 4,2 mEq/L'),
 portal('UREIA','Resultado: 68 mg/dL','Coleta...: 14/03/2026 - 19:10'),
 portal('PROTEÍNA C REATIVA','Resultado: 34,7 mg/L',''),
].join('\n')

const hemograma={
 hemacias:'3,12',hb:'8,7',ht:'26,4%',observacaoHemograma:'Anisocitose ++',leuco:'18.500',
 neutrofilos:'80% (14.795)',blastos:'0,0% (0)',linfocitos:'10% (1.850)',linfocitosAtipicos:'0,0% (0)',
 plaquetas:'245.000',vpm:'9,8',
}
const esperados=[
 ['', '', hemograma],
 ['2026-03-14','07:40',{creat:'1,8',tfg:'32,4',magnesio:'1,85',potassio:'4,2'}],
 ['2026-03-14','19:10',{ureia:'68'}],
 ['', '', {pcr:'34,7'}],
]
const projecao=blocos=>blocos.map(({date,horaColeta,values})=>[date,horaColeta||'',values])
const blocos=separarLabGasoP6(laudo,2026)
assert.deepEqual(projecao(blocos),esperados)
assert.ok(blocos.every(b=>!b.pendencias?.length))
const resumo=blocos.map(b=>textoResumoLabGasoP6(b,true)).join('\n')
assert.equal(resumo,[
 'HEMOGRAMA: HM 3,12 / HB 8,7 / HT 26,4% / LEUCO 18.500 / SEG 80% (14.795) / LINF 10% (1.850) / PLAQ 245.000 / VPM 9,8 / BLASTOS 0,0% (0) / LINF ATÍPICOS 0,0% (0) / OBSERVAÇÕES DO HEMOGRAMA: Anisocitose ++',
 '14/03/2026 (07:40): BIOQUÍMICA: CR 1,8 / TFG 32,4 / MG 1,85 / K 4,2',
 '14/03/2026 (19:10): BIOQUÍMICA: UR 68',
 'BIOQUÍMICA: PCR 34,7',
].join('\n'))
assert.deepEqual(projecao(separarLabGasoP6(resumo,2026)),esperados)
assert.deepEqual(projecao(separarLabGasoP6(laudo.replace(/[\n\f]/g,' '),2026)),esperados)

const ambiguo=[
 'HEMOGRAMA',
 'Hemoglobina: 9,9 g/dL',
 'Linfócitos: 12 % 20 % a 50 %',
 'VPM: 7 a 12',
 portal('SÓDIO','Resultado:\nValores de referência: 135 a 145'),
 portal('POTÁSSIO','Resultado: 4,8 mEq/L\nResultado: 5,2 mEq/L'),
].join('\n')
const [hemoAmbiguo,bioAmbigua]=separarLabGasoP6(ambiguo,2026)
assert.deepEqual(hemoAmbiguo.values,{hb:'9,9',linfocitos:'12%'})
assert.deepEqual(hemoAmbiguo.pendencias,['LINF (contagem absoluta)','VPM'])
assert.deepEqual(bioAmbigua.values,{})
assert.deepEqual(bioAmbigua.pendencias,['NA','K'])

const [tfgIsolada]=separarLabGasoP6('TAXA DE FILTRAÇÃO\nGLOMERULAR\n41,3 ml/min/1,73m2\n'+cabecalho,2026)
assert.equal(tfgIsolada.date,'')
assert.deepEqual(tfgIsolada.values,{tfg:'41,3'})
const [abreviado]=separarLabGasoP6('HB 8,3 / LEUCO 19810',2026)
assert.deepEqual(abreviado.values,{hb:'8,3',leuco:'19810'})
assert.equal(textoResumoLabGasoP6(abreviado,true),'HEMOGRAMA: HB 8,3 / LEUCO 19810')

const tfgQuebrada='TAXA DE FILTRAÇÃO\nGLOMERULAR\n38,6 ml/min/1,73m2'
const laudoComAmostra=[
 'Hemácias 3,49 milhões/mm³ 4,0 a 5,8',
 'Hemoglobina 10,3 g/dL 12 a 16',
 'Leucócitos 13.400 /mm³ 4.000 a 10.000',
 'Segmentados: 74 % 9.916 /mm³ 40% a 70%',
 'Creatinina:', 'Amostra: Soro', 'Coletado em: 18/04/2026 10:00', 'Resultado: 1,86 mg/dL',
 'Resultados anteriores: 16/04/2026 - 9,2', tfgQuebrada,
 'Magnésio:', 'Amostra: Soro', 'Resultado: 1,75 mg/dL',
 'Potássio:', 'Amostra: Soro', 'Resultado: 4,14 mEq/L',
 'Ureia:', 'Amostra: Soro', 'Resultado: 57 mg/dL',
 'Proteína C reativa:', 'Amostra: Soro', 'Resultado: 46,7 mg/L',
].join('\n')
assert.deepEqual(projecao(separarLabGasoP6(laudoComAmostra,2026)),[
 ['', '', {hemacias:'3,49',hb:'10,3',leuco:'13.400',neutrofilos:'74% (9.916)'}],
 ['2026-04-18','10:00',{creat:'1,86',tfg:'38,6'}],
 ['', '', {magnesio:'1,75'}],
 ['', '', {potassio:'4,14'}],
 ['', '', {ureia:'57'}],
 ['', '', {pcr:'46,7'}],
])
const misto=[
 'HB 10,3 / LEUCO 13400', 'CREATININA: Resultado: 1,86 mg/dL',
 tfgQuebrada, 'MAGNÉSIO: 1,75 mg/dL', 'PCR: 46,7 mg/L',
].join('\n')
assert.deepEqual(projecao(separarLabGasoP6(misto,2026)),[
 ['', '', {hb:'10,3',leuco:'13400'}],
 ['', '', {creat:'1,86',tfg:'38,6'}],
 ['', '', {magnesio:'1,75',pcr:'46,7'}],
])
const mistoComHemograma=[
 'HEMOGRAMA','Hemoglobina: 10,3 g/dL','Leucócitos: 13.400 /mm³','CREATININA: 1,86 mg/dL',
 tfgQuebrada,
].join('\n')
assert.deepEqual(projecao(separarLabGasoP6(mistoComHemograma,2026)),[
 ['', '', {hb:'10,3',leuco:'13.400'}],
 ['', '', {creat:'1,86'}],
 ['', '', {tfg:'38,6'}],
])
const semNome=separarLabGasoP6('Resultado: 6,9 mg/dL\n'+tfgQuebrada,2026)
assert.deepEqual(semNome[0].values,{})
assert.deepEqual(semNome[0].pendencias,['resultado sem exame identificado'])
assert.deepEqual(semNome[1].values,{tfg:'38,6'})

const colaPDF=[
 'HEMOGRAMA',
 'Hemoglobina: 9,3 g/dL',
 'Leucócitos: 15.630 /mm³',
 'CREATININA    Data da coleta: 18/02/2026 - 13:05',
 'Material: Soro',
 'Resultado obtido: 1,62 mg/dL',
 '[MAGNÉSIO]',
 'Material: Soro Coleta...: 18/02/2026 - 13:05',
 'Resultado… 1,72 mg/dL',
 'POTÁSSIO - SORO',
 'Página 2 de 4',
 'Data de coleta: 18/02/2026 - 13:05',
 'Resultado atual: 3,9 mEq/L',
 'UREIA Coleta...: 18/02/2026 - 13:05 Material: Soro Resultado: 43 mg/dL',
 'PROTEÍNA C REATIVA',
 'Amostra: Soro',
 '28,7 mg/L',
 'Valores de referência: menor que 5 mg/L',
].join('\n')
const blocosColados=separarLabGasoP6(colaPDF,2026)
assert.deepEqual(projecao(blocosColados),[
 ['', '', {hb:'9,3',leuco:'15.630'}],
 ['2026-02-18','13:05',{creat:'1,62',magnesio:'1,72',potassio:'3,9',ureia:'43'}],
 ['', '', {pcr:'28,7'}],
])
assert.ok(blocosColados.every(b=>!b.pendencias?.length))
const fonteIncompleta='HEMOGRAMA\nHemoglobina: 9,3 g/dL\nTítulo não associado\nResultado: 7,0 mg/dL'
const [blocoIncompleto]=separarLabGasoP6(fonteIncompleta,2026)
assert.deepEqual(blocoIncompleto.values,{hb:'9,3'})
assert.deepEqual(blocoIncompleto.pendencias,['resultado sem exame identificado'])

const anterior={id:'ja-salvo',date:'2026-03-14',text:'CR 2,5',values:{creat:'2,5'}}
const salvo=salvarLabGasoP6({labHistory:[anterior]},blocos)
assert.equal(salvo.labHistory.length,3)
assert.deepEqual(salvo.labHistory.find(b=>b.id===anterior.id),anterior)
console.log('OK: PDF multipágina, quebra de linha e página, valores conferidos campo a campo, registros anteriores preservados e formato abreviado.')
