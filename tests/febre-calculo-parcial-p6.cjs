const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {estimarPerdasInsensiveis:calcular}=load('lib/revisao-fluidos');
const febre={piFebre:'sim',piMetodoFebre:'adulto-dia',piAdicionalFebreDia:'125',piTemperatura:'39',piHorasFebre:'24'};
let r=calcular({...febre,fluidosHoras:'24'},'80');assert.equal(r.febre,250);assert.equal(r.sudorese,0);assert.equal(r.total,1210);
// Não ocultar a febre calculável quando outro campo bloqueia o total.
r=calcular(febre,'80');assert.equal(r.febre,250);assert.equal(r.basal,null);assert.equal(r.total,null);assert.match(r.faltam.join(' '),/período total avaliado/);
r=calcular({...febre,fluidosHoras:'24'},'');assert.equal(r.febre,250);assert.equal(r.total,null);assert.match(r.faltam.join(' '),/peso de cálculo/);
r=calcular({...febre,fluidosHoras:'24',piBaseKgDia:'125'},'80');assert.equal(r.febre,250);assert.equal(r.basal,null);assert.match(r.faltam.join(' '),/125 pertence ao adicional da febre/);
// Sudorese desmarcada ignora campos antigos incompletos.
r=calcular({...febre,fluidosHoras:'24',piSudorese:'nao',piSuorMlHora:'',piHorasSuor:''},'80');assert.equal(r.total,1210);assert.equal(r.sudorese,0);
r=calcular({...febre,fluidosHoras:'24',piHorasFebre:'6'},'80');assert.equal(r.febre,62.5);assert.equal(r.total,1022.5);
r=calcular({...febre,fluidosHoras:'12'},'80');assert.equal(r.basal,480);assert.equal(r.febre,null);assert.equal(r.total,null);assert.match(r.faltam.join(' '),/duração da febre/);
r=calcular({...febre,fluidosHoras:'24',piSudorese:'sim'},'80');assert.equal(r.febre,250);assert.equal(r.sudorese,null);assert.equal(r.total,null);
r=calcular({...febre,fluidosHoras:'24',piAdicionalFebreDia:'999'},'80');assert.equal(r.febre,null);assert.equal(r.basal,960);assert.equal(r.total,null);
r=calcular({...febre,fluidosHoras:'24',piTemperatura:'37'},'80');assert.equal(r.febre,0);assert.equal(r.total,960);
// O componente realmente exibe o parcial e o campo que falta, inclusive sem sudorese.
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{CalculadoraInsensiveis}=load('components/uti/calculadora-insensiveis');
const html=renderToStaticMarkup(React.createElement(CalculadoraInsensiveis,{dados:febre,peso:'80',dado:()=>{}}));
assert.match(html,/Adicional pela febre: 250 mL/);assert.match(html,/período total avaliado: informar horas/);assert.match(html,/sudorese não marcada, adicional zero/);assert.match(html,/Calcular perdas/);
const completo=renderToStaticMarkup(React.createElement(CalculadoraInsensiveis,{dados:{...febre,fluidosHoras:'24'},peso:'80',dado:()=>{}}));assert.match(completo,/1.210 mL/);assert.doesNotMatch(completo,/Para concluir o total, corrigir/);
console.log('OK: febre de 125 mL/dia/°C sem sudorese, resultados parciais, campos inválidos identificados e resultado renderizado.');
