const assert=require('node:assert/strict')
const {test}=require('node:test')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {medidaDiureseP6}=load('lib/controles-dispositivos-p6')
const {SinaisVitaisResumo}=load('components/uti/sinais-vitais-resumo')
const {evolutionText}=load('components/uti/evolucao-plantao')
const {gerarBaseCardsEvolucaoP6,gerarTextoEvolucaoResumo}=load('components/uti/evolucao-completa-resumo')
const {narrativaEvolucaoP6}=load('lib/narrativa-evolucao-p6')
const {atualizarEvolucaoIncrementalP6}=load('lib/atualizacao-evolucao-p6')

const dia='2026-12-30'
const base=()=>({...createLeito(),peso:'70',svdDebito:'1140',balanco:'-100',
 p6Integracoes:{diureseHoras:'24',controlesHoras:'6',viaUrinaria:'SVD'}})
const resumo=(s,setor='UTI')=>renderToStaticMarkup(React.createElement(SinaisVitaisResumo,{s,setor}))

test('o resumo, a evolução à parte e a nova evolução mostram a mesma taxa uma única vez',()=>{
 const s=base()
 for(const setor of ['UTI','Sala Vermelha','UTI 2 - 301']){
  const html=resumo(s,setor)
  assert.ok(html.includes('<dt>Diurese</dt><dd>1140 mL / 24h (0,68 mL/kg/h)</dd>'))
  assert.ok(html.includes('<dt>Balanço hídrico</dt><dd>-100 mL</dd>'))
  const avulsa=evolutionText(s,dia,setor,'achados')
  assert.ok(avulsa.includes('DIURESE PRESENTE POR SVD, DÉBITO DE 1.140 ML EM 24 H (0,68 mL/kg/h)'))
  const auto=gerarBaseCardsEvolucaoP6(s,dia,setor,1,'',true)
  assert.equal(narrativaEvolucaoP6(auto),avulsa)
  for(const gerar of [true,false]){
   const texto=gerarTextoEvolucaoResumo(s,dia,setor,'',gerar,{topicosExcluidos:[]})
   assert.equal((texto.match(/mL\/kg\/h/gi)||[]).length,1)
   assert.ok(texto.includes('(0,68 mL/kg/h)'))
  }
 }
})

test('usa o período da diurese, aceita decimais e não pressupõe sonda',()=>{
 for(const [horas,taxa] of [['3','2,00'],['6','1,00'],['12','0,50'],['24','0,25']]){
  const s={...base(),svdDebito:'375',peso:'62,5',p6Integracoes:{diureseHoras:horas,controlesHoras:'24',viaUrinaria:'Fralda'}}
  const texto=evolutionText(s,dia,'UTI','achados')
  assert.ok(texto.includes('DIURESE PRESENTE EM FRALDA DE 375 ML EM '+horas+' H ('+taxa+' mL/kg/h)'))
  assert.doesNotMatch(texto,/SVD/)
  assert.ok(resumo(s).includes('375 mL / '+horas+'h ('+taxa+' mL/kg/h)'))
  const gerado=gerarTextoEvolucaoResumo(s,dia,'UTI','',true,{topicosExcluidos:[]})
  assert.equal((gerado.match(/mL\/kg\/h/gi)||[]).length,1)
 }
 const legado={...createLeito(),peso:'62.5 kg',p6Integracoes:{diureseMl:'1.020 mL',controlesHoras:'24'}}
 assert.equal(medidaDiureseP6(legado).taxa,'0,68 mL/kg/h')
})

test('distingue zero de registro ausente e não calcula com dados inválidos',()=>{
 const zero={...base(),svdDebito:'0'}
 assert.ok(resumo(zero).includes('0 mL / 24h (0,00 mL/kg/h)'))
 assert.doesNotMatch(evolutionText(zero,dia,'UTI','achados'),/DIURESE PRESENTE/)
 assert.equal(medidaDiureseP6({...base(),svdDebito:'1'}).taxa,'<0,01 mL/kg/h')
 for(const valor of ['','0','-1','?']){
  for(const s of [{...base(),peso:valor},{...base(),p6Integracoes:{diureseHoras:valor}}]){
   assert.match(resumo(s),/1140 mL/)
   assert.doesNotMatch(resumo(s)+evolutionText(s,dia,'UTI','achados'),/mL\/kg\/h|NaN|Infinity/i)
  }
 }
 for(const svdDebito of ['','-10','não medida'])assert.equal(medidaDiureseP6({...base(),svdDebito}).taxa,'')
})

test('aproveita a aferição da sonda ativa e ignora a sonda retirada',()=>{
 const svd={nome:'SVD',debito:'420',debitoHoras:'6',retirado:''}
 const s={...base(),svdDebito:'',p6Integracoes:{viaUrinaria:'SVD',dispositivos:[svd]}}
 assert.equal(medidaDiureseP6(s).taxa,'1,00 mL/kg/h')
 svd.retirado=dia
 assert.equal(medidaDiureseP6(s).taxa,'')
 assert.doesNotMatch(evolutionText(s,dia,'UTI','achados'),/SVD|420 ML/)
})

test('recalcula ao gerar com o peso atualizado e conserva a anotação manual',()=>{
 const gerar=s=>gerarBaseCardsEvolucaoP6(s,dia,'UTI',1,'',true)
 const anterior=gerar(base())
 const frase=narrativaEvolucaoP6(anterior)
 const anotada=anterior.replace(frase,frase+' Observação manual.')
 const nova=gerar({...base(),peso:'50'})
 const texto=atualizarEvolucaoIncrementalP6(anotada,anterior,nova,true).texto
 assert.equal(narrativaEvolucaoP6(texto),narrativaEvolucaoP6(nova)+' Observação manual.')
 assert.ok(texto.includes('(0,95 mL/kg/h)'))
 assert.ok(!texto.includes('(0,68 mL/kg/h)'))
})
