const assert=require('node:assert/strict'),fs=require('fs'),ts=require('typescript')
const jsx=(type,props)=>({type,props:props||{}})
let valores={},opcionais=false,chamadas=0
const out=ts.transpileModule(fs.readFileSync('components/uti/sections/interpretacao-gasometria.tsx','utf8'),{compilerOptions:{module:1,jsx:4,target:99}}).outputText
const m={exports:{}}
let indice=0
new Function('require','module','exports',out)(p=>p==='react'?{useState:v=>{const i=indice++;return [i===0?valores:i===1?null:opcionais,()=>{}]}}:p==='react/jsx-runtime'?{jsx,jsxs:jsx}:p==='@/lib/acidobasico'?{analisarAcidoBase:()=>{chamadas++;return {}}}:{},m,m.exports)
function render(){indice=0;return m.exports.InterpretacaoGasometria({})}
function all(n,t,r=[]){if(n&&typeof n==='object'){if(n.type===t)r.push(n);for(const c of [n.props?.children].flat(Infinity))all(c,t,r)}return r}
let tree=render(),inputs=all(tree,'input'),buttons=all(tree,'button')
assert.equal(inputs.length,6)
assert.ok(inputs.every(i=>i.props.required))
assert.ok(buttons.find(b=>b.props.children==='Ver interpretação').props.disabled)
buttons.find(b=>b.props.children==='Ver interpretação').props.onClick()
assert.equal(chamadas,0)
valores={ph:'7.40',pco2:'40',hco3:'24',be:'0',sodio:'140',potassio:'4'}
tree=render();buttons=all(tree,'button')
assert.equal(buttons.find(b=>b.props.children==='Ver interpretação').props.disabled,false)
buttons.find(b=>b.props.children==='Ver interpretação').props.onClick()
assert.equal(chamadas,1)
opcionais=true
inputs=all(render(),'input');assert.ok(inputs.length>6);assert.equal(inputs.filter(i=>i.props.required).length,6)
const presc=fs.readFileSync('components/uti/sections/prescricao.tsx','utf8')
assert.ok(!presc.includes('>Importar prescrição em texto '))
assert.ok(!presc.includes('Ocultar SOS/SN'));assert.ok(!presc.includes('Ocultar ACM'))
const leito=fs.readFileSync('components/uti/leito-card.tsx','utf8')
assert.ok(!leito.includes('>Editar prescrição</button>'));assert.ok(!leito.includes('>Editar avaliações</button>'))
console.log('OK: seis campos obrigatórios, opcionais recolhidos e interpretação bloqueada se incompleta; controles solicitados removidos.')

