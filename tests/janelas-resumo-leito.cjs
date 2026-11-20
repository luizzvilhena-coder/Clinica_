const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ts=require('typescript');
function component(repo,path,name){
 const slots=[],deps=[],refs=[];let index=0,refIndex=0,effectIndex=0,queue=[],dirty=false,props,tree;
 const stats={portals:0,intervals:0,listeners:{},shows:0,closes:0};
 const react={useState(initial){const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],value=>{const next=typeof value==='function'?value(slots[i]):value;if(next!==slots[i]){slots[i]=next;dirty=true}}]},useRef(initial){const i=refIndex++;return refs[i]||(refs[i]={current:initial})},useEffect(fn,next){const i=effectIndex++;const old=deps[i];if(!old||next?.some((v,k)=>v!==old.values?.[k])){queue.push(()=>{old?.cleanup?.();deps[i]={values:next,cleanup:fn()}})}}};
 const jsx=(type,props)=>({type,props:props||{}}),module={exports:{}};
 const context={module,exports:module.exports,URLSearchParams,Date,console,
 require:p=>p==='react'?react:p==='react-dom'?{createPortal:(child)=>{stats.portals++;return child}}:p==='react/jsx-runtime'?{jsx,jsxs:jsx,Fragment:'fragment'}:p==='lucide-react'?{Image:'icon',X:'icon'}:p.includes('leito-storage')?{loadLeito:()=>({data:{nomeCompleto:'CACHE ANTIGO'}})}:p.includes('setores-p6')?{rotuloLeitoP6:(s,n)=>String(n)}:p.includes('pendencias-alertas')?{pendenciasVisiveisP6:s=>s?.pendenciasTeste||[]}: {},
 document:{body:{},addEventListener:(k,f)=>stats.listeners[k]=f,removeEventListener:k=>delete stats.listeners[k]},
 setInterval:()=>{stats.intervals++;return 1},clearInterval:()=>{},window:{dispatchEvent:()=>{}},CustomEvent:class{}
 };
 vm.createContext(context);vm.runInContext(ts.transpileModule(fs.readFileSync(repo+'/'+path,'utf8'),{fileName:path,compilerOptions:{jsx:4,module:1,target:99}}).outputText,context);
 const visit=(node,fn)=>{if(Array.isArray(node))return node.forEach(x=>visit(x,fn));if(!node||typeof node!=='object')return;fn(node);visit(node.props?.children,fn)};
 function render(next=props){props=next;let limit=0;do{dirty=false;index=0;refIndex=0;effectIndex=0;stats.portals=0;tree=module.exports[name](props);visit(tree,n=>{if(n.type==='dialog'&&n.props.ref&&!n.props.ref.current)n.props.ref.current={open:false,showModal(){this.open=true;stats.shows++},close(){this.open=false;stats.closes++}}});const pending=queue;queue=[];pending.forEach(f=>f());if(++limit>10)throw Error('loop de render');}while(dirty);return tree;}
 const find=(predicate)=>{let found;visit(tree,n=>{if(!found&&predicate(n))found=n});return found};
 return {render,find,stats,context};
}
for(const repo of [require('node:path').resolve(__dirname,'..')]){
 const path='components/uti/foto-sinais-vitais-resumo.tsx',h=component(repo,path,'FotoSinaisVitaisResumo');
 const foto1={id:'11111111-1111-1111-1111-111111111111',data:'2026-11-17',criadoEm:1},foto2={id:'22222222-2222-2222-2222-222222222222',data:'2026-11-18',criadoEm:2};
 assert.equal(h.render({s:{fotosSinaisVitais:[]},numero:1,setor:'UTI'}),null);
 const props={s:{nomeCompleto:'PACIENTE TESTE',fotosSinaisVitais:[foto1,foto2]},numero:9,setor:'UTI 2 - 321'};
 h.render(props);const trigger=h.find(n=>n.type==='button');assert.equal(h.find(n=>n.type==='dialog'),undefined);
 trigger.props.onClick();h.render();assert.ok(h.stats.shows>0);
 let img=h.find(n=>n.type==='img');const url=new URL('https://teste'+img.props.src);assert.equal(url.searchParams.get('numero'),'9');assert.equal(url.searchParams.get('setor'),'UTI 2 - 321');assert.equal(url.searchParams.get('id'),foto2.id);
 assert.equal(props.s.fotosSinaisVitais[0].id,foto1.id,'a ordem original do prontuário é preservada');
 h.find(n=>n.type==='select').props.onChange({target:{value:foto1.id}});h.render();assert.ok(h.find(n=>n.type==='img').props.src.includes(foto1.id));
 h.find(n=>n.type==='dialog').props.onCancel({preventDefault(){}});h.render();assert.equal(h.find(n=>n.type==='dialog'),undefined);
 const p=component(repo,'components/uti/pendencias-popup.tsx','PendenciasPopup');let fechado=false,selecionado;
 p.render({leito:3,dados:{nomeCompleto:'PACIENTE ATUAL'},embutido:true,onClose:()=>fechado=true,onSelect:n=>selecionado=n});
 assert.equal(p.stats.portals,0);assert.equal(p.stats.intervals,0);assert.equal(p.find(n=>n.type==='aside').props.className.includes('fixed'),false);
 p.find(n=>n.type==='select').props.onChange({target:{value:'5'}});assert.equal(selecionado,5);
 p.find(n=>n.type==='button'&&n.props.children==='Fechar').props.onClick();assert.equal(fechado,true);
 p.render({leito:3,embutido:false,onClose:()=>{},onSelect:()=>{}});assert.equal(p.stats.portals,1);assert.equal(p.stats.intervals,1);assert.ok(p.stats.listeners.keydown);
 const src=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8');
 const close=src.slice(src.indexOf('  const fecharNavegador ='),src.indexOf('  const selecionarResumo ='));
 const state={nav:true,pendencias:true};const ctx={window:{dispatchEvent:()=>{}},Event:class{},leitoSelecionado:3,setAntibioticoRenalSelecionado:()=>{},setNavegador:b=>state.nav=b,setPendenciasAberto:b=>state.pendencias=b,requestAnimationFrame:f=>f(),deslizarPara:()=>{}};
 vm.createContext(ctx);vm.runInContext(ts.transpileModule(close+';globalThis.fechar=fecharNavegador',{compilerOptions:{target:99}}).outputText,ctx);ctx.fechar();assert.deepEqual(state,{nav:false,pendencias:false});
 const begin=src.indexOf('  useEffect(()=>{const esc=');const end=src.indexOf('\n  useEffect(',begin+1);const esc=src.slice(begin,end);
 Object.assign(ctx,{navegador:true,pendenciasAberto:true,pesquisaTopicoAberta:false,fecharPesquisa:()=>{},useEffect:f=>f(),document:{querySelector:()=>null},window:{addEventListener:(type,f)=>ctx.listener=f,removeEventListener:()=>{}}});state.nav=true;state.pendencias=true;
 vm.runInContext(ts.transpileModule(esc,{compilerOptions:{target:99}}).outputText,ctx);ctx.listener({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});assert.deepEqual(state,{nav:true,pendencias:false});

 // Os dois botões abrem uma única instância, com o estado completo e atual do leito.
 const ast=ts.createSourceFile('painel.tsx',src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const paineis=[];let numeroExpr='';
 const ler=n=>{if(ts.isJsxSelfClosingElement(n)&&n.tagName.getText(ast)==='PendenciasPopup')paineis.push(n);if(ts.isVariableDeclaration(n)&&n.name.getText(ast)==='leitoPendencias')numeroExpr=n.initializer.getText(ast);ts.forEachChild(n,ler)};ler(ast);
 assert.equal(paineis.length,1,'há um único painel compartilhado por todos os atalhos');
 const propsPend=Object.fromEntries(paineis[0].attributes.properties.filter(ts.isJsxAttribute).map(a=>[a.name.getText(ast),a.initializer?.expression?.getText(ast)]));
 assert.equal(propsPend.embutido,undefined,'abre a mesma janela do atalho principal');
 assert.equal(propsPend.dados,'dadosLeito(leitoPendencias)','usa o prontuário integral atualizado');
 const selecionar=new Function('navegador','leitoSelecionado','leitoAtivo','return '+numeroExpr);
 assert.equal(selecionar(false,2,5),5);assert.equal(selecionar(true,2,5),2);assert.equal(selecionar(true,7,5),7);
 const textoNos=(node)=>Array.isArray(node)?node.map(textoNos).join(' '):node&&typeof node==='object'?textoNos(node.props?.children):typeof node==='string'||typeof node==='number'?String(node):'';
 const dadosAtuais={nomeCompleto:'PACIENTE ATUAL DO LEITO',pendenciasTeste:[{id:'pend1',nome:'AGUARDA HEMOCULTURA',status:'Pendente',prazo:'20/11/2026',origem:'outro'}],avaliacaoPreviaEspecialistas:{Neurologia:true},avaliacaoPreviaDetalhes:{Neurologia:{data:'20/11/2026',conduta:'PARECER ATUAL DE TESTE'}},examesImagem:[{id:'tc1',tipo:'TC CRÂNIO',data:'20/11/2026',laudo:'LAUDO ATUAL DE TESTE'}]};
 const popup=component(repo,'components/uti/pendencias-popup.tsx','PendenciasPopup');
 const conteudo=textoNos(popup.render({leito:2,dados:dadosAtuais,onClose:()=>{},onSelect:()=>{}}));
 for(const texto of ['PACIENTE ATUAL DO LEITO','AGUARDA HEMOCULTURA','PARECER ATUAL DE TESTE','LAUDO ATUAL DE TESTE'])assert.ok(conteudo.includes(texto),texto);
 assert.equal(popup.stats.intervals,0,'o estado atual não é substituído pelo cache antigo');
 assert.ok(popup.find(n=>n.type==='aside').props.className.includes('z-[10011]'),'fica acima do resumo');
 const depois=textoNos(popup.render({leito:7,dados:{nomeCompleto:'PACIENTE DO PRÓXIMO LEITO'},onClose:()=>{},onSelect:()=>{}}));
 assert.ok(depois.includes('PACIENTE DO PRÓXIMO LEITO'));assert.ok(!depois.includes('LAUDO ATUAL DE TESTE'));assert.ok(!depois.includes('AGUARDA HEMOCULTURA'));

 console.log(repo+': abertura conjunta, fechamentos independentes, troca de leito e fotos salvas verificados');
}

