const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{tamanhoCampoHemopaP6}=load('lib/hemopa-fonte-p6.ts')
const medir=t=>t.length*.65
for(const texto of ['NOME DO PACIENTE','18/03/1998','PACIENTE COM NOME MUITO LONGO PARA O CAMPO'])for(const c of [{w:80,h:10},{w:300,h:11},{w:30,h:7}]){const f=tamanhoCampoHemopaP6(c,texto,medir);assert.ok(medir(texto)*f<=c.w-2+1e-8);assert.ok(f*1.05<=c.h-1+1e-8);assert.ok(f<=10)}
console.log('OK: fonte ajustada à largura e altura dos campos HEMOPA, incluindo datas e nomes longos.')
