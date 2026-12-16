const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript')
const root=path.resolve(__dirname,'../..'),load=require('./carregar-ts.cjs')(root)
const {identidadeCondutas}=load('lib/identidade-condutas')
const {createLeito}=load('lib/uti')
const {plantaoAtual}=load('lib/plantao-atual')
const todos=node=>!node||typeof node!=='object'?[]:[node,...[node.props?.children].flat(Infinity).flatMap(todos)]
// Hooks estáveis e relógio manual. Os callbacks do textarea, a geração, a identidade
// e o tratamento das respostas são os do componente real.
module.exports=function editor(componente,opcoes={}){
 const eventos=[],estados=[],timers=new Map(),storage=new Map()
 const react={useId:()=>'teste',useState:v=>[typeof v==='function'?v():v,x=>estados.push(x)],useRef:v=>({current:v}),useEffect(){},useMemo:f=>f()}
 const file=componente==='ExportarCondutaResumo'?'exportar-conduta-resumo':'evolucao-completa-resumo'
 const src=fs.readFileSync(path.join(root,'components/uti',file+'.tsx'),'utf8')
 const props={s:{...createLeito(),nomeCompleto:'Teste A',prontuario:'A'},numero:1,setor:'UTI',profissional:'Teste',...opcoes}
 const identidade=identidadeCondutas(props.numero,props.setor,props.s)
 const modulo={exports:{}}
 let timer=0,atual=props.s
 const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
 const ctx={module:modulo,exports:modulo.exports,require:p=>{
  if(p==='react')return react
  if(p==='./premium-access')return {usePremium:()=>false}
  if(p.startsWith('@/'))return load(p.slice(2))
  if(p.startsWith('.'))return load('components/uti/'+p)
  return require(p)
 },window:{dispatchEvent(e){
  eventos.push(e)
  if(e.type==='uti:ler-leito-evolucao-diaria')e.detail.receber(atual)
  if(e.type==='uti:editar-evolucao-completa')e.detail.recebido()
 }},document:{documentElement:{dataset:{}}},localStorage,
 CustomEvent:class{constructor(type,o){this.type=type;this.detail=o.detail}},
 clearTimeout:id=>timers.delete(id),setTimeout:f=>{timers.set(++timer,f);return timer}}
 vm.runInNewContext(ts.transpileModule(src,{fileName:file+'.tsx',compilerOptions:{target:99,module:1,jsx:4}}).outputText,ctx)
 const elementos=todos(modulo.exports[componente](props)),campo=elementos.find(n=>n.type==='textarea')
 const editar=value=>campo.props.onChange({target:{value},currentTarget:{value}})
 const pausa=()=>{for(const [id,f] of timers){timers.delete(id);f()}}
 return {elementos,campo,eventos,estados,identidade,editar,pausa,storage,props,data:plantaoAtual().data,receber:d=>{atual=d}}
}
