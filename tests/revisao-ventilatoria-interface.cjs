const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),React=require('react'),load=require('./helpers/carregar-ts.cjs')();
let states=[],refs=[],cursor=0,rc=0;const hooks={...React,useId:()=>'infusoes-teste',useState(v){const i=cursor++;if(!(i in states))states[i]=typeof v==='function'?v():v;return[states[i],v=>states[i]=typeof v==='function'?v(states[i]):v]},useRef(v){const i=rc++;return refs[i]||(refs[i]={current:v})},useEffect(){},useLayoutEffect(){}};
function mod(file){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p==='react'?hooks:p.endsWith('/fechar-edicao-ao-recolher')?{useFecharEdicaoAoRecolherP6:()=>({current:null})}:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(path.join(path.dirname(file),p)):require(p));return m.exports;}
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)],text=n=>n==null||typeof n==='boolean'?'':typeof n!=='object'?String(n):Array.isArray(n)?n.map(text).join(''):text(n.props?.children);
let s={...load('lib/uti.ts').createLeito(),o2Sim:true,o2Interface:'iot',vmAcoplado:true,vmAssincronico:true,vmAssincroniaTipoP6:'duplo',vmModo:'PCV',vmParams:'OBSERVAÇÃO ORIGINAL',vmParametrosP6:{...load('lib/revisao-ventilatoria.ts').PARAMETROS_VM_VAZIOS,peep:'8',fio2:'40'}};
const update=f=>s=f(s),set=p=>s={...s,...p},{Terapias}=mod('components/uti/sections/terapias.tsx');
let ui;const renderSuporte=()=>{cursor=rc=0;return Terapias({s,update,set,hoje:'2026-11-28',part:'oxigenio'})};ui=renderSuporte();const selector=nodes(ui).find(n=>n.type?.name==='SeletorAssincronia');assert.ok(selector);assert.equal(selector.props.tipo,'duplo');nodes(ui).find(n=>n.props?.children==='Sincrônico'&&n.props.onChange).props.onChange(true);assert.equal(s.vmAssincronico,false);assert.equal(s.vmAssincroniaTipoP6,'');assert.equal(nodes(renderSuporte()).some(n=>n.type?.name==='SeletorAssincronia'),false);nodes(renderSuporte()).find(n=>n.props?.children==='Assincrônico'&&n.props.onChange).props.onChange(true);assert.equal(s.vmSincronico,false);nodes(renderSuporte()).find(n=>n.type?.name==='SeletorAssincronia').props.onTipo('duplo');
states=[];refs=[];const{RevisaoVentilatoria}=mod('components/uti/revisao-ventilatoria.tsx');let confirmou=false;const chave='2026-11-28:Diurno',renderRevisao=()=>{cursor=rc=0;return RevisaoVentilatoria({s,update,hoje:'2026-11-28',turno:'Diurno',profissional:'TESTE SINTÉTICO',confirmarSalvamento:async pred=>{confirmou=pred(s);return confirmou}})};
const buscar=pred=>{const n=nodes(renderRevisao()).find(pred);assert.ok(n,String(pred));return n}
const campo=nome=>buscar(n=>n.props?.['aria-label']===nome)
const porRotulo=(nome,tipo)=>nodes(buscar(n=>n.type==='label'&&text(n).includes(nome))).find(n=>n.type===tipo)
;(async()=>{
 assert.equal(buscar(n=>n.type?.name==='ConsultarAjustesVm').props.atual.sincronia.tipo,'duplo')
 campo('Situação dos ajustes').props.onChange({target:{value:'realizado'}})
 porRotulo('Ajustes realizados','textarea').props.onChange({target:{value:'Ajuste de PEEP'}})
 porRotulo('Atualizar os valores','input').props.onChange({target:{checked:true}})
 const peep=campo('PEEP após ajuste')
 assert.equal(peep.props.value,'8')
 peep.props.onChange({target:{value:'10'}})
 assert.equal(s.vmParametrosP6.peep,'8','rascunho não altera parâmetro atual')
 assert.equal(s.bundleUtiP6.plantoes[chave].ventilacao.rascunho.parametros.peep,'10')
 porRotulo('Conferi os valores','input').props.onChange({target:{checked:true}})
 campo('Sincronia após reavaliação').props.onChange({target:{value:'sincronico'}})
 buscar(n=>n.type==='button'&&text(n)==='Salvar revisão').props.onClick()
 await new Promise(r=>setTimeout(r,0))
 assert.equal(s.vmParametrosP6.peep,'10')
 assert.equal(s.vmParametrosP6.fio2,'40')
 assert.equal(s.vmParametrosP6.frequencia,'')
 assert.equal(s.vmSincronico,true)
 assert.equal(s.vmAssincronico,false)
 assert.equal(s.vmParams,'OBSERVAÇÃO ORIGINAL')
 assert.ok(confirmou)
 assert.equal(s.bundleUtiP6.plantoes[chave].ventilacao.historico.length,1)
 assert.ok(nodes(renderRevisao()).some(n=>n.props?.role==='status'&&text(n).includes('salva no banco')))
 console.log('OK: sincronia, rascunho, revisão com parâmetros parciais e confirmação de salvamento.')
})().catch(e=>{console.error(e);process.exitCode=1})
