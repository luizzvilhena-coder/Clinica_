const {test}=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {evolutionText,narrativaAutomaticaP6}=load('components/uti/evolucao-plantao')
const {laboratorioEvolucaoAParteP6}=load('lib/laboratorio-evolucao-aparte-p6')
const {resultadosEmLinhaLabP6}=load('lib/laboratorio-gasometria-p6')
const data='2026-12-23'
const base=()=>({...createLeito(),idade:'54',sexo:'Feminino'})
const coleta=(values,horaColeta='',text='')=>({date:data,horaColeta,text,values})
const laboratorio=(patch,setor='UTI')=>laboratorioEvolucaoAParteP6({...base(),...patch},data,setor)
const trecho=values=>laboratorio({labHistory:[coleta(values)]})

test('as duas narrativas usam os campos revisados e preservam laudos, rascunho e histórico',()=>{
 const c=coleta({hb:'8,2',ht:'25%',potassio:'3.1',sodio:'140'},'06:10','HEMOGRAMA: HB 10,0 / HT 25% / BIOQUÍMICA: K 6,2 / NA 140')
 const s={...base(),labHistory:[c],outrosLaboratorios:'HB 6,5 K 7,2',evolucaoRascunhoP6:'TEXTO MANUAL'}
 const antes=structuredClone(s)
 const completo=evolutionText(s,data,'UTI','padrao')
 const avulsa=narrativaAutomaticaP6(s,data,'UTI')
 assert.equal(evolutionText(s,data,'UTI'),avulsa)
 assert.match(avulsa,/AO LABORATÓRIO, ANEMIA \(HB 8,2 g\/dL\) E HIPOCALEMIA \(K 3,1 mEq\/L\)\.$/)
 assert.doesNotMatch(avulsa,/HB 10|HEMOGRAMA|BIOQUÍMICA|HIPERCALEMIA|K 6,2|NA 140|7,2|TEXTO MANUAL|06:10/)
 assert.equal(avulsa.split('AO LABORATÓRIO')[0],completo.split('AO LABORATÓRIO')[0])
 assert.ok(completo.includes(resultadosEmLinhaLabP6(c,s).toUpperCase()))
 assert.deepEqual(s,antes)
})

test('seleciona o último valor de cada exame antes de filtrar alterações',()=>{
 const labHistory=[
  coleta({potassio:'4,0',creat:'2,3'},'17:20'),{...coleta({potassio:'6,8',sodio:'120'}),date:'2026-12-22'},
  coleta({hb:'8.0',leuco:'13.500',plaquetas:'92000'},'06:30'),
  coleta({potassio:'2,9',creat:'4,6',tgo:'69'},'06:30'),
  coleta({potassio:'6,1'},'11:20')
 ]
 const esperado='AO LABORATÓRIO, ANEMIA (HB 8,0 g/dL), LEUCOCITOSE (13.500/mm³), TROMBOCITOPENIA (PLAQUETAS 92.000/mm³), CREATININA ELEVADA (2,3 mg/dL) E TGO ELEVADA (69 U/L)'
 assert.equal(laboratorio({labHistory}),esperado)
 assert.equal(laboratorio({labHistory:[...labHistory].reverse()}),esperado)
})

test('coagulograma sem repetir siglas e contagem de plaquetas conforme a faixa do P6',()=>{
 const atual=coleta({hb:'10.1',leuco:'14.499',plaquetas:'162.000',creat:'2,3',ttpa:'45',tp:'17,5',tpAtividade:'55%',inr:'1,1'},'20:33')
 const outra=coleta({hb:'9,2',leuco:'15.000',ttpa:'50',plaquetas:'110000',tp:'18'},'05:00')
 const texto=laboratorio({labHistory:[outra,atual]})
 assert.equal(texto,'AO LABORATÓRIO, ANEMIA (HB 10,1 g/dL), LEUCOCITOSE (14.499/mm³), CREATININA ELEVADA (2,3 mg/dL), TP PROLONGADO (17,5 s) E TTPA PROLONGADO (45 s)')
 assert.equal(trecho({tp:'17,5 s',ttpa:'45 segundos'}),'AO LABORATÓRIO, TP PROLONGADO (17,5 s) E TTPA PROLONGADO (45 s)')
 assert.equal(laboratorio({outrosLaboratorios:'TP 75%'}),'')
})

test('sem alterações válidas, omite o trecho inteiro incluindo o título',()=>{
 const s={...base(),labHistory:[coleta({hb:'8,1',potassio:'6,1',leuco:'18.000'},'07:00'),coleta({hb:'13,0',potassio:'4,2',leuco:'7.200',pcr:'120'},'16:00')]}
 assert.equal(laboratorio(s),'')
 assert.doesNotMatch(narrativaAutomaticaP6(s,data,'UTI'),/AO LABORATÓRIO|ANEMIA|LEUCOCITOSE|HIPERCALEMIA|SEM ALTERAÇÕES/)
 assert.equal(laboratorio({labHistory:[coleta({creat:'3,4'},'09:00'),coleta({creat:'120 µmol/L'},'10:00')]}),'')
})

