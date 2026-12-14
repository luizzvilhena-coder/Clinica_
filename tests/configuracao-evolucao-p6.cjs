const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
const exportsConfig={};
new Function('exports','require',ts.transpileModule(fs.readFileSync('lib/configuracao-evolucao-p6.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(exportsConfig,require);
const {filtrarSecoesEvolucaoP6,gruposEvolucaoP6,idsFolhasEvolucaoP6}=exportsConfig;
const secoes=[{heading:'CULTURAS:',lines:['- Hemocultura']},{heading:'SEDAÇÃO:',lines:['- Sedativo']},{heading:'DROGAS VASOATIVAS:',lines:['- DVA']},{heading:'PROFILAXIAS:',lines:['- TEV: SIM','- LAMG: NÃO']},{heading:'EXAME FÍSICO:',lines:['- GERAL: REG','- AP: MV PRESENTE']},{heading:'CONDUTA:',lines:['- Manter acompanhamento']}];
assert.deepEqual(filtrarSecoesEvolucaoP6(secoes,[]),secoes);
const resultado=filtrarSecoesEvolucaoP6(secoes,['CULTURAS','SEDAÇÃO'.normalize('NFD').replace(/[\u0300-\u036f]/g,''),'DROGAS VASOATIVAS','PROFILAXIAS/TEV','EXAME FISICO/AP']);
assert.deepEqual(resultado.map(s=>s.heading),['PROFILAXIAS:','EXAME FÍSICO:','CONDUTA:']);
assert.deepEqual(resultado[0].lines,['- LAMG: NÃO']);
assert.deepEqual(resultado[1].lines,['- GERAL: REG']);
assert.deepEqual(filtrarSecoesEvolucaoP6(secoes,gruposEvolucaoP6.flatMap(idsFolhasEvolucaoP6)),[]);
console.log('OK: todos selecionados, exclusão de tópicos e de subcards sem alterar dados.');

const {exclusoesPadraoEvolucaoP6,exclusoesFolhasEvolucaoP6}=exportsConfig;
const defaults=exclusoesPadraoEvolucaoP6();
const extra=['AVALIAÇÃO NEUROLÓGICA:','HEMODIÁLISE:','PRESCRIÇÃO:','SINAIS VITAIS:','DIURESE E BALANÇO HÍDRICO:','EVACUAÇÃO:','DIAGNÓSTICO SECUNDÁRIO:','GASOMETRIA:','DIETA:','HIDRATAÇÃO:','EVOLUÇÃO:'].map(heading=>({heading,lines:['- TESTE']}));
assert.deepEqual(filtrarSecoesEvolucaoP6(extra,defaults).map(s=>s.heading),extra.slice(6).map(s=>s.heading));
assert.deepEqual(filtrarSecoesEvolucaoP6(extra,[...defaults,'DIAGNOSTICO SECUNDARIO']).map(s=>s.heading),extra.slice(7).map(s=>s.heading));
assert(filtrarSecoesEvolucaoP6(extra,defaults.filter(id=>id!=='HEMODIALISE')).some(s=>s.heading==='HEMODIÁLISE:'));
const controle=exclusoesFolhasEvolucaoP6(['grupo:controles']);
assert(filtrarSecoesEvolucaoP6(extra,controle.filter(id=>id!=='EVACUACAO')).some(s=>s.heading==='EVACUAÇÃO:'));

const ordemAtb=['ANTIBIÓTICOS PRÉVIOS:','CULTURAS:','DIETA:','ANTIBIÓTICOS ATUAIS:','RECONCILIAÇÃO MEDICAMENTOSA:'].map(heading=>({heading,lines:['- TESTE']}));
assert.deepEqual(exportsConfig.ordenarSecoesEvolucaoP6(ordemAtb).map(x=>x.heading),['RECONCILIAÇÃO MEDICAMENTOSA:','CULTURAS:','ANTIBIÓTICOS ATUAIS:','ANTIBIÓTICOS PRÉVIOS:','DIETA:']);

const ordemSuportes=['DIETA:','DROGAS VASOATIVAS:','HIDRATAÇÃO:','DISPOSITIVOS:','PROFILAXIAS:','SEDAÇÃO E ANALGESIA:','PARÂMETROS VENTILATÓRIOS:','AVALIAÇÃO NEUROLÓGICA:'].map(heading=>({heading,lines:['- TESTE']}));
assert.deepEqual(exportsConfig.ordenarSecoesEvolucaoP6(ordemSuportes).map(x=>x.heading),['PARÂMETROS VENTILATÓRIOS:','SEDAÇÃO E ANALGESIA:','DROGAS VASOATIVAS:','DISPOSITIVOS:','PROFILAXIAS:','DIETA:','HIDRATAÇÃO:','AVALIAÇÃO NEUROLÓGICA:']);
