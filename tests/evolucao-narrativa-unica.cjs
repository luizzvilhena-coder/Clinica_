const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')()
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6.ts')
const {gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo.tsx')
const {createLeito}=load('lib/uti.ts')
const antigo='# EVOLUÇÃO MÉDICA\nENFERMARIA\n\n# HIPÓTESE DIAGNÓSTICA:\n- HD ANTIGA\n\n# EVOLUÇÃO:\nNARRATIVA MANUAL\n\n# OBSERVAÇÃO INTERNA\nDETALHE DA NARRATIVA\n\n# LABORATÓRIO:\n- EXAME ANTIGO\n\n# CONDUTA:\n- CONDUTA ANTIGA'
const corpo='NARRATIVA MANUAL\n\n# OBSERVAÇÃO INTERNA\nDETALHE DA NARRATIVA'
assert.equal(narrativaEvolucaoP6(antigo),corpo)
assert.equal(narrativaEvolucaoP6('# HDA:\nHISTÓRIA\n\n# CONDUTA:\nANTIGA'),'')
assert.equal(narrativaEvolucaoP6('TEXTO LIVRE'),'TEXTO LIVRE')
const s={...createLeito(),diag:'HD ATUAL',condutas:['CONDUTA ATUAL'],atbSim:false,atbPrevSim:false,labHistory:[{date:'2026-11-30',text:'HB 10',values:{hb:'10'}}]}
for(const setor of ['UTI','Enfermaria','Pediatria'])for(const premium of [false,true]){
 const gerado=gerarTextoEvolucaoResumo(s,'2026-11-30',setor,antigo,premium,{todosLabs:true})
 assert.equal(narrativaEvolucaoP6(gerado),corpo)
 assert.match(gerado,/HD ATUAL/);assert.match(gerado,/CONDUTA ATUAL/);assert.match(gerado,/HB 10/)
 assert.doesNotMatch(gerado,/HD ANTIGA|CONDUTA ANTIGA|EXAME ANTIGO/)
 assert.match(gerado,/# ANTIMICROBIANOS ATUAIS:?\n- SEM/)
 assert.equal(gerarTextoEvolucaoResumo(s,'2026-11-30',setor,gerado,premium,{todosLabs:true}),gerado)
}
console.log('OK: somente narrativa editada; dados atuais dos cards, ordem e idempotência.')
