const assert=require('node:assert/strict')
const {test}=require('node:test')
const {manterConsultaAtivaP6,consultaPedeRetomadaP6,compararFilaExamesP6}=require('../lib/continuidade-exames-p6.ts')
const estado=(extra={})=>({identidade:'PACIENTE SINTETICO',unidade:'2694778',estado:'fila',solicitadoEm:1,...extra})
test('resultado parcial cede a vez a outro leito sem perder o que já foi recebido',async()=>{
 let c=estado(),n=0,agora=100000
 await manterConsultaAtivaP6({limite:400000,agora:()=>agora,ler:async()=>c,
  executar:async()=>{n++;c={...c,estado:'parcial',solicitadoEm:++agora,concluidos:['ordem-lida'],laboratorio:[{id:'coleta-lida'}]};return c.solicitadoEm},
  aguardar:async ms=>{agora+=ms},preparar:async()=>null})
 assert.equal(n,1)
 assert.equal(c.estado,'parcial')
 assert.deepEqual(c.concluidos,['ordem-lida'])
 assert.deepEqual(c.laboratorio,[{id:'coleta-lida'}])
})
test('retoma duas partes e conclui sem ação do usuário',async()=>{
 let agora=100000,c=estado(),chamadas=0,preparos=0;const pausas=[]
 await manterConsultaAtivaP6({limite:400000,agora:()=>agora,aguardar:async ms=>{pausas.push(ms);agora+=ms},ler:async()=>c,
 executar:async()=>{chamadas++;c={...c,solicitadoEm:++agora,estado:chamadas===3?'atualizado':'parcial',concluidos:Array.from({length:chamadas},(_,i)=>'pedido'+i)};return c.solicitadoEm},
 preparar:async anterior=>{assert.equal(anterior.identidade,c.identidade);preparos++;return c={...c,estado:'fila',solicitadoEm:++agora}}})
 assert.equal(chamadas,3);assert.equal(preparos,2);assert.equal(c.estado,'atualizado');assert.deepEqual(pausas,[2000,2000]);assert.equal(c.concluidos.length,3)
})
test('respeita prazo da função e deixa a parte recebida disponível',async()=>{
 let agora=100000,c=estado(),preparos=0
 await manterConsultaAtivaP6({limite:166000,agora:()=>agora,aguardar:async()=>assert.fail('sem tempo para reiniciar'),ler:async()=>c,
 executar:async()=>{c={...c,estado:'parcial',solicitadoEm:++agora,concluidos:['recebido']};return c.solicitadoEm},
 preparar:async()=>{preparos++;return c}})
 assert.equal(preparos,0);assert.deepEqual(c.concluidos,['recebido'])
})
test('não retoma se outro pedido ou paciente tomou o lugar da consulta',async()=>{
 for(const troca of [c=>({...c,solicitadoEm:c.solicitadoEm+1}),c=>({...c,identidade:'OUTRO PACIENTE'})]){
 let c=estado(),preparos=0
 await manterConsultaAtivaP6({limite:400000,agora:()=>100000,ler:async()=>c,
 executar:async()=>{c={...c,estado:'parcial',solicitadoEm:2};return 2},
 aguardar:async()=>{c=troca(c)},preparar:async()=>{preparos++;return c}})
 assert.equal(preparos,0)
 }
})
test('erro, identificação e conclusão não geram repetição apertada',async()=>{
 for(const fim of ['erro','identificacao','atualizado','pendente','sem-exames']){
 let c=estado(),chamadas=0
 await manterConsultaAtivaP6({limite:400000,agora:()=>100000,ler:async()=>c,executar:async()=>{chamadas++;c={...c,estado:fim,solicitadoEm:2};return 2},aguardar:async()=>assert.fail('não deve repetir'),preparar:async()=>assert.fail('não deve reiniciar')})
 assert.equal(chamadas,1)
 }
})
test('não repete um trabalho que ficou reservado em outro processo',async()=>{
 let c=estado(),chamadas=0
 await manterConsultaAtivaP6({limite:400000,agora:()=>100000,ler:async()=>c,executar:async()=>{chamadas++;return undefined},aguardar:async()=>assert.fail('não deve repetir'),preparar:async()=>assert.fail('não deve reiniciar')})
 assert.equal(chamadas,1)
})
test('retomada automática respeita o horário do portal e recupera consulta travada',()=>{
 assert.equal(consultaPedeRetomadaP6(estado({estado:'parcial',tentarEm:200}),199),false)
 assert.equal(consultaPedeRetomadaP6(estado({estado:'parcial',tentarEm:200}),200),true)
 assert.equal(consultaPedeRetomadaP6(estado({estado:'erro',tentarEm:900000}),200),false)
 assert.equal(consultaPedeRetomadaP6(estado({estado:'identificacao'}),999999),false)
 assert.equal(consultaPedeRetomadaP6(estado({estado:'consultando',solicitadoEm:1}),270001),true)
 assert.equal(consultaPedeRetomadaP6(estado({estado:'consultando',solicitadoEm:1}),270000),false)
})
test('partes sem progresso recebem pausas crescentes limitadas',async()=>{
 let agora=100000,c=estado(),i=0;const pausas=[]
 await manterConsultaAtivaP6({limite:400000,agora:()=>agora,ler:async()=>c,aguardar:async ms=>{pausas.push(ms);agora+=ms},
 executar:async()=>{c={...c,estado:++i===6?'atualizado':'parcial',solicitadoEm:++agora,concluidos:['fixo']};return c.solicitadoEm},preparar:async()=>c={...c,estado:'fila',solicitadoEm:++agora}})
 assert.deepEqual(pausas,[2000,4000,8000,15000,15000])
})
test('resultado parcial com falha respeita o intervalo antes de nova tentativa',async()=>{
 let c=estado(),chamadas=0
 await manterConsultaAtivaP6({limite:400000,agora:()=>100000,ler:async()=>c,
 executar:async()=>{chamadas++;c={...c,estado:'parcial',solicitadoEm:2,tentarEm:160000};return 2},
 aguardar:async()=>assert.fail('deve aguardar o horário programado'),preparar:async()=>assert.fail('não deve ignorar o intervalo')})
 assert.equal(chamadas,1);assert.equal(c.tentarEm,160000)
})
test('atualização manual tem prioridade sobre a rotina da fila',()=>{
 const manual={id:4,estado:{estado:'fila',prioridade:true,terminadoEm:100}},rotina={id:1,estado:{estado:'fila',terminadoEm:1}},antigo={id:2,estado:{estado:'parcial',terminadoEm:0}}
 assert.deepEqual([antigo,rotina,manual].sort(compararFilaExamesP6).map(x=>x.id),[4,1,2])
})
