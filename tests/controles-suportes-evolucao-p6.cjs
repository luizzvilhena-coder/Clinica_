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
  assert.match(texto,/AO LABORATÓRIO, ANEMIA \(HB 8,2 g\/dL\)/)
 }
 verificar(evolutionText(estado,hoje),'250')
 const atualizado=atualizarDebitoDispositivoP6(estado,'dir',{debito:'275'})
 verificar(evolutionText(atualizado,hoje),'275')
 const completo=gerarTextoEvolucaoResumo(atualizado,hoje,'UTI','',true,{topicosExcluidos:[]})
 assert.equal((completo.match(/dreno penrose/gi)||[]).length,1)
 assert.equal((completo.match(/hemodiálise realizada/gi)||[]).length,1)
 assert.match(completo,/AO LABORATÓRIO, ANEMIA \(HB 8,2 g\/dL\)/)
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

const {selecionarInfusaoP6}=load('lib/stop-infusao')
const {relatosClinicosBundleP6}=load('lib/relato-clinico-bundle-p6')
function formatos(estado,setor='UTI'){
 return [
  evolutionText(estado,hoje,setor),
  gerarTextoEvolucaoResumo(estado,hoje,setor,'',true,{topicosExcluidos:[]}),
  gerarTextoEvolucaoResumo(estado,hoje,setor,'',false,{topicosExcluidos:[]}),
  gerarTextoEvolucaoResumo(estado,hoje,setor,'',false),
 ]
}

test('STOP com data ou ausência confirmada de sedoanalgesia apenas com intubação, uma vez por evolução',()=>{
 const iot={...createLeito(),o2Sim:true,o2Interface:'iot'}
 const stop=selecionarInfusaoP6(iot,'sedo','stop','2026-12-06','10:00')
 const sem=selecionarInfusaoP6(iot,'sedo','nao',hoje,'11:00')
 for(const t of formatos(stop)){
  assert.equal((t.match(/EM STOP DE SEDOANALGESIA DESDE 06\/12\/2026/g)||[]).length,1)
  assert.doesNotMatch(t,/SEM SEDA|SEM SEDO|10:00/)
 }
 for(const t of formatos(sem))assert.equal((t.match(/SEM SEDOANALGESIA/g)||[]).length,1)
 for(const t of formatos({...stop,sedoStopData:''})){
  assert.match(t,/EM STOP DE SEDOANALGESIA/)
  assert.doesNotMatch(t,/SEDOANALGESIA DESDE|DATA NÃO INFORMADA/)
 }
 for(const estado of [iot,{...stop,o2Interface:'tqt'},{...stop,o2Sim:false,o2Interface:''},{...sem,o2Interface:'Cateter Nasal'}]){
  for(const t of formatos(estado))assert.doesNotMatch(t,/STOP DE SEDO|SEM SEDAÇÃO|SEM SEDOANALGESIA/)
 }
})

