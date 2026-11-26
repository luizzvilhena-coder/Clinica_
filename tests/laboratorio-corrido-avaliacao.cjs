const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const load=require('./helpers/carregar-ts.cjs')();
const {separarLaboratoriosPorData}=load('lib/lab-history.ts');
for(const data of ['25/11/2016','25-11-2016','25.11.2016','25 do 11 de 2016','25/11/16','25/11']){
 const blocos=separarLaboratoriosPorData('24/11/2016 HB 8,1 HT 25 CR 2,3 '+data+' HB 9,2 HT 28 CR 1,5',2016,true);
 assert.deepEqual(blocos.map(b=>b.date),['2016-11-24','2016-11-25'],data);
 assert.equal(blocos[0].values.hb,'8,1');assert.equal(blocos[1].values.hb,'9,2');
 assert.equal(blocos[0].values.creat,'2,3');assert.equal(blocos[1].values.creat,'1,5');
}
const solto=separarLaboratoriosPorData('HB 8,1 HT 25 25/11/2016 HB 9,2 HT 28',2026,true);
assert.deepEqual(solto.map(b=>b.date),['','2016-11-25']);
assert.equal(solto[0].values.hb,'8,1');assert.equal(solto[1].values.hb,'9,2');
assert.equal(separarLaboratoriosPorData('HB 8,1 CR 2.30 MG 1.80 NA 135',2026,true).length,1);
assert.equal(separarLaboratoriosPorData('HB 8,1 31/02/2016 HB 9,2',2026,true).some(b=>b.date),false,'Data impossível não vira coleta');
assert.deepEqual(separarLaboratoriosPorData('24/11/2016\nHB 8,1\n25/11/2016\nHB 9,2',2016,true).map(b=>b.date),['2016-11-24','2016-11-25']);
const {createLeito}=load('lib/uti.ts');
const docs=load('components/uti/documentos-evolucao-p6.tsx');
const s={...createLeito(),nomeCompleto:'PACIENTE SINTÉTICO',avaliacoesEspecialistasP6:[
 {id:'neuro',especialidade:'Neurologia',data:'2026-11-25',conduta:'- Primeira orientação.\n- Segunda orientação.\n• Terceira orientação.'},
 {id:'nefro',especialidade:'Nefrologia',data:'',conduta:'Conduta sem data.\n* Reavaliar.'}
]};
const aval=docs.montarEvolucaoP6(s,'2026-11-26','UTI','').find(sec=>sec.heading==='AVALIAÇÃO:');
assert.deepEqual(aval.lines,[
 '- NEUROLOGIA — 25/11/2026\nPRIMEIRA ORIENTAÇÃO. SEGUNDA ORIENTAÇÃO. TERCEIRA ORIENTAÇÃO.',
 '- NEFROLOGIA\nCONDUTA SEM DATA. REAVALIAR.'
]);
const exportsResumo={};
new Function('exports','require',ts.transpileModule(fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(exportsResumo,p=>p==='./documentos-evolucao-p6'?docs:{});
const antiga='# NOME COMPLETO:\nPACIENTE SINTÉTICO\n\n# EVOLUÇÃO:\n- TEXTO MANUAL\n\n# AVALIAÇÕES DE ESPECIALISTAS:\n- NEUROLOGIA | 25/11/2026 | Primeira orientação.\n- Segunda orientação.\n\n# CONDUTA:\n- MANTER';
const novo=exportsResumo.gerarTextoEvolucaoResumo(s,'2026-11-26','UTI',antiga,false);
assert.ok(novo.includes('# AVALIAÇÃO:\n- NEUROLOGIA — 25/11/2026\nPRIMEIRA ORIENTAÇÃO. SEGUNDA ORIENTAÇÃO. TERCEIRA ORIENTAÇÃO.'));
assert.ok(!novo.includes('# AVALIAÇÕES DE ESPECIALISTAS:'));
assert.ok(!novo.includes('\n- SEGUNDA'));assert.ok(novo.includes('- TEXTO MANUAL'));assert.ok(novo.includes('- MANTER'));
assert.equal(exportsResumo.gerarTextoEvolucaoResumo(s,'2026-11-26','UTI',novo,false),novo);
console.log('OK: coletas em texto corrido sem Enter, datas por extenso, valores separados e # AVALIAÇÃO com um bloco por especialista, inclusive em evoluções existentes.');
