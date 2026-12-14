const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {lerAdmissaoRapida}=load('lib/admissao-rapida.ts')
const {lerCamposOrdemHospitalar,detalhesOrdemHospitalar,manutencaoHospitalar}=load('lib/prescricao-hospitalar-colada.ts')
const header='| Nome | Posologia | Via | Aprazamento | Qtd | DIA | NOITE |'
const paciente='| Paciente: Prontuário/B.E: Cartão SUS: | PACIENTE SINTÉTICO - Idade: 9 anos. |\n| 123.4 | Entrada: 29/11/2026 00:27:33 |\n| Data nasc: 03/07/2017 Peso:______ | CPF: |'
const a='| (MAV) CLORETO DE SÓDIO 20% SOLUÇÃO INJETÁVEL 10 ML- Diluição: DILUIR 02 AMP EM 500ML SG 5%- OBS.: ADMINISTRAR EM BIC 61ML/H (80% THD) | 2 Ampola(s) -Manter Veia | Endovenosa -EV | 2 | | | |'
const b='| (MAV) CLORETO DE SÓDIO 20% SOLUÇÃO INJETÁVEL 10 ML- Diluição: DILUIR 55ML EM 445ML SF 0,9%- OBS.: ADMINISTRAR 74 ML EM 30 MIN (2ML/KG) ACM | 06 Ampola(s)- ACM | Endovenosa -EV | 6 | | | |'
const c='| GLICOSE 5 % SOLUÇÃO INJETÁVEL 500 ML SISTEMA FECHADO- Diluição: PARA APORTE HÍDRICO - OBS.:ADMINISTRAR EM BIC 61ML/H (80% THD) | 1 Unidade(s)- Manter Veia | Endovenosa -EV | 1 | | | |'
const texto=[header,a,b,'| Nome | Posologia |','| DIETA ZERO Frequência: 1x/dia | Atendimento Encerrado |','Observação da prescrição: MANTER CABECEIRA ELEVADA 30°',paciente,header,c,paciente,'Observação da prescrição: MANTER CABECEIRA ELEVADA 30°'].join('\n')
const r=lerAdmissaoRapida(texto,2026)
assert.equal(r.filter(x=>x.destino==='nomeCompleto').length,1);assert.equal(r.find(x=>x.destino==='prontuario').valor,'123.4')
assert.equal(r.filter(x=>x.destino==='prescManualP6').length,2);assert.equal(r.filter(x=>x.destino==='semDestino').length,1);assert.equal(r.filter(x=>x.destino==='condutasP6').length,1)
const med=r.filter(x=>x.destino==='prescManualP6').map(x=>detalhesOrdemHospitalar(x.valor))
assert.equal(med[0].detalhes.dose,'');assert.equal(med[0].detalhes.aprazamento,'Manter Veia');assert.equal(med[0].detalhes.quantidade,'2');assert.equal(med[0].detalhes.unidade,'Ampola');assert.doesNotMatch(med[0].detalhes.modoAdministracao,/Qtd|farmácia|Posologia original/i);assert.equal(med[1].marcadores.acm,true)
assert.notEqual(med[0].detalhes.diluicao,med[1].detalhes.diluicao)
assert.deepEqual(manutencaoHospitalar(r.find(x=>x.destino==='hidratacaoPrescritaP6').valor),{solucao:'SG 5%',vazao:'61'})
assert.ok(r.every(x=>texto.slice(x.inicio,x.fim).trim()===x.evidencia))
console.log('OK: colagem hospitalar, campos, duplicidade, cuidados encerrados e manutenção.')

