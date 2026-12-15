const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {selecaoConfirmadaP6,desfazerSelecaoPendenteP6}=load('lib/selecao-prescricao-pendente-p6')
const base={...createLeito(),nomeCompleto:'TESTE',confirmacoes:{},prescEditadosDetalhes:{}}
const primeiro={...base,tevSim:true,confirmacoes:{tev:true},prescEditadosDetalhes:{A:{via:'A'}}}
const segundo={...primeiro,lamgSim:true,confirmacoes:{tev:true,lamg:true},prescEditadosDetalhes:{A:{via:'A'},B:{via:'B'}}}
assert.ok(selecaoConfirmadaP6(base,primeiro,segundo))
assert.ok(selecaoConfirmadaP6(primeiro,segundo,segundo))
assert.ok(!selecaoConfirmadaP6(base,primeiro,{...segundo,confirmacoes:{lamg:true}}))
const revertido=desfazerSelecaoPendenteP6(base,primeiro,segundo)
assert.deepEqual(revertido.confirmacoes,{lamg:true})
assert.deepEqual(revertido.prescEditadosDetalhes,{B:{via:'B'}})
assert.equal(revertido.lamgSim,true)
assert.ok(selecaoConfirmadaP6(primeiro,segundo,revertido))
const editado={...segundo,prescEditadosDetalhes:{A:{via:'C'},B:{via:'B'}}}
assert.deepEqual(desfazerSelecaoPendenteP6(base,primeiro,editado).prescEditadosDetalhes,editado.prescEditadosDetalhes)

const src=fs.readFileSync('components/uti/sections/prescricao.tsx','utf8')
const hook=src.slice(src.indexOf('const categoriasPrescricaoP6='),src.indexOf('type EditorLinhasPrescricaoP6='))
let indice=0
const valores=[]
const useState=inicial=>{
 const i=indice++
 if(i>=valores.length)valores[i]=inicial
 return [valores[i],valor=>{valores[i]=typeof valor==='function'?valor(valores[i]):valor}]
}
const usar=new Function('useState',ts.transpileModule(hook,{compilerOptions:{target:99}}).outputText+';return useEditorLinhasPrescricaoP6')(useState)
const render=(id='a')=>{indice=0;return usar(id)}
render().abrir('base-dieta')
const dieta=render().props('base-dieta')
dieta.onEnviando(true)
assert.equal(render().abrir('base-dieta'),false)
assert.equal(render().abrir('base-tev'),true)
const tev=render().props('base-tev')
tev.onEnviando(true)
assert.deepEqual(render().pendentes,['dieta','tev'])
assert.equal(render().abrir('manual-0'),true)
dieta.onFechar();dieta.onEnviando(false)
assert.equal(render().chave,'manual-0')
assert.deepEqual(render().pendentes,['tev'])
assert.equal(render('b').abrir('base-tev'),true)
const outro=render('b').props('base-tev')
outro.onEnviando(true)
tev.onFechar();tev.onEnviando(false)
assert.equal(render('b').chave,'base-tev')
assert.equal(render('b').abrir('base-tev'),false)
console.log('OK: edições paralelas, retorno fora de ordem, falha isolada e troca de paciente.')
