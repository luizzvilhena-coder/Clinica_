const assert=require('node:assert/strict')
const {test}=require('node:test')
const {proximaUnidadeLaboratorioP6:proxima}=require('./helpers/carregar-ts.cjs')()('lib/unidade-consulta-laboratorio-p6')
const {manterConsultaAtivaP6}=require('../lib/continuidade-exames-p6.ts')
test('cadastro ausente no Pinotti tenta Guamá uma única vez',()=>{
 const primeira=proxima('cadastro-ausente','2337339')
 assert.equal(primeira.proxima,'2694778');assert.deepEqual(primeira.tentadas,['2337339'])
 const segunda=proxima('cadastro-ausente',primeira.proxima,primeira.tentadas)
 assert.equal(segunda.proxima,null);assert.deepEqual(segunda.tentadas,['2337339','2694778'])
})
test('ausência de exames, pendência e divergência de identificação não trocam a conta',()=>{
 for(const estado of ['sem-exames','pendente','nome','nascimento','nascimentoCadastro','nomeCadastro','unidade','cabecalho','duplicado','liberado'])assert.equal(proxima(estado,'2337339').proxima,null,estado)
 assert.equal(proxima('cadastro-ausente','2694778').proxima,'2337339')
})
test('retomada muda só a conta consultada e conserva a identificação solicitada',async()=>{
 let agora=100000,c={identidade:'PACIENTE SINTETICO',unidade:'2337339',estado:'fila',solicitadoEm:1},consultas=[]
 await manterConsultaAtivaP6({limite:400000,agora:()=>agora,ler:async()=>c,aguardar:async ms=>{agora+=ms},
 executar:async()=>{
  const origem=c.unidadeConsultada||c.unidade;consultas.push(origem)
  if(origem==='2337339'){
   const r=proxima('cadastro-ausente',origem,c.unidadesTentadas)
   c={...c,estado:'parcial',solicitadoEm:++agora,unidadeConsultada:r.proxima,unidadesTentadas:r.tentadas}
  }else c={...c,estado:'atualizado',solicitadoEm:++agora,laboratorio:[{id:'coleta-validada'}]}
  return c.solicitadoEm
 },preparar:async()=>c={...c,estado:'fila',solicitadoEm:++agora}})
 assert.deepEqual(consultas,['2337339','2694778']);assert.equal(c.estado,'atualizado');assert.equal(c.unidade,'2337339');assert.equal(c.unidadeConsultada,'2694778');assert.equal(c.laboratorio[0].id,'coleta-validada')
})
