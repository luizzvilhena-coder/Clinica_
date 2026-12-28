const assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const fs=require('node:fs'),ts=require('typescript');
const load=require('./helpers/carregar-ts.cjs')();
const {setorEhUtiP6,setorP6,nomeSetorP6,rotaSetor,gruposUti2}=load('lib/setores-p6');
const {usaBundleUti}=load('lib/bundle-uti');
const {createLeito,condutasAutomaticas}=load('lib/uti');
const {SinaisVitaisResumo,resumoUtiP6}=load('components/uti/sinais-vitais-resumo');
const {AvaliacaoBeiraLeito}=load('components/uti/avaliacao-beira-leito');
const {Controles}=load('components/uti/sections/controles');
const {evolutionText}=load('components/uti/evolucao-plantao');
const {montarEvolucaoP6}=load('components/uti/documentos-evolucao-p6');
const {nomeUtiEvolucaoP6,montarCabecalhoEvolucaoMedicaP6}=load('lib/cabecalho-evolucao-p6');
const dono='11111111-1111-4111-8111-111111111111';
const novo=(id,nome)=>'UTI privada:'+dono+':'+id+':'+encodeURIComponent(nome);
const paineis=[novo('22222222-2222-4222-8222-222222222222','Minha UTI'),novo('33333333-3333-4333-8333-333333333333','UTI / Clínica A'),novo('44444444-4444-4444-8444-444444444444','Enfermaria')];
const s={...createLeito(),nomeCompleto:'PACIENTE SINTÉTICO',dataNascimento:'1970-01-01',prontuario:'TESTE',idade:'56',svdDebito:'1200',balanco:'-300',evac:'sim',diureseEnfermariaP6:'presente',hdSim:true,hdTxt:'500'};
const props=setor=>({s,setor,numero:1,hoje:'2026-12-20',update:()=>{},set:()=>{},hospital:'Unidade de teste',profissional:'Teste',turno:'Diurno'});
const render=(C,p)=>renderToStaticMarkup(React.createElement(C,p));
const controlesUti=render(Controles,props('UTI'));
const suporteUti=render(AvaliacaoBeiraLeito,props('UTI'));
// Exercise the actual bed branch which previously matched only fixed names.
const ast=ts.createSourceFile('leito.tsx',fs.readFileSync('components/uti/leito-card.tsx','utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let inicializador;function visitar(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='avaliacaoIntensiva')inicializador=n.initializer.getText(ast);ts.forEachChild(n,visitar)}visitar(ast);assert(inicializador);
const perfilDoCard=new Function('setor','usaBundleUti','return '+inicializador);
for(const setor of ['UTI','Sala Vermelha','UTI 2',...gruposUti2.map(g=>g.setor),...paineis]){
 assert(setorEhUtiP6(setor));assert(usaBundleUti(setor));assert(resumoUtiP6(setor));assert(perfilDoCard(setor,usaBundleUti));
 const html=render(SinaisVitaisResumo,{s,setor});for(const id of ['du','bh','evac','hd'])assert(html.includes('data-sinal="'+id+'"'));assert(!html.includes('Funções de eliminações'));
 assert.equal(render(Controles,props(setor)),controlesUti,'Controles novos usam o mesmo formulário da UTI');
 assert.equal(render(AvaliacaoBeiraLeito,props(setor)),suporteUti,'Oxigênio, DVA, sedação e dispositivos usam os mesmos formulários');
 assert.equal(evolutionText(s,'2026-12-20',setor),evolutionText(s,'2026-12-20','UTI'));
 assert.deepEqual(montarEvolucaoP6(s,'2026-12-20',setor),montarEvolucaoP6(s,'2026-12-20','UTI'));
 assert.equal(condutasAutomaticas(s,setor)[0],'SUPORTE INTENSIVO');
}
for(const setor of ['Enfermaria','Pediatria','Sala Amarela','UTI privada:inválida','qualquer nome'])assert(!setorEhUtiP6(setor));
assert.equal(setorP6('Sala Vermelha'),'Sala Vermelha')
assert.notEqual(rotaSetor('/api/leito','Sala Vermelha'),rotaSetor('/api/leito','UTI'))
assert.equal(nomeUtiEvolucaoP6('Sala Vermelha','Mário Pinotti'),'SALA VERMELHA')
assert(!usaBundleUti('Enfermaria'));assert(!perfilDoCard('Enfermaria',usaBundleUti));
const enfermaria=render(Controles,props('Enfermaria'));assert(enfermaria.includes('Funções de eliminações'));assert(!enfermaria.includes('Diurese e balanço hídrico'));
assert(evolutionText(s,'2026-12-20','Enfermaria').includes('FUNÇÕES DE ELIMINAÇÕES PRESENTES'));
assert.equal(nomeSetorP6(paineis[0]),'Minha UTI');assert.equal(nomeUtiEvolucaoP6(paineis[0],'Guamá'),'MINHA UTI');
const cabecalho=montarCabecalhoEvolucaoMedicaP6(s,'2026-12-20',paineis[0],1,'Diurno','Guamá');assert(cabecalho.includes('MINHA UTI'));assert(!cabecalho.includes(dono));assert(cabecalho.includes('# DIU:'));
assert.equal(setorP6(paineis[0]),paineis[0]);assert.notEqual(rotaSetor('/api/leito',paineis[0]),rotaSetor('/api/leito',paineis[1]));
console.log('OK: UTIs criadas herdam controles, resumo, suportes e evolução; enfermaria distinta; nome legível e rotas isoladas.');