test('texto e campos antigos, sem inventar resultados nem usar referências',()=>{
 assert.equal(laboratorio({}),'')
 assert.equal(laboratorio({hb:'8.3',potassio:'3,2'}),'AO LABORATÓRIO, ANEMIA (HB 8,3 g/dL) E HIPOCALEMIA (K 3,2 mEq/L)')
 assert.equal(laboratorio({outrosLaboratorios:'LAB 21/12/2026: HB 7,0 | K 6,5\nLAB 23/12/2026: NA 128 | K 4,1'}),'AO LABORATÓRIO, HIPONATREMIA (NA 128 mEq/L)')
 assert.equal(laboratorio({outrosLaboratorios:'23/12/2026 (07:30): HB 8,5 / K 6,0\n23/12/2026 (17:00): K 4,0'}),'AO LABORATÓRIO, ANEMIA (HB 8,5 g/dL)')
 assert.match(laboratorio({labHistory:[coleta({},'','HEMOGRAMA: HB 7,5 / BIOQUÍMICA: K 5,8')]}),/ANEMIA \(HB 7,5 g\/dL\).*HIPERCALEMIA \(K 5,8 mEq\/L\)/)
 assert.doesNotMatch(laboratorio({outrosLaboratorios:'Potássio: aguardando\nValor de referência: 3,5 a 5,1 mEq/L'}),/CALEMIA|3,5|5,1/)
 assert.doesNotMatch(laboratorio({outrosLaboratorios:'HB 7,2 K 2,7 K 4,0'}),/CALEMIA/)
})

test('respeita unidades explícitas, limites de medida e escalas não identificadas',()=>{
 const t=laboratorio({outrosLaboratorios:'Hemoglobina 82 g/L | K 6.1 mmol/L | PLAQ 134 mil/mm³ | PCR 83 mg/L'})
 assert.equal(t,'AO LABORATÓRIO, ANEMIA (HB 82 g/L), TROMBOCITOPENIA (PLAQUETAS 134 mil/mm³) E HIPERCALEMIA (K 6,1 mmol/L)')
 assert.equal(trecho({creat:'120 µmol/L',potassio:'<3,5',calcioIonico:'1,1',tp:'75%',pcr:'108',plaquetas:'141'}),'')
})

test('sem diagnóstico fora das faixas aplicáveis, sem alterar unidade ou confundir sexo',()=>{
 for(const k of ['3,5','5,1'])assert.equal(trecho({potassio:k}),'')
 assert.equal(trecho({hb:'12,1'}),'')
 assert.match(laboratorio({sexo:'Masculino',hb:'12,1'}),/ANEMIA/)
 for(const [idade,setor] of [['7','UTI'],['24','Pediatria']])assert.equal(laboratorio({idade,hb:'10,5',potassio:'3,3'},setor),'')
 assert.match(trecho({sodio:'153',magnesio:'1,3',ureia:'101',glicose:'190'}),/HIPERNATREMIA.*HIPOMAGNESEMIA.*UREIA ELEVADA.*HIPERGLICEMIA/)
})

test('compara a contagem na escala correta e respeita a ordem do histórico sem horas',()=>{
 assert.equal(trecho({leuco:'14.200 ×10³/µL'}),'AO LABORATÓRIO, LEUCOCITOSE (14,200 mil/µL)')
 assert.match(trecho({leuco:'14,2 ×10³/µL',plaquetas:'95 mil/mm³'}),/LEUCOCITOSE.*14,2 mil\/µL.*TROMBOCITOPENIA.*95 mil\/mm³/)
 const t=laboratorio({hb:'8',potassio:'7',labHistory:[
  {...coleta({potassio:'6,1'}),date:'2026-12-22'},
  coleta({potassio:'3,0'}),coleta({potassio:'4,3'})
 ]})
 assert.equal(t,'AO LABORATÓRIO, HIPOCALEMIA (K 3,0 mEq/L)')
})

test('painéis agrupados usam a unidade de cada origem, horário conhecido tem prioridade',()=>{
 const a=coleta({ureia:'150',potassio:'5,5',hb:'8,2'},'','K 5,5 mEq/L')
 const b=coleta({ureia:'180',potassio:'5,5'},'20:33','K 5,5 mmol/L')
 const grupo={...b,partesColeta:[a,b]}
 assert.equal(laboratorio({labHistory:[grupo]}),'AO LABORATÓRIO, ANEMIA (HB 8,2 g/dL), HIPERCALEMIA (K 5,5 mmol/L) E UREIA ELEVADA (180 mg/dL)')
})
