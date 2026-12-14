const assert = require('node:assert/strict')
const {test} = require('node:test')
const load = require('./helpers/carregar-ts.cjs')()
const {createLeito} = load('lib/uti')
const {evolutionText} = load('components/uti/evolucao-plantao')
const {gerarTextoEvolucaoResumo} = load('components/uti/evolucao-completa-resumo')
const {atualizarDebitoDispositivoP6,textoHemodialiseControlesP6} = load('lib/controles-dispositivos-p6')

const hoje = '2026-12-09'
function dispositivo(id,nome,local='',debito='',debitoHoras='',retirado='') {
 return {id,nome,local,debito,debitoHoras,retirado,data:'',aspecto:'',revisao:'',justificativa:''}
}
const s = () => ({...createLeito(),nomeCompleto:'Teste Fictício',estadoGeralP6:'grave',peso:'70',
 o2Sim:true,o2Interface:'Cateter Nasal',o2Litros:'3',glasgowOcular:'4',glasgowVerbal:'5',glasgowMotora:'6',
 balanco:'-400',hdSim:true,hdTxt:'2500',labHistory:[{date:hoje,text:'HB 8,2',values:{hb:'8,2'}}],
 dvaSim:true,dva:{noradrenalina:{on:true,conc:'64',vazao:'5'}},
 p6Integracoes:{hdData:'2026-12-08',dispositivos:[
   dispositivo('esq','Dreno tubular','Esquerdo','0','24'),
   dispositivo('dir','Penrose','Direito','250','12'),
   dispositivo('ost','Ileostomia','','300','24'),
   dispositivo('cvc','CVC'),dispositivo('antigo','Dreno antigo','','750','8','2026-12-07'),
 ]},
})

test('gera o texto corrido, atualiza no lugar e mantém balanço e laboratório',()=>{
 const estado=s()
 const verificar = (texto,valor) => {
  assert.match(texto,/^PACIENTE EM GRAVE ESTADO GERAL, EM SUPORTE DE O2 POR CATETER NASAL A 3 L\/MIN/)
  assert.match(texto,/GLASGOW 15/)
  assert.match(texto,/NORADRENALINA[^.]+\(5 ML\/H\)/)
  assert.ok(texto.includes('BH -400 ML. Dreno tubular à esquerda: débito de 0 mL em 24 h. Dreno Penrose à direita: débito de '+valor+' mL em 12 h. Ileostomia: débito de 300 mL em 24 h. Hemodiálise realizada ontem (08/12/2026), com retirada de 2.500 mL.'))
  assert.equal((texto.match(/Dreno Penrose/g)||[]).length,1)
  assert.doesNotMatch(texto,/Dreno antigo|\bCVC\b|\bTOT\b/)
  assert.match(texto,/AO LABORATÓRIO: ANEMIA 8,2/)
 }
 verificar(evolutionText(estado,hoje),'250')
 const atualizado=atualizarDebitoDispositivoP6(estado,'dir',{debito:'275'})
 verificar(evolutionText(atualizado,hoje),'275')
 const completo=gerarTextoEvolucaoResumo(atualizado,hoje,'UTI','',true,{topicosExcluidos:[]})
 assert.equal((completo.match(/dreno penrose/gi)||[]).length,1)
 assert.equal((completo.match(/hemodiálise realizada/gi)||[]).length,1)
 assert.match(completo,/# LABORATÓRIOS[\s\S]*HB 8,2/)
 assert.match(completo,/# DISPOSITIVOS\n- DRENO ANTIGO — RETIRADO EM 07\/12\/2026/)
})

test('a data é relativa à evolução e o texto respeita campos vazios e planejamento',()=>{
 const estado=s()
 const usar=(hdData,hdStatus,hdTxt)=>textoHemodialiseControlesP6({...estado,hdTxt,p6Integracoes:{hdData,hdStatus}},hoje)
 assert.equal(usar('2026-12-09','Realizada','0'),'Hemodiálise realizada hoje (09/12/2026), com retirada de 0 mL')
 assert.equal(usar('2026-11-30','Realizada',''),'Hemodiálise realizada em 30/11/2026')
 assert.equal(usar('','Realizada','1200'),'Hemodiálise realizada, com retirada de 1.200 mL')
 assert.equal(usar('2026-12-08','',''),'Hemodiálise ontem (08/12/2026)')
 assert.match(usar('2026-12-09','Programada','2500'),/^Hemodiálise programada para hoje \(09\/12\/2026\)$/)
 assert.doesNotMatch(usar('2026-12-09','Programada','2500'),/realizada|retirada/i)
 const semHoras=atualizarDebitoDispositivoP6(estado,'dir',{debitoHoras:''})
 assert.match(evolutionText(semHoras,hoje),/Dreno Penrose à direita: débito de 250 mL\./)
 const vazio=atualizarDebitoDispositivoP6(semHoras,'dir',{debito:''})
 assert.match(evolutionText(vazio,hoje),/Dreno Penrose à direita: débito não informado\./)
})
