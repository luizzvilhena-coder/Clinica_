const {test}=require('node:test'),assert=require('node:assert/strict');
const load=require('./helpers/carregar-ts.cjs')();
const {PESQUISA_MEDICA_P6,correspondePesquisaMedicaP6}=load('lib/pesquisa-medica-p6.ts');
const {OPCOES_LEITO_P6,opcaoDoTopicoP6,abrirOpcaoLeitoP6}=load('lib/opcoes-leito-p6.ts');
const {MODELOS_DOCUMENTOS_P6}=load('lib/catalogo-documentos-p6.ts');
const {CATALOGO_SOLICITACOES_P6}=load('lib/catalogo-solicitacoes-p6.ts');
test('todas as opções, documentos e exames disponíveis têm destino na pesquisa',()=>{
 assert.equal(new Set(PESQUISA_MEDICA_P6.map(i=>i.id)).size,PESQUISA_MEDICA_P6.length);
 for(const o of OPCOES_LEITO_P6)assert.ok(PESQUISA_MEDICA_P6.some(i=>i.id===o.id));
 for(const [id,nome] of MODELOS_DOCUMENTOS_P6){const item=PESQUISA_MEDICA_P6.find(i=>i.id==='documento:'+id);assert.ok(item,nome);assert.equal(opcaoDoTopicoP6(item.id),'documentos');assert.ok(correspondePesquisaMedicaP6(item,nome));}
 for(const e of CATALOGO_SOLICITACOES_P6){const item=PESQUISA_MEDICA_P6.find(i=>i.id==='exame:'+e.id);assert.ok(item,e.nome);assert.equal(opcaoDoTopicoP6(item.id),'solicitacoes');assert.ok(correspondePesquisaMedicaP6(item,e.nome));}
 assert.equal(opcaoDoTopicoP6('20'),'documentos');assert.equal(opcaoDoTopicoP6('solicitacoes-medicas'),'solicitacoes');
 assert.equal(opcaoDoTopicoP6('documento:inexistente'),null);assert.equal(opcaoDoTopicoP6('exame:inexistente'),null);
});
test('pesquisa aceita acentos, palavras fora de ordem e aliases',()=>{
 for(const [busca,id] of [['alta sumario','documento:sumarioAlta'],['ofidismo','documento:sinan-06'],['hemograma','exame:local-0-0'],['lf lam','documento:lfLam']])assert.ok(PESQUISA_MEDICA_P6.some(i=>i.id===id&&correspondePesquisaMedicaP6(i,busca)),busca);
});
test('abertura mantém leito e setor e informa o documento ou exame exato',()=>{
 const eventos=[];global.window={dispatchEvent:e=>eventos.push(e.detail)};
 try{
  assert.equal(abrirOpcaoLeitoP6(2,'Enfermaria','documento:AIH'),true);
  assert.deepEqual(eventos[0],{numero:2,setor:'Enfermaria',opcao:'documentos',documento:'AIH',buscaExame:undefined});
  const e=CATALOGO_SOLICITACOES_P6[0];abrirOpcaoLeitoP6(7,'UTI','exame:'+e.id);
  assert.deepEqual(eventos[1],{numero:7,setor:'UTI',opcao:'solicitacoes',documento:undefined,buscaExame:e.nome});
  assert.equal(abrirOpcaoLeitoP6(7,'UTI','inexistente'),false);assert.equal(eventos.length,2);
 }finally{delete global.window}
});
