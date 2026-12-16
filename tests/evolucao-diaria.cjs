const fs=require('fs'),assert=require('assert/strict'),path=require('path'),ts=require('typescript');
const utiFixture=()=>require('./helpers/carregar-ts.cjs')()('lib/uti.ts').createLeito();
const compile=(s,p='x.tsx')=>ts.transpileModule(s,{fileName:p,compilerOptions:{module:1,target:99,jsx:4}}).outputText;
function modulo(repo,file,imports={},globals={}){const m={exports:{}};const g={module:m,exports:m.exports,console,Date,...globals,require:p=>imports[p]||{}};new Function(...Object.keys(g),compile(fs.readFileSync(repo+'/'+file,'utf8'),file))(...Object.values(g));return m.exports}
function ambiente(repo,onSave,componente='EditorDiarioPaciente'){
 const slots=[],deps=[],refs=[];let hook=0,ri=0,ei=0,queue=[],dirty=false,tree,props;
 const timers=new Map(),listeners=new Map(),storage=new Map();let id=0,calls=0;
 const react={useState(v){const i=hook++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],next=>{next=typeof next==='function'?next(slots[i]):next;if(next!==slots[i]){slots[i]=next;dirty=true}}]},useRef(v){const i=ri++;return refs[i]||(refs[i]={current:v})},useEffect(fn,values){const i=ei++,old=deps[i];if(!old||values.some((v,j)=>v!==old.values[j]))queue.push(()=>{old?.cleanup?.();deps[i]={values,cleanup:fn()}})}};
 react.useLayoutEffect=react.useEffect;
 const jsx=(type,props,key)=>({type,props:props||{},key});
 const ident=modulo(repo,'lib/identidade-condutas.ts');
 const g={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{setTimeout:(f)=>{timers.set(++id,f);return id},clearTimeout:k=>timers.delete(k),addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k),dispatchEvent:e=>{calls++;listeners.get(e.type)?.(e);onSave?.(e.detail,e.type)},confirm:()=>true,alert:()=>{}},Event:class{constructor(t){this.type=t}},ResizeObserver:class{observe(){}disconnect(){}},CustomEvent:class{constructor(t,o){this.type=t;this.detail=o.detail}},document:{body:{},querySelector:()=>null,visibilityState:'visible',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)}};
 const diaria=modulo(repo,'lib/evolucao-diaria.ts',{'./identidade-condutas':ident},g);
 let gerado,pdf;
 const api=modulo(repo,'components/uti/evolucao-diaria.tsx',{'react':react,'react-dom':{createPortal:child=>child},'@/lib/evolucao-diaria':diaria,'@/lib/pdf-evolucao-editavel':{downloadEvolucaoEditavelPdf:async(nome,dados)=>pdf={nome,dados}},'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'@/lib/identidade-condutas':ident,'@/lib/setores-p6':{rotuloLeitoP6:(_,n)=>String(n),numeroFisicoLeito:(_,n)=>n},'./documentos-evolucao-p6':require('./helpers/carregar-ts.cjs')(repo)('components/uti/documentos-evolucao-p6.tsx'),'@/lib/evolucao-pediatrica':require('./helpers/carregar-ts.cjs')(repo)('lib/evolucao-pediatrica.ts'),'./evolucao-plantao':{evolutionText:(s,d)=>{gerado={s,d};return 'TEXTO DO PDF PREMIUM'}}},g);
 const walk=(n,f)=>{if(Array.isArray(n))return n.forEach(x=>walk(x,f));if(!n||typeof n!=='object')return;f(n);walk(n.props?.children,f)};
 return {api,ident,timers,listeners,storage,get pdf(){return pdf},get gerado(){return gerado},get calls(){return calls},render(next=props){props=next;let limit=0;do{dirty=false;hook=ri=ei=0;tree=api[componente](props);const effects=queue;queue=[];effects.forEach(f=>f());assert.ok(++limit<15)}while(dirty);return tree},find(pred){let found;walk(tree,n=>{if(!found&&pred(n))found=n});return found},unmount(){deps.forEach(d=>d?.cleanup?.())},tick(){const pending=[...timers.values()];timers.clear();pending.forEach(f=>f())}};
}
(async()=>{for(const repo of [path.resolve(__dirname,'..')]){
 const ident=modulo(repo,'lib/identidade-condutas.ts');const lib=modulo(repo,'lib/evolucao-diaria.ts',{'./identidade-condutas':ident});const setor=repo.endsWith('Clinica_')?'UTI':'Sala Vermelha';
 const paciente=n=>({nomeCompleto:'PACIENTE TESTE '+n,prontuario:String(n),evolucaoDiariaP6:{data:'2026-11-18',texto:'ORIGINAL '+n,atualizadoEm:'2026-11-18T12:00:00Z'}});
 let estados={4:paciente(4),5:paciente(5)};const id=n=>ident.identidadeCondutas(n,setor,estados[n]);
 const props=n=>({numero:n,setor,identidade:id(n),dados:estados[n],hoje:'2026-11-18',premium:true});
 const a=ambiente(repo,e=>{const antes=estados[e.numero];estados[e.numero]=lib.aplicarEvolucaoDiaria(antes,e.numero,setor,e);e.concluir?.(estados[e.numero]!==antes)});
 a.render(props(4));assert.equal(a.calls,0,'abrir não grava nem substitui o texto');
 assert.notEqual(a.api.EditorEvolucaoDiaria(props(4)).key,a.api.EditorEvolucaoDiaria(props(5)).key);
 a.find(n=>n.type==='textarea').props.onChange({target:{value:'DIÁRIA EXCLUSIVA DO 4'}});a.render();a.unmount();a.tick();
 assert.equal(estados[4].evolucaoDiariaP6.texto,'DIÁRIA EXCLUSIVA DO 4');assert.equal(estados[5].evolucaoDiariaP6.texto,'ORIGINAL 5');
 // A edição pendente do paciente anterior é recusada mesmo com o mesmo número de leito.
 const antiga=id(4),old=estados[4];estados[4]=paciente(40);
 assert.equal(lib.aplicarEvolucaoDiaria(estados[4],4,setor,{numero:4,setor,identidade:antiga,registro:old.evolucaoDiariaP6}),estados[4]);
 assert.equal(lib.aplicarEvolucaoDiaria(estados[5],5,setor,{numero:4,setor,identidade:id(5),registro:old.evolucaoDiariaP6}),estados[5]);
 const normal=ambiente(repo,e=>e.concluir?.(true));normal.render({...props(5),premium:false});
 assert.equal(normal.find(n=>n.type==='button'&&n.props.children==='Gerar evolução'),undefined,'normal não oferece geração automática');
 assert.ok(normal.find(n=>n.type==='textarea'&&!n.props.readOnly),'normal permite escrever');
 normal.find(n=>n.type==='textarea').props.onChange({target:{value:'EVOLUÇÃO MANUAL NORMAL'}});normal.render();
 await normal.find(n=>n.type==='button'&&n.props.children==='Salvar').props.onClick();normal.render();
 assert.ok(normal.find(n=>n.type==='span'&&n.props.children==='Salvo no banco.'));assert.ok(normal.find(n=>n.type==='button'&&n.props.children==='Copiar'));normal.unmount();
 const b=ambiente(repo,e=>e.concluir?.(true));const p=props(5);b.render(p);
 b.find(n=>n.type==='button'&&n.props.children==='Gerar evolução').props.onClick();b.render();
 assert.equal(b.find(n=>n.type==='textarea').props.value,'TEXTO DO PDF PREMIUM');assert.equal(b.gerado.s,p.dados);assert.equal(b.gerado.d,p.hoje);
 b.find(n=>n.type==='textarea').props.onChange({target:{value:'EDIÇÃO EM ANDAMENTO'}});b.render();b.render({...p,dados:{...p.dados,evolucaoDiariaP6:{...p.dados.evolucaoDiariaP6,texto:'RESPOSTA ATRASADA'}}});
 assert.equal(b.find(n=>n.type==='textarea').props.value,'EDIÇÃO EM ANDAMENTO');
 await b.find(n=>n.type==='button'&&n.props.children==='Salvar').props.onClick();b.render();assert.ok(b.find(n=>n.type==='span'&&n.props.children==='Salvo no banco.'));
 await b.find(n=>n.type==='button'&&n.props.children==='PDF editável').props.onClick();
 assert.equal(b.pdf.dados.leito,5);assert.equal(b.pdf.dados.nome,p.dados.nomeCompleto);assert.equal(b.pdf.dados.texto,'EDIÇÃO EM ANDAMENTO');
 b.unmount();
 const ped=ambiente(repo,e=>e.concluir?.(true));
 ped.render({...p,setor:'Pediatria',identidade:ident.identidadeCondutas(5,'Pediatria',p.dados),dados:{...utiFixture(),...p.dados,idade:'4',peso:'15',pcalPediatria:'12,5'}});
 ped.find(n=>n.type==='button'&&n.props.children==='Gerar evolução').props.onClick();ped.render();
 assert.match(ped.find(n=>n.type==='textarea').props.value,/^# ID:/);
 assert.match(ped.find(n=>n.type==='textarea').props.value,/PESO: 15 KG \/\/ PCAL: 12,5 \(×100 KCAL\)/);
 assert.equal(ped.gerado,undefined,'Pediatria não usa narrativa adulta');ped.unmount();

 // O atalho usa o leito aberto, permite trocar e reabre cada texto no seu paciente.
 const pacientes={1:paciente(1),2:{nomeCompleto:'PACIENTE TESTE 2',prontuario:'2'},3:paciente(3)};let escolhido;
 const ctl=ambiente(repo,(d,t)=>{if(t==='uti:ler-leito-evolucao-diaria')d.receber(pacientes[d.numero])},'EvolucaoDiariaPainel');
 const cp={setor,estados:pacientes,hoje:p.hoje,premium:false,somenteLeitura:false,leitoAtual:3,onSelecionarLeito:n=>escolhido=n,onAltura:()=>{}};
 ctl.render(cp);assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria),undefined);
 ctl.listeners.get('uti:abrir-evolucao-diaria')({detail:{numero:3,setor}});ctl.render();
 assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.numero,3);
 ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.navegacao.props.children[0].props.onClick();ctl.render({...cp,leitoAtual:escolhido});
 assert.equal(escolhido,1);assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.dados.evolucaoDiariaP6.texto,'ORIGINAL 1');
 ctl.render({...cp,leitoAtual:2});assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.numero,2);assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.dados.evolucaoDiariaP6,undefined);
 ctl.find(n=>n.type==='button'&&n.props['aria-label']==='Fechar evolução diária').props.onClick();ctl.render();assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria),undefined);
 ctl.listeners.get('uti:abrir-evolucao-diaria')({detail:{numero:1,setor}});ctl.render({...cp,leitoAtual:1});assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria).props.dados.evolucaoDiariaP6.texto,'ORIGINAL 1');
 ctl.render({...cp,leitoAtual:null});assert.equal(ctl.find(n=>n.type===ctl.api.EditorEvolucaoDiaria),undefined);ctl.unmount();
 let eventos=0,avisos=0;const semLeito=modulo(repo,'lib/evolucao-diaria.ts',{'./identidade-condutas':ident},{window:{dispatchEvent:()=>eventos++,alert:()=>avisos++}});
 semLeito.abrirEvolucaoDiaria(null,setor);assert.equal(eventos,0);assert.equal(avisos,1);
 // A fonte do texto é a mesma usada pelo botão real do PDF premium.
 const jsx=(type,props)=>({type,props});
 const gaso=fs.existsSync(repo+'/lib/gasometria.ts')?modulo(repo,'lib/gasometria.ts'):{};
 const labs=modulo(repo,'lib/lab-history.ts',{'./gasometria':gaso});
 const uti=require('./helpers/carregar-ts.cjs')(repo)('lib/uti.ts');
 let secoes;
 const carregar=require('./helpers/carregar-ts.cjs')(repo)
 const evo=modulo(repo,'components/uti/evolucao-plantao.tsx',{
  ...Object.fromEntries(['controles-dispositivos-p6','laboratorio-gasometria-p6','funcoes-eliminacoes-p6','lab-history'].map(lib=>['@/lib/'+lib,carregar('lib/'+lib)])),
  '@/lib/escala-neurologica':require('./helpers/carregar-ts.cjs')(repo)('lib/escala-neurologica.ts'),'@/lib/uti':uti,'@/lib/setores-p6':{rotuloLeitoP6:(_,n)=>String(n),nomeSetorP6:s=>s},'react/jsx-runtime':{jsx,jsxs:jsx},'@/lib/abrir-evolucoes-editaveis':{abrirEvolucoesEditaveis:(f,t,secoesGeradas)=>secoes=secoesGeradas},'@/lib/leito-storage':{loadLeito:()=>null}});
 const fixture={...uti.createLeito(),nomeCompleto:'PACIENTE FICTÍCIO',iniciais:'PF'};
 const pdfBotao=evo.EvolucaoPlantaoButton({plantao:{data:p.hoje},states:{1:fixture},premium:true,setor});
 pdfBotao.props.children[0].props.onClick();
 assert.equal(secoes[0].lines[0],evo.evolutionText(fixture,p.hoje));
 const css=fs.readFileSync(repo+'/app/globals.css','utf8');assert.match(css,/height:33\.333dvh/);assert.match(css,/@media\(min-width:768px\).*height:33\.333dvh/);assert.match(css,/data-p6-dispositivo="tablet".*height:33\.333dvh/);
 const painel=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8');assert.ok(painel.includes('aria-label="Leitos"')&&painel.includes('aria-label="Atalhos dos leitos"'));assert.ok(!painel.includes('>RESUMO POR TÓPICO'));assert.ok(painel.includes('paddingTop:alturaDiaria/(escala/100)'));assert.ok(!painel.includes('abrirEvolucaoDiaria(leitoAtivo??leitoSelecionado??1'));
 console.log(repo+': seleção 3→1→2, campo vazio, reabertura, bloqueio sem leito, rascunhos isolados e PDF do paciente selecionado passaram');
}})().catch(e=>{console.error(e);process.exitCode=1});
