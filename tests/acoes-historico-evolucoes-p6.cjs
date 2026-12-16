const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti.ts'),{historicoEvolucoesP6,historicoEvolucoesDaDataP6,historicoAdmissoesP6}=load('lib/historico-evolucoes-p6.ts')
const saved=(id,data,salvoEm)=>({id,data,salvoEm,profissional:'Colega',evolucao:'Texto '+id,textoCompleto:'# EVOLUÇÃO\nTexto '+id})
const s={...createLeito(),evolucoesEstruturadasP6:[saved('a','2026-12-04','2026-12-04T12:00:00Z'),saved('b','2026-12-05','2026-12-05T12:00:00Z'),saved('c','2026-12-05','2026-12-05T18:00:00Z')],evolucoesRecentesP6:{colega:{id:'draft',data:'2026-12-05',salvoEm:'2026-12-05T19:00:00Z',profissional:'Colega',texto:'Rascunho atual'}},importacoesOriginaisP6:[{id:'adm',origem:'admissao',texto:'# HDA\nAdmissão',importadoEm:'2026-12-05T20:00:00Z'}]}
assert.deepEqual(historicoEvolucoesP6(s).map(e=>e.id),['evolucao-salva:c','evolucao-salva:b','evolucao-salva:a'])
assert.equal(historicoEvolucoesDaDataP6(s,'2026-12-05').length,2,'mantém várias versões do mesmo autor no dia')
assert.equal(historicoEvolucoesDaDataP6(s,'2026-12-03').length,0)
assert.equal(historicoEvolucoesP6(createLeito()).length,0,'não mistura registros de outros pacientes')
const source=fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8'),ast=ts.createSourceFile('e.tsx',source,99,true,4)
let actions,replace
function walk(n){if(ts.isJsxAttribute(n)&&n.name.getText(ast)==='acoes')actions=n.initializer.expression.getText(ast);if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='substituirAnterior')replace=n.initializer.getText(ast);ts.forEachChild(n,walk)}walk(ast)
const {ultimaEvolucaoProntuarioP6}=load('lib/prontuario-evolucoes-p6')
const changes=[],ctx={s,ultimaEvolucaoProntuarioP6,capturarEstiloComparacao(){},substituirAnterior:id=>changes.push(['replicar',id]),historicoEvolucoesP6,historicoAdmissoesP6,setTipoHistorico:v=>changes.push(['tipo',v]),ref:{current:null},flush(){},setComparativoLocal:v=>changes.push(['comparativo',v]),setEscolhendoComparativo:v=>changes.push(['historico',v]),setOrigemEscolha:v=>changes.push(['origem',v]),setEscolhaAnterior:v=>changes.push(['escolha',v]),setFonteComparativa(){},salvando:false,somenteLeitura:false,dataSalvar:'2026-12-05'}
vm.createContext(ctx)
const array=ts.createSourceFile('actions.ts','const a='+actions,99,true).statements[0].declarationList.declarations[0].initializer
const acao=id=>{const n=array.elements.find(n=>n.properties.some(p=>p.name?.getText()==='id'&&p.initializer?.text===id));return vm.runInContext('('+n.getText()+')',ctx)}
assert.ok(!actions.includes("nome:'Usar evolução anterior'"))
acao('replicar-ultima').executar();assert.ok(changes.some(([k,v])=>k==='replicar'&&v==='evolucao-salva:c'));assert.ok(!changes.some(([k,v])=>k==='historico'&&v===true))
changes.length=0;acao('comparar-evolucoes').executar();assert.ok(changes.some(([k,v])=>k==='historico'&&v===true));assert.ok(changes.some(([k,v])=>k==='comparativo'&&v===''));assert.ok(!changes.some(([k])=>k==='replicar'))
ctx.s=createLeito();assert.equal(acao('replicar-ultima').desabilitada,true)
console.log('OK: última salva, todas as versões por data, isolamento por paciente, sem rascunhos/admissões e ações sem substituição automática.')
let estado,cursor=0;const hooks={...React(),useState(v){const i=cursor++;if(i===0&&estado===undefined)estado=typeof v==='function'?v():v;return[estado,v=>estado=v]}}
function React(){return require('react')}
const picker={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync('components/uti/texto-comparativo-p6.tsx','utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(picker,picker.exports,p=>p==='react'?hooks:p.startsWith('@/')?load(p.slice(2)):p==='./ajuste-fonte-evolucao'?{AjusteFonteEvolucao:()=>null}:require(p))
const nodes=n=>!n||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)]
let escolhido='';const render=()=>{cursor=0;return nodes(picker.exports.HistoricoEvolucoesP6({s,onEscolher:id=>escolhido=id,onFechar(){}}))}
const date=()=>render().find(n=>n.type==='input')
assert.equal(date().props.value,'2026-12-05')
const versions=()=>render().filter(n=>n.type==='button'&&!n.props['aria-label'])
assert.equal(versions().length,2)
versions()[1].props.onClick();assert.equal(escolhido,'evolucao-salva:b')
date().props.onChange({target:{value:'2026-12-04'}});assert.equal(versions().length,1)
date().props.onChange({target:{value:'2026-12-03'}});assert.equal(versions().length,0)
console.log('OK: seletor de data filtra versões e abre a evolução exata escolhida.')

ctx.s={...createLeito(),importacoesOriginaisP6:s.importacoesOriginaisP6};changes.length=0;assert.equal(ultimaEvolucaoProntuarioP6(ctx.s).tipo,'admissao');assert.equal(acao('replicar-ultima').desabilitada,false);acao('replicar-ultima').executar();assert.ok(changes.some(([k,v])=>k==='replicar'&&v==='adm'));changes.length=0;acao('comparar-evolucoes').executar();assert.ok(!changes.some(([k])=>k==='replicar'));assert.ok(changes.some(([k,v])=>k==='historico'&&v===true));assert.deepEqual(historicoAdmissoesP6({...s,importacoesOriginaisP6:[...s.importacoesOriginaisP6,{id:'receita',origem:'prescricao',texto:'# HDA\nPrescrição',importadoEm:'2026-12-06T12:00:00Z'}]}).map(e=>e.id),['adm']);console.log('OK: histórico de admissão da importação, fallback quando não há evolução e escolha antes de comparar/substituir.');
