const assert=require('node:assert/strict'),{test}=require('node:test')
const {resultadosDisponiveisLaboratorioP6:selecionar,consultarDataLaboratorioP6:consultar,ultimaDataResultadoLaboratorioP6:ultima}=require('../lib/datas-disponiveis-laboratorio-p6.ts')
const b=(date,id)=>({date,id}),hoje='2026-12-24'
test('hoje e ontem preservam todas as linhas e excluem datas antigas',()=>{
 const blocos=[b('2026-12-23','rotina'),b('2026-12-24','atual'),b('2026-12-23','troponina'),b('2026-12-21','antigo')]
 assert.deepEqual(selecionar(blocos,hoje).map(b=>b.id),['atual','rotina','troponina'])
 assert.equal(blocos.length,4)
})
test('sem resultados hoje/ontem traz todas as coletas do último dia, mantendo a data real',()=>{
 const blocos=[b('2026-12-20','antigo'),b('2026-12-21','rotina'),b('2026-12-21','troponina')]
 assert.deepEqual(selecionar(blocos,hoje).map(b=>b.id),['rotina','troponina'])
 assert.equal(ultima(blocos,hoje),'2026-12-21')
})
test('não apresenta datas futuras, inválidas ou inventadas',()=>{
 assert.deepEqual(selecionar([b('2026-12-25','futuro'),b('2026-11-31','invalido'),b('21/12/2026','formato')],hoje),[])
 assert.equal(ultima([],hoje),'')
 assert.equal(ultima([b('2026-12-21','salvo'),b('2026-12-25','futuro')],hoje),'2026-12-21')
})
test('percorre pendências recentes até achar o último dia liberado e completa esse dia',()=>{
 assert.equal(consultar('2026-12-21',hoje,[]),true)
 const liberados=[b('2026-12-21','rotina')]
 assert.equal(consultar('2026-12-21',hoje,liberados),true)
 assert.equal(consultar('2026-12-22',hoje,liberados),true)
 assert.equal(consultar('2026-12-20',hoje,liberados),false)
 assert.equal(consultar('2026-12-21',hoje,[b('2026-12-23','liberado-ontem')]),false)
 assert.equal(consultar('2026-12-25',hoje,[]),false)
})
test('considera a virada do mês e do ano',()=>{
 assert.deepEqual(selecionar([b('2026-12-31','ontem'),b('2026-12-30','anterior')],'2027-01-01').map(b=>b.id),['ontem'])
})
