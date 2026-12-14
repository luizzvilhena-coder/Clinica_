const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(path,imports={}){
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{fileName:path,compilerOptions:{module:1,target:99}}).outputText)(exports,p=>imports[p]||{});
 return exports;
}
const e=load('lib/edicao-evolucao-p6.ts');
const cab=load('lib/cabecalho-evolucao-p6.ts');
assert.equal(cab.nomeUtiEvolucaoP6('Enfermaria','PS do Guamá'),'ENFERMARIA');
assert.equal(cab.nomeUtiEvolucaoP6('UTI','PS do Guamá'),'UTI GUAMÁ');
const base='# HIPÓTESE DIAGNÓSTICA:\n- SEPSE\n\n# CONDUTA:\n- REAVALIAR\n\n# EVOLUÇÃO:\n- ESTÁVEL';
const texto=base.replace('REAVALIAR','REAVALIAR À TARDE');
const delta=e.alteracoesTextoEvolucaoP6(base,texto);
assert.deepEqual(delta,{CONDUTA:'- REAVALIAR À TARDE'});
const s={diag:'PNEUMONIA',condutas:['ALTA AVALIADA'],labHistory:[]};
const next=e.aplicarEdicaoTextoEvolucaoP6(s,delta,[],'2026-11-30','Enfermaria');
assert.deepEqual(next.condutas,['REAVALIAR À TARDE']);
assert.equal(next.diag,'PNEUMONIA');
assert.deepEqual(e.alteracoesTextoEvolucaoP6(base,base),{});
assert.deepEqual(e.alteracoesTextoEvolucaoP6(base,base.replace('- REAVALIAR','')),{CONDUTA:''});
const sec=[{heading:'LABORATÓRIO:',lines:['- HB 10']}];
const rev=e.aplicarEdicaoTextoEvolucaoP6(s,{LABORATORIO:'- HB 10\n- REVISAR COLETA'},sec,'2026-11-30','UTI');
assert.equal(e.aplicarRevisoesTextoEvolucaoP6(rev,sec,sec)[0].lines[1],'- REVISAR COLETA');
const novo=[{heading:'LABORATÓRIO:',lines:['- HB 11']}];
assert.deepEqual(e.aplicarRevisoesTextoEvolucaoP6(rev,novo,novo),novo);
console.log('OK: setor real, delta de condutas, preservação de edição recente e revisão textual subordinada ao dado novo.');
