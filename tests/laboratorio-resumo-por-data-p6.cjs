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
assert.equal(r[0].values.potassio,undefined)
assert.deepEqual(r[0].porHorario,[{hora:'18:00',exames:['K 4,7']},{hora:'07:00',exames:['K 4,0']}])
assert.equal(r[0].partesColeta.length,3)
assert.equal(r[1].values.hb,'9,5')
assert.equal(JSON.stringify(coletas),copia)
assert.equal(laboratorioResumoPorDataP6([coletas[1],coletas[1]])[0].values.potassio,'4,0')
const painel=(horaColeta,values)=>({date:'2026-12-30',horaColeta,values,text:''})
const semHora={...painel('',{ureia:'150',creat:'1,2',vcm:'76'}),horaLiberacao:'22:15'}
const comHora=painel('20:33',{ureia:'180',creat:'1,8',vcm:'83',hb:'10'})
const agrupada={...comHora,partesColeta:[semHora,comHora]}
const [dia]=laboratorioResumoPorDataP6([agrupada,painel('',{ureia:'180,0'})])
assert.deepEqual(dia.values,{hb:'10'})
assert.deepEqual(dia.porHorario,[
 {hora:'20:33',exames:['UR 180','CR 1,8']},
 {hora:'Sem horário',exames:['UR 150','CR 1,2']}
])
assert.deepEqual(laboratorioResumoPorDataP6([agrupada],true)[0].porHorario[0].exames,['UR 180','CR 1,8','VCM 83'])
const extra=(hora,valor)=>painel(hora,{outrosExames:[{nome:'EXAME A',valor}]})
assert.deepEqual(laboratorioResumoPorDataP6([extra('','1'),extra('00:00','2'),extra('00:00','2,0')])[0].porHorario,
 [{hora:'00:00',exames:['EXAME A 2']},{hora:'Sem horário',exames:['EXAME A 1']}])
assert.deepEqual(laboratorioResumoPorDataP6([painel('',{ureia:'41'}),painel('',{ureia:'55'})])[0].porHorario,
 [{hora:'Sem horário',exames:['UR 41','UR 55']}])
assert.deepEqual(laboratorioResumoPorDataP6([comHora,painel('',{ureia:'180,0'})])[0].porHorario,[])
const {renderToStaticMarkup}=require('react-dom/server')
const {createElement}=require('react')
const {HorariosResumoLabP6}=load('components/uti/horarios-resumo-lab-p6')
const render=linhas=>renderToStaticMarkup(createElement(HorariosResumoLabP6,{linhas}))
assert.equal(render([]),'')
const html=render(dia.porHorario)
assert.match(html,/>20:33<\/dt><dd[^>]*><span[^>]*>UR 180<\/span>/)
assert.match(html,/>Sem horário<\/dt><dd[^>]*><span[^>]*>UR 150<\/span>/)
assert.doesNotMatch(html,/22:15|VCM|180 \(/)
console.log('OK laboratório por data inclui troponina separada, mantém valores repetidos com horários e preserva o histórico.')

