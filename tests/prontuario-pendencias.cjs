const fs=require('fs'),ts=require('typescript'),assert=require('assert/strict'),React=require('react');const compile=f=>ts.transpileModule(fs.readFileSync(f,'utf8'),{fileName:f,compilerOptions:{jsx:4,module:1,target:99}}).outputText;
let states=[],cursor=0;const hooks={...React,useState:init=>{const i=cursor++;if(!(i in states))states[i]=typeof init==='function'?init():init;return [states[i],v=>{states[i]=typeof v==='function'?v(states[i]):v}]},useEffect:()=>{},useLayoutEffect:()=>{},useRef:v=>({current:v})};
const fake=()=>null,evolucao={},imports={EvolucaoCompletaResumo:fake},icons=new Proxy({},{get:()=>fake});
new Function('exports','require',compile('components/uti/sections/evolucao-clinica-p6.tsx'))(evolucao,k=>k==='react'?hooks:k==='react/jsx-runtime'?require(k):k==='lucide-react'?icons:k==='@/lib/plantao-atual'?{plantaoAtual:()=>({data:'2026-11-23'})}:k==='@/lib/uti'?{todayISO:()=> '2026-11-23'}:k.endsWith('/evolucao-completa-resumo')?imports:{});
const walk=(n,fn)=>{if(!n||typeof n!=='object')return null;if(fn(n))return n;for(const c of [n.props?.children].flat(Infinity)){const r=walk(c,fn);if(r)return r}return null};const all=(n,fn,out=[])=>{if(!n||typeof n!=='object')return out;if(fn(n))out.push(n);for(const c of [n.props?.children].flat(Infinity))all(c,fn,out);return out};
const render=()=>{cursor=0;return evolucao.EvolucaoClinicaP6({s:{},update:()=>{},hoje:'2026-11-23',numero:1})};const open=title=>{const n=walk(render(),n=>n.type==='button'&&walk(n,c=>c.type==='span'&&c.props.children===title));assert.ok(n,title);n.props.onClick()};
for(const title of ['HDA e admissões','Exame físico','Evolução']){open(title);const wrappers=all(render(),n=>n.props?.className?.includes('p6-prontuario-secao'));assert.equal(wrappers.length,3);for(const w of wrappers){const kids=React.Children.toArray(w.props.children),btn=kids[0],selected=!!walk(btn,c=>c.type==='span'&&c.props.children===title);assert.equal(kids.length,selected?2:1,'conteúdo somente sob '+title);} }
open('Evolução');assert.equal(all(render(),n=>n.props?.className?.includes('p6-prontuario-secao')).every(w=>React.Children.toArray(w.props.children).length===1),true);
console.log('OK: HDA, exame e evolução abrem logo abaixo do próprio título e fecham ao alternar.');
const load=require('./helpers/carregar-ts.cjs')()
const helpers=load('components/uti/pendencias-alertas-p6');
const pendencia={};new Function('exports','require',compile('components/uti/pendencia-texto.tsx'))(pendencia,k=>k==='react'?hooks:k==='./pendencias-alertas-p6'?helpers:require(k));
(async()=>{for(const origem of ['registro','cultura']){states=[];let s={p6Pendencias:origem==='registro'?[{id:'manual',nome:'Aguarda laudo',detalhe:'Metadado preservado',prazo:'2026-11-23',status:'Pendente'}]:[],culturas:origem==='cultura'?{Hemocultura:{on:true,data:'2026-11-23',detalhe:''}}:{}};
const get=()=>helpers.pendenciasVisiveisP6(s)[0],renderP=()=>{cursor=0;return pendencia.PendenciaTexto({item:get(),update:fn=>{s=fn(s)},confirmarSalvamento:async check=>check(s)})};
let tree=renderP();const input=walk(tree,n=>n.type==='textarea');input.props.onChange({target:{value:'Aguarda cultura de secreção traqueal'}});tree=renderP();await walk(tree,n=>n.type==='button'&&n.props.children==='Salvar').props.onClick();assert.equal(get().nome,'Aguarda cultura de secreção traqueal');assert.ok(states.includes('Salvo no banco'));assert.equal(all(renderP(),n=>n.type==='textarea').length,1,'somente o texto é editável');if(origem==='registro'){assert.equal(s.p6Pendencias[0].detalhe,'Metadado preservado');assert.equal(s.p6Pendencias[0].prazo,'2026-11-23')};
const excluir=()=>walk(renderP(),n=>n.type==='button'&&n.props.children==='Excluir').props.onClick();
global.window={confirm:()=>false};excluir();assert.equal(helpers.pendenciasVisiveisP6(s).length,1);
global.window.confirm=()=>true;excluir();delete global.window;assert.equal(helpers.pendenciasVisiveisP6(s).length,0);}
console.log('OK: pendências manuais e automáticas permitem editar texto, confirmar salvamento e remover, sem expor prazo/status/detalhes.');})().catch(e=>{console.error(e);process.exitCode=1});

const problemas={};new Function('exports','require',compile('components/uti/sections/problemas.tsx'))(problemas,k=>k==='react'?hooks:k==='react/jsx-runtime'?require(k):k==='../form'?{Section:fake}:k==='@/lib/uti'?load('lib/uti'):{});
let planos={metasHistoricoP6:[{id:'p1',descricao:'Plano registrado',data:'2026-11-23',alcancada:false}]};
const renderM=()=>problemas.Metas({s:planos,update:fn=>{planos=fn(planos)}});
assert.equal(all(renderM(),n=>n.type==='details').length,0,'plano de cuidado não exige abertura interna');
assert.ok(all(renderM(),n=>n.type==='textarea').length>=3,'campos do plano já ficam visíveis');
const planButtons=all(renderM(),n=>n.type==='button');assert.equal(planButtons.at(-1).props.children,'+ Adicionar plano de cuidado','adicionar permanece no final dos planos');
const add=walk(renderM(),n=>n.type==='button'&&n.props.children==='+ Adicionar plano de cuidado');add.props.onClick();assert.equal(planos.metasHistoricoP6.length,2);assert.equal(planos.metasHistoricoP6[0].descricao,'Plano registrado');
console.log('OK: plano de cuidado abre diretamente, permite adicionar e preserva planos existentes.');
