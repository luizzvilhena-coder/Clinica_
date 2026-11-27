const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react');
const armazenamento=new Map();
function ambiente(setor,bloqueado=false){
 const valores=[],deps=[];let pos=0,efeito=0,sujo=false,fila=[],tree;
 const hooks={...React,useId:()=> 'titulo-teste',useRef:()=>({current:null}),useState:inicial=>{const i=pos++;if(!(i in valores))valores[i]=inicial;return [valores[i],v=>{const next=typeof v==='function'?v(valores[i]):v;if(next!==valores[i]){valores[i]=next;sujo=true}}]},useEffect:(fn,novas)=>{const i=efeito++;if(!deps[i]||novas.some((x,j)=>x!==deps[i][j])){deps[i]=novas;fila.push(fn)}}};
 const ui={};new Function('exports','require','localStorage','document',ts.transpileModule(fs.readFileSync('components/uti/avisos-abertura-p6.tsx','utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(ui,p=>p==='react'?hooks:p==='react-dom'?{createPortal:child=>child}:require(p),{getItem:k=>{if(bloqueado)throw Error('Sem armazenamento');return armazenamento.get(k)||null},setItem:(k,v)=>{if(bloqueado)throw Error('Sem armazenamento');armazenamento.set(k,v)}},{body:{}});
 const walk=(node,pred)=>{if(!node||typeof node!=='object')return null;if(Array.isArray(node)){for(const n of node){const r=walk(n,pred);if(r)return r}return null}if(pred(node))return node;return walk(node.props?.children,pred)};
 return {render(){let limite=0;do{sujo=false;pos=efeito=0;tree=ui.AvisosAberturaP6({setor});const pendentes=fila;fila=[];pendentes.forEach(fn=>fn());assert.ok(++limite<10)}while(sujo);return tree},find:pred=>walk(tree,pred),get tree(){return tree}};
}
const titulo=a=>a.find(n=>n.type==='h2')?.props.children;
const continuar=a=>{a.find(n=>n.type==='button'&&n.props.children==='Continuar').props.onClick();a.render()};
const marcar=a=>{a.find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});a.render()};
let a=ambiente('UTI');a.render();assert.equal(titulo(a),'Abrir prontuários no RBE');assert.equal(a.find(n=>n.type==='input').props.checked,false);
continuar(a);assert.equal(titulo(a),'Abrir exames de imagem e culturas');assert.equal(armazenamento.size,0,'continuar não desativa aviso');
marcar(a);continuar(a);assert.equal(a.tree,null);assert.equal(armazenamento.get('p6:avisos-nao-repetir:UTI:exames-culturas'),'1');assert.equal(armazenamento.size,1);
a=ambiente('UTI');a.render();assert.equal(titulo(a),'Abrir prontuários no RBE');marcar(a);continuar(a);assert.equal(a.tree,null,'aviso de exames já dispensado é pulado');
a=ambiente('UTI');assert.equal(a.render(),null,'preferências persistem na próxima abertura');
a=ambiente('Enfermaria');a.render();assert.equal(titulo(a),'Abrir prontuários no RBE','setores independentes');
a.find(n=>n.type==='button'&&n.props['aria-label']==='Fechar este aviso').props.onClick();a.render();assert.equal(titulo(a),'Abrir exames de imagem e culturas');assert.ok(!armazenamento.has('p6:avisos-nao-repetir:Enfermaria:prontuarios'));
let cancelado=false;a.find(n=>n.type==='dialog').props.onCancel({preventDefault:()=>cancelado=true});a.render();assert.ok(cancelado);assert.equal(a.tree,null);assert.ok(!armazenamento.has('p6:avisos-nao-repetir:Enfermaria:exames-culturas'));
a=ambiente('Enfermaria',true);a.render();continuar(a);continuar(a);assert.equal(a.tree,null,'sem armazenamento também é possível continuar');
for(const setor of ['Pediatria','Sala Vermelha'])assert.equal(ambiente(setor).render(),null);
console.log('OK: dois avisos, continuar sem suprimir, opção explícita, persistência independente, reabertura, X/Escape e armazenamento indisponível.');
