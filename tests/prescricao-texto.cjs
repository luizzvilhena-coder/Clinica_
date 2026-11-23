const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {lerPrescricaoTexto}=load('lib/importar-prescricao-texto.ts');
const {identificacaoDivergente}=load('lib/identidade-prontuario.ts');
const {createLeito,atualizarPrescricaoManual,prescricaoVisualAtual}=load('lib/uti.ts');
// Synthetic examples of the supplied hospital format; no patient records.
const texto=`PREFEITURA DO MUNICÍPIO
PRESCRIÇÃO MÉDICA Nº: 000/2026
Paciente: PACIENTE TESTE - Idade: 60 anos.
Prontuário/B.E: 12345.6
Nome\tPosologia\tVia\tAprazamento\tQtd\tDIA\tNOITE
DIETA BRANDA HIPOSSÓDICA DM
Frequência: 4/4h
Em 22/11/2026 14:50:08
SINAIS VITAIS
Frequência: 6/6h
GLICEMIA CAPILAR
Frequência: 8/8h
(MAV) GLICOSE 50 % SOLUÇÃO
INJETÁVEL 10 ML
- OBS.: SE GLICEMIA CAPILAR <60
4 Ampola(s) - ACM\tEndovenosa -EV
4
(MAV) INSULINA HUMANA REGULAR 100
UI/ML SOLUÇÃO INJETÁVEL 10 ML
ELENCO ESTADUAL
- OBS.: SEGUNDO GLICEMIA CAPILAR:
180-200=2UI; 201-250=4UI; 251-300=6UI;
301-350=8UI; 351-400=10UI.
COMUNICAR PLANTONISTA SE MAIOR QUE 400 OU MENOR QUE 70.
1 Ampola(s) - ACM\tSubcutânea-SC
CEFTRIAXONA SÓDICA 1G PÓ PARA
SOLUÇÃO INJETÁVEL IV
- Diluição: 100 ML SF 0,9%
- OBS.:(D0: 19/11/2026)
2 Ampola(s) - 1x/dia\tEndovenosa -EV\t22:00
2
CLORETO DE SÓDIO 0,9 % SOLUÇÃO
INJETÁVEL 500 ML SISTEMA FECHADO
1 Frasco(s) - 8/8h\tEndovenosa -EV\t22 06 14
DIPIRONA SÓDICA 500 MG/ML
SOLUÇÃO INJETÁVEL 2 ML
- Diluição: 10 ML DE ÁGUA DESTILADA
01 Ampola(s) - 6/6h\tEndovenosa -EV
ESCOPOLAMINA, BUTILBROMETO 20
MG/ML SOLUÇÃO INJETÁVEL 1 ML
- Diluição: 20 ML DE ÁGUA DESTILADA
- OBS.: SE DOR ABDOMINAL ATÉ 8/8H
1 Ampola(s) - ACM\tEndovenosa -EV
Página: 1 de 2`;
const inicio=performance.now(),p=lerPrescricaoTexto(texto),ms=performance.now()-inicio;
assert.equal(p.itens.length,9);
assert.equal(p.identificacao.nomeCompleto,'PACIENTE TESTE');
assert.equal(p.identificacao.prontuario,'12345.6');
assert.ok(identificacaoDivergente({nomeCompleto:'OUTRO PACIENTE'},p.identificacao));
assert.equal(identificacaoDivergente({nomeCompleto:'PACIENTE TESTE',prontuario:'12345.6'},p.identificacao),false);
const ins=p.itens.find(x=>x.nome.includes('INSULINA'));
assert.equal(ins.via,'SC');assert.equal(ins.frequencia,'ACM');
assert.ok(ins.texto.includes('180-200=2UI; 201-250=4UI; 251-300=6UI;'));
assert.ok(ins.texto.includes('MENOR QUE 70.'));
const cef=p.itens.find(x=>x.nome.includes('CEFTRIAXONA'));
assert.equal(cef.diluicao,'100 ML SF 0,9%');assert.equal(cef.quantidade,'2 Ampola(s)');
assert.equal(cef.frequencia,'1x/dia');assert.equal(cef.via,'EV');assert.ok(cef.texto.includes('22:00'));
assert.ok(p.naoClassificados.includes('4'));assert.ok(p.naoClassificados.includes('2'));
assert.ok(!p.itens.some(x=>/PACIENTE|PRONTUÁRIO|PREFEITURA/.test(x.texto)));
const segundo=`FUROSEMIDA 10 MG/ML SOLUÇÃO INJETÁVEL 2 ML\n1 Ampola(s) - 1x/dia\tEndovenosa -EV\nMETOCLOPRAMIDA, CLORIDRATO 5 MG/ML SOLUÇÃO INJETÁVEL 2 ML\n- Diluição: 20 ML DE ÁGUA DESTILADA para EV\n- OBS.: INFUNDIR LENTAMENTE EV DE 8/8H SE NÁUSEAS\n01 Ampola(s) - SOS\tEndovenosa -EV\nOMEPRAZOL 40 MG PÓ PARA SOLUÇÃO INJETÁVEL\n- Diluição: DILUENTE PRÓPRIO\n- OBS.: FAZER EV 30 MINS ANTES DO CAFÉ DA MANHÃ\n1 Ampola(s) - SOS\tEndovenosa -EV\nTRAMADOL, CLORIDRATO 50 MG/ML SOLUÇÃO INJETÁVEL 1 ML\n- Diluição: EM 100 ML DE SF\n- OBS.: EV SE DOR REFRATÁRIA\n1 Ampola(s) - SOS\tEndovenosa -EV`;
const q=lerPrescricaoTexto(segundo+'\n'+segundo.slice(segundo.indexOf('TRAMADOL')));
assert.equal(q.itens.length,5);assert.equal(q.itens[4].duplicada,true);assert.equal(q.itens[4].revisar,true);
assert.ok(q.itens[1].texto.includes('8/8H SE NÁUSEAS'));
const alternativa=lerPrescricaoTexto('(MAV) GLICOSE 25 % SOLUÇÃO INJETÁVEL 10 ML\n- OBS.: OU 4 AMP DE GLICOSE 50%\n8 Ampola(s) - SOS\nEndovenosa -EV');
assert.equal(alternativa.itens.length,1);assert.equal(alternativa.itens[0].revisar,true);
const gen=lerPrescricaoTexto('FÁRMACO NOVO 250 MG\n1 comprimido - VO 12/12h\nObservação da prescrição: não triturar');
assert.equal(gen.itens.length,1);assert.ok(gen.itens[0].texto.includes('não triturar'));
assert.ok(lerPrescricaoTexto('ORDEM NÃO RECONHECIDA').naoClassificados.includes('ORDEM NÃO RECONHECIDA'));
const old=createLeito();old.prescManual=['Ordem existente',''];
const novo=atualizarPrescricaoManual(old,[...old.prescManual.filter(Boolean),...p.itens.map(x=>x.texto),'']);
assert.deepEqual(old.prescManual,['Ordem existente','']);
assert.ok(novo.prescManual.includes(ins.texto));assert.ok(novo.prescManual.includes('Ordem existente'));
assert.ok(prescricaoVisualAtual(novo).some(x=>x.texto===ins.texto.toLocaleUpperCase('pt-BR')));
assert.equal(novo.atbSim,old.atbSim,'leitura não declara antibiótico em uso sem confirmação clínica');
assert.ok(ms<1000);console.log('OK: 3 modelos hospitalares em texto, continuação de linhas, escala de insulina, diluição, SOS/ACM, identidade, duplicidade e preservação do original ('+ms.toFixed(1)+' ms).');
