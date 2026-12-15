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
 const hooks={...React,useRef:current=>({current}),useEffect:()=>{},useState:v=>{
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
const card=render(React.createElement(ExamesImagem,props()))
assert.match(card,/TC DE Crânio/)
assert.match(card,/Laudo revisado/)
assert.doesNotMatch(card,/type="file"|Adicionar foto|foto\(s\)/)
assert.match(render(React.createElement(AvaliacaoPreviaEspecialistas,props())),/1 foto\(s\)/)
const pendencias=componenteComEstado('sections/problemas','Pendencias')
const campoP=()=>todos(pendencias(props())).find(n=>n.props.ariaLabel==='Nova pendência')
campoP().props.onChange('Aguardar parecer da equipe de cirurgia geral')
todos(pendencias(props())).find(n=>n.type===InclusaoRegistroP6).props.onAdicionar()
assert.equal(s.p6Pendencias.at(-1).dataCriacao,props().hoje)
assert.equal(s.p6Pendencias.at(-1).prazo,'')
s={...s,culturas:{Hemocultura:{on:true,data:'2026-11-22',detalhe:'Resultado completo',sensibilidade:'Detalhes'},Urocultura:{on:true,pendente:true,data:'2026-11-21',detalhe:''}},
 p6Pendencias:[{...s.p6Pendencias.at(-1),detalhe:'Observação completa'},{id:'antiga',nome:'Pendência sem data',prazo:'',detalhe:'',status:'Pendente'}]}
const {registrosResumo}=load('components/uti/registros-resumo')
for(const [tipo,nome,data,completo] of [
 ['imagens','TC','23/11/2026','Laudo revisado'],
 ['especialistas','Cardiologia','20/11/2026','Parecer de teste'],
 ['culturas','Hemocultura','22/11/2026','Resultado completo'],
 ['pendencias','AGUARDAR PARECER DA EQUIPE DE CIRURGIA GERAL','23/11/2026','Observação completa']
]){
 const resumo=render(React.createElement(RegistrosResumo,{s,tipo,titulo:tipo,onEditar:()=>{},somenteLeitura:true}))
 assert.ok(resumo.includes('p6-registro-linha'))
 assert.equal(resumo.includes('foto(s)'),tipo==='especialistas')
 const detalhes=componenteComEstado('registros-resumo','PreviasResumoP6')
 const itens=registrosResumo(s,tipo)
 const montar=()=>todos(detalhes({itens}))
 const linhas=()=>montar().filter(n=>n.type==='button')
 const abertas=()=>montar().filter(n=>n.props.className==='p6-registro-inteiro'&&!n.props.hidden)
 const clicar=i=>linhas()[i].props.onClick()
 assert.equal(linhas().length,itens.length)
 assert.equal(abertas().length,0)
 assert.deepEqual(linhas()[0].props.children.slice(0,2).map(x=>x.props.children),[nome,data])
 assert.ok(!render(linhas()[0]).includes(completo))
 if(tipo==='imagens')assert.doesNotMatch(render(linhas()[0]),/Crânio/)
 clicar(0)
 assert.equal(linhas()[0].props['aria-expanded'],true)
 assert.ok(render(abertas()[0]).includes(completo))
 if(tipo==='imagens')assert.match(render(linhas()[0]),/TC DE Crânio/)
 clicar(0)
 assert.equal(abertas().length,0)
 if(tipo==='pendencias'){
  assert.match(render(linhas()[1]),/Sem data/)
  assert.match(render(linhas()[2]),/Urocultura/)
  assert.equal(render(linhas()[2]).split('21/11/2026').length,2)
  clicar(0);clicar(1)
  assert.equal(abertas().length,0)
  assert.equal(linhas()[0].props['aria-expanded'],false)
  assert.equal(linhas()[1].props['aria-expanded'],true)
  assert.match(render(linhas()[1]),/Pendência sem data/)
 }
}
const especialista=componenteComEstado('sections/problemas','AvaliacaoPreviaEspecialistas')
todos(especialista(props())).find(n=>n.type===PreviaRegistroP6).props.onClick()
const grupo=tree=>todos(todos(tree).find(n=>n.props.className?.split(' ').includes('p6-acoes-registro'))).filter(n=>n.type==='button').map(n=>n.props.children)
assert.deepEqual(grupo(especialista(props())),['Excluir','Cancelar','Salvar'])
const editarPendencia=componenteComEstado('pendencia-texto','PendenciaTexto')
const item=load('components/uti/pendencias-alertas-p6').pendenciasVisiveisP6(s)[0]
assert.deepEqual(grupo(editarPendencia({...props(),item})),['Remover','Salvar'])
abrir()
const botoes=()=>todos(encontrar(n=>n.props.className==='p6-acoes-registro').children).map(n=>n.props.children)
assert.deepEqual(botoes(),['Excluir','Cancelar','Salvar alterações'])
acao('Cancelar')
assert.equal(s.examesImagem.length,1)
abrir()
global.window={confirm:()=>false};acao('Excluir');assert.equal(s.examesImagem.length,1)
global.window.confirm=()=>true;acao('Excluir');assert.equal(s.examesImagem.length,0)
console.log('OK: quatro inclusões, linhas do resumo, leitura completa, datas, fotos só em especialistas e ações de edição.')
