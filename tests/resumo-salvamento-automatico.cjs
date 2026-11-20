const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const eventos=[];
const react={useState:v=>[v,()=>{}],useRef:v=>({current:v}),useEffect:()=>{}};
function carregar(nome,exportado,props){
 const module={exports:{}};
 const ctx={module,exports:module.exports,require:n=>n==='react'?react:n==='react/jsx-runtime'?require(n):n.includes('identidade-condutas')?{identidadeCondutas:()=> 'PACIENTE-A'}:{copiarCondutasPorColunas:async()=>{}},window:{dispatchEvent:e=>eventos.push(e)},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},clearTimeout,setTimeout};
 const src=fs.readFileSync(root+'/components/uti/'+nome,'utf8');
 vm.runInNewContext(ts.transpileModule(src,{compilerOptions:{target:99,module:1,jsx:4}}).outputText,ctx);
 return module.exports[exportado](props);
}
function todos(node){if(!node||typeof node!=='object')return [];const children=node.props?.children;return [node,...(Array.isArray(children)?children.flat(Infinity):[children]).flatMap(todos)]}
for(const [file,component,event] of [['exportar-conduta-resumo.tsx','ExportarCondutaResumo','uti:editar-exportar-conduta'],['evolucao-completa-resumo.tsx','EvolucaoCompletaResumo','uti:editar-evolucao-completa']]){
 eventos.length=0;
 const tree=carregar(file,component,{s:{},numero:1,setor:'UTI',profissional:'Médico',onVerEvolucao:()=>{}});
 const elements=todos(tree),campo=elements.find(n=>n.type==='textarea');
 assert.ok(campo);campo.props.onChange({target:{value:'EDITADO SEM APERTAR SALVAR'}});
 const edit=eventos.find(e=>e.type===event);assert.equal(edit.detail.texto,'EDITADO SEM APERTAR SALVAR');assert.equal(edit.detail.identidade,'PACIENTE-A');assert.equal(edit.detail.numero,1);
 campo.props.onBlur();assert.ok(eventos.some(e=>e.type==='uti:sincronizar-resumo'));
 const buttons=elements.filter(n=>n.type==='button');assert.ok(!buttons.some(n=>JSON.stringify(n.props.children).includes('Salvar')));
}
console.log('Conduta e evolução: digitar atualiza o leito sem Salvar; sair do campo solicita sincronização com identidade do paciente.');

const mobile=todos(carregar('evolucao-completa-resumo.tsx','EvolucaoCompletaResumo',{s:{},numero:1,setor:'UTI',profissional:'Médico',permitirExportar:false}));assert.ok(mobile.some(n=>n.type==='textarea'));assert.ok(!mobile.some(n=>n.type==='button'&&JSON.stringify(n.props.children).includes('Exportar')));
