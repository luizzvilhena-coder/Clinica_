const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const store=new Map([['p6-fonte-evolucao-v3-normal','68']])
global.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
global.window={innerWidth:1280,matchMedia:()=>({matches:false})}
const jsx=(type,props)=>({type,props:props||{}})
let effects=[],states=[],index=0
const react={useState:v=>{const i=index++;return [v,n=>{states[i]=n}]},useRef:v=>({current:v}),useEffect:f=>effects.push(f)}
const out=ts.transpileModule(fs.readFileSync('components/uti/ajuste-fonte-evolucao.tsx','utf8'),{compilerOptions:{module:1,jsx:4,target:99}}).outputText
const m={exports:{}}
new Function('require','module','exports',out)(p=>p==='react'?react:p==='react/jsx-runtime'?{jsx,jsxs:jsx}:p==='./controle-zoom'?{ControleZoom:'ControleZoom'}:{limitarZoom:n=>Math.max(1,Math.min(200,n)),fonteEvolucaoPadraoPorDispositivo:()=>70},m,m.exports)
function abrir(chave){
 effects=[];states=[];index=0
 const tree=m.exports.AjusteFonteEvolucao({chave,chaveLegada:'normal',seletor:'textarea'})
 effects[0]()
 return {tree,percentual:states[0]}
}
assert.equal(abrir('normal-card').percentual,68)
assert.equal(abrir('normal-atalho').percentual,68)
const ajuste=abrir('normal-atalho').tree.props.children.at(-1)
ajuste.props.onChange(83)
assert.equal(abrir('normal-atalho').percentual,83)
assert.equal(abrir('normal-card').percentual,68)
abrir('normal-card').tree.props.children.at(-1).props.onChange(56)
assert.equal(abrir('normal-card').percentual,56)
assert.equal(abrir('normal-atalho').percentual,83)
assert.equal(store.get('p6-fonte-evolucao-v3-normal'),'68')
const evo=fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8')
const card=fs.readFileSync('components/uti/sections/evolucao-clinica-p6.tsx','utf8')
assert.ok(evo.includes("contextoFonte='atalho'"))
assert.ok(card.includes('contextoFonte="card"'))
console.log('OK: card e atalho têm fontes independentes, preservando o tamanho anterior como ponto de partida.')
