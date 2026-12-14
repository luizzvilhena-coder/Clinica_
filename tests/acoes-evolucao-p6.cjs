const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),React=require('react')
let states=[],cursor=0,efeitos=[],media={matches:true,addEventListener(){},removeEventListener(){}}
const hooks={...React,useState(v){const i=cursor++;if(!(i in states))states[i]=v;return[states[i],v=>states[i]=v]},useEffect:fn=>efeitos.push(fn)}
const m={exports:{}}
new Function('require','module','exports',ts.transpileModule(fs.readFileSync('components/uti/acoes-evolucao-p6.tsx','utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(p=>p==='react'?hooks:require(p),m,m.exports)
global.window={matchMedia:()=>media}
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)]
const chamadas=[]
const props={acoes:[{id:'gerar',nome:'Gerar nova evolução',executar:()=>chamadas.push('gerar')},{id:'anterior',nome:'Usar evolução anterior',executar:()=>chamadas.push('anterior')},{id:'pdf',nome:'Gerar PDF',desktop:true,executar:()=>chamadas.push('pdf')},{id:'salvar',nome:'Salvar evolução',grupo:'Prontuário',executar:()=>chamadas.push('salvar')}],onVoltar:()=>chamadas.push('voltar'),salvando:false,tecladoAberto:false}
const render=()=>{cursor=0;return m.exports.AcoesEvolucaoP6(props)}
const get=(tipo,nome)=>nodes(render()).find(n=>n.type===tipo&&(n.props['aria-label']===nome||n.props.children===nome))
render();efeitos[0]()
assert.equal(get('button','Confirmar').props.disabled,true)
get('select','Selecionar ação da evolução').props.onChange({target:{value:'gerar'}})
assert.deepEqual(chamadas,[],'selecionar não gera nem substitui o texto')
get('button','Confirmar').props.onClick();assert.deepEqual(chamadas,['gerar'])
assert.equal(get('button','Confirmar').props.disabled,true)
assert.ok(!nodes(render()).some(n=>n.type==='button'&&n.props['aria-label']==='Salvar evolução do dia'))
get('select','Selecionar ação da evolução').props.onChange({target:{value:'salvar'}})
assert.deepEqual(chamadas,['gerar'])
get('button','Confirmar').props.onClick();assert.deepEqual(chamadas,['gerar','salvar'])
props.acoes[0].desabilitada=true
get('select','Selecionar ação da evolução').props.onChange({target:{value:'gerar'}})
assert.equal(get('button','Confirmar').props.disabled,true)
get('button','Confirmar').props.onClick();assert.equal(chamadas.length,2)
get('select','Selecionar ação da evolução').props.onChange({target:{value:'pdf'}})
media.matches=false;efeitos[0]()
assert.ok(!nodes(render()).some(n=>n.type==='option'&&n.props.value==='pdf'))
assert.equal(get('select','Selecionar ação da evolução').props.value,'')
get('button','Confirmar').props.onClick();assert.equal(chamadas.length,2)
props.acoes.push({id:'chatgpt',nome:'Discutir com ChatGPT',grupo:'Discussão clínica',executar:()=>chamadas.push('chatgpt')})
get('select','Selecionar ação da evolução').props.onChange({target:{value:'chatgpt'}})
get('button','Confirmar').props.onClick();assert.equal(chamadas.at(-1),'chatgpt')
props.acoes.find(a=>a.id==='salvar').desabilitada=true
get('select','Selecionar ação da evolução').props.onChange({target:{value:'salvar'}})
assert.equal(get('button','Confirmar').props.disabled,true)
const antes=chamadas.length;get('button','Confirmar').props.onClick();assert.equal(chamadas.length,antes)
props.salvando=true
assert.equal(get('select','Selecionar ação da evolução').props.disabled,true)
assert.equal(get('button','Salvando…').props.disabled,true)
console.log('OK: seletor não executa ao escolher, confirmação única, salvar pelo seletor, permissões, ações por dispositivo e discussão premium.')
