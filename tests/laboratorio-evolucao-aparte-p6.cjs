const {test}=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {evolutionText}=load('components/uti/evolucao-plantao')
const {laboratorioEvolucaoAParteP6}=load('lib/laboratorio-evolucao-aparte-p6')
const {resultadosEmLinhaLabP6}=load('lib/laboratorio-gasometria-p6')
const data='2026-12-23'
const base=()=>({...createLeito(),idade:'54',sexo:'Feminino'})
const coleta=(values,horaColeta='',text='')=>({date:data,horaColeta,text,values})
const laboratorio=(patch,setor='UTI')=>laboratorioEvolucaoAParteP6({...base(),...patch},data,setor)
const trecho=values=>laboratorio({labHistory:[coleta(values)]})

test('a prévia interpreta os campos revisados, sem substituir a linha do Laboratório ou o texto normal',()=>{
 const c=coleta({hb:'8,2',ht:'25%',potassio:'3.1',sodio:'140'},'06:10','HEMOGRAMA: HB 10,0 / HT 25% / BIOQUÍMICA: K 6,2 / NA 140')
 const s={...base(),labHistory:[c],outrosLaboratorios:'HB 6,5 K 7,2',evolucaoRascunhoP6:'TEXTO MANUAL'}
 const antes=structuredClone(s)
 const original=evolutionText(s,data,'UTI')
 const avulsa=evolutionText(s,data,'UTI','achados')
 assert.match(avulsa,/AO LABORATÓRIO, ANEMIA \(Hb 8,2 g\/dL\) E HIPOCALEMIA \(K 3,1 mEq\/L\) NA COLETA DE 23\/12\/2026 ÀS 06:10\.$/)
 assert.doesNotMatch(avulsa,/HB 10|HEMOGRAMA|BIOQUÍMICA|HIPERCALEMIA|K 6,2|NA 140|7,2|TEXTO MANUAL/)
 assert.equal(avulsa.split('AO LABORATÓRIO')[0],original.split('AO LABORATÓRIO')[0])
 assert.ok(original.includes(resultadosEmLinhaLabP6(c,s).toUpperCase()))
 assert.deepEqual(s,antes)
})

test('hemograma e bioquímica da última data, controles distintos inclusive se normalizam',()=>{
 const labHistory=[
   coleta({potassio:'4,0'},'17:20'),{...coleta({potassio:'6,8',sodio:'120'}),date:'2026-12-22'},
   coleta({hb:'8.0',leuco:'13.500',plaquetas:'92000'},'06:30'),
   coleta({potassio:'2,9',creat:'2,3'},'06:30'),
   coleta({potassio:'6,1'},'11:20')
 ]
 const texto=laboratorio({labHistory})
 assert.match(texto,/23\/12\/2026, ÀS 06:30, ANEMIA \(Hb 8,0 g\/dL\).*LEUCOCITOSE \(Leucócitos 13.500\/mm³\).*TROMBOCITOPENIA \(Plaquetas 92.000\/mm³\).*HIPOCALEMIA \(K 2,9 mEq\/L\).*CREATININA ELEVADA \(Cr 2,3 mg\/dL\)/)
 assert.match(texto,/ÀS 11:20, HIPERCALEMIA \(K 6,1 mEq\/L\)\. ÀS 17:20, K 4,0 mEq\/L$/)
 assert.equal(texto.match(/06:30/g).length,1)
 assert.doesNotMatch(texto,/6,8|120|22\/12/)
})

