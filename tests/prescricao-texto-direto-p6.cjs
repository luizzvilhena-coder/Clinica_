const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {textoDietaCompacto,textoSolucaoPrescricaoP6,linhasDietaHidratacao}=load('lib/dieta-hidratacao.ts'),{previaDieta}=load('lib/previas-clinicas.ts'),{createLeito,prescricaoAuto,prescricaoVisualAtual}=load('lib/uti.ts');
test('dietas diretas preservam vazão e não repetem via oral; padrão NPT fica nos dados',()=>{
 for(const [antes,depois]of [
  ['Dieta: Parenteral central — Padrão 3:1 — 100 ML/H','Dieta Parenteral central, 100 mL/h'],
  ['Dieta: Parenteral periférica — Renal / Nefro — 26 ML/H','Dieta Parenteral periférica, 26 mL/h'],
  ['Dieta: Via Oral — Liquidificado / DM2 — VO','Dieta via oral Liquidificado / DM2'],
  ['Dieta: Via Oral — Liquidificado via oral','Dieta via oral Liquidificado'],
  ['Dieta: Enteral — 40 ML/H','Dieta Enteral 40 ML/H'],['Dieta zero','Dieta zero'],
 ]){assert.equal(textoDietaCompacto(antes),depois);assert.equal(textoDietaCompacto(depois),depois)}
 const s={...createLeito(),dietaVia:'Parenteral central',dietaVazao:'100',dietaNptP6:{tipo:'padrao31',componentes:{'np-amino10-1':'500','np-glicose50-1':'350','np-lip20-1':'150'}}};
 assert.deepEqual(previaDieta(s),['Dieta Parenteral central, 100 mL/h']);assert.match(prescricaoAuto(s)[0],/^Dieta:/);assert.equal(prescricaoVisualAtual(s)[0].texto,'DIETA PARENTERAL CENTRAL, 100 ML/H');assert.equal(s.dietaNptP6.tipo,'padrao31');
});
test('soluções, restrição e via SNG são diretas sem alterar dose, concentração ou intervalo',()=>{
 for(const [antes,depois]of [
  ['Hidratação: Restrição hídrica 1500 mL/24h','Restrição hídrica 1500 mL/24h'],
  ['Hidratação hídrica: Restrição hídrica','Restrição hídrica'],
  ['Hidratação Venosa: Aporte glicêmico: SG 50% 200 ML + SF 0,9% 400 ML EV 25 ML/H, INFUNDIR EM 24H','Soro glicosado 50% 200 ML + Soro fisiológico 0,9% 400 ML EV 25 ML/H, INFUNDIR EM 24H'],
  ['Hidratação Oral/Gavagem: Água filtrada 200 ML 6/6H','Água filtrada 200 ML 6/6H'],
  ['Hidratação Venosa: Ringer Lactato 500 ML EV','Ringer Lactato 500 ML EV'],
  ['Losartana 50 mg SNG 12/12h','Losartana 50 mg via SNG 12/12h'],
  ['Losartana 50 mg via SNG 12/12h','Losartana 50 mg via SNG 12/12h'],
 ]){assert.equal(textoSolucaoPrescricaoP6(antes),depois);assert.equal(textoSolucaoPrescricaoP6(depois),depois)}
 const s={...createLeito(),restricaoHidrica:true,limiteHidrico24h:'1500',hidroVia:'venosa',hidroSol:'Aporte glicêmico',aporteMeta:'100',aporteUnidade:'g/dia',aporteConcentracao:'50',hidroMlH:'25'};
 assert.equal(textoSolucaoPrescricaoP6('CUIDADO: MANTER SNG EM DRENAGEM'),'CUIDADO: MANTER SNG EM DRENAGEM');
 const linhas=linhasDietaHidratacao(s).map(textoSolucaoPrescricaoP6);assert.equal(linhas.length,2);assert.match(linhas[0],/^Soro glicosado 50% 200 ML/);assert.match(linhas[1],/^Restrição hídrica 1500/);assert.doesNotMatch(linhas.join(' '),/hidrata|aporte glic/i);
});
