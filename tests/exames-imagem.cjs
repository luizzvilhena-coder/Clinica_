const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react')
const render=require('react-dom/server').renderToStaticMarkup
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {AvaliacaoPreviaEspecialistas,Pendencias}=load('components/uti/sections/problemas')
const {Laboratorio}=load('components/uti/sections/laboratorio')
const {ExamesImagem}=load('components/uti/sections/exames-imagem')
const {RegistrosResumo}=load('components/uti/registros-resumo')
const {PreviaRegistroP6}=load('components/uti/previas-registros-p6')
const {InclusaoRegistroP6}=load('components/uti/inclusao-registro-p6')
let s={...createLeito(),avaliacoesEspecialistasP6:[{id:'a',especialidade:'Cardiologia',data:'2026-11-20',conduta:'Parecer de teste',fotos:[{id:'1'}]}]}
const props=()=>({s,update:fn=>{s=fn(s)},set:patch=>{s={...s,...patch}},hoje:'2026-11-23',numero:1,parte:'culturas'})
for(const [Componente,campo] of [[ExamesImagem,'Selecionar exame de imagem'],[AvaliacaoPreviaEspecialistas,'Especialidade da avaliação'],[Pendencias,'Nova pendência'],[Laboratorio,'Selecionar tipo de cultura']]){
 const html=render(React.createElement(Componente,props()))
 assert.ok(html.includes('aria-label="'+campo+'"'))
 assert.match(html,/p6-inclusao-registro/)
 assert.equal(html.split('>+ Adicionar<').length,2)
}
function componenteComEstado(nome,componente){
 const valores=[]
 let cursor=0
 const hooks={...React,useState:v=>{
  const i=cursor++
  if(!(i in valores))valores[i]=v
  return [valores[i],n=>{valores[i]=typeof n==='function'?n(valores[i]):n}]
 }}
 const mod={}
 const js=ts.transpileModule(fs.readFileSync('components/uti/'+nome+'.tsx','utf8')+'\nexport { '+componente+' as teste }',{fileName:nome+'.tsx',compilerOptions:{jsx:4,module:1,target:99}}).outputText
 const req=k=>k==='react'?hooks:k==='../fechar-edicao-ao-recolher'?{useFecharEdicaoAoRecolherP6:()=>null}:k.startsWith('.')?load('components/uti/'+k.replace(/^\.\.?\//,'')):k.startsWith('@/')?load(k.slice(2)):require(k)
 new Function('exports','require',js)(mod,req)
 return p=>{cursor=0;return mod.teste(p)}
}
const todos=(n)=>Array.isArray(n)?n.flatMap(todos):React.isValidElement(n)?[n,...todos(n.props.children)]:[]
const tela=componenteComEstado('sections/exames-imagem','ExamesImagem')
const encontrar=fn=>{const n=todos(tela(props())).find(fn);assert.ok(n,String(fn));return n.props}
const campo=nome=>encontrar(n=>n.props['aria-label']===nome)
const acao=nome=>encontrar(n=>n.type==='button'&&n.props.children===nome).onClick()
const preencher=(nome,value)=>campo(nome).onChange({target:{value}})
preencher('Selecionar exame de imagem','TC')
encontrar(n=>n.type===InclusaoRegistroP6).onAdicionar()
preencher('Localização do exame','Crânio')
preencher('Data do exame','2026-11-23')
preencher('Laudo','Laudo de teste')
acao('Salvar exame')
assert.equal(s.examesImagem.length,1)
assert.equal(s.examesImagem[0].tipo,'TC DE Crânio')
assert.equal(s.examesImagem[0].laudo,'Laudo de teste')
const abrir=()=>encontrar(n=>n.type===PreviaRegistroP6).onClick()
abrir()
assert.equal(campo('Laudo').value,'Laudo de teste')
preencher('Laudo','Laudo revisado')
acao('Salvar alterações')
assert.equal(s.examesImagem.length,1)
assert.equal(s.examesImagem[0].laudo,'Laudo revisado')
for(const [tipo,C] of [['imagens',ExamesImagem],['especialistas',AvaliacaoPreviaEspecialistas]]){
 const card=render(React.createElement(C,props()))
 const resumo=render(React.createElement(RegistrosResumo,{s,tipo,titulo:tipo,onEditar:()=>{},somenteLeitura:false}))
 const previa=html=>html.match(/<strong class="p6-especialista-nome.*?<\/button>/s)[0]
 assert.equal(previa(resumo),previa(card))
 assert.equal(previa(resumo).includes('foto(s)'),tipo==='especialistas')
 if(tipo==='imagens')assert.doesNotMatch(card+resumo,/type="file"|Adicionar foto|foto\(s\)/)
 const detalhes=componenteComEstado('registros-resumo','PreviasResumoP6')
 const itens=load('components/uti/registros-resumo').registrosResumo(s,tipo)
 const montar=()=>detalhes({itens,titulo:tipo})
 const clicar=()=>todos(montar()).find(n=>n.type===PreviaRegistroP6).props.onClick()
 clicar()
 assert.ok(todos(montar()).some(n=>n.type==='p'&&n.props.children===itens[0].texto))
 clicar()
 assert.ok(!todos(montar()).some(n=>n.type==='p'))
}
abrir()
global.window={confirm:()=>false};acao('Excluir');assert.equal(s.examesImagem.length,1)
global.window.confirm=()=>true;acao('Excluir');assert.equal(s.examesImagem.length,0)
console.log('OK: quatro inclusões, prévias iguais, fotos só em especialistas, leitura do resumo e edição do exame.')
