const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {ultimasDuasDatasLaboratorioP6:selecionar}=load('lib/exames-automaticos-p6')
const b=(date,id)=>({date,id})
const ontem=[b('2026-12-17','rotina'),b('2026-12-17','troponina'),b('2026-12-17','outro')]
assert.deepEqual(selecionar([b('2026-12-16','antigo'),...ontem],'2026-12-18'),ontem)
const hoje=[b('2026-12-18','rotina-hoje'),b('2026-12-18','troponina-hoje')]
const mistura=[ontem[0],hoje[0],ontem[1],b('2026-12-16','antigo'),hoje[1],ontem[2]]
const atual=selecionar(mistura,'2026-12-18')
assert.deepEqual(atual.filter(b=>b.date==='2026-12-18'),hoje)
assert.deepEqual(atual.filter(b=>b.date==='2026-12-17'),ontem)
assert.equal(atual.length,5)
assert.equal(mistura.length,6)
assert.equal(selecionar([b('2026-12-16','antigo'),b('2026-12-19','futuro')],'2026-12-18').length,0)
assert.equal(selecionar([b('2026-11-30','virada')],'2026-12-01').length,1)
console.log('OK hoje/ontem por data da coleta, todas as linhas e pedidos, sem corte por posição.')
