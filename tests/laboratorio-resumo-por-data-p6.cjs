const assert=require('node:assert/strict')
const {test}=require('node:test')
const load=require('./helpers/carregar-ts.cjs')()
const {laboratorioResumoPorDataP6:resumo}=load('lib/laboratorio-resumo-por-data-p6')
const {labTrend}=load('lib/lab-history')
const {coletasUltimoDiaP6,salvarLabGasoP6}=load('lib/laboratorio-gasometria-p6')
const painel=(horaColeta,values,date='2026-12-29')=>({date,horaColeta,values,text:''})

test('uma linha por data, só a última UR, sem perder exames únicos de outras coletas',()=>{
 const coletas=[
  painel('16:00',{outrosExames:[{nome:'TROPONINA',valor:'0,08 ng/mL'}]}),
  painel('07:00',{hb:'10,0',ht:'29%',ureia:'150',creat:'1,2',tgo:'41'}),
  painel('23:38',{ureia:'180'}),
  painel('07:00',{hb:'9,5',creat:'1,3',ureia:'210',sodio:'140'},'2026-12-28')
 ]
 const copia=JSON.stringify(coletas)
 const dias=resumo(coletas)
 assert.deepEqual(dias.map(d=>d.date),['2026-12-29','2026-12-28'])
 const [dia]=resumo(coletasUltimoDiaP6(coletas))
 assert.deepEqual(dia.values,{hb:'10,0',ht:'29%',ureia:'180',creat:'1,2',tgo:'41',outrosExames:[{nome:'TROPONINA',valor:'0,08 ng/mL'}]})
 assert.equal(dia.horaColeta,'')
 assert.equal(dia.anteriores.ureia,'150')
 assert.equal(labTrend(dia.values.ureia,dia.anteriores.ureia),'up')
 assert.equal(dia.partesColeta.length,3)
 assert.equal(JSON.stringify(coletas),copia)
})

test('hora da coleta prevalece sobre registro sem hora e hora de liberação, inclusive em painéis agrupados',()=>{
 const semHora={...painel('',{ureia:'150',tgo:'37',vcm:'76'}),horaLiberacao:'23:45'}
 const comHora=painel('20:33',{ureia:'180',vcm:'83',hb:'10'})
 for(const partesColeta of [[semHora,comHora],[comHora,semHora]]){
  const agrupada={...comHora,partesColeta}
  const [dia]=resumo([agrupada,painel('',{ureia:'180,0'})])
  assert.deepEqual(dia.values,{hb:'10',ureia:'180',tgo:'37'})
  assert.equal(dia.anteriores.ureia,'150')
  assert.equal(resumo([agrupada],true)[0].values.vcm,'83')
 }
})

test('a seta compara a última coleta com a imediatamente anterior, sem contar cópia da mesma coleta',()=>{
 const [dia]=resumo([painel('18:00',{potassio:'4,0',hb:'10'}),painel('10:00',{potassio:'4,7',hb:'10'}),painel('06:00',{potassio:'3,5'}),painel('18:00',{potassio:'4,00'})])
 assert.equal(dia.values.potassio,'4,0')
 assert.equal(dia.anteriores.potassio,'4,7')
 assert.equal(labTrend(dia.values.potassio,dia.anteriores.potassio),'down')
 assert.equal(labTrend(dia.values.hb,dia.anteriores.hb),'same')
})

test('extras, meia-noite e campos em branco respeitam o último valor disponível',()=>{
 const [dia]=resumo([
  painel('',{ureia:'44',outrosExames:[{nome:'Exame A',valor:'1'},{nome:'B',valor:'0'}]}),
  painel('00:00',{ureia:' ',outrosExames:[{nome:'EXAME A',valor:'2'}]})
 ])
 assert.deepEqual(dia.values,{ureia:'44',outrosExames:[{nome:'EXAME A',valor:'2'},{nome:'B',valor:'0'}]})
 const [unica]=resumo([painel('23:38',{hb:'9'}),painel('23:38',{ht:'28%'})])
 assert.equal(unica.horaColeta,'23:38')
 assert.deepEqual(unica.values,{hb:'9',ht:'28%'})
})

test('sem horários, segue a ordem de gravação do histórico sem excluir coletas',()=>{
 const s=salvarLabGasoP6({labHistory:[]},[{...painel('',{ureia:'41'}),id:'a'},{...painel('',{ureia:'55'}),id:'b'}])
 const [dia]=resumo(coletasUltimoDiaP6(s.labHistory))
 assert.equal(dia.values.ureia,'55')
 assert.equal(dia.anteriores.ureia,'41')
 assert.equal(s.labHistory.length,2)
})
