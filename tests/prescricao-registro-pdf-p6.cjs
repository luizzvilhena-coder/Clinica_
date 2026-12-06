const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const vm=require('node:vm')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {editarAcrescimoP6}=load('lib/prescricao-acrescimos-p6')
const source=fs.readFileSync('components/uti/sections/prescricao.tsx','utf8')
const ast=ts.createSourceFile('prescricao.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX)
function action(name,env){
 let declaration
 function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(ast)===name)declaration=n;ts.forEachChild(n,visit)}
 visit(ast)
 assert.ok(declaration,name)
 const js=ts.transpileModule('const '+name+'='+declaration.initializer.getText(ast)+'; globalThis.action='+name,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText
 const context=vm.createContext({...env})
 vm.runInContext(js,context)
 return context.action
}
async function main(){
 const dia='2026-12-03'
 let state={...createLeito(),nomeCompleto:'PACIENTE DE TESTE',prescManual:['ITEM ATUAL'],prescricaoHistorico:[],prescricaoAcrescimosHistorico:[]},pdfs=0,pending=null,busy=false
 const draft={data:dia,itens:['ACRÉSCIMO A','ACRÉSCIMO B']}
 const env={prepararPhmPrescricaoP6:load('lib/phm-prescricao-p6').prepararPhmPrescricaoP6,numero:1,setor:'UTI',contextoPhm:'FICTICIO',setPhmPrescricao:()=>{},s:state,dataPrescricao:dia,dataAcrescimo:dia,profissional:'MÉDICO',salvandoPrescricao:false,salvandoAcrescimo:false,registroAcrescimo:draft,itensAcrescimo:draft.itens,todosComMarcadores:[{texto:'ITEM ATUAL'}],itensPdfDraft:['ITEM DO PDF'],crypto:require('node:crypto'),window:{confirm:()=>true,alert:()=>{}},plantaoAtual:()=>({turno:'Diurno'}),mesmoConteudo:(a,b)=>JSON.stringify(a)===JSON.stringify(b),update:fn=>{state=fn(state)},confirmarSalvamento:async predicate=>predicate(state),setSalvandoPrescricao:v=>{busy=v},setSalvandoAcrescimo:()=>{},setAvisoPrescricao:()=>{},setAvisoAcrescimo:()=>{},setPdfPendente:v=>{pending=v},setPdfEditorAberto:()=>{},ordenarItensPrescricaoPdf:itens=>itens,formatarLinhaPrescricaoPdf:x=>x,linhaAcrescimoP6:x=>x,editarAcrescimoP6,gerarModeloPrescricao:()=>{pdfs++;return true}}
 await action('salvarPrescricaoDia',env)()
 assert.ok(state.prescricaoRascunhoP6)
 assert.equal(state.prescricaoHistorico.length,0,'salvar rascunho não finaliza a prescrição')
 assert.equal(pdfs,0)
 await action('salvarAcrescimos',env)()
 assert.equal(state.prescricaoAcrescimos.length,1)
 assert.equal(state.prescricaoAcrescimosHistorico.length,0,'salvar acréscimos não cria histórico')
 assert.equal(pdfs,0)
 await action('salvarAcrescimos',env)(true)
 await action('salvarAcrescimos',env)(true)
 assert.equal(state.prescricaoAcrescimosHistorico.length,2,'dois PDFs do mesmo profissional produzem dois registros')
 assert.notEqual(state.prescricaoAcrescimosHistorico[0].id,state.prescricaoAcrescimosHistorico[1].id)
 assert.equal(pdfs,2)
 const registrar=action('registrarPdfAtual',env)
 const primeiro={id:'pdf1',data:dia,itens:['ITEM DO PDF'],antibioticos:[],salvoEm:dia+'T14:00:00Z'}
 await registrar(primeiro)
 assert.equal(state.prescricaoHistorico.length,1)
 assert.equal(state.prescricaoHistorico[0].id,'pdf1')
 assert.equal(busy,false)
 let registrations=0
 action('solicitarPdfAtual',{...env,s:state,registrarPdfAtual:()=>{registrations++}})()
 assert.ok(pending,'mesma data solicita confirmação antes de gerar o PDF')
 assert.equal(registrations,0)
 assert.equal(pdfs,3)
 assert.equal(state.prescricaoHistorico.length,1,'cancelar a confirmação preserva a prescrição anterior')
 await registrar(pending)
 assert.equal(state.prescricaoHistorico.length,2,'confirmar registra a nova versão sem perder dados anteriores')
 assert.deepEqual(Array.from(state.prescricaoHistorico.at(-1).itens),['ITEM DO PDF'])
 action('solicitarPdfAtual',{...env,s:{...state,prescricaoHistorico:[]},registrarPdfAtual:()=>{registrations++}})()
 assert.equal(registrations,1,'primeiro PDF do dia não pede substituição')
 await action('registrarPdfAtual',{...env,gerarModeloPrescricao:()=>false})({...primeiro,id:'falhou'})
 await action('salvarAcrescimos',{...env,gerarModeloPrescricao:()=>false})(true)
 assert.equal(state.prescricaoHistorico.length,2,'falha no PDF não gera prescrição finalizada')
 assert.equal(state.prescricaoAcrescimosHistorico.length,2,'falha no PDF não gera acréscimo no histórico')
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server')
 const {HistoricoPrescricaoPorDataP6}=load('components/uti/historico-prescricao-por-data-p6')
 const html=renderToStaticMarkup(React.createElement(HistoricoPrescricaoPorDataP6,{s:state,somenteAcrescimos:true,onReplicar:()=>{},onAdicionarAcrescimos:()=>{},onPdfAcrescimo:()=>{}}))
 assert.equal((html.match(/<details/g)||[]).length,2,'todos os PDFs aparecem na data selecionada')
 assert.ok(html.includes('ACRÉSCIMO A'))
 assert.ok(!html.includes('ITEM DO PDF'),'histórico de acréscimos não mostra a prescrição principal')
 console.log('OK: salvar mantém rascunho; cada PDF gera registro; substituição exige confirmação; falha no PDF preserva históricos.')
}
main().catch(error=>{console.error(error);process.exitCode=1})
