const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {separarLabGasoP6,textoResumoLabGasoP6,salvarLabGasoP6,labGasoSalvoP6}=load('lib/laboratorio-gasometria-p6')
const {excluirGasometriaP6,textoSemGasometriasExcluidasP6}=load('lib/gasometria')
const {previaGasometria}=load('lib/previas-clinicas')
const {createLeito}=load('lib/uti')
const {usaBundleUti}=load('lib/bundle-uti')

const coleta='Data e hora de coleta...... 06/12/2026 21:30\nMaterial biológico............ Soro\n'
const rodape='Liberado eletronicamente dia:\n07/12/2026 às 03:33 por: PROFISSIONAL FICTÍCIO\nCNES:\n0000000\nPaciente.............. TESTE\nPedido.............. 12345\n'
const laudo=[
 'Bilirrubinas Totais e Frações\n'+coleta+'DIRETA........\nINDIRETA........\nTOTAL........\nValores de referência\nDireta: Inferior a 0,4\n0,25 mg/dL\n0,36 mg/dL\n0,61 mg/dL',
 'Colesterol Total\n'+coleta+'Resultado........\nValor de referência\nAlto: Superior a 240\nRégua Referencial\n165,8 mg/dL',
 'Coagulograma\n'+coleta+'Tempo de Protombina........\nI.N.R........\nTempo de Tromboplastina Parcial........\nRelação Paciente/Normal........\n12,2 Segundos\n1,03\n24,50 Segundos\n0,90',
 'Gasometria Venosa\n'+coleta+'PH........ 7,34 7,31 a 7,41\nPCO2........ 42,1\nHCO3........ 23,0\nBEb........ -2,0\n%SO2........ 70%\nResultados anteriores\nPH........ 7,25',
 'Urina Rotina\n'+coleta.replace('06/12/2026 21:30','07/12/2026 17:20')+'pH........ 5,5 5,0 a 8,0\nLeucócitos........ Negativo Negativo\nPiócitos........ 0-2 <5 por campo',
].map(p=>p+'\n'+rodape).join('')
const blocos=separarLabGasoP6(laudo,2026)
assert.deepEqual(blocos.map(b=>[b.date,b.horaColeta]),[['2026-12-06','21:30'],['2026-12-07','17:20']])
assert.deepEqual(blocos[0].values,{bilirrubinaDireta:'0,25',bilirrubinaIndireta:'0,36',bilirrubinaTotal:'0,61',outrosExames:[{nome:'CT',valor:'165,8'}],tp:'12,2',inr:'1,03',ttpa:'24,50',ttpaRatio:'0,90'})
assert.equal(blocos[0].gasometrias[0].valores.be,'-2,0')
assert.match(blocos[1].values.eas,/LEUCO NEG \/ PIÓCITOS 0–2/)
const simples='Creatinina\n'+coleta+'Resultado: 1,82 mg/dL\nValor de referência: 0,60 a 1,30 mg/dL'
const [coletaSimples]=separarLabGasoP6(simples,2026)
assert.deepEqual(coletaSimples.values,{creat:'1,82'})
assert.match(textoResumoLabGasoP6(coletaSimples,true),/CR 1,82/)
const misto=[
 'Creatinina\n'+coleta+'Resultado........ 1,82 mg/dL',
 'Ureia\nData da coleta: 06/12/2026 às 21:30\nMaterial biológico: Soro\nResultado: 52 mg/dL',
 'Hemograma\n'+coleta+'Hemoglobina: 8,5 g/dL\nHematócrito  25,0%\nLeucócitos........ 19.100 /mm³',
 'Glicose\n'+coleta+'Resultado: Aguardando\nValor de referência\n99 mg/dL',
 'Magnésio\nData de coleta: 7/12/2026\nMaterial biológico: Soro\nMagnésio: 2,0 mg/dL',
].join('\n')
const [dia6,dia7]=separarLabGasoP6(misto,2026)
assert.equal(dia6.horaColeta,'21:30')
assert.deepEqual(dia6.values,{creat:'1,82',ureia:'52',hb:'8,5',ht:'25,0%',leuco:'19.100'})
assert.match(textoResumoLabGasoP6(dia6,true),/HB 8,5.*CR 1,82.*UR 52/)
assert.equal(dia7.date,'2026-12-07')
assert.deepEqual(dia7.values,{magnesio:'2,0'})
const examePortal=(nome,resultado)=>[
 nome,'Material: Soro             Coleta...: 08/12/2026 - 19:22',
 'Método...: Colorimétrico     Liberação: 09/12/2026 - 02:05',resultado,
 'Valores de referência:  1,7 a 2,5',
 'Resultados anteriores: 06/12/2026 - 2,25 | 05/12/2026 - 2,25',
 '04/12/2026 - 2,18','Assinatura digital avançada: ABCDX',
 'Liberado eletronicamente por EXEMPLO - CRBM 9999',
].join('\n')
const portal=[
 ['HEMOGRAMA','Hemoglobina...... 8,5 g/dL\nLeucócitos...... 19.100 /mm³'],
 ['MAGNÉSIO','Resultado:\n1,99 mg/dL'],['POTÁSSIO','Resultado: 4,60 mEq/L'],
 ['PROTEÍNA C REATIVA','Resultado: 103,46 mg/L'],['UREIA','Resultado: 117 mg/dL'],
 ['CREATININA','Resultado: 1,82 mg/dL'],['SÓDIO','Resultado: 135 mEq/L'],
].map(([nome,resultado])=>examePortal(nome,resultado)).join('\n')
const coletasPortal=separarLabGasoP6(portal,2026)
assert.equal(coletasPortal.length,1)
assert.equal(coletasPortal[0].date,'2026-12-08')
assert.equal(coletasPortal[0].horaColeta,'19:22')
assert.deepEqual(coletasPortal[0].values,{hb:'8,5',leuco:'19.100',magnesio:'1,99',potassio:'4,60',pcr:'103,46',ureia:'117',creat:'1,82',sodio:'135'})
const resumoPortal=textoResumoLabGasoP6(coletasPortal[0],true)
assert.doesNotMatch(resumoPortal,/09\/12|06\/12|05\/12|04\/12|ASSINATURA|2,25/)
const portalSemCabecalho=[
 'Hemácias: 3,42 milhões/mm³ 4,00 milhões/mm³ a 5,40 milhões/mm³',
 'Hemoglobina: 9,7 g/dL 11,6 g/dL a 15,6 g/dL',
 'Hematócrito: 29,4 % 36 % a 48 %',
 'LEUCOGRAMA Valores de referência:',
 'Leucócitos: 14.600 /mm³ 3.600 /mm³ a 11.000 /mm³',
 'Segmentados: 70,0 % 10.220 /mm³ 45,0 % a 70,0 % 1.500 /mm³ a 7.000 /mm³',
 '.Linfócitos: 21,0 % 3.066 /mm³ 20,0 % a 50,0 % 1.000 /mm³ a 4.500 /mm³',
 'Linfócitos atípicos: 0,0 % 0 /mm³ 0,0 % a 0,0 %',
 'PLAQUETOGRAMA Valores de referência:',
 'Plaquetas: 287.000 /mm³ 150.000 /mm³ a 450.000 /mm³',
 'Liberado eletronicamente por EXEMPLO',
 'Paciente....: TESTE',
 'Idade/Sexo: 10/01/1980 Cadastro: 08/12/2026 - 19:22',
 'Emissão.: 09/12/2026 - 08:34 Nº pág.: 1/4',
 examePortal('CREATININA',[
  'Resultado: 1,82 mg/dL',
  'Resultados anteriores: 06/12/2026 - 3,50 | 05/12/2026 - 4,80',
  'TAXA DE FILTRAÇÃO',
  'GLOMERULAR',
  '44,5 ml/min/1,73m2',
  'Valores de referência: superior a 90 mL/min/1,73m2',
  'Resultados anteriores: 06/12/2026 - 12,2',
 ].join('\n')),
 examePortal('MAGNÉSIO','Resultado: 1,79 mg/dL'),
 examePortal('POTÁSSIO','Resultado: 4,25 mEq/L'),
 examePortal('PROTEÍNA C REATIVA','Resultado: 42,10 mg/L'),
 examePortal('UREIA','Resultado: 65 mg/dL'),
 examePortal('SÓDIO','Resultado: 138 mEq/L'),
].join('\n')
const mistoPortal=separarLabGasoP6(portalSemCabecalho,2026)
assert.deepEqual(mistoPortal.map(b=>[b.date,b.horaColeta]),[['',''],['2026-12-08','19:22']])
assert.deepEqual(mistoPortal[0].values,{
 hemacias:'3,42',hb:'9,7',ht:'29,4%',leuco:'14.600',neutrofilos:'70,0% (10.220)',
 linfocitos:'21,0% (3.066)',linfocitosAtipicos:'0,0% (0)',plaquetas:'287.000',
})
assert.deepEqual(mistoPortal[1].values,{
 creat:'1,82',tfg:'44,5',magnesio:'1,79',potassio:'4,25',pcr:'42,10',ureia:'65',sodio:'138',
})
const resumoMisto=mistoPortal.map(b=>textoResumoLabGasoP6(b,true)).join('\n')
assert.doesNotMatch(resumoMisto,/09\/12|06\/12|05\/12|04\/12|10\/01|3,50|12,2|90\b/)
assert.deepEqual(separarLabGasoP6(resumoMisto,2026).map(b=>b.values),mistoPortal.map(b=>b.values))
const semPortal=separarLabGasoP6('08/12/2026: HB 8,5\nLiberação: 09/12/2026 - 02:05\nResultados anteriores:\n06/12/2026 - HB 9,1\n05/12/2026 - HB 9,4',2026)
assert.deepEqual(semPortal.map(b=>[b.date,b.values.hb]),[['2026-12-08','8,5']])
const compacto='06/12/2026 (00:00): HEMOGRAMA: HM 3,2 / HB 8,5 / HT 25,0% / LEUCO 19.100 / SEG 90% (17.190) / PLAQ 231.000 / BIOQUÍMICA: CR 2,10 / CA IÔNICO 1,12 / LACTATO ARTERIAL 3,1 / A/G 1,45 / COAGULOGRAMA: TP 12,2 S / INR 1,03 / TTPA 24,50 S / RELAÇÃO 0,90 / GASOMETRIA ARTERIAL: PH 7,42 / PCO2 35,0 / PO2 89,9 / TCO2 24,3 / HCO3 23,2 / BE -0,2 / SO2 97,2%'
const linha=separarLabGasoP6(compacto,2026)[0]
assert.equal(linha.values.neutrofilos,'90% (17.190)')
assert.equal(linha.values.ht,'25,0%')
assert.equal(linha.values.creat,'2,10')
assert.equal(linha.values.calcioIonico,'1,12')
assert.equal(linha.values.lactato,'3,1')
assert.equal(linha.values.ttpaRatio,'0,90')
assert.equal(linha.gasometrias[0].data,'2026-12-06')
assert.equal(textoResumoLabGasoP6(linha,true),compacto)
assert.equal(salvarLabGasoP6(createLeito(),[linha]).labHistory[0].values.hb,'8,5')

