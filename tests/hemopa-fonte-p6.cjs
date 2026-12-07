const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{layoutCampoHemopaP6}=load('lib/hemopa-fonte-p6.ts')
const medir=t=>t.length*.55
for(const [campo,texto] of [[{w:80,h:10},'12/03/1998'],[{w:430,h:17,multi:true},'PACIENTE FICTÍCIO COM NOME LONGO '.repeat(4)]]){
 const l=layoutCampoHemopaP6(campo,texto,medir);assert.equal(l.excede,false)
 assert.ok(l.size>=7);for(const linha of l.linhas)assert.ok(medir(linha)*l.size<=campo.w-2+1e-8)
 assert.equal(l.linhas.join(' ').replace(/\s+/g,' ').trim(),texto.replace(/\s+/g,' ').trim())
}
const l=layoutCampoHemopaP6({w:30,h:10},'TEXTO MUITO LONGO PARA O CAMPO',medir)
assert.equal(l.excede,true);assert.equal(l.size,7);assert.equal(l.linhas.join(''),'TEXTO MUITO LONGO PARA O CAMPO')
console.log('OK: fonte legível, quebra de linha sem perda de conteúdo e aviso de excesso.')
