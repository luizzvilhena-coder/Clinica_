const assert=require('node:assert/strict'),{test}=require('node:test')
const load=require('./helpers/carregar-ts.cjs')()
const {evolucaoDoAutorP6,chaveAutorEvolucaoP6}=load('lib/evolucao-por-autor-p6')
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6')
const {mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito')
const {atualizarEvolucaoConfirmadaP6}=load('lib/evolucao-confirmada-p6')
const {reconciliarSnapshot}=load('lib/sincronizacao-leito')
const {removerRascunhoConfirmadoP6}=load('components/uti/copia-local-evolucao-p6')
const profissional='Teste · CRM PA 00042',autor=chaveAutorEvolucaoP6(profissional),data='2026-12-16'
function estado(texto,em){
 return {nomeCompleto:'Paciente fictício',prontuario:'TESTE',evolucaoRascunhoP6:narrativaEvolucaoP6(texto),evolucoesRecentesP6:{[autor]:{id:'1',texto,profissional,data,salvoEm:em,baseGerada:'base '+em}}}
}
const antes=estado('# EVOLUÇÃO\n- Antiga','08:00')
test('a confirmação do editor completo não reescreve o que o tablet enviou',()=>{
 for(const t of ['texto livre','# EVOLUÇÃO\n- Exame do dia','# EVOLUÇÃO\n- Texto\n\n# NOTA\nDescrição','']){
  const tablet=estado(t,'09:00')
  const salvo=atualizarEvolucaoConfirmadaP6(antes,tablet,autor,data,()=> 'outra base')
  assert.deepEqual(salvo,tablet)
  const pc=reconciliarSnapshot(antes,antes,salvo,false,false).dados
  assert.equal(evolucaoDoAutorP6(pc,'Outro nome · CRM PA 42',data).texto,t)
  assert.equal(evolucaoDoAutorP6(pc,'Outro profissional',data).texto,'')
 }
})
test('um conflito na mesma evolução conserva o documento do servidor inteiro e mescla campos independentes',()=>{
 const tablet=estado('# EVOLUÇÃO\n- Do tablet','09:00')
 const pc={...estado('# EVOLUÇÃO\n- Do PC','09:01'),peso:'70'}
 pc.evolucoesRecentesP6.colega={...pc.evolucoesRecentesP6[autor],texto:'Outro autor'}
 for(const cache of [true,false]){
  const novo=mesclarAlteracoesLocais(antes,pc,tablet,cache)
  assert.deepEqual(novo.evolucoesRecentesP6[autor],tablet.evolucoesRecentesP6[autor])
  assert.equal(novo.evolucaoRascunhoP6,tablet.evolucaoRascunhoP6)
  assert.equal(novo.peso,'70')
  assert.equal(novo.evolucoesRecentesP6.colega.texto,'Outro autor')
 }
 const independente=mesclarAlteracoesLocais(antes,pc,{...antes,fc:'90'})
 assert.equal(independente.fc,'90')
 assert.equal(independente.evolucoesRecentesP6[autor].texto,pc.evolucoesRecentesP6[autor].texto)
})
test('retorno atrasado de um salvamento não apaga edição mais recente',()=>{
 const anterior=global.localStorage,map=new Map([['editor','B']])
 global.localStorage={getItem:k=>map.get(k),removeItem:k=>map.delete(k)}
 try{
  removerRascunhoConfirmadoP6('editor','A')
  assert.equal(map.get('editor'),'B')
  removerRascunhoConfirmadoP6('editor','B')
  assert.equal(map.size,0)
 }finally{global.localStorage=anterior}
})
