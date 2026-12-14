const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {destinoLeitoBundle,indiceSecaoBundle,topicoEditorBundle}=load('lib/navegacao-bundle');
const leitos=[1,2,3,4,5,6,7,8,9,10];
assert.equal(destinoLeitoBundle(leitos,1,'ArrowRight'),2);
assert.equal(destinoLeitoBundle(leitos,1,'ArrowLeft'),10);
assert.equal(destinoLeitoBundle(leitos,10,'ArrowRight'),1);
assert.equal(destinoLeitoBundle([2,5,9],5,'ArrowRight'),9);
assert.equal(destinoLeitoBundle([],4,'ArrowRight'),4);
assert.equal(indiceSecaoBundle(-1,12,'ArrowDown'),0);
assert.equal(indiceSecaoBundle(0,12,'ArrowDown'),1);
assert.equal(indiceSecaoBundle(1,12,'ArrowUp'),0);
assert.equal(indiceSecaoBundle(0,12,'ArrowUp'),0);
assert.equal(indiceSecaoBundle(11,12,'ArrowDown'),11);
assert.equal(indiceSecaoBundle(0,0,'ArrowDown'),-1);
assert.equal(topicoEditorBundle('dieta'),'6');
assert.equal(topicoEditorBundle('hidratacao'),'bundle-hidratacao');
for(const id of ['bundle-dor','bundle-tre','bundle-delirium','9','bundle-mobilizacao','bundle-dispositivos','21','bundle-glicemia','bundle-cabeceira','bundle-familia'])assert.equal(topicoEditorBundle(id),id);
console.log('PASS: horizontal bed navigation including wrap and sparse beds, vertical section bounds, diet/hydration and bundle editor routes.');

