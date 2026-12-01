const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')(process.cwd()),{createLeito}=load('lib/uti.ts')
const {iniciarRevisaoVm,concluirRevisaoVm}=load('lib/revisao-ventilatoria.ts'),{condutaVmVazia,propostaAjusteVm}=load('lib/revisao-ventilatoria-guiada.ts')
const s={...createLeito(),o2Sim:true,o2Interface:'iot',vmModo:'PCV',vmAssincronico:true,vmSincronico:false,vmAssincroniaTipoP6:'ciclagem-precoce',vmParametrosP6:{tempoInspiratorio:'1',frequenciaProgramada:'20'}}
const chave='2026-12-01:Noturno',g={...condutaVmVazia(),status:'realizado',plano:'Ajuste de Ti',bnm:'Não',neurocritico:'Não',protocolo:'Protocolo local confirmado',passo:'0.1',frReferencia:'20',seguranca:true}
assert.equal(propostaAjusteVm('ciclagem-precoce','PCV','1',g).valor,1.1)
for(const patch of [{seguranca:false},{protocolo:''},{passo:''},{passo:'0'},{bnm:'Sim'},{bnm:''},{neurocritico:'Sim',restricaoSedacao:''},{passo:'2'}])assert.equal(propostaAjusteVm('ciclagem-precoce','PCV','1',{...g,...patch}).valor,null)
assert.equal(propostaAjusteVm('reverso','PCV','1',g).valor,null)
assert.equal(propostaAjusteVm('ciclagem-tardia','PSV','20',{...g,passo:'5'}).valor,25)
const r={...iniciarRevisaoVm(s),guiada:g,resultado:'sincronico',modo:'VCV',parametros:{...s.vmParametrosP6,tempoInspiratorio:'1.1'}}
const saved=concluirRevisaoVm(s,chave,r,'Médico',new Date('2026-12-01T04:00:00Z'),'t1')
assert.equal(saved.vmModo,'PCV');assert.equal(saved.vmParametrosP6.tempoInspiratorio,'1','proposta não atualiza parâmetros sem confirmar registro')
assert.equal(saved.vmSincronico,true);assert.equal(saved.bundleUtiP6.plantoes[chave].ventilacao.historico[0].guiada.passo,'0.1')
const applied=concluirRevisaoVm(s,chave,{...r,guiada:{...g,registrarParametros:true,parametrosConferidos:true}},'Médico',undefined,'t2');assert.equal(applied.vmParametrosP6.tempoInspiratorio,'1.1');assert.equal(applied.vmModo,'VCV')
assert.throws(()=>concluirRevisaoVm(s,chave,{...r,guiada:{...g,registrarParametros:true}},'Médico'),/conferido/)
assert.throws(()=>concluirRevisaoVm(s,chave,{...r,guiada:{...g,status:'impossibilitado'}},'Médico'),/motivo/)
const impedida={...r,resultado:'nao-reavaliado',guiada:{...g,status:'impossibilitado',motivo:'BNM',bnm:'Sim'}}
const blocked=concluirRevisaoVm(s,chave,impedida,'Médico',undefined,'t3');assert.equal(blocked.vmAssincronico,true);assert.equal(blocked.vmParametrosP6.tempoInspiratorio,'1');assert.equal(blocked.bundleUtiP6.plantoes[chave].ventilacao.historico[0].resultado,'nao-reavaliado')
assert.throws(()=>concluirRevisaoVm(s,chave,{...impedida,resultado:'sincronico'},'Médico'),/BNM/)
assert.throws(()=>concluirRevisaoVm({...s,vmModo:'PSV'},chave,r,'Médico'),/mudaram/)
const outra=concluirRevisaoVm(s,chave,{...r,resultado:'outra',tipo:'ciclagem-tardia',associadas:[]},'Médico',undefined,'t4');assert.equal(outra.vmAssincroniaTipoP6,'ciclagem-tardia')
console.log('OK: proposta com protocolo, bloqueios, registro opcional, BNM, impedimentos, nova assincronia e contexto desatualizado.')
