const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),vm=require('node:vm')
const root=path.resolve(__dirname,'..'),load=require('./helpers/carregar-ts.cjs')(root)
const {createLeito,reconcileProblems}=load('lib/uti'),{identidadeCondutas}=load('lib/identidade-condutas')
const {gerarBaseCardsEvolucaoP6}=load('components/uti/evolucao-completa-resumo')
const {evolutionText,narrativaAutomaticaP6}=load('components/uti/evolucao-plantao')
const {narrativaEvolucaoP6:narrativa}=load('lib/narrativa-evolucao-p6')
const card=fs.readFileSync(path.join(root,'components/uti/leito-card.tsx'),'utf8'),evo=fs.readFileSync(process.env.P6_BASELINE_EVO||path.join(root,'components/uti/evolucao-completa-resumo.tsx'),'utf8')
function expr(source,name){const ast=ts.createSourceFile('c.tsx',source,99,true,4);let found;function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)===name)found=n.initializer.getText(ast);ts.forEachChild(n,visit)}visit(ast);assert.ok(found,name);return found}
const compile=(ctx,name,code)=>vm.runInContext(ts.transpileModule('globalThis.'+name+'='+code,{compilerOptions:{target:99}}).outputText,ctx)
class Evento extends Event{constructor(type,o){super(type);this.detail=o?.detail}}
global.CustomEvent=Evento
const data='2026-12-07'
function cenario(origem,numero=1){
 const bus=new EventTarget();global.window=bus
 const base={...createLeito(),idade:'49',sexo:'Masculino',nomeCompleto:'FICTÍCIO '+numero,prontuario:'TESTE-'+numero,
  configuracaoEvolucaoP6:{excluidos:[]},fc:'70',o2Sim:true,o2Interface:'Cateter Nasal',o2Litros:'2',
  labHistory:[{date:data,values:{hb:'10'},text:'HB 10'}],evolucaoRascunhoP6:'TEXTO MANUAL FICTÍCIO',
  evolucoesEstruturadasP6:[{id:'salva',data:'2026-12-06',evolucao:'HISTÓRICO PRESERVADO'}]}
 const identidade=identidadeCondutas(numero,'UTI',base)
 const gerarDosCards=d=>gerarBaseCardsEvolucaoP6(d,data,'UTI',numero,'TESTE',false)
 const inicial=gerarDosCards(base),manual=inicial+'\n\n# NOTA LIVRE\nNÃO APAGAR'
 const textos=[],avisos=[]
 const ref=current=>({current})
 const ctx={numero,identidade,setor:'UTI',hoje:data,ativo:true,somenteLeitura:false,premium:false,Error,Date,window:bus,CustomEvent:Evento,
  useCallback:f=>f,metaIdentidade:ref(identidade),montado:ref(true),stateRef:ref(base),textoAtual:ref(manual),
  fonteInicial:ref(base),geracaoEmCurso:ref(false),aguardandoEspelho:ref(null),limpandoRef:ref(false),timer:ref(null),pendente:ref(null),
  baseEdicao:ref(manual),baseGerada:ref(inicial),editSeqRef:ref(0),dirtyRef:ref(false),ref:ref(null),j:{identidade},s:base,
  localStorage:{setItem(){}},setLimpezaAviso(){},setState(){},setSavedAt(){},setModifiedAt(){},setSyncStatus(){},sincronizarCamposTexto(){},
  identidadeCondutas,reconcileProblems,gerarDosCards,narrativaAutomaticaP6,plantaoAtual:()=>({data}),
  ...load('lib/preservar-registros-medicos-p6'),...load('lib/carimbos-resumo-p6'),...load('lib/atualizacao-evolucao-p6'),
  ...load('lib/controles-dispositivos-p6'),...load('lib/dados-geracao-evolucao-p6'),
  setAviso:v=>avisos.push(v),aplicarTexto:v=>{textos.push(v);ctx.textoAtual.current=v},enviar:v=>ctx.enviou=v,setEvolucaoAParte:v=>ctx.previa=v}
 vm.createContext(ctx)
 for(const [nome,varNome] of [['update','update'],['alterar','alterar'],['preparar','prepararGeracao']])compile(ctx,nome,expr(card,varNome))
 compile(ctx,'dadosRecentes',expr(evo,'dadosRecentes'));compile(ctx,'gerar',expr(evo,'gerarEvolucao'))
 bus.addEventListener('uti:ler-leito-evolucao-diaria',e=>e.detail.receber(ctx.stateRef.current))
 bus.addEventListener('uti:preparar-geracao-evolucao',ctx.preparar)
 const editar=origem==='resumo'?ctx.alterar:ctx.update
 editar(d=>({...d,fc:numero===1?'105':'88',o2Litros:'5',labHistory:[{date:data,values:{hb:'12'},text:'HB 12'}]}))
 return {ctx,avisos,base,textos,bus,manual}
}
;(async()=>{
 for(const origem of ['resumo','card']){
  const {ctx,textos,avisos,base}=cenario(origem)
  await ctx.gerar()
  assert.equal(textos.length,1,avisos.join(' | '))
  const texto=textos[0]
  assert.match(texto,/HB 12/);assert.doesNotMatch(texto,/HB 10/);assert.match(texto,/TEXTO MANUAL FICTÍCIO/)
  assert.match(texto,/NÃO APAGAR/);assert.match(texto,/FC: 105/);assert.doesNotMatch(texto,/FC: 70/);assert.match(texto,/5 L\/min/i)
  assert.equal(ctx.enviou,texto)
  assert.deepEqual(ctx.stateRef.current.evolucoesEstruturadasP6,base.evolucoesEstruturadasP6)
 }
 // Os dois botões leem o mesmo leito. A segunda medida substitui a primeira
 // mesmo se o rascunho espelhado ainda contiver a narrativa anterior.
 {
  const {ctx,base}=cenario('resumo')
  ctx.premium=true
  ctx.gerarDosCards=d=>gerarBaseCardsEvolucaoP6(d,data,'UTI',1,'TESTE',true)
  ctx.baseGerada.current=ctx.gerarDosCards(base)
  ctx.textoAtual.current='# EVOLUÇÃO\n- \n\n# CONDUTAS\nManter anotação manual'
  for(const volume of ['850','0','320']){
   ctx.update(d=>({...d,svdDebito:volume,p6Integracoes:{diureseHoras:'12'},evolucaoRascunhoP6:narrativa(ctx.textoAtual.current)}))
   await ctx.gerar(true)
   assert.ok(ctx.previa.texto.includes('DIURESE DE '+volume+' ML EM 12 H'))
   await ctx.gerar()
   assert.equal(narrativa(ctx.textoAtual.current),ctx.previa.texto)
   assert.match(ctx.textoAtual.current,/Manter anotação manual/)
  }
  ctx.textoAtual.current=ctx.textoAtual.current.replace(ctx.previa.texto,'Evolução escrita manualmente')
  await ctx.gerar()
  assert.equal(narrativa(ctx.textoAtual.current),'Evolução escrita manualmente')
 }
 const {ctx,manual}=cenario('card')
 ctx.premium=true
 await ctx.gerar(true)
 assert.equal(ctx.previa.identidade,ctx.identidade)
 assert.equal(ctx.previa.texto,evolutionText(ctx.stateRef.current,data,'UTI','achados'))
 assert.match(ctx.previa.texto,/AO LABORATÓRIO, ANEMIA \(HB 12 g\/dL\)/)
 assert.doesNotMatch(ctx.previa.texto,/Hb 10|HB 10|HEMOGRAMA:/)
 assert.doesNotMatch(ctx.previa.texto,/#|TEXTO MANUAL FICTÍCIO/)
 assert.equal(ctx.textoAtual.current,manual);assert.equal(ctx.enviou,undefined)
 for(const tipo of ['outro leito','outro paciente','edição','falha','editor desmontado']){
  const c=cenario('resumo')
  if(tipo==='outro paciente')c.ctx.stateRef.current={...c.base,prontuario:'OUTRO'}
  if(tipo==='falha')c.ctx.dadosConfirmadosGeracaoP6=async()=>{throw Error('indisponível')}
  const pronto=c.ctx.gerar()
  if(tipo==='outro leito')c.ctx.metaIdentidade.current='OUTRO'
  if(tipo==='edição')c.ctx.textoAtual.current+='\nDIGITAÇÃO DURANTE ESPERA'
  if(tipo==='editor desmontado')c.ctx.montado.current=false
  await pronto
  assert.equal(c.textos.length,0,tipo);assert.equal(c.ctx.enviou,undefined)
  assert.equal(c.ctx.textoAtual.current,c.manual+(tipo==='edição'?'\nDIGITAÇÃO DURANTE ESPERA':''))
 }
 const outro=cenario('resumo',2)
 await outro.ctx.gerar()
 assert.match(outro.textos[0],/FC: 88/);assert.doesNotMatch(outro.textos[0],/FC: 105/)
 console.log('Dados locais atuais no card e resumo, geração à parte, histórico, edição durante a espera e isolamento dos leitos.')
})().catch(e=>{console.error(e);process.exitCode=1})
