const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')(),React=require('react')
const {createLeito}=load('lib/uti.ts')
const source=fs.readFileSync('components/uti/avaliacao-beira-leito.tsx','utf8'),m={exports:{}}
new Function('module','exports','require',ts.transpileModule(source,{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p==='./sections/terapias'?{Terapias:()=>null}:p==='./sections/cam-icu'?{CamIcu:()=>null}:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.join('components/uti',p)):require(p))
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)]
const preview=s=>nodes(m.exports.AvaliacaoBeiraLeito({s,hoje:'2026-12-05',update(){}})).find(n=>n.props?.id===3).props.previa
const base={...createLeito(),glasgowOcular:'4',glasgowVerbal:'5',glasgowMotora:'6',rass:'-3'}
assert.equal(preview(base),'Glasgow 15/15','sem sedação, exibe Glasgow e não RASS antigo')
assert.equal(preview({...base,glasgowVerbal:'T'}),'Glasgow 11T')
assert.equal(preview(createLeito()),'Glasgow não informado','não presume pontuação sem avaliação')
const ativo={...base,sedoSim:true,peso:'70',sedo:{...base.sedo,midazolam:{on:true,conc:'1',vazao:'5'}}}
const texto=preview(ativo)
assert.match(texto,/Midazolam/i);assert.match(texto,/5 mL\/h/);assert.match(texto,/RASS -3/);assert.doesNotMatch(texto,/Glasgow/)
assert.match(preview({...ativo,sedoSim:false}),/^Glasgow 15\/15/,'registro antigo de sedativo não conta como ativo')
assert.match(preview({...ativo,sedo:{...ativo.sedo,midazolam:{...ativo.sedo.midazolam,on:false}}}),/^Glasgow 15\/15/)
assert.match(preview({...base,sedoStop:true,sedoStopData:'2026-12-05'}),/^Glasgow 15\/15 · Sedação suspensa/)
console.log('OK: Glasgow sem sedativo, RASS e sedativo com dose quando ativo, pontuação T, dados ausentes e STOP preservado.')
