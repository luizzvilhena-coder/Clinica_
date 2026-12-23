const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react')
const load=require('./helpers/carregar-ts.cjs')()
let estados=[],indice=0
const hooks={...React,useId:()=>'infusoes-teste',useState(v){const i=indice++;if(!(i in estados))estados[i]=typeof v==='function'?v():v;return[estados[i],v=>estados[i]=typeof v==='function'?v(estados[i]):v]},useRef:v=>({current:v}),useEffect(){}}
function componente(file){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p==='react'?hooks:p.endsWith('/fechar-edicao-ao-recolher')?{useFecharEdicaoAoRecolherP6:()=>({current:null})}:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.join(path.dirname(file),p)):require(p));return m.exports}
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)]
const {createLeito,MODOS_VM_P6}=load('lib/uti.ts')
const {VentiladorP6}=componente('components/uti/sections/ventilador-p6.tsx')
let s=createLeito()
const set=p=>s={...s,...p},update=f=>s=f(s)
function renderVm(){estados=[];indice=0;return VentiladorP6({s,set,update,hoje:'2026-12-05'})}
function salvarVm(){
 const botao=nodes(renderVm()).find(n=>n.type==='button'&&String(n.props.children).includes('Salvar configuração'))
 assert.ok(botao)
 botao.props.onClick()
}
for(const modo of MODOS_VM_P6){
 s={...createLeito(),vmModo:modo}
 const campos=nodes(renderVm()).filter(n=>n.type==='input')
 assert.ok(campos.every(n=>!n.props.required),'todos os parâmetros são opcionais em '+modo)
 const peep=campos.filter(n=>n.props['aria-label']==='PEEP')
 assert.equal(peep.length,1,'PEEP visível inicialmente em '+modo)
 peep[0].props.onChange({target:{value:'8'}})
 assert.equal(s.vmParametrosP6.peep,'8')
 salvarVm()
 assert.equal(s.vmHistoricoP6.length,1,'salva apenas PEEP em '+modo)
 assert.equal(s.vmHistoricoP6[0].parametros.peep,'8')
 assert.equal(s.vmHistoricoP6[0].parametros.fio2,'')
 s={...createLeito(),vmModo:modo}
 salvarVm()
 assert.equal(s.vmHistoricoP6[0].modo,modo,'salva só o modo')
 assert.ok(Object.values(s.vmHistoricoP6[0].parametros).every(v=>!v))
}
s=createLeito()
const seletorModo=nodes(renderVm()).find(n=>n.type==='select')
assert.ok(nodes(seletorModo).some(n=>n.type==='option'&&n.props.value===''))
seletorModo.props.onChange({target:{value:''}})
salvarVm()
assert.equal(s.vmHistoricoP6.length,0,'não cria registro vazio')
nodes(renderVm()).find(n=>n.type==='input'&&n.props['aria-label']==='FiO₂').props.onChange({target:{value:'40'}})
salvarVm()
assert.equal(s.vmHistoricoP6[0].modo,'')
assert.equal(s.vmHistoricoP6[0].parametros.fio2,'40')
assert.equal(s.vmHistoricoP6[0].parametros.peep,'')
s={...createLeito(),vmModo:'',vmParams:'Anotação'}
salvarVm()
assert.equal(s.vmHistoricoP6[0].observacoes,'Anotação')
s={...createLeito(),vmModo:'',vmSincronico:true}
salvarVm()
assert.equal(s.vmHistoricoP6[0].sincronia.estado,'sincronico')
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
console.log('OK: parâmetros opcionais e salvamento parcial de ventilação em todos os modos; seleção BEG, evolução e limpeza da seleção.')