test('texto e campos antigos, sem inventar resultados nem usar intervalos de referência',()=>{
 assert.equal(laboratorio({}),'')
 assert.equal(laboratorio({hb:'8.3',potassio:'3,2'}),'AO LABORATÓRIO, ANEMIA (Hb 8,3 g/dL) E HIPOCALEMIA (K 3,2 mEq/L)')
 assert.equal(laboratorio({outrosLaboratorios:'LAB 21/12/2026: HB 7,0 | K 6,5\nLAB 23/12/2026: NA 128 | K 4,1'}),'AO LABORATÓRIO, HIPONATREMIA (Na 128 mEq/L) NA COLETA DE 23/12/2026')
 assert.match(laboratorio({labHistory:[coleta({},'','HEMOGRAMA: HB 7,5 / BIOQUÍMICA: K 5,8')]}),/ANEMIA \(Hb 7,5 g\/dL\).*HIPERCALEMIA \(K 5,8 mEq\/L\)/)
 assert.doesNotMatch(laboratorio({outrosLaboratorios:'Potássio: aguardando\nValor de referência: 3,5 a 5,1 mEq/L'}),/CALEMIA|3,5|5,1/)
 assert.doesNotMatch(laboratorio({outrosLaboratorios:'HB 7,2 K 2,7 K 4,0'}),/CALEMIA/)
})

test('respeita unidades explícitas, limites de medida e escalas não identificadas',()=>{
 const t=laboratorio({outrosLaboratorios:'Hemoglobina 82 g/L | K 6.1 mmol/L | PLAQ 134 mil/mm³ | PCR 83 mg/L'})
 assert.match(t,/ANEMIA \(Hb 82 g\/L\).*Plaquetas 134 mil\/mm³.*HIPERCALEMIA \(K 6,1 mmol\/L\).*PCR 83 mg\/L/)
 const sem=trecho({creat:'120 µmol/L',potassio:'<3,5',calcioIonico:'1,1',tp:'75%',pcr:'108',plaquetas:'141'})
 assert.match(sem,/Cr 120 µmol\/L/)
 assert.match(sem,/K <3,5 mEq\/L/)
 assert.match(sem,/PCR 108 \(unidade não informada\)/)
 assert.doesNotMatch(sem,/CREATININA ELEVADA|CALEMIA|CALCEMIA|TP PROLONGADO|TROMBOCITOPENIA|SEM ALTERAÇÕES/)
})

test('sem diagnóstico fora das faixas aplicáveis, sem alterar unidade ou confundir sexo',()=>{
 for(const k of ['3,5','5,1'])assert.doesNotMatch(trecho({potassio:k}),/CALEMIA/)
 assert.doesNotMatch(trecho({hb:'12,1'}),/ANEMIA/)
 assert.match(laboratorio({sexo:'Masculino',hb:'12,1'}),/ANEMIA/)
 for(const [idade,setor] of [['7','UTI'],['24','Pediatria']]){
  const t=laboratorio({idade,hb:'10,5',potassio:'3,3'},setor)
  assert.match(t,/Hb 10,5 g\/dL E K 3,3 mEq\/L/)
  assert.doesNotMatch(t,/ANEMIA|CALEMIA/)
 }
 assert.match(trecho({sodio:'153',magnesio:'1,3',ureia:'101',glicose:'190'}),/HIPERNATREMIA.*HIPOMAGNESEMIA.*UREIA ELEVADA.*HIPERGLICEMIA/)
})

test('compara a contagem na escala correta e não preenche lacunas com coletas antigas',()=>{
 assert.match(trecho({leuco:'14.200 ×10³/µL'}),/LEUCOCITOSE \(Leucócitos 14,200 mil\/µL\)/)
 assert.match(trecho({leuco:'14,2 ×10³/µL',plaquetas:'95 mil/mm³'}),/LEUCOCITOSE.*14,2 mil\/µL.*TROMBOCITOPENIA.*95 mil\/mm³/)
 const t=laboratorio({hb:'8',potassio:'7',labHistory:[
  {...coleta({potassio:'6,1'}),date:'2026-12-22'},
  coleta({potassio:'3,0'}),coleta({potassio:'4,3'})
 ]})
 assert.match(t,/REGISTRO 1 SEM HORÁRIO, HIPOCALEMIA.*REGISTRO 2 SEM HORÁRIO, K 4,3 mEq\/L/)
 assert.doesNotMatch(t,/ANEMIA|HIPERCALEMIA|6,1|22\/12/)
})
