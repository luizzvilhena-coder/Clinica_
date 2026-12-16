const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {acrescimosDoDiaP6,adicionarAcrescimosNaPrescricaoP6}=load('lib/prescricao-acrescimos-p6')
const {datasHistoricoPrescricaoP6,historicoPrescricaoDaDataP6,ultimaDataAcrescimosP6}=load('lib/historico-prescricao-p6')
const dia='2026-12-03',amanha='2026-12-04'
const primeiro={data:dia,itens:['MEDICAÇÃO A',''],detalhes:{0:{dose:'10 mg',via:'VO',aprazamento:'12/12h'}}}
const segundo={data:dia,itens:['MEDICAÇÃO A','MEDICAÇÃO B',''],detalhes:{0:{aprazamento:'12/12h',via:'VO',dose:'10 mg'},1:{via:'EV',quantidade:'1',unidade:'Ampola',diluicao:'100 mL SF',modoAdministracao:'EM 30 MINUTOS'}},marcadores:{1:{sos:true}}}
const s={...createLeito(),prescricaoDataAtualP6:amanha,prescManual:['MANTER ITEM ATUAL',''],prescManualDetalhes:{0:{via:'SNG/SNE'}},prescricaoHistorico:[{id:'rx1',data:dia,salvoEm:dia+'T11:00:00Z',itens:['MANTER ITEM ATUAL'],antibioticos:[]}],prescricaoAcrescimosHistorico:[
 {id:'a1',data:dia,geradoEm:dia+'T12:00:00Z',itens:['MEDICAÇÃO A 10 MG VO 12/12H'],turno:'Diurno',snapshot:primeiro},
 {id:'a2',data:dia,geradoEm:dia+'T23:00:00Z',itens:['MEDICAÇÃO A 10 MG VO 12/12H','MEDICAÇÃO B EV'],turno:'Noturno',snapshot:segundo},
 {id:'antigo',data:'2026-12-02',geradoEm:'2026-12-02T12:00:00Z',itens:['ANTIGA']},
],prescricaoAcrescimos:[segundo]}
const antes=JSON.stringify(s)
const itens=acrescimosDoDiaP6(s,dia)
const rascunhoPosterior={...s,prescricaoAcrescimosHistorico:[...s.prescricaoAcrescimosHistorico].reverse(),prescricaoAcrescimos:[{data:dia,itens:['RASCUNHO NÃO FINALIZADO']}]}
assert.deepEqual(acrescimosDoDiaP6(rascunhoPosterior,dia),itens,'a última versão finalizada prevalece mesmo após reordenar o histórico')
assert.equal(itens.length,2,'registros cumulativos dos turnos não duplicam a mesma linha')
assert.ok(itens.every(x=>x.texto!=='ANTIGA'))
const comNovos=adicionarAcrescimosNaPrescricaoP6(s,itens)
assert.equal(comNovos.prescManual[0],'MANTER ITEM ATUAL')
assert.deepEqual(comNovos.prescManualDetalhes[0],{via:'SNG/SNE'})
assert.equal(comNovos.prescricaoDataAtualP6,amanha,'o acréscimo do dia anterior não troca a data da prescrição nova')
assert.equal(comNovos.prescManual[2],'MEDICAÇÃO A')
assert.equal(comNovos.prescManual[3],'MEDICAÇÃO B')
assert.equal(comNovos.prescManualDetalhes[2].aprazamento,'12/12h')
assert.equal(comNovos.prescManualDetalhes[3].diluicao,'100 mL SF')
assert.equal(comNovos.prescManualDetalhes[3].modoAdministracao,'EM 30 MINUTOS')
assert.equal(comNovos.prescManualMarcadores[3].sos,true)
assert.deepEqual(datasHistoricoPrescricaoP6(s),[dia,'2026-12-02'])
assert.equal(ultimaDataAcrescimosP6(s),dia)
assert.equal(historicoPrescricaoDaDataP6(s,dia).prescricoes.length,1)
assert.equal(historicoPrescricaoDaDataP6(s,dia).acrescimos.length,2,'cada PDF de acréscimo permanece disponível, mesmo sem mudar o profissional')
assert.equal(acrescimosDoDiaP6({...s,prescricaoAcrescimosHistorico:[]},dia).length,0,'rascunhos não são oferecidos como acréscimos finalizados')
assert.equal(ultimaDataAcrescimosP6({...s,prescricaoAcrescimosHistorico:[]}),'','rascunhos não criam datas no histórico')
assert.equal(historicoPrescricaoDaDataP6(s,amanha).acrescimos.length,0)
assert.equal(acrescimosDoDiaP6(s,'2026-12-02')[0].texto,'ANTIGA','registros anteriores sem snapshot continuam disponíveis')
assert.equal(adicionarAcrescimosNaPrescricaoP6(s,[]),s)
assert.equal(JSON.stringify(s),antes,'ler ou replicar não altera os registros de origem')

const {datasEvolucoesComparativasP6,evolucoesComparativasDaDataP6,dataRegistroComparativoP6}=load('lib/texto-comparativo-p6')
const paciente={...createLeito(),evolucoesEstruturadasP6:[
 {id:'e1',data:'2026-12-02',salvoEm:'2026-12-03T04:00:00Z',textoCompleto:'VERSÃO DO DIA 2',profissional:'MESMO PROFISSIONAL'},
 {id:'e2',data:dia,salvoEm:dia+'T15:00:00Z',textoCompleto:'PRIMEIRA DO DIA 3',profissional:'MESMO PROFISSIONAL'},
 {id:'e3',data:dia,salvoEm:dia+'T23:00:00Z',textoCompleto:'SEGUNDA DO DIA 3',profissional:'MESMO PROFISSIONAL'},
]}
assert.deepEqual(datasEvolucoesComparativasP6(paciente),[dia,'2026-12-02'])
assert.equal(evolucoesComparativasDaDataP6(paciente,dia).length,1)
assert.equal(evolucoesComparativasDaDataP6(paciente,'2026-12-02')[0].texto,'VERSÃO DO DIA 2')
assert.equal(evolucoesComparativasDaDataP6(paciente,'2026-12-01').length,0)
assert.equal(dataRegistroComparativoP6({data:'2026-12-04T01:00:00Z'}),dia,'horários usam a data de Belém')
console.log('OK: histórico diário, acréscimos diurno/noturno, seleção sem substituição, metadados e data de destino preservados; evoluções filtradas por dia sem perder versões.')


assert.equal(evolucoesComparativasDaDataP6(paciente,dia)[0].texto,'SEGUNDA DO DIA 3')
paciente.evolucoesEstruturadasP6.push({id:'e4',data:dia,salvoEm:dia+'T23:30:00Z',textoCompleto:'OUTRO PROFISSIONAL',profissional:'OUTRO MÉDICO',turno:'Noturno'})
assert.equal(evolucoesComparativasDaDataP6(paciente,dia).length,2)
