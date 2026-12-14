const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {trechosSemCobertura}=load('lib/cobertura-importacao.ts');
const {lerAdmissaoRapida}=load('lib/admissao-rapida.ts');
const texto='HDA: Dor abdominal.\nPlano específico ainda sem destino: manter conferência.\nExame físico: sem edema.';
const sugestoes=[{valor:'Dor abdominal.',evidencia:'HDA: Dor abdominal.'},{valor:'Exame fisico: sem edema.'}];
assert.deepEqual(trechosSemCobertura(texto,sugestoes),['Plano específico ainda sem destino: manter conferência.']);
assert.deepEqual(trechosSemCobertura('  SEDAÇÃO:  Midazolam\n  2 ml/h',[{valor:'sedacao: midazolam 2 ml/h'}]),[]);
assert.deepEqual(trechosSemCobertura('Bloco repetido.\nBloco repetido.',[{valor:'Bloco repetido.'}]),[]);
const extenso='Conduta sem destino. '.repeat(1000),faltantes=trechosSemCobertura(extenso,[]);
assert.equal(faltantes.join(''),extenso.trim());assert.ok(faltantes.every(x=>x.length<=6000));
assert.ok(trechosSemCobertura('Dado clínico original.',[{valor:'Dado inventado.'}]).includes('Dado clínico original.'));
const alias=`EVOLUÇÃO DO DIA: PACIENTE VIGIL.
MEDICAÇÕES HABITUAIS: LOSARTANA 50 MG.
ANTIMICROBIANOS EM USO: CEFTRIAXONA (DI 20/11).
ANTIBIOTICOTERAPIA PRÉVIA: AMOXICILINA (01/11 A 05/11).
METAS TERAPÊUTICAS: Reavaliar analgesia.
PESO ESTIMADO: 65 kg
AVALIAÇÃO DE ESPECIALIDADES: Aguarda cirurgia geral.
LABORATORIAIS: HIV não reagente.
PLANO DE ALTA: Aguardando definição.`;
const rows=lerAdmissaoRapida(alias,2026),find=k=>rows.find(x=>x.destino===k);
assert.ok(find('evolucaoRascunhoP6').valor.includes('VIGIL'));
assert.ok(find('reconciliacaoMedicamentosa').valor.includes('LOSARTANA'));
assert.ok(find('atbAtualP6'));assert.ok(find('atbPrevioP6'));assert.ok(find('metasP6'));
assert.equal(find('peso').valor,'65');assert.ok(find('pendenciasP6').valor.includes('Aguarda cirurgia'));
assert.ok(find('outrosLaboratorios').valor.includes('não reagente'));
assert.ok(find('condutasP6').valor.includes('Aguardando definição'));
assert.ok(!rows.some(x=>x.destino==='desfechoTipo'),'plano de alta não é desfecho confirmado');
for(const r of rows)assert.equal(r.evidencia,alias.slice(r.inicio,r.fim).trim());
console.log('OK: cobertura literal sem descarte, Unicode, textos extensos, aliases reais com exemplos sintéticos e pendência sem parecer inventado.');
