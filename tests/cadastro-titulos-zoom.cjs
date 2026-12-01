const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {zoomPadraoPorDispositivo}=load('lib/zoom-sessao');
for(const area of ['aplicativo','resumo','bundle']){
 assert.equal(zoomPadraoPorDispositivo(area,65,1024,'iPad','MacIntel',5,true),75);
 assert.equal(zoomPadraoPorDispositivo(area,65,800,'Android Tablet','Linux',5,true),75);
}
assert.equal(zoomPadraoPorDispositivo('resumo',55,390,'iPhone','iPhone',5,true),55);
assert.equal(zoomPadraoPorDispositivo('aplicativo',65,1440,'Windows','Win32',0,false),65);
const {inserirTitulosGruposEvolucaoP6,chaveTopicoEvolucaoP6}=load('lib/configuracao-evolucao-p6');
const secoes=inserirTitulosGruposEvolucaoP6([{heading:'EXAMES DE IMAGEM:',lines:[]},{heading:'GASOMETRIA:',lines:[]},{heading:'LABORATÓRIO:',lines:[]}]);
assert.ok(!secoes.some(s=>s.heading==='EXAMES COMPLEMENTARES:'));
assert.equal(chaveTopicoEvolucaoP6('LABORATÓRIOS'),'LABORATORIO');assert.equal(chaveTopicoEvolucaoP6('GASOMETRIAS'),'GASOMETRIA');
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6');assert.equal(narrativaEvolucaoP6('# EVOLUÇÃO\nTexto\n\n# GASOMETRIAS\nExame'),'Texto');
console.log('OK: tablet 75%, padrões de celular/PC preservados, títulos plurais reconhecidos sem grupo vazio.');
