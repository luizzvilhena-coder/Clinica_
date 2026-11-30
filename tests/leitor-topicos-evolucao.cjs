const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(path,imports={}){
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:1,target:99}}).outputText)(exports,p=>imports[p]||{});
 return exports;
}
const e=load('lib/leitor-topicos-evolucao.ts',{'./antibioticos-alias-p6':{antibioticoNoInicioP6:v=>/^meropenem/i.test(v)?{nome:'Meropenem',fim:9,abreviaturaAmbigua:false}:null},'./admissao-rapida':{mesclarLaboratorioDatado:(_,date,text)=>[{date,text,values:{hb:'10'}}]}});
const s={examesImagem:[],avaliacoesEspecialistasP6:[],avaliacaoPreviaDetalhes:{},avaliacaoPreviaEspecialistas:{},atbs:[],atbsPrev:[],labHistory:[]};
assert.deepEqual(e.sugestoesTopicosP6('#ATB','UTI'),['ANTIBIÓTICOS ATUAIS','ANTIBIÓTICOS PRÉVIOS']);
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
