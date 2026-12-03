const assert=require('node:assert/strict')
const {lerCadastroLocal}=require('./helpers/carregar-ts.cjs')()('lib/cadastro-local')
const ficha=[
 'ANA MARIA DE SOUZA - IDADE: 0 ANOS.',
 'PRONTUÁRIO/B.E: 7654321.7 ENFERMARIA:_______________ LEITO:________ ENTRADA: 02/12/2026 17:34:28',
 'DATA NASC: 05/12/2025 PESO:______',
 'HIPÓTESE/DIAGNÓSTICO:________________________________________________________________',
 'COMORBIDADES:________________________________ ALERGIA:________________',
 'CARTÃO SUS: 123456789012345',
]
function conferir(texto){
 const r=lerCadastroLocal(texto,2026)
 assert.equal(r.nome,'ANA MARIA DE SOUZA')
 assert.equal(r.idade,'0')
 assert.equal(r.nascimento,'2025-12-05')
 assert.equal(r.prontuario,'7654321.7')
 assert.equal(r.cartaoSus,'123456789012345')
 assert.equal(r.admissao,'2026-12-02')
 assert.equal(r.admissaoExplicita,'2026-12-02')
 assert.equal(r.diagnostico,'')
 assert.equal(r.nomeMae,'')
}
conferir(ficha.join('\n'))
conferir(ficha.join(' '))
conferir([ficha[5],ficha[2],ficha[0],ficha[4],ficha[1],ficha[3]].join('\n'))
conferir(ficha.join('\n').replaceAll(':','：'))
const semNascimento=lerCadastroLocal(ficha.filter(l=>!l.startsWith('DATA NASC')).join('\n'),2026)
assert.equal(semNascimento.nascimento,'')
assert.equal(semNascimento.idade,'0')
for(const rotulo of ['DATA NASC','DATA DE NASCIMENTO','DT. NASC.','DN','NASC.']){
 assert.equal(lerCadastroLocal('NOME DO PACIENTE: ANA MARIA DE SOUZA\n'+rotulo+': 05/12/2025',2026).nascimento,'2025-12-05',rotulo)
}
assert.equal(lerCadastroLocal('NOME: ANA MARIA DE SOUZA\nDATA NASC: 31/02/2025',2026).nascimento,'')
console.log('OK: ficha com campos na mesma linha, fora de ordem, idade zero, DATA NASC, prontuário/B.E e CNS; campos vazios e datas inválidas não inventados.')
