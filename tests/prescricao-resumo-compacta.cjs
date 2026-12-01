const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{createLeito,prescricaoAuto}=load('lib/uti'),{linhaPrescricaoResumoLeitos}=load('lib/resumo-prescricao-leitos'),{gerarResumoBundle}=load('lib/resumo-bundle'),{textoDietaCompacto}=load('lib/dieta-hidratacao');
const s={...createLeito(),dietaVia:'Oral',dietaDiabetico:true,dietaHorario:'4/4h',sedoSim:true,sedo:{fentanil:{on:true,vazao:'5'}}};
for(const texto of ['Noradrenalina — Concentração: 4 mg/ml — Vazão: 10 ml/h','Fentanil 50 mcg/ml EV 5 ml/h','Midazolam — Vazão: 3 ml/h'])assert.equal(linhaPrescricaoResumoLeitos(s,{texto,origem:'adicionada',index:0}),texto.split(/[ —0-9]/)[0].toUpperCase());
assert.equal(textoDietaCompacto('Dieta: Oral — DM2 — 4/4h'),'Dieta: Via oral DM2 4/4h');
const original=prescricaoAuto(s).find(t=>/^Dieta/.test(t));assert.ok(original.includes('—'));assert.equal(linhaPrescricaoResumoLeitos(s,{texto:original,origem:'topico',sourceText:original}),'DIETA: VIA ORAL DM2 4/4H');
assert.ok(prescricaoAuto(s).some(t=>/Fentanil.*Vazão/.test(t)));
assert.ok(gerarResumoBundle(s,'2026-12-01:Diurno').find(t=>t.id==='dieta').atual.includes('Dieta: Via oral DM2 4/4h'));
assert.equal(linhaPrescricaoResumoLeitos(s,{texto:'Meropenem 1g EV 8/8h',origem:'adicionada',index:0}),'MEROPENEM 1G 8/8H');
console.log('OK: dieta sem travessões no resumo/Bundle, infusões só pelo nome, ATB com dose/intervalo e prescrição principal preservada.');
