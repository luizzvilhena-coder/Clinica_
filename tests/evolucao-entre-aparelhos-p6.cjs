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
const {comVersoesAnterioresP6}=load('lib/versoes-evolucao-p6')
const {preservarRegistrosMedicosP6}=load('lib/preservar-registros-medicos-p6')
test('plantões diferentes não misturam data, texto, id nem base gerada',()=>{
 const pc=estado('texto pc','09:10'),tablet=estado('texto tablet','09:15')
 const r=tablet.evolucoesRecentesP6[autor]
 r.data='2026-12-17';r.id='outra versão'
 for(const cache of [true,false]){
  for(const texto of ['texto pc','texto tablet']){
   r.texto=texto
   const novo=mesclarAlteracoesLocais(antes,pc,tablet,cache)
   assert.deepEqual(novo.evolucoesRecentesP6[autor],r)
   assert.equal(novo.evolucaoRascunhoP6,tablet.evolucaoRascunhoP6)
  }
 }
})
test('recuperação separada por autor guarda cinco textos distintos sem criar registros finalizados',()=>{
 let banco=estado('texto 0','08:00')
 banco.evolucoesRecentesP6.colega={...banco.evolucoesRecentesP6[autor],texto:'texto reservado',profissional:'Colega'}
 for(let i=1;i<=7;i++){
  const proximo=estado('texto '+i,'09:0'+i)
  proximo.evolucoesRecentesP6.colega=banco.evolucoesRecentesP6.colega
  banco=comVersoesAnterioresP6(banco,proximo)
  assert.equal(comVersoesAnterioresP6(banco,banco),banco)
 }
 assert.deepEqual(banco.versoesEvolucaoP6[autor].map(r=>r.texto),[6,5,4,3,2].map(i=>'texto '+i))
 assert.equal(banco.versoesEvolucaoP6.colega,undefined)
 assert.equal(banco.evolucoesEstruturadasP6,undefined)
 const voltou=comVersoesAnterioresP6(banco,estado('texto 5','09:08'))
 assert.deepEqual(voltou.versoesEvolucaoP6[autor].map(r=>r.texto),[7,6,4,3,2].map(i=>'texto '+i))
 assert.equal(banco.evolucoesRecentesP6[autor].texto,'texto 7')
})
test('não herda cópias, prescrições ou evoluções de outro paciente ou outra internação',()=>{
 const base={...antes,admissaoHospital:'2026-12-12',dataNascimento:'1980-01-02',prescricaoHistorico:[{id:'1'}],evolucoesEstruturadasP6:[{id:'2'}]}
 for(const troca of [{dataNascimento:'1981-01-01'},{prontuario:'OUTRO'},{nomeCompleto:'OUTRO'},{admissaoHospital:'2026-12-16'}]){
  const local={...base,...troca,versoesEvolucaoP6:{[autor]:[{texto:'indevido'}]}}
  delete local.evolucoesEstruturadasP6;delete local.prescricaoHistorico
  const final=preservarRegistrosMedicosP6(base,comVersoesAnterioresP6(base,local))
  assert.equal(final.versoesEvolucaoP6,undefined)
  assert.equal(final.prescricaoHistorico,undefined)
  assert.equal(final.evolucoesEstruturadasP6,undefined)
  const r=reconciliarSnapshot(base,local,base,true,false,true)
  assert.equal(r.pendente,false);assert.equal(r.resgatar,true);assert.equal(r.dados,base)
 }
})
test('o seletor de versões permite consultar uma cópia sem disparar nenhum salvamento',()=>{
 const ts=require('typescript'),fs=require('node:fs'),path=require('node:path')
 const fonte=fs.readFileSync(path.resolve(__dirname,'../components/uti/copia-local-evolucao-p6.tsx'),'utf8')
 const estado=[],modulo={exports:{}}
 let i=0
 const react={useState:inicial=>{const k=i++;if(!(k in estado))estado[k]=inicial;return [estado[k],v=>estado[k]=v]}}
 const js=ts.transpileModule(fonte,{fileName:'copia.tsx',compilerOptions:{module:1,target:99,jsx:4}}).outputText
 new Function('module','exports','require',js)(modulo,modulo.exports,p=>p==='react'?react:require(p))
 const itens=n=>!n||typeof n!=='object'?[]:[n,...[n.props?.children].flat(Infinity).flatMap(itens)]
 const render=versoes=>{i=0;return itens(modulo.exports.VersoesAnterioresP6({versoes}))}
 const lista=['tablet','PC'].map((texto,i)=>({texto,data,salvoEm:data+'T12:00:0'+i+'Z'}))
 assert.equal(render([]).length,0)
 const fechado=render(lista)
 assert.ok(!fechado.some(n=>n.type==='textarea'))
 fechado[0].props.onToggle({currentTarget:{open:true}})
 const campo=itens=>itens.find(n=>n.type==='textarea').props
 assert.equal(campo(render(lista)).value,'tablet')
 render(lista).find(n=>n.type==='select').props.onChange({target:{value:'1'}})
 const anterior=campo(render([lista[0]]))
 assert.equal(anterior.value,'PC');assert.equal(anterior.readOnly,true);assert.equal(anterior.onChange,undefined)
})
