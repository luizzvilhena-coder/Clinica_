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
assert.equal(med[0].detalhes.dose,'');assert.equal(med[0].detalhes.aprazamento,'');assert.equal(med[0].detalhes.quantidade,'');assert.match(med[0].detalhes.modoAdministracao,/Qtd 2/);assert.equal(med[1].marcadores.acm,true)
assert.notEqual(med[0].detalhes.diluicao,med[1].detalhes.diluicao)
assert.deepEqual(manutencaoHospitalar(r.find(x=>x.destino==='hidratacaoPrescritaP6').valor),{solucao:'SG 5%',vazao:'61'})
assert.ok(r.every(x=>texto.slice(x.inicio,x.fim).trim()===x.evidencia))
console.log('OK: colagem hospitalar, campos, duplicidade, cuidados encerrados e manutenção.')
