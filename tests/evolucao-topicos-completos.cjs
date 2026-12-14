const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(file,imports={}){
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(exports,p=>imports[p]||{});
 return exports;
}
const escala=load('lib/escala-neurologica.ts');
const gaso=load('lib/gasometria.ts');
const labs=load('lib/lab-history.ts',{'./gasometria':gaso});
const profilaxias=load('lib/profilaxias-prescricao.ts');
const uti=load('lib/uti.ts',{'@/lib/lab-history':labs,'./preparos-infusao':{padraoInfusao:()=>({})},'./escala-neurologica':escala,'./profilaxias-prescricao':profilaxias});
const stop=load('lib/stop-infusao.ts',{'./uti':uti});
const evo=load('components/uti/evolucao-plantao.tsx',{'@/lib/uti':uti,'@/lib/lab-history':labs,'@/lib/escala-neurologica':escala});
const docs=load('components/uti/documentos-evolucao-p6.tsx',{'@/lib/uti':uti,'./evolucao-plantao':evo,'@/lib/stop-infusao':stop,'./pendencias-alertas-p6':{pendenciasVisiveisP6:()=>[]}});
const narrativa=load('lib/narrativa-evolucao-p6.ts');
const resumo=load('components/uti/evolucao-completa-resumo.tsx',{'./documentos-evolucao-p6':docs,'./evolucao-plantao':evo,'@/lib/narrativa-evolucao-p6':narrativa});
let s={...uti.createLeito(),nomeCompleto:'PACIENTE DE TESTE',atbSim:true,atbs:[{nome:'Meropenem',data:'2026-11-20',conc:'',vazao:''}],atbPrevSim:true,atbsPrev:[{nome:'Ceftriaxona',data:'2026-11-16',fim:'2026-11-19',conc:'',vazao:''}],culturas:{Hemocultura:{on:true,data:'2026-11-21',detalhe:'E. coli',resultadoData:'2026-11-23',sensibilidade:'Sensível a meropenem'}},o2Sim:true,o2Interface:'iot',vmModo:'PCV',vmAcoplado:true,vmParametrosP6:{fio2:'40',peep:'8',pressaoInspiratoria:'18'},p6Problemas:[{id:'ativo',nome:'Problema registrado',detalhe:'Em investigação',status:'Ativo'},{id:'resolvido',nome:'Problema resolvido',detalhe:'',status:'Resolvido'}],probOverride:{febre:true},dvaSim:true,dva:{noradrenalina:{on:true,conc:'',vazao:''}},sedoSim:true,sedo:{propofol:{on:true,conc:'',vazao:''}}};
s=stop.atualizarStopInfusao(s,'dva',true,'2026-11-25','15:40');
s=stop.atualizarStopInfusao(s,'sedo',true,'2026-11-25','16:10');
assert.equal(s.dvaSim,false);assert.equal(s.sedoSim,false);assert.equal(s.dva.noradrenalina.on,false);assert.equal(s.sedo.propofol.on,false);
assert.deepEqual(s.dvaStopDrogas,['Noradrenalina']);assert.deepEqual(s.sedoStopDrogas,['Propofol']);
const secoes=docs.montarEvolucaoP6(s,'2026-11-26','UTI','NARRATIVA MANUAL');
const sec=t=>secoes.find(x=>x.heading===t)?.lines.join('\n')||'';
assert.match(sec('ANTIBIÓTICOS ATUAIS:'),/MEROPENEM.*20\/11\/2026/);
assert.match(sec('ANTIBIÓTICOS PRÉVIOS:'),/CEFTRIAXONA.*16\/11\/2026.*19\/11\/2026/);
assert.match(sec('CULTURAS:'),/HEMOCULTURA.*21\/11\/2026.*23\/11\/2026.*E. COLI/);
assert.match(sec('DROGAS VASOATIVAS:'),/STOP NORADRENALINA.*25\/11\/2026.*15:40/);
assert.match(sec('SEDAÇÃO:'),/STOP PROPOFOL.*25\/11\/2026.*16:10/);
assert.match(sec('PARÂMETROS VENTILATÓRIOS:'),/VM.*PCV.*FIO2 40 %.*PEEP 8/);
const nomes=secoes.map(x=>x.heading);
assert.equal(nomes.indexOf('PARÂMETROS VENTILATÓRIOS:'),nomes.indexOf('PROFILAXIAS:')+1);
assert.equal(nomes.indexOf('PROBLEMAS ATIVOS:'),nomes.indexOf('AVALIAÇÃO:')+1);
assert.match(sec('PROBLEMAS ATIVOS:'),/FEBRE/);assert.match(sec('PROBLEMAS ATIVOS:'),/PROBLEMA REGISTRADO.*EM INVESTIGAÇÃO/);assert.doesNotMatch(sec('PROBLEMAS ATIVOS:'),/PROBLEMA RESOLVIDO/);
const antigo='# NOME COMPLETO:\nPACIENTE DE TESTE\n\n# EVOLUÇÃO:\n- NARRATIVA REVISADA MANUALMENTE\n\n# PROFILAXIAS:\n- TEXTO REVISTO\n\n# AVALIAÇÕES DE ESPECIALISTAS:\n- PARECER MANUAL\n\n# CONDUTA:\n- CONDUTA REVISADA';
for(const premium of [false,true]){
 const atual=resumo.gerarTextoEvolucaoResumo(s,'2026-11-26','UTI',antigo,premium);
 assert.ok(atual.includes('# ANTIBIÓTICOS ATUAIS:'));assert.ok(atual.includes('# CULTURAS:'));assert.ok(atual.includes('# PARÂMETROS VENTILATÓRIOS:'));assert.ok(atual.includes('# PROBLEMAS ATIVOS:'));
 assert.ok(atual.includes('- NARRATIVA REVISADA MANUALMENTE'));assert.doesNotMatch(atual,/CONDUTA REVISADA|PARECER MANUAL|TEXTO REVISTO/);
 assert.equal(resumo.gerarTextoEvolucaoResumo(s,'2026-11-26','UTI',atual,premium),atual,'Gerar duas vezes não duplica tópicos');
 assert.ok(atual.indexOf('# PROFILAXIAS:')<atual.indexOf('# PARÂMETROS VENTILATÓRIOS:'));assert.ok(atual.indexOf('# AVALIAÇÃO:')<atual.indexOf('# PROBLEMAS ATIVOS:'));
}
assert.match(docs.montarEvolucaoP6({...s,o2Sim:false,o2Interface:'Cateter Nasal'},'2026-11-26','UTI').find(x=>x.heading==='PARÂMETROS VENTILATÓRIOS:').lines[0],/AR AMBIENTE/);
assert.match(docs.montarEvolucaoP6({...s,o2Sim:true,o2Interface:'Máscara',o2Litros:'2'},'2026-11-26','UTI').find(x=>x.heading==='PARÂMETROS VENTILATÓRIOS:').lines[0],/MÁSCARA A 2 L\/MIN/);
const semHora=docs.montarEvolucaoP6({...s,dvaStopHora:undefined},'2026-11-26','UTI').find(x=>x.heading==='DROGAS VASOATIVAS:').lines.join();
assert.match(semHora,/HORÁRIO NÃO INFORMADO/);assert.doesNotMatch(semHora,/15:40/);
console.log('OK: ATB/culturas com datas, STOP com nomes/data/hora, suporte respiratório, problemas ativos na ordem e atualização idempotente sem apagar narrativa.');


