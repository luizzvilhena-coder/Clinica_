const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=ts.createSourceFile('leito.tsx',fs.readFileSync('components/uti/leito-card.tsx','utf8'),99,true,4)
let effect
function scan(n){if(ts.isCallExpression(n)&&n.expression.getText(src)==='useEffect'&&n.arguments[0]?.getText(src).includes("window.addEventListener('uti:fechar-editores-bundle'"))effect=n.getText(src);ts.forEachChild(n,scan)}scan(src);assert.ok(effect)
let janelas={dieta:{alvo:{}},laboratorio:{origemResumo:true}},listener,cleanup,saves=0
const ctx={numero:1,setor:'UTI',stateRef:{current:{}},dirtyRef:{current:true},identidadeCondutas:()=> 'paciente-1',sincronizarCamposTexto:()=>{},sincronizarLeito:()=>{saves++},setJanelas:f=>janelas=f(janelas),CustomEvent:class{constructor(type,data){this.type=type;this.detail=data.detail}},window:{dispatchEvent(){},addEventListener:(type,fn)=>listener=fn,removeEventListener:()=>listener=null},useEffect:fn=>cleanup=fn()}
vm.createContext(ctx);vm.runInContext(ts.transpileModule(effect,{compilerOptions:{target:99}}).outputText,ctx)
listener({detail:{numero:2,setor:'UTI'}});assert.equal(Object.keys(janelas).length,2)
listener({detail:{numero:1,setor:'Enfermaria'}});assert.equal(Object.keys(janelas).length,2)
listener({detail:{numero:1,setor:'UTI'}});assert.deepEqual(Object.keys(janelas),['laboratorio']);assert.equal(saves,1,'edição pendente é sincronizada antes do fechamento')
cleanup();assert.equal(listener,null)
console.log('OK: troca fecha apenas editores embutidos do leito/setor correto e sincroniza dados pendentes.')
