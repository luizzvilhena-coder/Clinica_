const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),load=require('./helpers/carregar-ts.cjs')(root)
const {createLeito}=load('lib/uti'),{plantaoAtual}=load('lib/plantao-atual')
const {chaveAutorEvolucaoP6}=load('lib/evolucao-por-autor-p6')
const profissional='Teste',autor=chaveAutorEvolucaoP6(profissional),data=plantaoAtual().data
const inicial='# EVOLUÇÃO\nEstável\n\n# CONDUTA\nConduta inicial'
const digitado=inicial.replace('Conduta inicial','Conduta que estou digitando')
const antigo=inicial.replace('Conduta inicial','Retorno atrasado')
function ambiente(){
 const slots=[],refs=[],deps=[],timers=new Map(),storage=new Map(),listeners=new Map(),envios=[]
 let si=0,ri=0,ei=0,dirty=false,queue=[],tree,id=0
 const registrar=(tipo,fn)=>{if(!listeners.has(tipo))listeners.set(tipo,new Set());listeners.get(tipo).add(fn)}
 const remover=(tipo,fn)=>listeners.get(tipo)?.delete(fn)
 const emitir=e=>{for(const fn of listeners.get(e.type)||[])fn(e)}
 const remoto=texto=>({...createLeito(),nomeCompleto:'Paciente sintético',prontuario:'TESTE',evolucoesRecentesP6:{[autor]:{id:'1',texto,data,profissional,salvoEm:new Date().toISOString()}}})
 let atual=remoto(inicial)
 const props={s:atual,numero:1,setor:'UTI privada:teste:ctq:UTI%20CTQ',profissional}
 const react={useId:()=>'id',useMemo:fn=>fn(),useState(v){const i=si++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],v=>{const next=typeof v==='function'?v(slots[i]):v;if(next!==slots[i]){slots[i]=next;dirty=true}}]},useRef(v){return refs[ri++]??(refs[ri-1]={current:v})},useEffect(fn,values=[]){const i=ei++,old=deps[i];if(!old||values.some((v,j)=>v!==old.values[j]))queue.push(()=>{old?.cleanup?.();deps[i]={values,cleanup:fn()}})}}
 const doc={activeElement:null,documentElement:{dataset:{}},addEventListener:registrar,removeEventListener:remover,visibilityState:'visible'}
 const win={innerHeight:800,matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),addEventListener:registrar,removeEventListener:remover,dispatchEvent(e){
  if(e.type==='uti:ler-leito-evolucao-diaria')e.detail.receber(atual)
  if(e.type==='uti:editar-evolucao-completa'){envios.push(e.detail);e.detail.recebido()}
  emitir(e);return true
 }}
 const ctx={module:{exports:{}},console,window:win,document:doc,MutationObserver:class{observe(){}disconnect(){}},HTMLTextAreaElement:class{},HTMLInputElement:class{},HTMLElement:class{},AbortController,Event:class{},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},requestAnimationFrame:()=>0,cancelAnimationFrame(){},setTimeout:f=>{timers.set(++id,f);return id},clearTimeout:id=>timers.delete(id),require:p=>p==='react'?react:p==='./premium-access'?{usePremium:()=>false}:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load('components/uti/'+p):require(p)}
 ctx.exports=ctx.module.exports
 const source=fs.readFileSync(path.join(root,'components/uti/evolucao-completa-resumo.tsx'),'utf8')
 vm.runInNewContext(ts.transpileModule(source,{fileName:'editor.tsx',compilerOptions:{module:1,target:99,jsx:4}}).outputText,ctx)
 const walk=n=>!n||typeof n!=='object'?[]:[n,...[n.props?.children].flat(Infinity).flatMap(walk)]
 const dom={value:inicial,selectionStart:0,selectionEnd:0,scrollTop:0,getClientRects:()=>[],setSelectionRange(){},closest:()=>null,focus(){}}
 const render=()=>{let count=0;do{dirty=false;si=ri=ei=0;tree=ctx.module.exports.EvolucaoCompletaResumo(props);campo().props.ref.current=dom;const effects=queue;queue=[];effects.forEach(f=>f());assert(++count<20,'sem ciclo de renderização')}while(dirty)}
 const campo=()=>walk(tree).find(n=>n.type==='textarea'&&n.props['data-p6-digitacao-evolucao'])
 render()
 return {storage,envios,dom,render,digitar(texto){dom.value=texto;campo().props.onChange({currentTarget:dom});render()},pausa(){const fns=[...timers.values()];timers.clear();fns.forEach(fn=>fn());render()},receber(texto){atual=remoto(texto);props.s=atual;emitir({type:'uti:leito-state-updated',detail:{numero:1,setor:props.setor,dados:atual}});render()},confirmar(ok){envios.at(-1).concluir(ok);render()},sair(){campo().props.onBlur();render()},salvar(){const menu=walk(tree).find(n=>Array.isArray(n.props?.acoes)&&n.props.acoes.some(a=>a.id==='salvar'));assert(menu);menu.props.acoes.find(a=>a.id==='salvar').executar();render()}}
}
{
 const a=ambiente();a.digitar(digitado)
 assert([...a.storage.values()].includes(digitado),'rascunho existe antes do debounce')
 a.pausa();a.receber(digitado);a.confirmar(true)
 a.receber(antigo)
 assert.equal(a.dom.value,digitado,'ack seguido de retorno remoto não reescreve campo em edição')
 a.digitar(digitado+' mais texto');a.receber(antigo);a.pausa()
 assert.equal(a.dom.value,digitado+' mais texto','conflito durante nova digitação mantém todo o texto')
 assert([...a.storage.values()].includes(digitado+' mais texto'))
 assert.equal(a.envios.length,1,'conflito não sobrescreve o banco automaticamente')
 a.salvar();assert.equal(a.envios.at(-1).salvar,true);assert.equal(a.envios.at(-1).textoCompleto,digitado+' mais texto')
}
{
 const a=ambiente();a.digitar(digitado);a.sair();a.receber(antigo);a.confirmar(false)
 assert.equal(a.dom.value,digitado,'falha de gravação após blur não apaga texto')
 assert([...a.storage.values()].includes(digitado))
}
{
 const a=ambiente();a.receber(antigo)
 assert.equal(a.dom.value,antigo,'sem edição local, sincronização continua funcionando')
}
console.log('OK: textarea real com efeitos, autosave, confirmação, retorno atrasado, conflito, blur e falha de rede preserva condutas na CTQ.')
