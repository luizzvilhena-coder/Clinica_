const assert=require('node:assert/strict')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {ANTIBIOTICOS,createLeito}=load('lib/uti')
const {identificarAtbRenal:atb,opcoesRenais:op,modalidades,faixaClcr}=load('lib/ajuste-renal-atb-p6')
const {AjusteRenalAtbPopup}=load('components/uti/ajuste-renal-atb')

for(const nome of ANTIBIOTICOS){
  assert.equal(atb(nome),nome)
  assert.ok(op(nome,'sem').length&&op(nome,'hd').length,nome)
  for(const modo of Object.keys(modalidades)){
    const fontes=op(nome,modo)
    assert.equal(new Set(fontes.map(o=>o.fonte.nome)).size,fontes.length)
    for(const {fonte,regimes} of fontes){
      assert.equal(new URL(fonte.url).protocol,'https:')
      assert.doesNotMatch(fonte.url,/ucsf|undefined/i)
      assert.ok(regimes.length)
      assert.equal(new Set(regimes.map(r=>r.titulo)).size,regimes.length)
      for(const r of regimes){
        assert.ok(r.titulo&&(r.faixas?.length||r.manutencao||r.nota))
        if(modo!=='hd')assert.ok(!r.suplemento)
        if(modo!=='sem')assert.ok(!r.faixas)
        for(const [limite,dose] of r.faixas||[]){
          assert.match(limite,/^[<>≥≤]?\d+(?:–<?\d+)?$/)
          assert.ok(dose)
        }
      }
    }
  }
}
for(const [texto,esperado] of [
  ['Tazocin 4,5 g','Piperacilina/Tazobactam'],['Pip-tazo','Piperacilina/Tazobactam'],
  ['Ceftolozana 1g + Tazobactam 0,5 g','Ceftolozano/Tazobactam'],['Zerbaxa','Ceftolozano/Tazobactam'],
  ['Ceftazidima 2 g / Avibactam 500mg','Ceftazidima/Avibactam'],['Torgena','Ceftazidima/Avibactam'],
  ['Ampicilina + Sulbactam 3g','Ampicilina/Sulbactam'],['Unasyn','Ampicilina/Sulbactam'],
  ['Polimixina E','Colistina'],['CIPRO 400 mg EV','Ciprofloxacino'],['Cefepima','Cefepime'],
  ['TMP + SMX','Sulfametoxazol/Trimetoprim'],['Amikacina','Amicacina'],
  ['Tazobactam',null],['Meropenem/vaborbactam',null],['Cefepime + vancomicina',null],
  ['Levo',null],['Polimixina',null],['Cipro colírio',null],['Ampicilina/durlobactam',null],
  ['Amoxicilina',null],['Creme de aciclovir tópico',null],
])assert.equal(atb(texto),esperado,texto)
const regime=(nome,modo,fonte,n=0)=>op(nome,modo).find(o=>o.fonte.nome.includes(fonte)).regimes[n]
const cef=regime('Cefepime','sem','ABL')
const dose=(r,x)=>faixaClcr(r,x)?.[1]
assert.equal(dose(cef,50),'2 g a cada 12 h')
assert.equal(dose(cef,50.01),'2 g a cada 8 h')
assert.equal(dose(cef,10),'1 g a cada 24 h')
assert.equal(dose(cef,29.99),undefined)
assert.equal(dose(regime('Cefepime','sem','ILAS'),10),undefined)
assert.equal(dose(regime('Cefepime','sem','ILAS'),51),'2 g a cada 12 h')
assert.equal(dose(regime('Meropenem','sem','ILAS',1),23),'1 g a cada 12 h')
assert.equal(dose(regime('Meropenem','sem','ILAS'),23),'500 mg a cada 12 h')
assert.equal(dose(regime('Ciprofloxacino','sem','Camilo'),21),undefined)
assert.equal(dose(regime('Ertapenem','sem','MSD'),23),undefined)
assert.equal(dose(regime('Amicacina','sem','Einstein'),39.9),'A cada 48 h')
assert.equal(dose(regime('Amicacina','sem','Einstein'),40),'A cada 36 h')
assert.ok(!regime('Cefepime','hd','ABL').suplemento)
assert.match(regime('Cefepime','hd','ILAS').suplemento,/1 g/)
assert.match(regime('Ertapenem','hd','Invanz').suplemento,/150 mg.*menos de 6 h/)
assert.match(regime('Piperacilina/Tazobactam','hd','Pfizer').suplemento,/2,25 g/)
assert.match(regime('Ceftolozano/Tazobactam','hd','MSD',1).manutencao,/450 mg/)
assert.equal(op('Meropenem','dpac').length,0)
assert.match(regime('Vancomicina','sled','IDSA').manutencao,/15 mg/)
assert.notDeepEqual(regime('Meropenem','cvvhd','ILAS'),regime('Meropenem','cvvh','ILAS'))
const dados={...createLeito(),idade:'60',peso:'72',sexo:'Masculino',creat:'2'}
const html=(medicamento,extra={},pediatria=false)=>renderToStaticMarkup(React.createElement(AjusteRenalAtbPopup,{medicamento,dados:{...dados,...extra},pediatria,onClose(){}}))
assert.match(html('Ciprofloxacino'),/Sírio-Libanês/)
assert.doesNotMatch(html('Meropenem',{},true),/Selecione a fonte|mg|Cockcroft/)
assert.doesNotMatch(html('Meropenem',{idade:'12'}),/Selecione a fonte|mg|Cockcroft/)
assert.match(html('Meropenem',{idade:''}),/Confirmo paciente adulto/)
assert.match(html('Meropenem',{hdSim:true}),/Há registro de diálise/)
assert.doesNotMatch(html('Ertapenem',{hdSim:true}),/500 mg|Cockcroft/)
assert.doesNotMatch(html('Ampicilina'),/Faixa do leito/)
assert.match(html('Ampicilina'),/Cockcroft/)
assert.doesNotMatch(html('Ertapenem'),/Cockcroft/)
console.log('OK · identificação, protocolos, diálise, faixas e proteção pediátrica')


const {validarEdicaoClearanceP6:validar}=load('lib/dados-clearance-p6')
const {calcTfg}=load('lib/uti')
const parcial=validar({peso:' 72,5 kg '}).campos
assert.deepEqual(parcial,{peso:'72.5'})
assert.deepEqual(validar({peso:'72.500'}).campos,parcial)
assert.deepEqual(validar(parcial).campos,parcial)
assert.equal(calcTfg({...createLeito(),...parcial}),null)
assert.equal(calcTfg({...dados,...validar({peso:'72'}).campos}),40)
assert.equal(calcTfg({...dados,...validar({peso:'72.125'}).campos}),80*72.125/144)
assert.deepEqual(validar({idade:' 52 ',sexo:'Feminino'}).campos,{idade:'52',sexo:'Feminino'})
for(const campo of [{},{peso:''},{peso:'0'},{peso:'NaN'},{peso:'-72'},{peso:'73..5'},{sexo:'M'},{idade:'14'},{idade:'140'}])assert.ok(validar(campo).erro)

