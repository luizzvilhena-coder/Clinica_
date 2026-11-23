const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {focarEAcompanhar}=load('components/uti/teclado-leito.ts');
let focos=0,nativos=0,deslocamentos=[],rect={top:200,bottom:240};global.window={innerHeight:800,scrollBy:v=>deslocamentos.push(v.top)};global.document={querySelectorAll:()=>[{getClientRects:()=>[1],getBoundingClientRect:()=>({top:650})}]};
const alvo={focus:o=>{assert.equal(o.preventScroll,true);focos++},scrollIntoView:o=>{assert.equal(o.block,'nearest');assert.equal(o.behavior,'instant');nativos++},getBoundingClientRect:()=>rect},leito={querySelector:()=>({getBoundingClientRect:()=>({top:0,bottom:100})})};
focarEAcompanhar(alvo,leito);assert.deepEqual(deslocamentos,[]);
rect={top:40,bottom:80};focarEAcompanhar(alvo,leito);assert.equal(deslocamentos.at(-1),-68);
rect={top:700,bottom:740};focarEAcompanhar(alvo,leito);assert.equal(deslocamentos.at(-1),98);assert.equal(focos,3);assert.equal(nativos,3);
// Actual key handler: both forward/backward Tab and arrows call the follow
// operation, without repurposing arrows while the caret is inside a textarea.
const source=fs.readFileSync('components/uti/painel.tsx','utf8'),inicio=source.indexOf('    const atalhos = (e: KeyboardEvent) => {'),fim=source.indexOf("    window.addEventListener('keydown', atalhos, true)",inicio);
class Campo{constructor(tipo='button'){this.tipo=tipo;this.dataset={}}closest(q){return (q.startsWith('button,')||this.tipo==='textarea'&&q.startsWith('input,'))?this:null}matches(){return false}hasAttribute(){return false}getAttribute(){return null}}
const a=new Campo(),b=new Campo(),seguidos=[];const root={querySelector:()=>null,contains:()=>true};
const ctx={document:{querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>root},Element:Campo,HTMLElement:Campo,performance:{now:()=>0},navegador:false,evolucaoMobile:false,leitoAtivo:1,pendenciasAberto:false,pesquisaTopicoAberta:false,leitorNavegacao:{ler:()=>[a,b]},pausarAcompanhamentoAte:{current:0},idTopicoLeito:()=>'',setTopicoAtivo:()=>{},indiceAlvoTeclado:(i,n,s)=>(i+s+n)%n,setaDentroDoCampo:t=>t.tipo==='textarea',focarEAcompanhar:(x,l)=>{assert.equal(l,root);seguidos.push(x)}};
vm.createContext(ctx);vm.runInContext(ts.transpileModule(source.slice(inicio,fim)+';globalThis.handler=atalhos',{compilerOptions:{target:99}}).outputText,ctx);
const event=(key,target,shiftKey=false)=>({key,target,shiftKey,altKey:false,ctrlKey:false,metaKey:false,timeStamp:0,preventDefault(){this.prevented=true},stopImmediatePropagation(){}});
for(const [key,target,shift,dest]of [['Tab',a,false,b],['Tab',b,true,a],['ArrowDown',a,false,b],['ArrowUp',b,false,a]]){const e=event(key,target,shift);ctx.handler(e);assert.equal(seguidos.at(-1),dest);assert.equal(e.prevented,true)}
const count=seguidos.length,e=event('ArrowDown',new Campo('textarea'));ctx.handler(e);assert.equal(seguidos.length,count);assert.ok(!e.prevented);
console.log('OK: Tab, Shift+Tab e setas acompanham foco; cabeçalho/atalhos não encobrem o alvo; setas no texto e abertura por clique preservadas.');
