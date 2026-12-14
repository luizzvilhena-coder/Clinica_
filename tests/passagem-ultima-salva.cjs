const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('assert/strict');
const repo=path.resolve(__dirname,'..'),store={},copy=v=>JSON.parse(JSON.stringify(v));
const saved={title:'PASSAGEM ANTERIOR',beds:[{title:'LEITO 1',columns:[{title:'CONDUTAS',entries:[{label:'CONDUTA',text:'TEXTO ORIGINAL'}]}]}],filename:'teste.pdf',premium:true,setor:'UTI'};
let banco={documento:saved,revisao:3},pdf=[];
function abrir(query){
 let slots=[],refs=[],deps=[],idx=0,ri=0,ei=0,queue=[],tree;
 const react={useState(v){let i=idx++;if(!(i in slots))slots[i]=v;return[slots[i],next=>{slots[i]=typeof next==='function'?next(slots[i]):next}]},useRef(v){let i=ri++;return refs[i]||(refs[i]={current:v})},useEffect(fn,d){let i=ei++;if(!deps[i]||d.some((x,j)=>deps[i][j]!==x)){deps[i]=d;queue.push(fn)}}};
 const jsx=(type,props)=>({type,props});const localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]};
 const fetch=async(url,opt)=>{assert.ok(url.startsWith('/api/passagem-editavel-persistida?setor=UTI'));if(!opt.method)return {ok:true,json:async()=>copy(banco)};const b=JSON.parse(opt.body);if(b.revisao!==banco.revisao)return {ok:false,json:async()=>({error:'CONFLITO_VERSAO'})};banco={documento:b.documento,revisao:b.revisao+1};return{ok:true,json:async()=>({ok:true,revisao:banco.revisao})}};
 const api={};new Function('exports','require','window','localStorage','fetch','URLSearchParams',ts.transpileModule(fs.readFileSync(repo+'/app/passagem-editavel/page.tsx','utf8'),{compilerOptions:{target:99,module:1,jsx:4}}).outputText)(api,p=>p==='react'?react:p==='react/jsx-runtime'?{jsx,jsxs:jsx}:p==='@/lib/pdf-download'?{downloadPlantaoColumnsPdf:(...args)=>pdf.push(args)}:{},{location:{search:query},setTimeout:()=>1,clearTimeout(){},confirm:()=>true},localStorage,fetch,URLSearchParams);
 const render=()=>{idx=ri=ei=0;tree=api.default();queue.splice(0).forEach(f=>f());return tree};
 const nodes=()=>{let list=[];const visit=n=>{if(Array.isArray(n))return n.forEach(visit);if(!n||typeof n!=='object')return;list.push(n);visit(n.props?.children)};visit(tree);return list};
 return {render,find:f=>nodes().find(f),async ready(){render();await new Promise(r=>setImmediate(r));render()}};
}
(async()=>{
const seed=copy(saved);seed.title='DADOS ATUAIS DOS LEITOS';store['p6-passagem-semente-teste']=JSON.stringify(seed);
const nova=abrir('?nova=1&setor=UTI&semente=p6-passagem-semente-teste');await nova.ready();assert.equal(nova.find(n=>n.props?.['aria-label']==='Título').props.value,seed.title);assert.equal(banco.documento.title,'PASSAGEM ANTERIOR','abrir nova não sobrescreve a salva');
nova.find(n=>n.props?.['aria-label']==='Título').props.onChange({target:{value:'PASSAGEM EDITADA E SALVA'}});nova.render();await nova.find(n=>n.type==='button'&&n.props.children==='Salvar versão').props.onClick();await new Promise(r=>setImmediate(r));nova.render();assert.equal(banco.documento.title,'PASSAGEM EDITADA E SALVA');
store['p6-passagem-editavel-rascunho:UTI']=JSON.stringify({...seed,title:'RASCUNHO NÃO SALVO'});store['p6-passagem-editavel-rascunho:UTI-pendente']='1';
const ultima=abrir('?ultima=1&setor=UTI');await ultima.ready();assert.equal(ultima.find(n=>n.props?.['aria-label']==='Título').props.value,'PASSAGEM EDITADA E SALVA','última usa banco, não rascunho pendente');
ultima.find(n=>n.props?.['aria-label']==='Título').props.onChange({target:{value:'PDF EDIÇÃO FINAL'}});ultima.render();await ultima.find(n=>n.type==='button'&&n.props.children==='Salvar e gerar PDF').props.onClick();await new Promise(r=>setImmediate(r));assert.equal(banco.documento.title,'PDF EDIÇÃO FINAL');assert.equal(pdf.length,1);assert.equal(pdf[0][1],'PDF EDIÇÃO FINAL');
const reaberta=abrir('?ultima=1&setor=UTI');await reaberta.ready();assert.equal(reaberta.find(n=>n.props?.['aria-label']==='Título').props.value,'PDF EDIÇÃO FINAL');
console.log('OK: nova usa dados dos leitos sem sobrescrever; salvar e PDF persistem; última edição recupera banco e ignora rascunho pendente.');
})().catch(e=>{console.error(e);process.exitCode=1});
