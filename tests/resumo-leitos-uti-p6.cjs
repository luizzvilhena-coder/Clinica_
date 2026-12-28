const assert=require('node:assert/strict')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {gruposUti2}=load('lib/setores-p6')
const {SinaisVitaisResumo,resumoUtiP6}=load('components/uti/sinais-vitais-resumo')
const {CartaoRecolhivelResumoP6}=load('components/uti/cartao-recolhivel-resumo-p6')
const render=(componente,props)=>renderToStaticMarkup(React.createElement(componente,props))
const s={...createLeito(),svdDebito:'1200',balanco:'-300',evac:'sim',evacAspecto:'pastosa',hdSim:true,hdTxt:'500'}
for(const setor of ['UTI','Sala Vermelha','UTI 2',...gruposUti2.map(g=>g.setor)]){
  assert.equal(resumoUtiP6(setor),true)
  const html=render(SinaisVitaisResumo,{s,setor})
  assert.match(html,/data-p6-sinais-uti=/)
  assert.equal(html.match(/data-sinal=/g).length,9)
  assert.match(html,/<dt>Diurese<\/dt><dd>1200 mL<\/dd>/)
  assert.match(html,/<dt>Balanço hídrico<\/dt><dd>-300 mL<\/dd>/)
  assert.match(html,/<dt>Evacuações<\/dt><dd>Sim, pastosa<\/dd>/)
  assert.match(html,/<dt>Hemodiálise<\/dt><dd>500 mL<\/dd>/)
}
for(const setor of ['Enfermaria','Pediatria','Sala Amarela']){
  assert.equal(resumoUtiP6(setor),false)
  const html=render(SinaisVitaisResumo,{s,setor})
  assert.equal(html.match(/data-sinal=/g).length,6)
  assert.doesNotMatch(html,/data-p6-sinais-uti|data-sinal="(du|bh|evac)"/)
  assert.match(html,/data-sinal="hd"/)
}
for(const somenteLeitura of [true,false]){
  const html=render(CartaoRecolhivelResumoP6,{titulo:'Sinais vitais',onEditar:()=>{},somenteLeitura})
  const botao=html.match(/<button[^>]+aria-label="Editar sinais vitais no resumo".*?<\/button>/)[0]
  assert.match(botao,/data-p6-engrenagem.*<svg/)
  assert.equal(botao.includes('disabled'),somenteLeitura)
}
console.log('OK — sinais separados na UTI e na Sala Vermelha, demais setores preservados e edição por engrenagem.')
