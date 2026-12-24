const assert=require('node:assert/strict')
const {test}=require('node:test')
const fs=require('node:fs')
const path=require('node:path')
const ts=require('typescript')
const base=path.resolve(__dirname,'..')
const ler=arquivo=>fs.readFileSync(path.join(base,arquivo),'utf8')

test('comandos têm tipo, nomes acessíveis para ícones e um único alvo por ação',()=>{
 const variantes=new Set(['principal','secundaria','cancelar','perigo','incluir','documento','editar','editar-icone','fechar','remover'])
 const usados=new Set()
 function verificar(nome){
  const fonte=ts.createSourceFile(nome,ler(nome),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
  const prop=(n,k)=>n.attributes.properties.find(p=>p.name?.text===k)?.initializer
  function visitar(n){
   if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){
    const tipo=prop(n,'data-p6-acao')?.text
    if(tipo){
     const local=nome+' '+(fonte.getLineAndCharacterOfPosition(n.getStart()).line+1)
     usados.add(tipo)
     assert(variantes.has(tipo),local)
     assert.equal(n.tagName.getText(),'button',local)
     assert(prop(n,'onClick')||prop(n,'type')?.text==='submit',local)
     if(['fechar','remover','editar-icone'].includes(tipo))assert(prop(n,'aria-label'),local)
     assert(!['option','tab','radio'].includes(prop(n,'role')?.text),local)
    }
   }
   if(ts.isJsxElement(n)&&prop(n.openingElement,'data-p6-acoes')?.text==='linha'){
    const handlers=n.children.filter(ts.isJsxElement).map(c=>prop(c.openingElement,'onClick')?.getText()).filter(Boolean)
    assert.equal(handlers.length,new Set(handlers).size,'Ação repetida na mesma barra em '+nome)
   }
   ts.forEachChild(n,visitar)
  }
  visitar(fonte)
 }
 function percorrer(dir){
  for(const item of fs.readdirSync(path.join(base,dir),{withFileTypes:true})){
   const nome=path.join(dir,item.name)
   if(item.isDirectory())percorrer(nome)
   else if(nome.endsWith('.tsx'))verificar(nome)
  }
 }
 percorrer('app')
 percorrer('components')
 assert.deepEqual(usados,variantes)
})

test('setas percorrem a lista, Enter escolhe e o primeiro Esc não chega à janela',()=>{
 const React=require('react')
 const m={exports:{}}, states=[]
 let i=0
 const hooks={...React,useId:()=>'busca',useRef:()=>({current:null}),useState(v){
  const k=i++
  if(!(k in states))states[k]=v
  return [states[k],x=>{states[k]=x}]
 }}
 const js=ts.transpileModule(ler('components/uti/busca-com-lista-p6.tsx'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText
 new Function('module','exports','require','requestAnimationFrame',js)(m,m.exports,p=>p==='react'?hooks:require(p),()=>{})
 const chamadas=[]
 const props={rotulo:'Pesquisar',lista:'Setores',vazio:'Sem resultados',valor:'',opcoes:[['uti','UTI'],['ped','Pediatria']],aoEscolher:(...a)=>chamadas.push(a),aoDigitar:()=>{}}
 const render=()=>{
  i=0
  return m.exports.BuscaComListaP6(props).props.children[0].props.children[1].props
 }
 const tecla=key=>{
  let cancelou=false,parou=false
  render().onKeyDown({key,nativeEvent:{},preventDefault(){cancelou=true},stopPropagation(){parou=true}})
  return [cancelou,parou]
 }
 render().onFocus()
 tecla('ArrowDown')
 tecla('ArrowDown')
 assert.equal(render()['aria-activedescendant'],'busca-1')
 assert.deepEqual(chamadas,[])
 tecla('Enter')
 assert.deepEqual(chamadas,[['ped','Pediatria']])
 assert.equal(render()['aria-expanded'],false)
 render().onFocus()
 assert.deepEqual(tecla('Escape'),[true,true])
 assert.deepEqual(tecla('Escape'),[false,false])
 props.opcoes=[]
 render().onChange({target:{value:'sem resultado'}})
 tecla('Enter')
 assert.equal(chamadas.length,1)
})
