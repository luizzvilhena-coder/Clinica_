const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti.ts')
const {listarPerfisP6,mapaPerfisP6,reordenarPerfisP6,rotuloPassagemPerfilP6}=load('lib/perfil-paciente-p6.ts')
const paciente=(nome,perfil)=>({...createLeito(),nomeCompleto:nome,...(perfil?{perfilPacienteP6:perfil}:{})})
let leitos={
 1:paciente('PACIENTE A',{categoria:'instavel',ordem:1}),
 2:paciente('PACIENTE B',{categoria:'instavel',ordem:2}),
 3:paciente('PACIENTE C',{categoria:'observacao',ordem:1}),
 4:paciente('PACIENTE D',{categoria:'estavel',ordem:1}),
 5:paciente('PACIENTE E'),
}
assert.deepEqual(listarPerfisP6(leitos).map(x=>[x.leito,x.ordemGrupo,x.ordemGeral]),[[1,1,1],[2,2,2],[3,1,3],[4,1,4]])
assert.equal(rotuloPassagemPerfilP6(mapaPerfisP6(leitos)[1]),'Instável 1')
assert.equal(rotuloPassagemPerfilP6(mapaPerfisP6(leitos)[3]),'Observação 1')
assert.equal(rotuloPassagemPerfilP6(mapaPerfisP6(leitos)[4]),'Estável 1')
const aplicar=(alteracoes)=>{for(const item of alteracoes){leitos[item.leito]={...leitos[item.leito],perfilPacienteP6:item.perfil||undefined}}}
aplicar(reordenarPerfisP6(leitos,2,'instavel',1))
assert.deepEqual(listarPerfisP6(leitos).slice(0,2).map(x=>[x.leito,x.ordemGrupo]),[[2,1],[1,2]],'inserir em primeiro desloca pacientes posteriores')
aplicar(reordenarPerfisP6(leitos,3,'instavel',2))
assert.deepEqual(listarPerfisP6(leitos).slice(0,3).map(x=>[x.leito,x.ordemGrupo]),[[2,1],[3,2],[1,3]])
assert.equal(mapaPerfisP6(leitos)[4].ordemGeral,4,'estável recebe número geral após os instáveis')
aplicar(reordenarPerfisP6(leitos,2,null,1))
assert.deepEqual(listarPerfisP6(leitos).slice(0,2).map(x=>[x.leito,x.ordemGrupo]),[[3,1],[1,2]],'retirar categoria renumera grupo')
assert.equal(leitos[2].perfilPacienteP6,undefined)
aplicar(reordenarPerfisP6(leitos,5,'observacao',1))
assert.equal(mapaPerfisP6(leitos)[5].ordemGrupo,1)
assert.equal(mapaPerfisP6(leitos)[5].ordemGeral,3)
assert.deepEqual(reordenarPerfisP6(leitos,7,'estavel',1),[],'leito sem identificação não pode receber perfil')
console.log('OK: perfis reordenados por gravidade e posição dentro do grupo, com numeração própria para a passagem de plantão.')
