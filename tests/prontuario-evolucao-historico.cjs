const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const load=require('./helpers/carregar-ts.cjs')();
const {createLeito}=load('lib/uti'),{textosComparativosP6,substituirNarrativaEvolucaoP6}=load('lib/texto-comparativo-p6');
const {gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo');
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6');
const data='2026-12-03';
const vazio=createLeito(),modelo=gerarTextoEvolucaoResumo(vazio,data,'UTI','',false,{topicosExcluidos:[]});
for(const t of ['HDA','ADMISSÕES','EVOLUÇÃO','EXAME FÍSICO','SINAIS VITAIS','HEMODIÁLISE','PRESCRIÇÃO','CONDUTA'])assert(modelo.includes('# '+t),t);
assert.doesNotMatch(modelo,/- AC: BCNF/,'não inventar exame físico em uma ficha vazia');assert.equal(vazio.examesFisicosP6,undefined);
assert.match(gerarTextoEvolucaoResumo({...vazio,examesFisicosP6:[{cardiovascular:'BCNF'}]},data,'UTI','',false),/AC: BCNF/);
const anterior='# HDA\nHISTÓRIA\n\n# EVOLUÇÃO\nTEXTO ANTIGO\n\n# EXAME FÍSICO\nACHADOS\n\n# CONDUTA\nPLANO\n\n# BUNDLE DE UTI\nAUTOMÁTICO';
const novo=substituirNarrativaEvolucaoP6(anterior,'EVOLUÇÃO DO DIA');assert.equal(narrativaEvolucaoP6(novo),'EVOLUÇÃO DO DIA');assert(novo.endsWith('# EXAME FÍSICO\nACHADOS\n\n# CONDUTA\nPLANO\n\n# BUNDLE DE UTI\nAUTOMÁTICO'));assert(!novo.includes('TEXTO ANTIGO'));
assert(substituirNarrativaEvolucaoP6('# HDA\nHISTÓRIA','NOVA').includes('# EVOLUÇÃO\nNOVA'));
assert.equal(substituirNarrativaEvolucaoP6('NARRATIVA ANTIGA','NOVA'),'# EVOLUÇÃO\nNOVA');assert.match(substituirNarrativaEvolucaoP6('#EVOLUÇÃO\nANTIGA\n#CONDUTA\nPLANO','NOVA'),/#CONDUTA\nPLANO$/);
const s={...createLeito(),evolucoesEstruturadasP6:[{id:'1',data:'2026-12-01',salvoEm:'2026-12-01T12:00:00Z',evolucao:'CORPO ANTIGO',hda:'HDA ANTIGA',exameFisico:'ACHADOS ANTIGOS'},{id:'2',data:'2026-12-02',salvoEm:'2026-12-02T12:00:00Z',evolucao:'CORPO',textoCompleto:anterior}],evolucoesClinicasP6:[{data:'2026-11-30',texto:'LEGADO'}],evolucoesComparativasP6:[{id:'colada',data:'2026-11-20',salvoEm:'2026-12-03T12:00:00Z',texto:'TEXTO COLADO INTEGRAL'}]};
const antes=structuredClone(s),textos=textosComparativosP6(s).filter(e=>e.tipo==='evolucao');assert.equal(textos.length,4);assert.equal(textos[0].id,'evolucao-colada:colada');assert.equal(textos.find(e=>e.id==='evolucao-salva:2').texto,anterior);assert.match(textos.find(e=>e.id==='evolucao-salva:1').texto,/# HDA\nHDA ANTIGA/);assert.deepEqual(s,antes);
const semDuplicata={...s,evolucaoAtualComparativaP6:{...s.evolucoesComparativasP6[0]}};assert.equal(textosComparativosP6(semDuplicata).filter(e=>e.tipo==='evolucao').length,4);

const {EscolherTextoComparativoP6}=load('components/uti/texto-comparativo-p6');const html=renderToStaticMarkup(React.createElement(EscolherTextoComparativoP6,{s,onEscolher:()=>{},onAdicionar:async()=>true}));for(const label of ['Evoluções da data','Adicionar nova evolução'])assert(html.includes(label),label);assert(!html.includes('Buscar por data'));
const {EvolucaoClinicaP6}=load('components/uti/sections/evolucao-clinica-p6');const central=renderToStaticMarkup(React.createElement(EvolucaoClinicaP6,{s:vazio,numero:1,hoje:data,update:()=>{},documentos:'IMPRESSOS'}));assert(central.includes('Evolução'));assert(central.includes('Impressos médicos'));assert(!central.includes('HDA e admissões'));assert(!central.includes('Exame físico'));
const fonte=fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8');
// A geração incremental é testada em geracao-evolucao-dados-atuais-p6.
// Só a substituição da narrativa diária pede confirmação.
const inicio=fonte.indexOf(' const abrirEvolucaoDoDia=()=>'),fim=fonte.indexOf('\n }',inicio)+3
assert(inicio>0&&fim>inicio)
let texto=anterior,confirmar=false,eventos=[]
const ctx={ref:{current:null},somenteLeitura:false,premium:true,textoAtual:{current:texto},window:{confirm:()=>confirmar},timer:{current:null},pendente:{current:null},plantaoAtual:()=>({data}),dadosRecentes:()=>vazio,concluirEdicao(){},setor:'UTI',narrativaEvolucaoP6,substituirNarrativaEvolucaoP6,evolutionText:()=>'DESCRIÇÃO DO DIA',aplicarTexto:t=>texto=t,enviarRascunho:t=>eventos.push(t),setAviso(){},fecharMetas(){},setMetasPrompt(){},textoMetasSemIdentificacaoP6:()=>'',profissional:'Teste',identidade:'A'}
vm.createContext(ctx);vm.runInContext(ts.transpileModule(fonte.slice(inicio,fim)+';globalThis.dia=abrirEvolucaoDoDia',{compilerOptions:{target:99}}).outputText,ctx)
ctx.dia();assert.equal(texto,anterior);assert.equal(eventos.length,0)
confirmar=true;ctx.dia();assert.equal(narrativaEvolucaoP6(texto),'DESCRIÇÃO DO DIA');assert.ok(texto.includes('ACHADOS'));assert.deepEqual(eventos,[texto])

;(async()=>{
const fonte=fs.readFileSync('components/uti/leito-card.tsx','utf8');let dados={...createLeito(),prontuario:'A'},resultado;
const contexto={chaveAutorEvolucaoP6:load('lib/evolucao-por-autor-p6').chaveAutorEvolucaoP6,dirtyRef:{current:false},sendingRef:{current:null},readyRef:{current:true},numero:1,setor:'UTI',hoje:data,somenteLeitura:false,limpandoRef:{current:false},identidadeCondutas:(n,s,d)=>d.prontuario,stateRef:{current:dados},crypto:require('node:crypto').webcrypto,Date,plantaoAtual:()=>({data}),narrativaEvolucaoP6,aplicarEdicaoTextoEvolucaoP6:load('lib/edicao-evolucao-p6').aplicarEdicaoTextoEvolucaoP6,montarEvolucaoP6:load('components/uti/documentos-evolucao-p6').montarEvolucaoP6,mesmoConteudo:(a,b)=>JSON.stringify(a)===JSON.stringify(b),document:{documentElement:{dataset:{}}},window:{dispatchEvent:()=>{}},CustomEvent:class{},saveLeito:()=>{},sincronizarLeito:async()=>{},update:fn=>{dados=fn(dados);contexto.stateRef.current=dados},confirmarSalvamento:async fn=>fn(dados)};
vm.createContext(contexto);
for(const [nome,event] of [['editar','uti:editar-evolucao-completa'],['adicionar','uti:adicionar-evolucao-comparativa']]){const a=fonte.indexOf('    const '+nome+'=(evento:Event)=>{'),b=fonte.indexOf("    window.addEventListener('"+event+"'",a);assert(a>=0&&b>a);vm.runInContext(ts.transpileModule(fonte.slice(a,b)+';globalThis.'+nome+'='+nome,{compilerOptions:{target:99}}).outputText,contexto)}
contexto.editar({detail:{numero:1,setor:'UTI',identidade:'A',texto:anterior,textoCompleto:anterior,dataEvolucao:'2026-12-02',salvar:true,profissional:'TESTE',concluir:ok=>resultado=ok}});await new Promise(setImmediate);assert.equal(resultado,true);assert.equal(dados.evolucoesEstruturadasP6[0].textoCompleto,anterior);assert.equal(dados.evolucoesEstruturadasP6[0].data,'2026-12-02');assert.equal(dados.evolucoesEstruturadasP6[0].evolucao,'TEXTO ANTIGO');
const pedido={numero:1,setor:'UTI',identidade:'A',texto:'COLAGEM INTEGRAL',data:'2026-12-01',recebido:()=>{},concluir:(ok,id)=>resultado={ok,id}};
contexto.adicionar({detail:pedido});await new Promise(setImmediate);assert.equal(resultado.ok,true);assert.equal(dados.evolucoesComparativasP6.length,1);assert.equal(dados.evolucaoRascunhoP6,'TEXTO ANTIGO');contexto.adicionar({detail:pedido});await new Promise(setImmediate);assert.equal(dados.evolucoesComparativasP6.length,1,'repetir tentativa não duplica');
contexto.stateRef.current={prontuario:'B'};contexto.adicionar({detail:pedido});assert.equal(resultado.ok,false);assert.equal(contexto.stateRef.current.evolucoesComparativasP6,undefined);
console.log('OK: prontuário compacto, modelo completo, troca/cancelamento, geração direta, histórico integral por data, comparação sem alterar cards, proteção de identidade e repetição segura.');
})().catch(e=>{console.error(e);process.exitCode=1});

const {ultimasEvolucoesPorProfissionalP6:ultimas}=load('lib/texto-comparativo-p6');
const colegas={...createLeito(),evolucoesEstruturadasP6:[{id:'a1',data:'2026-12-02',salvoEm:'2026-12-02T10:00:00Z',profissional:'A',evolucao:'antiga'},{id:'a2',data:'2026-12-03',salvoEm:'2026-12-03T10:00:00Z',profissional:'A',evolucao:'nova'},{id:'b',data:'2026-12-02',salvoEm:'2026-12-02T12:00:00Z',profissional:'B',evolucao:'colega'}],evolucoesRecentesP6:{a:{id:'draft',data:'2026-12-03',salvoEm:'2026-12-03T12:00:00Z',profissional:'A',texto:'automática'}}};
assert.equal(ultimas(colegas).length,2);assert.equal(ultimas(colegas)[0].texto,'automática');assert.equal(ultimas(colegas)[1].profissional,'B');
assert.equal(narrativaEvolucaoP6(texto),'DESCRIÇÃO DO DIA');
const {ResumoClinicoLateral}=load('components/uti/resumo-clinico-lateral');const lateral=renderToStaticMarkup(React.createElement(ResumoClinicoLateral,{numero:1,dados:createLeito(),topo:0,onAbrirEvolucao:()=>{},onAbrirHda:()=>{},onAbrirControles:()=>{},onAbrirAntibioticos:()=>{}}));
for(const removido of ['Abrir no prontuário','>Abrir<','HDA e admissões','Suportes intensivos','Antibióticos prévios'])assert(!lateral.includes(removido),removido);
assert(lateral.includes('p6-cabecalho-lateral-UTI-1'));assert(lateral.includes('HDA:'));assert(lateral.includes('ADMISSÕES:'));assert(lateral.includes('EVOLUÇÃO:'));
console.log('OK: geração premium combinada, últimas versões por profissional e lateral somente com cabeçalho e resumo.');
