const assert=require('node:assert/strict')
const fs=require('node:fs'),ts=require('typescript')
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti'),{campoCondutaBundle}=load('lib/condutas-bundle-p6')
const {RevisaoFluidos}=load('components/uti/revisao-fluidos')
const s={...createLeito(),idade:'40',peso:'80'}
const dados={[campoCondutaBundle('bundle-hidratacao')]:'Ajusto a hidratação',fluidosMetaBalanco:'0',fluidosEstadoConduta:'Planejada'}
const antes=JSON.stringify({s,dados})
const props={s,dados,dado:()=>{},hoje:'2026-12-03'}
const normal=renderToStaticMarkup(React.createElement(RevisaoFluidos,props))
for(const trecho of ['Peso (kg)','Conduta hídrica','Meta de BH do dia'])assert.ok(normal.includes(trecho),trecho)
for(const trecho of ['data-p6-hidratacao-calculos','Controles e cálculos pelo peso','Avaliação para orientar a oferta','Restrição prescrita e urgências renais','Tipo de balanço da meta','Período da meta','Situação da conduta','Situação da intervenção','Motivo da conduta (opcional)','Nova vazão EV'])assert.ok(!normal.includes(trecho),trecho)
const premium=renderToStaticMarkup(React.createElement(RevisaoFluidos,{...props,premium:true}))
for(const trecho of ['data-p6-hidratacao-calculos','Avaliação para orientar a oferta','Tipo de balanço da meta'])assert.ok(premium.includes(trecho),trecho)
assert.equal(JSON.stringify({s,dados}),antes,'alternar visualização não apaga valores clínicos')

// A meta simples é registrada como uma meta diária medida, sem cálculo automático.
const jsx=(type,props)=>({type,props:props||{}})
const form={Field:'Field',TextInput:'TextInput',SelectInput:'SelectInput',TextArea:'TextArea'}
const code=ts.transpileModule(fs.readFileSync('components/uti/revisao-fluidos.tsx','utf8'),{compilerOptions:{module:1,jsx:4,target:99}}).outputText
const m={exports:{}}
new Function('require','module','exports',code)(p=>p==='react/jsx-runtime'?{jsx,jsxs:jsx}:p==='./form'?form:p.endsWith('.css')?{}:p.startsWith('@/lib/')?load(p.slice(2)):{},m,m.exports)
const writes=[]
const tree=m.exports.RevisaoFluidos({...props,dado:(...args)=>writes.push(args)})
function find(n,pred){if(!n||typeof n!=='object')return;if(pred(n))return n;for(const c of [n.props?.children].flat(Infinity)){const r=find(c,pred);if(r)return r}}
const meta=find(tree,n=>n.type==='TextInput'&&n.props['aria-label']==='Meta de BH (mL)')
meta.props.onChange('-500')
assert.ok(writes.some(([k,v])=>k==='fluidosMetaBalanco'&&v==='-500'))
assert.ok(writes.some(([k,v])=>k==='fluidosHorasPlano'&&v==='24'))
assert.ok(writes.some(([k,v])=>k==='fluidosMetaTipo'&&v==='medido'))
console.log('OK: peso, meta diária e conduta na área normal; cálculos e avaliação avançada apenas premium; valores existentes preservados.')

