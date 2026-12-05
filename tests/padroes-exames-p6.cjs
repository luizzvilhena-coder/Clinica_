const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),p=load('lib/padroes-exames-p6.ts')
const exame={id:'hb',nome:'Hemograma completo',grupo:'Laboratoriais',chave:'NÃO COPIAR',complemento:'INFORMAÇÃO DO PACIENTE',paciente:'NÃO COPIAR'}
const lista=p.acrescentarPadraoExamesP6([],{nome:'Rotina UTI',exames:[exame]});assert.equal(lista.length,1);assert.equal(lista[0].nome,'Rotina UTI');assert.deepEqual(Object.keys(lista[0].exames[0]).sort(),['grupo','id','nome'])
assert.deepEqual(p.lerPadroesExamesP6(JSON.parse(JSON.stringify(lista))),lista)
const jsonb=v=>Array.isArray(v)?v.map(jsonb):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,jsonb(v[k])])):v
assert.ok(p.mesmosPadroesExamesP6(jsonb(lista),lista))
assert.equal(p.mesmosPadroesExamesP6([],lista),false)
assert.equal(p.mesmosPadroesExamesP6([{...lista[0],nome:'Outro nome'}],lista),false)
const atualizado=p.acrescentarPadraoExamesP6(lista,{nome:'ROTINA UTI',exames:[exame,{id:'cr',nome:'Creatinina',grupo:'Laboratoriais'}]});assert.equal(atualizado.length,1);assert.equal(atualizado[0].id,lista[0].id);assert.equal(atualizado[0].exames.length,2)
const atual={hb:{...exame,complemento:'Manter observação desta solicitação'}},aplicado=p.aplicarPadraoExamesP6(atual,atualizado[0]);assert.equal(Object.keys(aplicado).length,2);assert.equal(aplicado.hb.complemento,atual.hb.complemento)
assert.equal(p.validarPadraoExamesP6({nome:'',exames:[exame]}),null);assert.equal(p.validarPadraoExamesP6({nome:'Rotina',exames:[]}),null)
console.log('OK: padrão com nome, seleção recuperável, atualização sem duplicar e ausência de dados/chaves do paciente.')
