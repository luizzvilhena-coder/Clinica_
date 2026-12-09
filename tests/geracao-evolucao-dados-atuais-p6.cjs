const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),vm=require('node:vm')
const root=path.resolve(__dirname,'..'),cache=new Map()
function load(file){const base=path.resolve(root,file),f=[base,base+'.ts',base+'.tsx',base+'/index.ts'].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());if(!f)throw Error(file);if(f.endsWith('.css'))return {};if(f.endsWith('.json'))return JSON.parse(fs.readFileSync(f,'utf8'));if(cache.has(f))return cache.get(f).exports;const m={exports:{}};cache.set(f,m);new Function('module','exports','require',ts.transpileModule(fs.readFileSync(f,'utf8'),{fileName:f,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.resolve(path.dirname(f),p)):require(p));return m.exports}
const {createLeito,reconcileProblems}=load('lib/uti'),{identidadeCondutas}=load('lib/identidade-condutas'),{mesmoConteudoClinico}=load('lib/confirmar-salvamento'),{mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito')
const {gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo'),{narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6'),{substituirNarrativaEvolucaoP6}=load('lib/texto-comparativo-p6'),{atualizarCabecalhoEvolucaoMedicaP6}=load('lib/cabecalho-evolucao-p6')
const card=fs.readFileSync(path.join(root,'components/uti/leito-card.tsx'),'utf8'),evo=fs.readFileSync(process.env.P6_BASELINE_EVO||path.join(root,'components/uti/evolucao-completa-resumo.tsx'),'utf8')
function expr(source,name){const ast=ts.createSourceFile('c.tsx',source,99,true,4);let found;function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)===name)found=n.initializer.getText(ast);ts.forEachChild(n,visit)}visit(ast);assert.ok(found,name);return found}
const compile=(ctx,name,code)=>vm.runInContext(ts.transpileModule('globalThis.'+name+'='+code,{compilerOptions:{target:99}}).outputText,ctx)
class Evento extends Event{constructor(type,o){super(type);this.detail=o?.detail}}
global.CustomEvent=Evento
const clone=v=>JSON.parse(JSON.stringify(v))
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function cenario(origem,ajustar=()=>{}){
 const bus=new EventTarget();bus.setTimeout=setTimeout;global.window=bus
 const base={...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO A',prontuario:'TESTE-A',fc:'70',hb:'10',o2Sim:true,o2Interface:'Cateter Nasal',o2Litros:'2',evolucoesEstruturadasP6:[{id:'salva',data:'2026-12-06',evolucao:'HISTÓRICO PRESERVADO'}]}
 let liberar;const barreira=new Promise(r=>liberar=r),textos=[],avisos=[]
 const identidade=identidadeCondutas(1,'UTI',base),manual='# EVOLUÇÃO\nTEXTO MANUAL FICTÍCIO'
 const ctx={normalizarLeito:d=>d,Error,barreira,rotaSetor:url=>url,useCallback:fn=>fn,ativo:true,numero:1,setor:'UTI',hoje:'2026-12-07',hospital:'HOSPITAL TESTE',profissional:'TESTE',chaveBundle:undefined,identidade,premium:false,s:base,somenteLeitura:false,limpandoRef:{current:false},dirtyRef:{current:false},sendingRef:{current:false},stateRef:{current:base},editSeqRef:{current:0},metaIdentidade:{current:identidade},montado:{current:true},geracaoEmCurso:{current:false},edicoesTexto:{current:0},textoAtual:{current:manual},origemAtual:{current:manual},aguardandoEspelho:{current:null},ref:{current:null},j:{identidade},window:bus,localStorage:{setItem(){},removeItem(){}},CustomEvent:Evento,Date,Promise,JSON,setLimpezaAviso(){},setState(){},setSavedAt(){},setModifiedAt(){},setSyncStatus(){},identidadeCondutas,mesmoConteudoClinico,reconcileProblems,preservarRegistrosMedicosP6:load('lib/preservar-registros-medicos-p6').preservarRegistrosMedicosP6,marcarAlteracoesResumoP6:load('lib/carimbos-resumo-p6').marcarAlteracoesResumoP6,revisoesAtivasEvolucaoP6:load('lib/edicao-evolucao-p6').revisoesAtivasEvolucaoP6,sincronizarCamposTexto(){},sincronizarLeito:async()=>{ctx.sendingRef.current=true;await barreira;const remoto={...base,hb:'12'};ctx.stateRef.current=mesclarAlteracoesLocais(base,ctx.stateRef.current,remoto,false);ctx.banco=clone(ctx.stateRef.current);ctx.dirtyRef.current=false;ctx.sendingRef.current=false;return true},fetch:async()=>({ok:true,json:async()=>({dados:ctx.banco})}),setAviso:v=>avisos.push(v),confirmarSubstituicao:()=>true,prepararSubstituicao:()=>ctx.preparou=true,plantaoAtual:()=>({data:'2026-12-07',turno:'Diurno'}),narrativaEvolucaoP6,substituirNarrativaEvolucaoP6,configuracaoEvolucaoDoLeitoP6:()=>[],gerarTextoAtual:(s,data,setor,texto,_p,opcoes)=>gerarTextoEvolucaoResumo(s,data,setor,texto,false,opcoes),atualizarCabecalhoEvolucaoMedicaP6,aplicarTexto:valor=>{textos.push(valor);ctx.textoAtual.current=valor},enviar:()=>ctx.enviou=true}
 vm.createContext(ctx);compile(ctx,'update',expr(card,'update'));compile(ctx,'alterar',expr(card,'alterar'));compile(ctx,'confirmarSalvamento',expr(card,'confirmarSalvamento'));compile(ctx,'preparar',expr(card,'prepararGeracao'));compile(ctx,'dadosRecentes',expr(evo,'dadosRecentes'));compile(ctx,'gerar',expr(evo,'gerarEvolucao'))
 bus.addEventListener('uti:ler-leito-evolucao-diaria',e=>e.detail.receber(ctx.stateRef.current))
 bus.addEventListener('uti:preparar-geracao-evolucao',ctx.preparar)
 ctx.dadosConfirmadosGeracaoP6=load('lib/dados-geracao-evolucao-p6').dadosConfirmadosGeracaoP6
 ajustar(ctx)
 const editar=origem==='resumo'?ctx.alterar:ctx.update
 editar(s=>origem==='resumo'?{...s,o2Litros:'5'}:{...s,fc:'105'})
 return {ctx,textos,avisos,liberar,base,bus}
}
;(async()=>{
 for(const origem of (process.env.P6_ORIGEM?[process.env.P6_ORIGEM]:['resumo','card'])){
  const c=cenario(origem),pendente=c.ctx.gerar();await tick();assert.equal(c.textos.length,0,origem+': não gera antes da confirmação');assert.equal(c.ctx.preparou,undefined,'não apaga o texto nem os pendentes enquanto espera');c.liberar();await pendente
  assert.equal(c.textos.length,1,c.avisos.join(' | '));const texto=c.textos[0];assert.match(texto,/HB 12/);assert.doesNotMatch(texto,/HB 10/);assert.match(texto,/TEXTO MANUAL FICTÍCIO/)
  if(origem==='card'){assert.match(texto,/FC: 105/);assert.doesNotMatch(texto,/FC: 70/)}else{assert.match(texto,/5 L\/min/i);assert.doesNotMatch(texto,/2 L\/min/i)}
  assert.deepEqual(c.ctx.stateRef.current.evolucoesEstruturadasP6,c.base.evolucoesEstruturadasP6)
  console.log('OK fluxo '+origem+': valor editado e laboratório recebido durante a gravação presentes, sem valor antigo atual; narrativa e histórico preservados.')
 }
 const aParte=cenario('card',ctx=>{
  const atual=ctx.stateRef.current
  ctx.stateRef.current={...atual,
   hdaP6:'HISTÓRIA FICTÍCIA DO PACIENTE',estadoGeralP6:'regular',sexo:'Masculino',
   o2Sim:false,confirmacoes:{...atual.confirmacoes,o2:true},fr:'18',dvaSim:true,
   dva:{...atual.dva,noradrenalina:{on:true,conc:'',vazao:'4'}},
   labHistory:[{date:ctx.hoje,values:{hb:'8,3'},text:'HB 8,3'}],
  }
  ctx.evolutionText=load('components/uti/evolucao-plantao').evolutionText
  ctx.setEvolucaoAParte=valor=>{ctx.previa=valor}
  ctx.confirmarSubstituicao=()=>{throw new Error('A prévia não pede substituição')}
 })
 const geracaoAParte=aParte.ctx.gerar(true);await tick()
 assert.equal(aParte.ctx.previa,undefined,'espera a confirmação dos dados')
 aParte.liberar();await geracaoAParte
 assert.equal(aParte.ctx.previa.identidade,aParte.ctx.identidade)
 const narrativa=aParte.ctx.previa.texto
 assert.equal(narrativa,aParte.ctx.evolutionText(aParte.ctx.stateRef.current,aParte.ctx.hoje,'UTI'))
 assert.match(narrativa,/^PACIENTE EM REGULAR ESTADO GERAL, EM AR AMBIENTE/)
 assert.match(narrativa,/EM USO DE NORADRENALINA/)
 assert.match(narrativa,/AOS CONTROLES: 105, FR 18 IRPM/)
 assert.match(narrativa,/AO LABORATÓRIO: ANEMIA 8,3/)
 assert.doesNotMatch(narrativa,/#|HISTÓRIA FICTÍCIA|TEXTO MANUAL FICTÍCIO/)
 assert.equal(aParte.ctx.textoAtual.current,'# EVOLUÇÃO\nTEXTO MANUAL FICTÍCIO')
 assert.equal(aParte.ctx.preparou,undefined)
 assert.equal(aParte.textos.length,0)
 assert.equal(aParte.ctx.enviou,undefined)
 assert.deepEqual(aParte.ctx.stateRef.current.evolucoesEstruturadasP6,aParte.base.evolucoesEstruturadasP6)
 console.log('OK: evolução à parte usa somente a descrição clínica com os exames e preserva o editor e o histórico.')
 let c=cenario('card',ctx=>ctx.confirmarSalvamento=async()=>false);await c.ctx.gerar();assert.equal(c.textos.length,0);assert.equal(c.ctx.preparou,undefined);assert.match(c.avisos.at(-1),/salvamento/)
 c=cenario('resumo');c.bus.removeEventListener('uti:preparar-geracao-evolucao',c.ctx.preparar);await c.ctx.gerar();assert.equal(c.textos.length,0);assert.match(c.avisos.at(-1),/indisponível/)
 c=cenario('card');let espera=c.ctx.gerar();await tick();c.ctx.metaIdentidade.current='OUTRO LEITO';c.liberar();await espera;assert.equal(c.textos.length,0)
 c=cenario('resumo',ctx=>ctx.confirmarSalvamento=async()=>{await ctx.barreira;return true});espera=c.ctx.gerar();await tick();c.ctx.stateRef.current={...c.ctx.stateRef.current,nomeCompleto:'PACIENTE FICTÍCIO B',prontuario:'TESTE-B'};c.ctx.confirmarSalvamento=async()=>false;c.liberar();c.ctx.ativo=false;await espera;assert.equal(c.textos.length,0)
 c=cenario('card');espera=c.ctx.gerar();await tick();c.ctx.edicoesTexto.current++;c.ctx.textoAtual.current+='\nDIGITAÇÃO DURANTE ESPERA';c.liberar();await espera;assert.equal(c.textos.length,0);assert.match(c.ctx.textoAtual.current,/DIGITAÇÃO DURANTE ESPERA/)
 c=cenario('resumo',ctx=>ctx.confirmarSubstituicao=()=>false);espera=c.ctx.gerar();c.liberar();await espera;assert.equal(c.textos.length,0)
 c=cenario('card');espera=c.ctx.gerar();await tick();c.liberar();await espera;const outro=cenario('card');outro.ctx.stateRef.current={...outro.ctx.stateRef.current,nomeCompleto:'PACIENTE FICTÍCIO B',prontuario:'TESTE-B',fc:'88',hb:'14'};outro.ctx.metaIdentidade.current=identidadeCondutas(2,'UTI',outro.ctx.stateRef.current);await outro.ctx.gerar();assert.equal(outro.textos.length,0,'snapshot de outro paciente é recusado')
 const segundo=cenario('resumo',ctx=>{
  ctx.numero=2;ctx.stateRef.current={...createLeito(),nomeCompleto:'PACIENTE FICTÍCIO B',prontuario:'TESTE-B',fc:'88',hb:'14'}
  ctx.identidade=identidadeCondutas(2,'UTI',ctx.stateRef.current);ctx.metaIdentidade.current=ctx.identidade;ctx.j.identidade=ctx.identidade
  ctx.sincronizarLeito=async()=>{await ctx.barreira;ctx.banco=clone(ctx.stateRef.current);ctx.dirtyRef.current=false;ctx.sendingRef.current=false;return true}
 });const geracaoB=segundo.ctx.gerar();segundo.liberar();await geracaoB
 assert.equal(segundo.textos.length,1);assert.match(segundo.textos[0],/FC: 88/);assert.match(segundo.textos[0],/HB 14/);assert.doesNotMatch(segundo.textos[0],/FC: 105|HB 12|P\.F\.A\./)
 console.log('OK: leito B gerado com seus próprios dados; falha, editor ausente, troca de paciente, edição durante espera e cancelamento não sobrescrevem a evolução.')
})().catch(e=>{console.error(e);process.exitCode=1})
