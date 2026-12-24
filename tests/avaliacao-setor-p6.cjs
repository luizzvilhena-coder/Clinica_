const {test}=require('node:test')
const assert=require('node:assert/strict')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {ResumoSuportes}=load('components/uti/cartoes-resumo-clinico')
const {topicosLaterais}=load('components/uti/navegacao-topicos')
const {topicosDoSetorP6,previaOxigenioEnfermariaP6,previaNeuroEnfermariaP6}=load('lib/avaliacao-enfermaria-p6')
const {correspondePesquisaMedicaP6}=load('lib/pesquisa-medica-p6')
const render=(s,setor,compacto)=>renderToStaticMarkup(React.createElement(ResumoSuportes,{s,setor,compacto,onEditar:()=>{}}))

test('o resumo e a edição da Enfermaria usam os dados do setor e preservam os registros',()=>{
 const s={...createLeito(),estadoGeralP6:'regular',o2Sim:true,o2Litros:'2',o2Interface:'Cateter Nasal',
  padraoRespiratorioEnfermariaP6:'eupneico',glasgowOcular:'4',glasgowVerbal:'5',glasgowMotora:'6',
  neuroDescricao:'Descrição de teste',cvcSim:true,dvaStop:true,sedoSim:true,rass:'-3',vmModo:'teste-vm'}
 const anterior=JSON.stringify(s)
 for(const compacto of [false,true]){
  const ward=render(s,'Enfermaria',compacto)
  for(const valor of ['Editar avaliação à beira-leito','Glasgow 15/15','Descrição de teste','Regular estado geral','Eupneico','Cateter Nasal','2 L/min','CVC'])assert.ok(ward.includes(valor),valor)
  assert.doesNotMatch(ward,/vasoativas|DVA|sedação|RASS|teste-vm|suportes intensivos/i)
  for(const setor of ['UTI','UTI CTQ','Pediatria']){
   const uti=render(s,setor,compacto)
   assert.match(uti,/Drogas vasoativas/)
   assert.match(uti,/Sedação e avaliação neurológica/)
  }
 }
 assert.equal(JSON.stringify(s),anterior)
})
test('sem dados confirmados não se inventam oxigênio, estado geral ou Glasgow',()=>{
 const s=createLeito()
 assert.equal(previaOxigenioEnfermariaP6(s),'')
 assert.deepEqual(previaNeuroEnfermariaP6(s),{estado:'',neurologia:''})
 assert.equal(previaOxigenioEnfermariaP6({...s,confirmacoes:{o2:true},o2Litros:'3'}),'Sem O₂ suplementar')
})
test('pesquisa e menu exibem apenas os tópicos disponíveis no setor',()=>{
 const itens=[{id:'2',label:'O₂',aliases:'VM IOT'},{id:'3',label:'Sedação',aliases:'RASS'},{id:'4',label:'Drogas vasoativas',aliases:'DVA'},{id:'saps3',label:'SAPS 3'}]
 const ward=topicosDoSetorP6(itens,'Enfermaria')
 assert.deepEqual(ward.map(i=>i.id),['2','3'])
 for(const termo of ['DVA','sedação','RASS','SAPS 3','VM'])assert.ok(!ward.some(i=>correspondePesquisaMedicaP6(i,termo)),termo)
 for(const termo of ['glasgow','estado geral','neurologia','o2','padrão respiratório'])assert.ok(ward.some(i=>correspondePesquisaMedicaP6(i,termo)),termo)
 assert.deepEqual(topicosDoSetorP6(itens,'UTI'),itens)
 for(const premium of [true,false]){
  const grupo=setor=>topicosLaterais(setor,true,premium).find(x=>x.id==='suporte').filhos.map(x=>x.id)
  assert.deepEqual(grupo('Enfermaria'),['2','3','5'])
  assert.deepEqual(grupo('UTI'),['2','3','4','5'])
 }
})

test('descrição neurológica aceita correções em português sem ativá-las no fluxo de oxigênio',()=>{
 const {NeurologiaEnfermariaP6,OxigenioEnfermariaP6}=load('components/uti/suportes-enfermaria-p6')
 const s={...createLeito(),neuroDescricao:'Texto Misto',o2Sim:true}
 const html=Componente=>renderToStaticMarkup(React.createElement(Componente,{s,set:()=>{}}))
 const campo=html(NeurologiaEnfermariaP6).match(/<input[^>]+aria-label="Descrição neurológica"[^>]*>/)?.[0]
 assert.ok(campo)
 for(const atributo of ['lang="pt-BR"','autocorrect="on"','autocapitalize="sentences"','spellcheck="true"','value="Texto Misto"'])
  assert.ok(campo.toLowerCase().includes(atributo.toLowerCase()),atributo)
 assert.ok(campo.includes('value="Texto Misto"'))
 assert.doesNotMatch(html(OxigenioEnfermariaP6),/autocorrect="on"/i)
})
