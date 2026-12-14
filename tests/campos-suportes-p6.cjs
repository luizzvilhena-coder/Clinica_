const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react')
const load=require('./helpers/carregar-ts.cjs')()
let estados=[],indice=0
const hooks={...React,useState(v){const i=indice++;if(!(i in estados))estados[i]=typeof v==='function'?v():v;return[estados[i],v=>estados[i]=typeof v==='function'?v(estados[i]):v]},useRef:v=>({current:v}),useEffect(){}}
function componente(file){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p==='react'?hooks:p.endsWith('/fechar-edicao-ao-recolher')?{useFecharEdicaoAoRecolherP6:()=>({current:null})}:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.join(path.dirname(file),p)):require(p));return m.exports}
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)]
const {createLeito,MODOS_VM_P6}=load('lib/uti.ts')
const {VentiladorP6}=componente('components/uti/sections/ventilador-p6.tsx')
let s=createLeito()
const set=p=>s={...s,...p},update=f=>s=f(s)
function renderVm(){estados=[];indice=0;return VentiladorP6({s,set,update,hoje:'2026-12-05'})}
for(const modo of MODOS_VM_P6){
 s={...createLeito(),vmModo:modo}
 const peep=nodes(renderVm()).filter(n=>n.type==='input'&&n.props['aria-label']==='PEEP')
 assert.equal(peep.length,1,'PEEP visível inicialmente em '+modo)
 assert.equal(peep[0].props.required,false)
 peep[0].props.onChange({target:{value:'8'}})
 assert.equal(s.vmParametrosP6.peep,'8')
}
for(const modo of MODOS_VM_P6.filter(Boolean)){
 s={...createLeito(),vmModo:modo}
 for(const n of nodes(renderVm()).filter(n=>n.type==='input'&&n.props.required))nodes(renderVm()).find(atual=>atual.type==='input'&&atual.props['aria-label']===n.props['aria-label']).props.onChange({target:{value:'20'}})
 const ui=renderVm(),salvar=nodes(ui).find(n=>n.type==='button'&&nodes(n).some(x=>x.props?.children===' Salvar configuração'))||nodes(ui).find(n=>n.type==='button'&&String(n.props.children).includes('Salvar configuração'))
 assert.ok(salvar)
 salvar.props.onClick()
 assert.equal(s.vmHistoricoP6.length,1,'salva sem preencher PEEP em '+modo)
 assert.equal(s.vmHistoricoP6[0].parametros.peep,'')
}
const {Terapias}=componente('components/uti/sections/terapias.tsx')
s=createLeito();estados=[];indice=0
const seletor=nodes(Terapias({s,set,update,hoje:'2026-12-05',part:'sedacao'})).find(n=>n.type==='select'&&n.props['aria-label']==='Estado geral do paciente')
assert.ok(nodes(seletor).some(n=>n.type==='option'&&n.props.value==='bom'&&n.props.children==='Bom estado geral (BEG)'))
seletor.props.onChange({target:{value:'bom'}})
assert.equal(s.estadoGeralP6,'bom')
const {evolutionText}=load('components/uti/evolucao-plantao.tsx')
assert.match(evolutionText(s,'2026-12-05'),/PACIENTE EM BOM ESTADO GERAL/)
seletor.props.onChange({target:{value:''}})
assert.equal(s.estadoGeralP6,undefined)
console.log('OK: PEEP visível em todos os modos, edição e salvamento sem PEEP; seleção BEG, evolução e limpeza da seleção.')
