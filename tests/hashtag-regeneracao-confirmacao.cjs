const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(),{createLeito}=load('lib/uti'),e=load('lib/edicao-evolucao-p6'),{montarEvolucaoP6}=load('components/uti/documentos-evolucao-p6'),{gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo');
const data='2026-12-01',setor='UTI';let s={...createLeito(),nomeCompleto:'PACIENTE TESTE',diag:'ANTIGO',condutas:['CONDUTA ANTIGA','APAGAR'],admissoesP6:[{id:'adm',local:'TIH',data:'',texto:'ADMISSÃO ANTIGA'}],metas:['META ANTIGA'],metasHistoricoP6:[{descricao:'META ANTIGA'}]};
const gerar=s=>gerarTextoEvolucaoResumo(s,data,setor,s.evolucaoRascunhoP6||'',false,{todosLabs:true,topicosExcluidos:[]});
let antes=gerar(s),depois=antes.replace('CONDUTA ANTIGA','CONDUTA NOVA').replace(/^- APAGAR\n?/m,'').replace('ADMISSÃO ANTIGA','ADMISSÃO NOVA').replace('META ANTIGA','META NOVA');
let delta=e.alteracoesTextoEvolucaoP6(antes,depois);s=e.aplicarEdicaoTextoEvolucaoP6(s,delta,montarEvolucaoP6(s,data,setor),data,setor);
assert.deepEqual(s.condutas,['CONDUTA NOVA']);assert.equal(s.admissoesP6[0].texto,'ADMISSÃO NOVA');assert.equal(s.admissoesP6[0].id,'adm');assert.ok(!gerar(s).includes('META ANTIGA'));
for(const heading of ['ANTIMICROBIANOS ATUAIS','ANTIMICROBIANOS PRÉVIOS','CULTURAS','DISPOSITIVOS','SEDAÇÃO E ANALGESIA','DROGAS VASOATIVAS','PROFILAXIAS','PARÂMETROS VENTILATÓRIOS','SINAIS VITAIS','DIETA','HIDRATAÇÃO','LABORATÓRIOS','GASOMETRIAS','EXAMES DE IMAGEM','AVALIAÇÃO DE ESPECIALISTAS','PROBLEMAS ATIVOS','PENDÊNCIAS']){
 const novo='TEXTO LIVRE CONFIRMADO '+heading,base=gerar(s),rx=new RegExp('(^# '+heading+'\\n)[\\s\\S]*?(?=\\n# |$)','m');
 assert.ok(rx.test(base),heading);const valor=base.replace(rx,'$1- '+novo+'\n');const d=e.alteracoesTextoEvolucaoP6(base,valor);const alterado=e.aplicarEdicaoTextoEvolucaoP6(s,d,montarEvolucaoP6(s,data,setor),data,setor);assert.ok(gerar(alterado).includes(novo),heading+' deve sobreviver à regeneração');
}
const atual=gerar(s);s={...s,condutas:['EDIÇÃO MAIS RECENTE NO CARD']};assert.ok(gerar(s).includes('EDIÇÃO MAIS RECENTE NO CARD'));assert.deepEqual(e.alteracoesTextoEvolucaoP6(atual,atual),{});
const livre=e.alteracoesTextoEvolucaoP6('# EVOLUÇÃO\nEstável','# EVOLUÇÃO\nEstável\n# OBSERVAÇÃO PARTICULAR\nTexto confirmado');assert.equal(livre['TEXTO LIVRE/OBSERVACAO PARTICULAR'],'Texto confirmado');
assert.deepEqual(e.alteracoesTextoEvolucaoP6('# CONDUTA\nA\n# HDA\nB','# HDA\nB'),{CONDUTA:''});
console.log('OK: todos os tópicos preservam texto confirmado, exclusões não ressuscitam e card mais recente prevalece.');