const salvo=salvarLabGasoP6(createLeito(),[blocos[0],linha])
assert.equal(salvo.gasometriasP6.length,2)
assert.ok(labGasoSalvoP6(salvo,linha))
const [primeira,ultima]=salvo.gasometriasP6
const semAtual=excluirGasometriaP6(salvo,ultima.id)
assert.equal(semAtual.gaso.ph,'7,34')
assert.deepEqual(semAtual.gasometriasP6,[primeira])
assert.equal(semAtual.labHistory,salvo.labHistory)
assert.doesNotMatch(previaGasometria(semAtual),/7,42/)
const textoEvolucao=textoSemGasometriasExcluidasP6(linha.text,linha.date,semAtual)
assert.match(textoEvolucao,/CR 2,10/)
assert.doesNotMatch(textoEvolucao,/GASOMETRIA ARTERIAL/)
const semGas=excluirGasometriaP6(semAtual,primeira.id)
assert.equal(semGas.gasometriasP6.length,0)
assert.equal(previaGasometria(semGas),'')
const legado={...createLeito(),gaso:{ph:'7,29',pco2:'',po2:'',hco3:'',be:''}}
assert.equal(excluirGasometriaP6(legado).gaso.ph,'')
assert.equal(usaBundleUti('Sala Vermelha'),usaBundleUti('UTI'))
assert.equal(usaBundleUti('Sala Amarela'),false)
console.log('OK: colunas, texto por coleta, reimportação, exclusão de gasometria e Bundle da Sala Vermelha.')
