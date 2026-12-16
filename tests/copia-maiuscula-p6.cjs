const assert=require('node:assert/strict'),{test}=require('node:test')
const load=require('./helpers/carregar-ts.cjs')()
const {copiarSelecaoMaiusculaP6}=load('lib/texto-maiusculo')
class Elemento{closest(){return this.protegido?this:null}}
class Caixa extends Elemento{}
class Entrada extends Elemento{}
function simular(alvo,selecionado=''){
 const antes={Element:global.Element,HTMLInputElement:global.HTMLInputElement,HTMLTextAreaElement:global.HTMLTextAreaElement,document:global.document}
 try{
  Object.assign(global,{Element:Elemento,HTMLInputElement:Entrada,HTMLTextAreaElement:Caixa,document:{body:new Elemento(),activeElement:alvo,getSelection:()=>({isCollapsed:!selecionado,toString:()=>selecionado})}})
  let conteudo,tratado=false
  copiarSelecaoMaiusculaP6({target:alvo,clipboardData:{setData(tipo,texto){assert.equal(tipo,'text/plain');conteudo=texto}},preventDefault(){tratado=true}})
  assert.equal(tratado,conteudo!==undefined)
  return conteudo
 }finally{Object.assign(global,antes)}
}
test('seleção parcial de evolução preserva acentos, números, quebras e valor do editor',()=>{
 const trecho='Evolução à parte\nDiurese de 850 mL em 24 h.'
 const valor='AA '+trecho+' BB'
 const caixa=Object.assign(new Caixa(),{value:valor,selectionStart:3,selectionEnd:valor.length-3,readOnly:true})
 assert.equal(simular(caixa),'EVOLUÇÃO À PARTE\nDIURESE DE 850 ML EM 24 H.')
 assert.equal(caixa.value,valor)
 assert.equal(caixa.selectionStart,3)
})
test('seleção em textos do resumo e em campo comum',()=>{
 assert.equal(simular(new Elemento(),'à beira-leito # prescrição'),'À BEIRA-LEITO # PRESCRIÇÃO')
 assert.equal(simular(Object.assign(new Entrada(),{type:'text',value:'pressão',selectionStart:0,selectionEnd:7})),'PRESSÃO')
})
test('não interfere em credenciais, campos protegidos ou seleção vazia',()=>{
 for(const type of ['password','email','url'])assert.equal(simular(Object.assign(new Entrada(),{type,value:'aBc',selectionStart:0,selectionEnd:3})),undefined)
 assert.equal(simular(Object.assign(new Elemento(),{protegido:true}),'aBc'),undefined)
 assert.equal(simular(new Elemento()),undefined)
})
