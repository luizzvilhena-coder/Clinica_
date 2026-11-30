const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),path=require('node:path')
const cache=new Map()
function load(f){f=path.resolve(f);if(cache.has(f))return cache.get(f);const exports={};cache.set(f,exports);new Function('exports','require',ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:1,target:99}}).outputText)(exports,k=>load(path.resolve(path.dirname(f),k+'.ts')));return exports}
const {separarRevisaoPrescricao,divergenciasDaPrescricao,destinosSomentePrescricao}=load('lib/revisao-somente-prescricao.ts')
const r=(destino,valor)=>({destino,valor,evidencia:valor,inicio:0,fim:valor.length,origem:'prescricao-hospitalar'})
const doc=[r('nomeCompleto','PACIENTE TESTE'),r('prontuario','123.4'),r('dataNascimento','2017-07-03'),r('idade','9'),r('admissaoHospital','2026-11-29'),r('prescManualP6','DIPIRONA'),r('hidratacaoPrescritaP6','SG 5%'),r('semDestino','DIETA ENCERRADA')]
const x=separarRevisaoPrescricao(doc)
assert.equal(x.identidade.length,3);assert.equal(x.itens.length,2);assert.equal(x.multipla,false)
assert.equal(separarRevisaoPrescricao([...doc,r('prontuario','1234')]).multipla,false)
assert.equal(separarRevisaoPrescricao([...doc,r('prontuario','5678')]).multipla,true)
assert.equal(divergenciasDaPrescricao({nomeCompleto:'PACIENTE TESTE ABREVIADO',prontuario:'1234',dataNascimento:'03/07/2017'},x.identidade).length,0)
assert.ok(divergenciasDaPrescricao({nomeCompleto:'OUTRO PACIENTE',prontuario:'9999'},x.identidade).length>0)
assert.equal(destinosSomentePrescricao.has('nomeCompleto'),false);assert.equal(destinosSomentePrescricao.has('prontuario'),false)
console.log('OK: somente medicamentos, identidade separada e proteção para divergências reais.')