const historico={...s,labHistory:['2026-11-20','2026-11-21','2026-11-22','2026-11-23'].map((date,i)=>({date,text:'HB '+(8+i),values:{hb:String(8+i)}})),atbSim:false,atbPrevSim:false,confirmacoes:{...s.confirmacoes,atb:true,atbPrev:true}}
const todas=docs.montarEvolucaoP6(historico,'2026-11-26','UTI','',{todosLabs:true})
assert.equal(todas.find(x=>x.heading==='LABORATÓRIO:').lines.length,4)
assert.match(todas.find(x=>x.heading==='LABORATÓRIO:').lines[0],/23\/11\/2026/)
assert.equal(docs.montarEvolucaoP6(historico,'2026-11-26','UTI').find(x=>x.heading==='LABORATÓRIO:').lines.length,2)
assert.deepEqual(todas.find(x=>x.heading==='ANTIBIÓTICOS ATUAIS:').lines,['- SEM'])
assert.deepEqual(todas.find(x=>x.heading==='ANTIBIÓTICOS PRÉVIOS:').lines,['- SEM'])
const completo=resumo.gerarTextoEvolucaoResumo(historico,'2026-11-26','UTI',antigo,false,{todosLabs:true})
assert.match(completo,/20\/11\/2026/);assert.match(completo,/23\/11\/2026/);assert.match(completo,/# ANTIBIÓTICOS ATUAIS:\n- SEM/);assert.match(completo,/# ANTIBIÓTICOS PRÉVIOS:\n- SEM/);assert.match(completo,/NARRATIVA REVISADA MANUALMENTE/)
assert.equal(resumo.gerarTextoEvolucaoResumo(historico,'2026-11-26','UTI',completo,false,{todosLabs:true}),completo)
assert.deepEqual(docs.montarEvolucaoP6({...historico,confirmacoes:{}},'2026-11-26','UTI').find(x=>x.heading==='ANTIBIÓTICOS ATUAIS:').lines,['- SEM'])
console.log('OK: histórico integral opcional, ATB ausente confirmado e narrativa preservada.')

const semConfirmacao={...historico,confirmacoes:{}}
for(const premium of [true,false]){const texto=resumo.gerarTextoEvolucaoResumo(semConfirmacao,'2026-11-26','Enfermaria','# EVOLUÇÃO MÉDICA\nENFERMARIA\n\n# ANTIBIÓTICO ATUAL:\n\n# ANTIBIÓTICOS PRÉVIOS:\n\n# EVOLUÇÃO:\n- REVISADA',premium);assert.match(texto,/# ANTIBIÓTICOS ATUAIS:\n- SEM\n/);assert.match(texto,/# ANTIBIÓTICOS PRÉVIOS:\n- SEM/);assert.doesNotMatch(texto,/# ANTIBIÓTICO ATUAL:/);assert.match(texto,/REVISADA/)}

const completoBase={...s,hdaP6:'HISTÓRIA DO MODELO COMPLETO',admissoesP6:[{local:'SV',data:'2026-11-22',texto:'ADMISSÃO REGISTRADA'}],examesFisicosP6:[{id:'ex',data:'2026-11-26',geral:'EXAME REGISTRADO'}],labHistory:[{date:'2026-11-25',text:'HB 9',values:{hb:'9'}}],condutas:['CONDUTA REGISTRADA']}
const parcial='# EVOLUÇÃO MÉDICA\nENFERMARIA\n\n# HDA:\nHISTÓRIA REVISADA\n\n# EVOLUÇÃO:\nNARRATIVA REVISADA\n\n# EXAME FÍSICO:\nEXAME MANUAL\n\n# CONDUTAS:\nCONDUTA MANUAL\n\n# OBSERVAÇÃO LIVRE:\nTEXTO DO MÉDICO'
for(const premium of [false,true])for(const incluirAtbs of [false,true]){
 const opts={todosLabs:true,incluirAtbs}
 const atual=resumo.gerarTextoEvolucaoResumo(completoBase,'2026-11-26','Enfermaria',parcial,premium,opts)
 for(const secao of docs.montarEvolucaoP6(completoBase,'2026-11-26','Enfermaria','',opts)){
  if(secao.heading==='CONDUTA:')assert.match(atual,/# CONDUTAS?:/)
  else assert.ok(atual.includes('# '+secao.heading),'tópico ausente: '+secao.heading)
 }
 for(const trecho of ['HISTÓRIA DO MODELO COMPLETO','NARRATIVA REVISADA','EXAME REGISTRADO','CONDUTA REGISTRADA','ADMISSÃO REGISTRADA','HB 9'])assert.ok(atual.includes(trecho),trecho)
 assert.equal(resumo.gerarTextoEvolucaoResumo(completoBase,'2026-11-26','Enfermaria',atual,premium,opts),atual)
}
console.log('OK: modelo integral recuperado inclusive de rascunho parcial, preservando seções manuais e todos os títulos.')

// Regression: real reported ordering, reproduced with synthetic text and no patient data.
const ordemEnfermaria=['EVOLUÇÃO MÉDICA','EVOLUÇÃO','EXAME FÍSICO','LABORATÓRIO','EXAMES DE IMAGEM','AVALIAÇÃO','PROBLEMAS ATIVOS','PENDÊNCIAS','CONDUTA','HIPÓTESE DIAGNÓSTICA','DIAGNÓSTICO SECUNDÁRIO','ANTECEDENTES PESSOAIS','ALERGIAS','ANTIBIÓTICOS ATUAIS','ANTIBIÓTICOS PRÉVIOS','CULTURAS','SEDAÇÃO','DROGAS VASOATIVAS','PROFILAXIAS','PARÂMETROS VENTILATÓRIOS','HDA'];
const desordenada=ordemEnfermaria.map(t=>'# '+t+(t==='EVOLUÇÃO MÉDICA'?'':' :')+'\n- CONTEÚDO SINTÉTICO '+t).join('\n\n')
for(const premium of [true,false])for(const todosLabs of [true,false]){
 const opts={todosLabs,incluirAtbs:true}
 const atual=resumo.gerarTextoEvolucaoResumo(completoBase,'2026-11-26','Enfermaria',desordenada,premium,opts)
 const ordem=docs.montarEvolucaoP6(completoBase,'2026-11-26','Enfermaria','',opts).map(x=>x.heading.replace(/:$/,''))
 const titulos=Array.from(atual.matchAll(/^#\s*([^:\n]+)\s*:/gm),m=>m[1].trim())
 for(let i=1;i<ordem.length;i++)assert.ok(titulos.indexOf(ordem[i])>titulos.indexOf(ordem[i-1]),ordem[i])
 assert.ok(atual.includes('CONTEÚDO SINTÉTICO EVOLUÇÃO'));assert.doesNotMatch(atual,/CONTEÚDO SINTÉTICO (?:HDA|EXAME FÍSICO)/)
 assert.match(atual,/# CONDUTA:\n- CONDUTA REGISTRADA/)
 assert.equal(resumo.gerarTextoEvolucaoResumo(completoBase,'2026-11-26','Enfermaria',atual,premium,opts),atual)
}
console.log('OK: restauração da ordem original mesmo quando o rascunho tem os tópicos deslocados.')

const condutaAntiga='# EVOLUÇÃO MÉDICA\nENFERMARIA\n\n# EVOLUÇÃO:\n- NARRATIVA MANUAL\n\n# CONDUTAS:\n- CONDUTA ANTIGA\n\n# CONDUTA:\n- CONDUTA DUPLICADA'
for(const premium of [false,true]){
 const estado={...s,condutas:['CONDUTA ATUALIZADA','SEGUNDA CONDUTA'],condutasAtualizadasEmP6:'2026-11-30T12:00:00Z'}
 const gerada=resumo.gerarTextoEvolucaoResumo(estado,'2026-11-30','Enfermaria',condutaAntiga,premium)
 assert.match(gerada,/# CONDUTA:\n- CONDUTA ATUALIZADA\n- SEGUNDA CONDUTA/);assert.doesNotMatch(gerada,/CONDUTA ANTIGA|CONDUTA DUPLICADA/);assert.match(gerada,/NARRATIVA MANUAL/)
 assert.equal(resumo.gerarTextoEvolucaoResumo(estado,'2026-11-30','Enfermaria',gerada,premium),gerada)
 const limpa=resumo.gerarTextoEvolucaoResumo({...estado,condutas:[]},'2026-11-30','Enfermaria',gerada,premium)
 assert.doesNotMatch(limpa,/CONDUTA ATUALIZADA|SEGUNDA CONDUTA/);assert.match(limpa,/# CONDUTA:/)
}
console.log('OK: conduta atual, edição substitui bloco antigo e remoção explícita não ressuscita texto.')