const corrido=[
 '(MAV) CLORETO DE POTÁSSIO 19,10%','SOLUÇÃO INJETÁVEL 10 ML','- DILUIÇÃO: DILUIR 5ML EM 500 ML SG5%','- OBS.: ADMINISTRAR EM BIC 61ML/H','(80% THD)','1 AMPOLA(S) -','MANTER VEIA','ENDOVENOSA','-EV 1',
 '(MAV) CLORETO DE SÓDIO 20%','SOLUÇÃO INJETÁVEL 10 ML','- DILUIÇÃO: DILUIR 02 AMP EM 500ML SG','5%','- OBS.: ADMINISTRAR EM BIC 61ML/H','(80% THD)','2 AMPOLA(S) -','MANTER VEIA','ENDOVENOSA','-EV 2',
 '(MAV) CLORETO DE SÓDIO 20%','SOLUÇÃO INJETÁVEL 10 ML','- DILUIÇÃO: DILUIR 55ML EM 445ML SF','0,9%','- OBS.: ADMINISTRAR 74 ML EM 30 MIN','(2ML/KG) ACM','06 AMPOLA(S)','- ACM','ENDOVENOSA','-EV 6',
 'NOME POSOLOGIA','DIETA ZERO','FREQUÊNCIA: 1X/DIA','EM 29/11/2026 14:16:51','EM 29/11/2026 16:17:36 (ATENDIMENTO ENCERRADO - INTERNAÇÃO NA PRÓPRIA','UNIDADE: PACIENTE INTERNADO EM NOVO LEITO)',
 'OXIGENOTERAPIA','FREQUÊNCIA: SOS OBS.: ADMINISTRAR 3L/MIN EM','CATETER NASAL SE SATO2 < 92%','EM 29/11/2026 14:16:51','EM 29/11/2026 16:17:36 (ATENDIMENTO ENCERRADO)',
 ...['CARDIACA','RESPIRATORIA','PRESSÃO'].flatMap(n=>['CHECAGEM DE FREQUENCIA '+n,'FREQUÊNCIA: 1/1H','EM 29/11/2026 14:16:51','EM 29/11/2026 16:17:36 (ATENDIMENTO ENCERRADO)']),
 'PÁGINA: 1 DE 2','OBSERVAÇÃO DA PRESCRIÇÃO: MANTER CABECEIRA ELEVADA 30°','PACIENTE: PACIENTE SINTÉTICO - IDADE: 9 ANOS.','PRONTUÁRIO/B.E: 123.4 ENFERMARIA:___ LEITO:___ ENTRADA: 29/11/2026 00:27:33','DATA NASC: 03/07/2017 PESO:______','PRESCRIÇÃO MÉDICA Nº : 123456/2026 DATA: 29/11/2026','CPF:MEDICAMENTOS DISPENSAÇÃO POR','TURNO (FARMÁCIA)','NOME POSOLOGIA VIA APRAZAMENTO QTD DIA NOITE',
 'CLORETO DE SÓDIO 0,9 % SOLUÇÃO','INJETÁVEL 500 ML SISTEMA FECHADO','- DILUIÇÃO: DESPREZAR 55ML','- OBS.: DILUIR 55ML DE NACL 20%.','ADMINISTRAR 74ML EM 30 MIN','(2ML/KG) ACM','1 FRASCO(S) -','ACM','ENDOVENOSA','-EV 1',
 'DIPIRONA SÓDICA 500 MG/ML','SOLUÇÃO INJETÁVEL 2 ML','- DILUIÇÃO: DILUIR 1,2ML EM 10 ML DE','ÁGUA DESTILADA','- OBS.: ADMINISTRAR EV SE FEBRE','(TEMP AXILAR > 37,5°C) OU DOR','1 AMPOLA(S) -','SOS','ENDOVENOSA','-EV 1',
 'GLICOSE 5 % SOLUÇÃO INJETÁVEL 500','ML SISTEMA FECHADO','- DILUIÇÃO: PARA APORTE HÍDRICO','- OBS.: ADMINISTRAR EM BIC 61ML/H','(80% THD)','1 UNIDADE(S)','- MANTER VEIA','ENDOVENOSA','-EV 1',
 'MANITOL 20 % SOLUÇÃO INJETÁVEL','250 ML SISTEMA FECHADO','- DILUIÇÃO: SEM DILUIR','- OBS.: ADMINISTRAR 93ML EM 30 MIN','(0,5G/KG/DOSE) SE SINAIS DE HIC,','ACM.','1 FRASCO(S) -','ACM','ENDOVENOSA','-EV 1',
 'ONDANSETRONA, CLORIDRATO 2','MG/ML SOLUÇÃO INJETÁVEL 4 ML','- DILUIÇÃO: DILUIR 2,5ML EM 20ML SF','0,9%','- OBS.: ADMINISTRAR EV LENTO SE','NÁUSEAS OU VÔMITOS','1 AMPOLA(S) -','SOS','ENDOVENOSA','-EV 1',
 'PÁGINA: 2 DE 2','OBSERVAÇÃO DA PRESCRIÇÃO: MANTER CABECEIRA ELEVADA 30°','PACIENTE: PACIENTE SINTÉTICO - IDADE: 9 ANOS.','PRONTUÁRIO/B.E: 123.4 ENFERMARIA:___ LEITO:___ ENTRADA: 29/11/2026 00:27:33','DATA NASC: 03/07/2017 PESO:______','PRESCRIÇÃO MÉDICA Nº : 123456/2026 DATA: 29/11/2026'
].join('\n')
const bruto=lerAdmissaoRapida(corrido,2026)
assert.equal(bruto.filter(x=>x.destino==='prescManualP6').length,7)
assert.equal(bruto.filter(x=>x.destino==='hidratacaoPrescritaP6').length,1)
assert.equal(bruto.filter(x=>x.destino==='semDestino').length,5)
assert.equal(bruto.filter(x=>x.destino==='nomeCompleto').length,1)
assert.equal(bruto.find(x=>x.destino==='nomeCompleto').valor,'PACIENTE SINTÉTICO')
assert.equal(bruto.find(x=>x.destino==='prontuario').valor,'123.4')
assert.equal(bruto.find(x=>x.destino==='dataNascimento').valor,'2017-07-03')
assert.equal(bruto.filter(x=>x.destino==='condutasP6').length,1)
assert.ok(bruto.every(x=>corrido.slice(x.inicio,x.fim).trim()===x.evidencia))
const {identificacaoDivergente}=load('lib/identidade-prontuario.ts')
assert.equal(identificacaoDivergente({nomeCompleto:'Paciente Sintético',prontuario:'1234',dataNascimento:'03/07/2017'},{nomeCompleto:'PACIENTE SINTÉTICO',prontuario:'123.4',dataNascimento:'2017-07-03'}),false)
assert.equal(identificacaoDivergente({prontuario:'1235'},{prontuario:'123.4'}),true)
console.log('OK: texto corrido de duas páginas, identificação e 8 medicamentos, cuidados encerrados.')
