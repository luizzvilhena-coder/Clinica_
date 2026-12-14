const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const load=require('./helpers/carregar-ts.cjs')();
const z=load('lib/zoom-sessao'),{createLeito}=load('lib/uti');
for(const [width,agent,platform,touches,coarse] of [[1194,'iPad','MacIntel',5,true],[834,'Macintosh','MacIntel',5,true],[800,'Android Tablet','Linux',5,true],[1024,'Other','Linux',5,true]]){
 assert.equal(z.zoomPadraoPorDispositivo('resumo',55,width,agent,platform,touches,coarse),60);
 assert.equal(z.zoomPadraoPorDispositivo('bundle',55,width,agent,platform,touches,coarse),60);
 assert.equal(z.zoomPadraoPorDispositivo('aplicativo',65,width,agent,platform,touches,coarse),75);
 assert.equal(z.fonteEvolucaoPadraoPorDispositivo(width,agent,platform,touches,coarse),70);
}
assert.equal(z.fonteEvolucaoPadraoPorDispositivo(1440,'Desktop','Linux',0,false),70);assert.equal(z.zoomPadraoPorDispositivo('resumo',55,1440,'Desktop'),65);assert.equal(z.zoomPadraoPorDispositivo('bundle',55,390,'iPhone'),55);
let state=[],cursor=0,effects=[];
const react={useState:init=>{const i=cursor++;if(!(i in state))state[i]=typeof init==='function'?init():init;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v}]},useEffect:fn=>effects.push(fn)};
function carregarComReact(path){const m={exports:{}};const req=p=>p==='react'?react:p.startsWith('@/')?load(p.slice(2)):p.startsWith('.')?load(require('node:path').resolve(require('node:path').dirname(path),p)):require(p);new Function('module','exports','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,req);return m.exports;}
const {EscolherTextoComparativoP6}=carregarComReact('components/uti/texto-comparativo-p6.tsx');
const s={...createLeito(),evolucoesEstruturadasP6:[{id:'1',data:'2026-12-03',salvoEm:'2026-12-03T12:10:00Z',evolucao:'TEXTO',profissional:'Luiz Vilhena'}]};
let adicionado;
const render=()=>{cursor=0;return EscolherTextoComparativoP6({s,profissionalAtual:'Luiz Vilhena',onEscolher:()=>{},onAdicionar:async(...args)=>{adicionado=args;return true}})};
function nodes(el,out=[]){if(!el||typeof el!=='object')return out;if(el.type)out.push(el);React.Children.forEach(el.props?.children,c=>nodes(c,out));return out;}
let tree=render(),all=nodes(tree);const button=(label)=>all.find(e=>e.type==='button'&&e.props.children===label);
assert(button('Replicar última evolução'));button('Adicionar nova evolução').props.onClick();tree=render();all=nodes(tree);assert(!button('Replicar última evolução'));assert(!button('Adicionar nova evolução'));assert.equal(all.filter(e=>e.type==='textarea').length,1);assert.equal(all.filter(e=>e.type==='input').length,0,'sem data e profissional para preencher');all.find(e=>e.type==='textarea').props.onChange({target:{value:'# EVOLUÇÃO MÉDICA: UTI (02/12/2026)\nTexto da evolução'}});all=nodes(render());all.find(e=>e.props.className==='p6-comparativo-salvar').props.onClick();assert.equal(adicionado[1],'2026-12-02');assert.equal(adicionado[2],'','colagem não recebe o autor da sessão');assert.equal(all.filter(e=>e.type==='h3')[0].props.children,'Adicionar evolução');all.find(e=>e.props['aria-label']==='Voltar às opções da evolução anterior').props.onClick();all=nodes(render());assert(button('Replicar última evolução'));
const {TextoComparativoP6}=load('components/uti/texto-comparativo-p6');const html=renderToStaticMarkup(React.createElement(TextoComparativoP6,{s,id:'evolucao-salva:1',onSelecionar:()=>{},onFechar:()=>{}}));assert.equal((html.match(/Luiz Vilhena/g)||[]).length,2,'nome aparece uma vez no texto e uma no title acessível');assert(html.includes('03/12/2026 09:10'));assert(!html.includes('<select'));assert(html.includes('Fonte</span>'));assert(html.includes('Fechar comparação e voltar ao resumo'));
// Session defaults change once on tablet; user adjustments persist under the new key.
state=[];cursor=0;effects=[];const store=new Map([['p6:zoom-sessao:resumo','75']]);global.window={innerWidth:1194,matchMedia:()=>({matches:true})};global.navigator={userAgent:'iPad',platform:'MacIntel',maxTouchPoints:5};Object.defineProperty(global,'navigator',{value:{userAgent:'iPad',platform:'MacIntel',maxTouchPoints:5},configurable:true});global.sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const {useZoomSessao}=carregarComReact('components/uti/use-zoom-sessao.ts');let result=useZoomSessao('resumo',55);effects.forEach(fn=>fn());cursor=0;effects=[];result=useZoomSessao('resumo',55);assert.equal(result[0],60);result[1](67);state=[];cursor=0;effects=[];useZoomSessao('resumo',55);effects.forEach(fn=>fn());cursor=0;effects=[];result=useZoomSessao('resumo',55);assert.equal(result[0],67);
const editor=fs.readFileSync('components/uti/evolucao-completa-resumo.tsx','utf8');assert(editor.includes('createPortal(<div data-p6-confirmacao-catalogo'));assert(editor.includes('</div>,document.body)'));assert(editor.includes('p6-evolucao-meta'));assert(editor.includes('p6-evolucao-controles'));
console.log('OK: tablet 70%/60%, desktop/celular preservados, preferência manual persistida, etapas exclusivas e comparativo com uma barra de identificação.');

const {dataEvolucaoColadaP6:dataColada}=load('lib/texto-comparativo-p6');
assert.equal(dataColada('# EVOLUÇÃO MÉDICA: UTI (02/12/2026)','2026-12-03'),'2026-12-02');
assert.equal(dataColada('EVOLUÇÃO CLÍNICA 2026-11-29','2026-12-03'),'2026-11-29');
assert.equal(dataColada('Admissão: 01/12/2026\nLaboratório 02/12/2026','2026-12-03'),'2026-12-03');
assert.equal(dataColada('EVOLUÇÃO MÉDICA 31/02/2026','2026-12-03'),'2026-12-03');
const {CabecalhoPacienteLateral}=load('components/uti/cabecalho-paciente-lateral');
const cabecalho=renderToStaticMarkup(React.createElement(CabecalhoPacienteLateral,{nome:'Paciente de teste',idade:'70 anos',diagnostico:'Diagnóstico principal',temPaciente:true,bodyId:'leito-body-2',onRecolher:()=>{},onPerfil:()=>{},perfil:{categoria:'instavel',rotulo:'Instável',leito:2,ordemGeral:1}}));
assert(cabecalho.includes('p6-paciente-hd-perfil'));assert(cabecalho.includes('Instável'));assert(!cabecalho.includes('p6-perfil-paciente-botao'));assert(!cabecalho.includes('border-2'));assert(cabecalho.indexOf('Paciente de teste')<cabecalho.indexOf('p6-paciente-hd-perfil'));
console.log('OK: colagem sem autor/campos, data reconhecida do cabeçalho e perfil integrado ao HD sem o botão antigo.');
