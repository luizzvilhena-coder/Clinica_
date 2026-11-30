const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),path=require('node:path'),React=require('react');
const root=process.env.ZOOM_TARGET_ROOT||process.cwd(),load=require('./helpers/carregar-ts.cjs')(root);
function modulo(file,imports){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>p.endsWith('.css')?{}:imports[p]||(p.startsWith('@/')?load(p.slice(2)):require(p)));return m.exports;}
function nodes(n){if(!n||typeof n!=='object')return[];if(Array.isArray(n))return n.flatMap(nodes);return[n,...nodes(n.props?.children)];}
let states=[],cursor=0,effects=[];const hooks={...React,useEffect:f=>effects.push(f),useRef:v=>({current:v}),useState(v){const n=cursor++;if(!(n in states))states[n]=v;return[states[n],v=>states[n]=typeof v==='function'?v(states[n]):v]}};
const {ControleZoom}=modulo('components/uti/controle-zoom.tsx',{'react':hooks});let changes=[];const props={valor:60,onChange:n=>changes.push(n),padrao:60,rotulo:'Zoom do resumo'};
const render=(extra={})=>{cursor=0;return ControleZoom({...props,...extra})};const input=ui=>nodes(ui).find(n=>n.type==='input');
let ui=render();assert.equal(nodes(ui).filter(n=>n.type==='button').length,0);assert.equal(input(ui).props.min,1);assert.equal(input(ui).props.max,150);assert.equal(input(ui).props.step,1);let selected=false;input(ui).props.onFocus({currentTarget:{select:()=>selected=true}});assert.ok(selected);
input(ui).props.onChange({target:{value:'75'}});assert.equal(changes.length,0,'digitação não diminui o aplicativo antes da confirmação');input(render()).props.onBlur();assert.deepEqual(changes,[75]);
for(const [draft,want]of [['1',1],['150',150],['999',150],['0',1]]){input(render()).props.onChange({target:{value:draft}});input(render()).props.onBlur();assert.equal(changes.at(-1),want)}
input(render()).props.onChange({target:{value:''}});const count=changes.length;input(render()).props.onBlur();assert.equal(changes.length,count);assert.equal(input(render()).props.value,'60');
let blurred=false,prevented=false;input(render()).props.onKeyDown({key:'Enter',preventDefault:()=>prevented=true,currentTarget:{blur:()=>blurred=true}});assert.ok(blurred&&prevented);
for(const variant of [{compacto:true},{emLinha:true}]){ui=render(variant);assert.equal(nodes(ui).filter(n=>n.type==='button').length,0);assert.equal(input(ui).props.min,1)}
const zoom=load('lib/zoom-sessao.ts');assert.equal(zoom.limitarZoom(0),1);assert.equal(zoom.limitarZoom(151),150);assert.equal(zoom.ZOOM_RESUMO_PADRAO,55);assert.equal(zoom.ZOOM_APLICATIVO_PADRAO,65);
let written;const previous=global.localStorage;global.localStorage={getItem:()=> '200',setItem:(k,v)=>written={k,v}};states=[];cursor=0;effects=[];const Fonte=modulo('components/uti/ajuste-fonte-evolucao.tsx',{'react':hooks,'./controle-zoom':{ControleZoom}}).AjusteFonteEvolucao;let fonte=Fonte({chave:'teste',seletor:'textarea'});effects[0]();cursor=0;fonte=Fonte({chave:'teste',seletor:'textarea'});let control=nodes(fonte).find(n=>n.type===ControleZoom);assert.equal(control.props.valor,150,'preferência antiga fica dentro do novo limite');control.props.onChange(1);assert.equal(written.v,'1');global.localStorage=previous;
const evo=fs.readFileSync(path.join(root,'components/uti/evolucao-completa-resumo.tsx'),'utf8');assert.ok(evo.includes('p6-evolucao-acoes-principais grid shrink-0 grid-cols-3'));assert.ok(evo.includes('p6-evolucao-ia grid shrink-0 grid-cols-2'));for(const label of ['Gerar evolução em texto','Voltar ao resumo','Usar admissão salva','Discutir com Gemini','Discutir com ChatGPT'])assert.ok(evo.includes(label));
const css=fs.readFileSync(path.join(root,'components/uti/controle-zoom.css'),'utf8');for(const selector of ['.p6-evolucao-acoes-principais','.p6-evolucao-ia','.p6-resumo-acoes-integradas','Atalhos dos leitos','.p6-evolucao-navegacao'])assert.ok(css.includes(selector));assert.ok(css.includes('height:29px!important'));assert.ok(css.includes('29px / var(--p6-interface-escala,1)'));
console.log('OK: porcentagem digitada e confirmada de 1 a 150, sem +/− em todas as variantes; fonte migrada; resumo móvel padrão 55%; ações móveis em três e duas colunas com altura comum.');

for(const area of ['aplicativo','resumo','bundle']){
 const padrao=area==='aplicativo'?65:55
 assert.equal(zoom.zoomPadraoPorDispositivo(area,padrao,1440,'Mozilla Windows','Win32',0,false),65)
 assert.equal(zoom.zoomPadraoPorDispositivo(area,padrao,1024,'Mozilla Android','Linux',5,true),80)
 assert.equal(zoom.zoomPadraoPorDispositivo(area,padrao,1024,'Mozilla Macintosh','MacIntel',5,true),80)
 assert.equal(zoom.zoomPadraoPorDispositivo(area,padrao,390,'iPhone','iPhone',5,true),area==='aplicativo'?65:55)
}

assert.equal(zoom.zoomPadraoPorDispositivo('aplicativo',65,1024,'Mozilla Windows','Win32',5,true),80)
assert.equal(zoom.zoomPadraoPorDispositivo('resumo',55,390,'Android Mobile','Linux',5,true),55)
