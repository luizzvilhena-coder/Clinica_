const real=require('./helpers/carregar-ts.cjs')();
const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(path,imports={}){
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:1,target:99}}).outputText)(exports,p=>imports[p]||real('lib/'+p));
 return exports;
}
const aliases=load('lib/antibioticos-alias-p6.ts',{'./uti':{ANTIMICROBIANOS:['Meropenem','Ceftriaxona','Metronidazol','Piperacilina/Tazobactam']}});
const dispositivos=load('lib/nomes-dispositivos-p6.ts');
const e=load('lib/leitor-topicos-evolucao.ts',{'./antibioticos-alias-p6':aliases,'./nomes-dispositivos-p6':dispositivos,'./admissao-rapida':{mesclarLaboratorioDatado:(_,date,text)=>[{date,text,values:{hb:'10'}}]}});
const s={examesImagem:[],avaliacoesEspecialistasP6:[],avaliacaoPreviaDetalhes:{},avaliacaoPreviaEspecialistas:{},atbs:[],atbsPrev:[],labHistory:[]};
assert.deepEqual(e.sugestoesTopicosP6('#ATB','UTI'),['ANTIMICROBIANOS ATUAIS','ANTIMICROBIANOS PRÉVIOS']);
for(const data of ['23/11/26','23/11/2026','23 / 11 / 26','23 do 11 de 26']){
 const a=e.reconhecerLinhaEvolucaoP6(s,'LABORATORIO','- ('+data+') HB 10','2026-11-30','UTI');
 assert.equal(a.estado.labHistory[0].date,'2026-11-23');
 const b=e.reconhecerLinhaEvolucaoP6(s,'EXAMES DE IMAGEM','TC de abdômen ('+data+'): Sem coleções','2026-11-30','UTI');
 assert.equal(b.estado.examesImagem[0].data,'2026-11-23');
}
assert.equal(e.reconhecerLinhaEvolucaoP6(s,'LABORATORIO','(31/02/26) HB 10','2026-11-30','UTI').estado,null);
for(const texto of ['Meropenem D1 18/11','Meropenem (D1: 18/11/26)','Meropenem D1 (18 / 11 / 2026)']){
 assert.equal(e.reconhecerLinhaEvolucaoP6(s,'ANTIBIOTICOS ATUAIS',texto,'2026-11-30','UTI').estado.atbs[0].data,'2026-11-18');
}
console.log('OK: hashtags, datas flexíveis, bloqueio de datas inválidas e D1 sem separador obrigatório.');

const guia='# CULTURAS:\n- Hemocultura (23/11/26): negativa.\n- ';
assert.equal(e.contextoLinhaP6(guia,guia.length).topico,'CULTURAS');
const fechada=guia.slice(0,-2)+'\n';
assert.equal(e.contextoLinhaP6(fechada,fechada.length).topico,'');
assert.equal(e.contextoLinhaP6(fechada+'texto sem tópico',fechada.length+3).topico,'');
assert.equal(e.contextoLinhaP6(fechada,guia.indexOf('Hemocultura')).topico,'CULTURAS');
const nova=fechada+'# LABORATÓRIO:\n- ';
assert.equal(e.contextoLinhaP6(nova,nova.length).topico,'LABORATORIO');
const separada='# CULTURAS:\n- Hemocultura\n\n# LABORATÓRIO:\n- HB 10';
assert.equal(e.contextoLinhaP6(separada,separada.indexOf('\n\n')+1).topico,'');
assert.equal(e.contextoLinhaP6(separada,separada.indexOf('Hemocultura')).topico,'CULTURAS');
assert.equal(e.contextoLinhaP6(separada,separada.length).topico,'LABORATORIO');

const data='2026-11-30',atb='ANTIBIOTICOS ATUAIS';
assert.equal(e.reconhecerLinhaEvolucaoP6(s,atb,'Meropenem D0 de 3 do 11',data,'UTI').estado.atbs[0].data,'2026-11-03');
assert.equal(e.reconhecerLinhaEvolucaoP6(s,atb,'Tazo D0 03/11',data,'UTI').estado.atbs[0].nome,'Piperacilina/Tazobactam');
assert.equal(e.reconhecerLinhaEvolucaoP6(s,atb,'CF + METRO',data,'UTI').estado,null);
assert.equal(e.reconhecerLinhaEvolucaoP6(s,atb,'Ceftriaxona + Metro',data,'UTI').estado.atbs.length,2);
assert.equal(dispositivos.normalizarNomeDispositivoP6('Intracath'),'CVC');
assert.equal(dispositivos.normalizarNomeDispositivoP6('CDL'),'CDL');
const lerData=load('lib/data-antibiotico-p6.ts').lerInicioAntibioticoP6;
assert.equal(lerData('Tazo D0 de 3 do 11',2026).data,'2026-11-03');
const nomes=load('lib/nomes-problemas-laboratoriais-p6.ts',{'./lab-history':{currentLab:()=>({creat:'2.1',ureia:'80',hb:'8',sodio:'129'})}}).nomesAlteracoesLaboratoriaisP6;
const problemas=nomes({idade:'50',sexo:'Masculino'},'UTI');
assert(problemas.includes('Azotemia')&&problemas.includes('Anemia')&&problemas.includes('Hiponatremia'));
assert(!problemas.some(p=>p.includes('IRA')));
