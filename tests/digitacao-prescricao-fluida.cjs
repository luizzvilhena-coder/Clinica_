const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {buscarSugestoesP6,sugestaoExataP6}=load('lib/busca-autocomplete-p6.ts')
const opcoes=['Cálcio','ÁCIDO FÓLICO',...Array.from({length:30},(_,i)=>'MEDICAÇÃO '+i),'VANCOMICINA']
assert.deepEqual(buscarSugestoesP6(opcoes,'cal'),['Cálcio']);assert.equal(sugestaoExataP6(opcoes,'acido folico'),true)
assert.deepEqual(buscarSugestoesP6(opcoes,'medicacao'),opcoes.slice(2,10));assert.deepEqual(buscarSugestoesP6(opcoes,'vancomicina'),['VANCOMICINA']);assert.deepEqual(buscarSugestoesP6(opcoes,'xyz'),[])
let valores=[],refs=[],i=0,r=0,efeitos=[],timers=[],gravados=[]
const hooks={useState(v){const k=i++;if(!(k in valores))valores[k]=v;return[valores[k],v=>valores[k]=v]},useRef(v){const k=r++;return refs[k]||(refs[k]={current:v})},useEffect:fn=>efeitos.push(fn)}
const m={exports:{}}
new Function('require','module','exports','setTimeout','clearTimeout',ts.transpileModule(fs.readFileSync('components/uti/campo-texto-fluido.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(()=>hooks,m,m.exports,fn=>{timers.push(fn);return fn},fn=>{timers=timers.filter(t=>t!==fn)})
const render=(modo=false,valor='')=>{i=r=0;return m.exports.useCampoTextoFluido(valor,v=>gravados.push(v),modo)}
let campo=render();for(const valor of ['S','SF','SF 0','SF 0,9%'])campo.digitar(valor)
assert.equal(render().texto,'SF 0,9%');assert.equal(timers.length,0);assert.deepEqual(gravados,[],'nenhuma atualização global ao digitar ou pausar')
render().confirmar();assert.deepEqual(gravados,['SF 0,9%']);render().confirmar();assert.equal(gravados.length,1)
render().digitar('OUTRO VALOR');m.exports.sincronizarCamposTexto();assert.equal(gravados.at(-1),'OUTRO VALOR')
valores=[];refs=[];timers=[];gravados=[];campo=render(true);campo.digitar('A');campo.digitar('AB');assert.equal(timers.length,1,'outros formulários conservam o debounce');timers[0]();assert.deepEqual(gravados,['AB'])
console.log('OK: busca preserva acentos, ordem e limite; digitação local sem commits/timer; confirmação e sincronização usam o último texto; debounce padrão preservado.')
