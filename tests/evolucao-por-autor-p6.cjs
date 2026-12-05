const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {rascunhoDoAutorP6}=load('lib/evolucao-por-autor-p6.ts')
const s={prescricaoLivre:['Medicação compartilhada'],evolucaoRascunhoP6:'Narrativa de Luiz',evolucoesRecentesP6:{luiz:{id:'1',texto:'# EVOLUÇÃO\nNarrativa de Luiz',data:'2026-12-05',profissional:'Luiz',salvoEm:'2026-12-05T08:00:00Z'}},evolucoesEstruturadasP6:[{id:'hist',data:'2026-12-05',profissional:'Luiz',evolucao:'Narrativa antiga',textoCompleto:'# EVOLUÇÃO\nNarrativa antiga'}]}
const antes=JSON.stringify(s)
assert.equal(rascunhoDoAutorP6(s,'Colega','2026-12-05'),'')
assert.match(rascunhoDoAutorP6(s,' LUIZ ','2026-12-05'),/Narrativa de Luiz/)
assert.equal(rascunhoDoAutorP6(s,'Luiz','2026-12-06'),'')
assert.equal(JSON.stringify(s),antes)
const novo={...s,evolucoesRecentesP6:{...s.evolucoesRecentesP6,colega:{texto:'# EVOLUÇÃO\nNarrativa do colega',data:'2026-12-05'}}}
assert.match(rascunhoDoAutorP6(novo,'Luiz','2026-12-05'),/Narrativa de Luiz/)
assert.match(rascunhoDoAutorP6(novo,'Colega','2026-12-05'),/Narrativa do colega/)
assert.deepEqual(novo.prescricaoLivre,s.prescricaoLivre)
console.log('OK: evolução pessoal por profissional e dia; prescrição, histórico e rascunho do colega preservados.')

const {chaveAutorEvolucaoP6}=load('lib/evolucao-por-autor-p6.ts')
const homonimos={evolucoesRecentesP6:{'crm:PA:123':{data:'2026-12-05',texto:'PRIMEIRO'},'crm:PA:456':{data:'2026-12-05',texto:'SEGUNDO'}}}
assert.equal(rascunhoDoAutorP6(homonimos,'João Silva · CRM PA 123','2026-12-05'),'PRIMEIRO')
assert.equal(rascunhoDoAutorP6(homonimos,'João Silva · CRM PA 456','2026-12-05'),'SEGUNDO')
assert.equal(chaveAutorEvolucaoP6('Nome alterado · CRM PA 00123'),'crm:PA:123')
assert.notEqual(chaveAutorEvolucaoP6('João · CRM PA 123'),chaveAutorEvolucaoP6('João · CRM SP 123'))
const sessao=load('lib/profissional-cliente.ts')
sessao.prepararProfissionalDaSessao({modo:'profissional',perfil:{nomeProfissional:'João Silva',crmNumero:'123',crmUf:'PA'}})
assert.equal(sessao.rotuloProfissionalDaSessaoP6(),'João Silva · CRM PA 123')
console.log('OK: homônimos separados por CRM/UF usando a sessão, sem consulta adicional.')
