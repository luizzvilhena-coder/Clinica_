const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'components/uti/painel.tsx'),'utf8'),bundle=fs.readFileSync(path.join(root,'components/uti/resumo-bundle.tsx'),'utf8');
const trecho=(texto,inicio,fim)=>{const a=texto.indexOf(inicio),b=texto.indexOf(fim,a);assert(a>=0&&b>a);return texto.slice(a,b)};
class Campo{closest(){return null}focus(){this.focado=true}}
const foco=new Campo();foco.isConnected=true;
const ctx={setor:'UTI',navegador:true,evolucaoMobile:true,pesquisaTopicoAberta:false,pendenciasAberto:false,resumoBundleLeito:null,origemBundle:{current:null},leitoAtivo:4,leitoSelecionado:4,leitosNavegacao:[1,2,3,4,5,6,7,8,9,10],LEITOS:[1,2,3,4,5,6,7,8,9,10],HTMLElement:Campo,HTMLTextAreaElement:Campo,Element:Campo,document:{activeElement:foco,querySelector:()=>null},window:{dispatchEvent(){}},Event:class{},requestAnimationFrame:fn=>fn(),usaBundleUti:()=>true,origemPesquisa:{current:null},pesquisaPeloTeclado:{current:false},fecharPesquisa:()=>{ctx.pesquisaTopicoAberta=false},fecharNavegador:()=>{ctx.navegador=false},abrirNavegador:()=>{ctx.navegador=true}};
for(const [key,setter]of [['navegador','setNavegador'],['evolucaoMobile','setEvolucaoMobile'],['pesquisaTopicoAberta','setPesquisaTopicoAberta'],['pendenciasAberto','setPendenciasAberto'],['resumoBundleLeito','setResumoBundleLeito']])ctx[setter]=v=>{ctx[key]=v};
vm.createContext(ctx);
const avaliar=code=>vm.runInContext(ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,ctx);
avaliar(trecho(source,'  const fecharResumoBundle=()=>{','  const leitoPendencias=')+';globalThis.fechar=fecharResumoBundle;globalThis.abrirResumoBundle=abrirResumoBundle;');
avaliar(trecho(source,'    const atalhos = (e: KeyboardEvent) => {',"    window.addEventListener('keydown', atalhos, true)")+';globalThis.handler=atalhos;');
const evento=(key,extra={})=>({key,code:'Key'+key.toUpperCase(),altKey:true,shiftKey:false,ctrlKey:false,metaKey:false,target:foco,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...extra});
ctx.handler(evento('c'));assert.equal(ctx.resumoBundleLeito,4);assert.equal(ctx.navegador,false);assert.equal(ctx.evolucaoMobile,false);
ctx.fecharBundle={current:ctx.fechar};ctx.irResumo={current:()=>{ctx.navegador=true}};ctx.navegacao={current:{leitos:ctx.LEITOS,onLeito:n=>ctx.resumoBundleLeito=n}};
let trechoBundle=trecho(bundle,'const tecla=(e:KeyboardEvent)=>{',"   if(e.key!=='Tab')return").replace('fechar.current()','fecharBundle.current()');
avaliar(trechoBundle+'};globalThis.bundleHandler=tecla;');
ctx.bundleHandler(evento('c',{repeat:true}));assert.equal(ctx.resumoBundleLeito,4,'holding the key must not close the panel');
ctx.bundleHandler(evento('c'));assert.equal(ctx.resumoBundleLeito,null);assert.equal(ctx.navegador,true);assert.equal(ctx.evolucaoMobile,true);assert.equal(foco.focado,true);
ctx.navegador=false;ctx.evolucaoMobile=false;ctx.handler(evento('c'));ctx.bundleHandler(evento('c'));assert.equal(ctx.navegador,false);assert.equal(ctx.evolucaoMobile,false);
ctx.handler(evento('x'));assert.equal(ctx.pesquisaTopicoAberta,true);ctx.handler(evento('x'));assert.equal(ctx.pesquisaTopicoAberta,false);
ctx.handler(evento('Shift',{code:'ShiftLeft',shiftKey:true}));assert.equal(ctx.navegador,true);ctx.handler(evento('Shift',{code:'ShiftLeft',shiftKey:true}));assert.equal(ctx.navegador,false);
console.log('PASS: Alt+C opens/closes Bundle and restores summary/evolution or app and focus; held key does not flicker; Alt+X and Alt+Shift toggle.');

ctx.navegador=true;ctx.evolucaoMobile=false;ctx.irParaLeito=n=>{ctx.retornou=n;ctx.navegador=false};const z=evento('z');ctx.handler(z);assert.equal(ctx.retornou,4);assert.equal(ctx.navegador,false);assert(z.prevented&&z.stopped);
ctx.navegador=true;ctx.retornou=null;ctx.handler(evento('z',{repeat:true}));assert.equal(ctx.retornou,null);assert.equal(ctx.navegador,true);
ctx.handler(evento('z',{isComposing:true}));assert.equal(ctx.retornou,null);
