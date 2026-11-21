const fs=require('fs'),path=require('path'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const repo=path.resolve(__dirname,'..');const fonte=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8');const ini=fonte.indexOf('    const atalhos = (e: KeyboardEvent) => {'),fim=fonte.indexOf("    window.addEventListener('keydown', atalhos, true)",ini);
class Campo {closest(q){return q.includes('textarea')?this:null}};
const selected=[],jumps=[],max=repo.endsWith('/psm')?9:10;
const ctx={document:{querySelector:()=>null},LEITOS:Array.from({length:max},(_,i)=>i+1),Element:Campo,HTMLElement:Campo,navegador:true,evolucaoMobile:false,leitoAtivo:null,pendenciasAberto:false,pesquisaTopicoAberta:false,selecionarResumo:n=>selected.push(n),irParaLeito:n=>jumps.push(n),setEvolucaoMobile:()=>{},performance:{now:()=>0}};
vm.createContext(ctx);vm.runInContext(ts.transpileModule(fonte.slice(ini,fim)+';globalThis.handler=atalhos',{compilerOptions:{target:99}}).outputText,ctx);
const event=(code,opts={})=>({code,key:'!',shiftKey:true,altKey:false,ctrlKey:false,metaKey:false,isComposing:false,target:new Campo(),preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...opts});
for(let n=1;n<=max;n++){const e=event('Digit'+n%10);ctx.handler(e);assert.equal(selected.at(-1),n);assert.ok(e.prevented&&e.stopped)}assert.equal(jumps.length,0,'troca dentro do resumo, sem sair para os cards');
let e=event('Numpad2');ctx.handler(e);assert.equal(selected.at(-1),2);
const count=selected.length;for(const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){e=event(key,{key,shiftKey:false});ctx.handler(e);assert.ok(!e.prevented,'setas continuam no texto')};assert.equal(selected.length,count);
ctx.handler(event('Digit3',{isComposing:true}));assert.equal(selected.length,count);
ctx.navegador=false;ctx.handler(event('Digit2'));assert.equal(jumps.at(-1),2);
if(max===9){e=event('Digit0');ctx.handler(e);assert.ok(!e.prevented,'não abre leito 10 inexistente no PSM')}
assert.ok(fonte.includes('Shift + número do leito'));console.log('OK: Shift+número troca o paciente no resumo mesmo no textarea; setas mantêm cursor; composição e leitos inexistentes preservados.');