test('SVD aparece como diurese, sem a data de passagem, e SNG e SNE ficam fora das duas evoluções',()=>{
 const data='2026-11-28'
 const estado={...createLeito(),svdSim:true,svdDebito:'850',svdImplante:data,sngSim:true,sngImplante:data,sngDebito:'350',dietaVia:'SNE',
  p6Integracoes:{viaUrinaria:'SVD',diureseHoras:'24',dispositivos:[
   {...dispositivo('u','SVD'),data},
   {...dispositivo('ng','Sonda nasogástrica','','350'),data,revisao:'Manter'},
   {...dispositivo('ne','SNE'),data,revisao:'Manter'},
   dispositivo('prev','SNG','','50','12','2026-11-30'),
   dispositivo('dreno','Penrose','Direito','125','12'),
  ]}}
 for(const setor of ['UTI','Enfermaria'])for(const t of formatos(estado,setor)){
  assert.equal((t.match(/DIURESE POR SVD, DÉBITO DE 850 ML EM 24 H/g)||[]).length,1)
  assert.equal((t.match(/\bSVD\b/g)||[]).length,1)
  assert.doesNotMatch(t,/\bSNG\b|\bSNE\b|nasogástrica|nasoenteral|28\/11\/2026|2026-11-28|350 ML/i)
  assert.match(t,/DRENO PENROSE À DIREITA: DÉBITO DE 125 ML/i)
  assert.match(t,/DIETA ENTERAL|# DIETA\n- ENTERAL/i)
 }
 const bundle=relatosClinicosBundleP6(estado,hoje+':Diurno').flatMap(sec=>sec.linhas).join(' ')
 assert.match(bundle,/Sonda nasogástrica/i)
 assert.match(bundle,/SNE/i)
 assert.equal(estado.p6Integracoes.dispositivos[0].data,data)
})

test('distingue diurese zero, não medida, outra via e SVD já retirada',()=>{
 const base={...createLeito(),svdSim:true,sngSim:true,sngDebito:'450'}
 for(const t of formatos({...base,svdDebito:'0'})){
  assert.match(t,/DIURESE POR SVD, DÉBITO DE 0 ML/)
  assert.doesNotMatch(t,/SNG|450 ML/)
 }
 for(const t of formatos(base))assert.match(t,/DIURESE POR SVD, DÉBITO NÃO INFORMADO/)
 for(const t of formatos({...base,p6Integracoes:{viaUrinaria:'Fralda'}}))assert.doesNotMatch(t,/DIURESE POR SVD/)
 const retirado={...base,p6Integracoes:{viaUrinaria:'SVD',dispositivos:[dispositivo('u','SVD','','100','24',hoje)]}}
 for(const t of formatos(retirado))assert.doesNotMatch(t,/DIURESE POR SVD|RETIRO SVD EM/)
})

test('o bloco do bundle preserva o registro original e respeita a ausência de intubação na evolução',()=>{
 const chave=hoje+':Diurno'
 const estado={...createLeito(),p6Integracoes:{revisaoSedacao:'Sem sedação / não se aplica'}}
 assert.match(relatosClinicosBundleP6(estado,chave).flatMap(sec=>sec.linhas).join(' '),/sem sedação/i)
 for(const t of formatos(estado))assert.doesNotMatch(t,/sem sedação|sem sedoanalgesia/i)
 const ativa={...createLeito(),sedoSim:true,sedo:{propofol:{on:true,conc:'10',vazao:'6'}}}
 for(const t of formatos(ativa))assert.match(t,/PROPOFOL/i)
})

test('o texto automático e a evolução à parte exibem a mesma diurese e os mesmos achados',()=>{
 const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6')
 const {gerarBaseCardsEvolucaoP6}=load('components/uti/evolucao-completa-resumo')
 const {atualizarEvolucaoIncrementalP6:atualizar}=load('lib/atualizacao-evolucao-p6')
 for(const setor of ['Sala Vermelha','UTI','UTI 2 - 301']){
  const s={...createLeito(),idade:'52',svdDebito:'850',balanco:'-120',
   p6Integracoes:{diureseHoras:'12',diureseMl:'300'},
   labHistory:[{date:hoje,text:'HB 8,2',values:{hb:'8,2'}}]}
  const avulsa=evolutionText(s,hoje,setor,'achados')
  assert.match(avulsa,/DIURESE DE 850 ML EM 12 H, BH -120 ML/)
  assert.doesNotMatch(avulsa,/DIURESE NÃO INFORMADA|300 ML|SVD/)
  assert.match(avulsa,/AO LABORATÓRIO, ANEMIA \(HB 8,2 g\/dL\)/)
  const auto=gerarBaseCardsEvolucaoP6(s,hoje,setor,1,'',true)
  assert.equal(narrativaEvolucaoP6(auto),avulsa)
  assert.equal(narrativaEvolucaoP6(gerarTextoEvolucaoResumo(s,hoje,setor,'',true)),avulsa)
  const vazio=gerarTextoEvolucaoResumo(s,hoje,setor,'',false)
  assert.equal(narrativaEvolucaoP6(atualizar(vazio,auto,auto,true).texto),avulsa)
  assert.equal(narrativaEvolucaoP6(atualizar(vazio,auto,auto).texto),'')
  const manual=auto.replace(avulsa,'Revisão manual do plantão.')
  assert.equal(atualizar(manual,manual,auto,true).texto,manual)
  const mais={...s,svdDebito:'620',evolucaoRascunhoP6:avulsa}
  const novo=gerarBaseCardsEvolucaoP6(mais,hoje,setor,1,'',true)
  assert.equal(narrativaEvolucaoP6(atualizar(auto,auto,novo,true).texto),evolutionText(mais,hoje,setor,'achados'))
  const comNota=auto.replace(avulsa,avulsa+' Observação manual.')
  assert.equal(narrativaEvolucaoP6(atualizar(comNota,auto,novo,true).texto),evolutionText(mais,hoje,setor,'achados')+' Observação manual.')
 }
})

test('sem via, fralda, espontânea, nefrostomia, zero e ausência de medida',()=>{
 const gerar=(svdDebito,x={})=>evolutionText({...createLeito(),svdDebito,p6Integracoes:x},hoje,'Sala Vermelha','achados')
 assert.match(gerar('0',{controlesHoras:'6'}),/DIURESE DE 0 ML EM 6 H/)
 assert.match(gerar('',{diureseMl:'1050',diureseHoras:'24'}),/DIURESE DE 1.050 ML EM 24 H/)
 assert.match(gerar(''),/DIURESE NÃO INFORMADA/)
 assert.doesNotMatch(gerar(''),/DIURESE DE 0|ANÚRIA/)
 assert.match(gerar('',{padraoUrinario:'Anúria'}),/DIURESE AUSENTE \(ANÚRIA\)/)
 for(const viaUrinaria of ['Fralda','Espontânea','Nefrostomia','SVD']){
  const t=gerar('350',{viaUrinaria,diureseHoras:'3'})
  assert.match(t,/350 ML EM 3 H/)
  assert.ok(t.includes(viaUrinaria.toUpperCase()))
  assert.equal(t.split('350 ML').length,2)
 }
})
