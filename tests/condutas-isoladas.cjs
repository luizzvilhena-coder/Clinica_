const fs=require('node:fs'),assert=require('node:assert/strict');
const ts=require('typescript');
const compile=(s,p='x.tsx')=>ts.transpileModule(s,{fileName:p,compilerOptions:{module:1,target:99,jsx:4}}).outputText;
function modulo(repo,path,imports={},globals={}){const module={exports:{}};const g={module,exports:module.exports,console,Date,...globals,require:p=>imports[p]||{}};new Function(...Object.keys(g),compile(fs.readFileSync(repo+'/'+path,'utf8'),path))(...Object.values(g));return module.exports;}
function ambiente(repo){
 const slots=[],deps=[],refs=[];let hook=0,ri=0,ei=0,queue=[],dirty=false,tree,props;
 const timers=new Map(),listeners=new Map(),storage=new Map();let id=0,api,writes=0;
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
 const identidade=modulo(repo,'lib/identidade-condutas.ts',{}, {localStorage});
 const react={useState(v){const i=hook++;if(!(i in slots))slots[i]=typeof v==='function'?v():v;return [slots[i],next=>{next=typeof next==='function'?next(slots[i]):next;if(next!==slots[i]){slots[i]=next;dirty=true}}]},useRef(v){const i=ri++;return refs[i]||(refs[i]={current:v})},useEffect(fn,values){const i=ei++,old=deps[i];if(!old||values.some((v,j)=>v!==old.values[j]))queue.push(()=>{old?.cleanup?.();deps[i]={values,cleanup:fn()}})}};
 const jsx=(type,props,key)=>({type,props:props||{},key});
 const g={localStorage,window:{setTimeout:(f)=>{timers.set(++id,f);return id},clearTimeout:k=>timers.delete(k),addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k),confirm:()=>true},document:{visibilityState:'visible',addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)}};
 api=modulo(repo,'components/uti/condutas-editor.tsx',{'react':react,'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},'@/lib/identidade-condutas':identidade,'@/lib/copiar-condutas-colunas':{copiarCondutasPorColunas:async()=>++writes}},g);
 const walk=(n,f)=>{if(Array.isArray(n))return n.forEach(x=>walk(x,f));if(!n||typeof n!=='object')return;f(n);walk(n.props?.children,f)};
 return {identidade,storage,listeners,timers,api,get writes(){return writes},render(next=props){props=next;let limit=0;do{dirty=false;hook=ri=ei=0;tree=api.EditorPaciente(props);const effects=queue;queue=[];effects.forEach(f=>f());if(++limit>15)throw Error('render loop')}while(dirty);return tree},find(pred){let found;walk(tree,n=>{if(!found&&pred(n))found=n});return found},all(pred){const found=[];walk(tree,n=>{if(pred(n))found.push(n)});return found},unmount(){deps.forEach(d=>d?.cleanup?.())},tick(){const pending=[...timers.values()];timers.clear();pending.forEach(f=>f())}};
}
for(const repo of [require('node:path').resolve(__dirname,'..')]){
 const setor=!repo.endsWith('psm-roberto-macedo-v2')?'UTI':'Sala Vermelha';
 const a=ambiente(repo),b=ambiente(repo),paciente=n=>({nomeCompleto:'PACIENTE TESTE '+n,dataNascimento:'1970-01-01',prontuario:String(n),admissaoHospital:'2026-11-18',condutas:['ORIGINAL '+n]});
 const registros={4:paciente(4),5:paciente(5)},selecionado={current:4};let resumo=registros[4],eventos=[];
 const id=(n,s=registros[n])=>a.identidade.identidadeCondutas(n,setor,s);
 // Executar a função real do painel, inclusive os guardas contra uma atualização tardia.
 const src=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8'),start=src.indexOf('  const dadosLeito ='),end=src.indexOf('  const abrirNavegador',start);
 const ctx={navegador:true,leitoAtivo:4,leitoSelecionado:4,estadosLeitos:registros,loadLeito:()=>null,condutasResumoRef:{current:{}},setor,identidadeCondutas:a.identidade.identidadeCondutas,revisaoLeitoRef:{current:{}},revisaoLocalRef:{current:0},leitoSelecionadoRef:selecionado,setEstadosLeitos:fn=>Object.assign(registros,fn(registros)),setResumo:fn=>resumo=fn(resumo),window:{dispatchEvent:e=>eventos.push(e.detail)},CustomEvent:class{constructor(t,o){this.detail=o.detail}}};
 const panel=new Function(...Object.keys(ctx),compile(src.slice(start,end))+';return {salvarCondutasResumo,dadosLeito}')(...Object.values(ctx));
 let callbacks=0;
 const identidadeA=id(4),identidadeB=id(5);
 const propsA={identidade:identidadeA,value:registros[4].condutas,compact:true,onSave:t=>{callbacks++;panel.salvarCondutasResumo(4,identidadeA,t)}};
 const propsB={identidade:id(5),value:registros[5].condutas,compact:true,onSave:t=>{callbacks++;panel.salvarCondutasResumo(5,identidadeB,t)}};
 a.render(propsA);a.tick();assert.equal(callbacks,0,'montar/consultar não pode salvar nem sobrescrever');
 assert.notEqual(a.api.CondutasEditor(propsA).key,a.api.CondutasEditor(propsB).key);
 // Digitar no 4, passar ao 5 antes do debounce e descarregar o editor anterior.
 a.find(n=>n.type==='textarea').props.onChange({target:{value:'CONDUTA LONGA EXCLUSIVA DO 4\nSEGUNDA CONDUTA DO 4'}});a.render();
 selecionado.current=5;resumo=registros[5];b.render(propsB);a.unmount();a.tick();
 assert.equal(registros[4].condutas[0],'CONDUTA LONGA EXCLUSIVA DO 4');assert.equal(registros[5].condutas[0],'ORIGINAL 5');assert.equal(resumo.nomeCompleto,'PACIENTE TESTE 5');assert.equal(resumo.condutas[0],'ORIGINAL 5');assert.equal(eventos[0].numero,4);assert.equal(eventos[0].identidade,id(4));
 assert.equal(panel.dadosLeito(4).condutas[1],'SEGUNDA CONDUTA DO 4','voltar rápido precisa ler a edição recém-gravada');
 // O leito 5 também conserva o próprio texto durante o retorno rápido ao 4.
 b.find(n=>n.type==='textarea').props.onChange({target:{value:'CONDUTA EXCLUSIVA DO 5'}});b.render();selecionado.current=4;resumo=registros[4];b.unmount();
 assert.equal(registros[5].condutas[0],'CONDUTA EXCLUSIVA DO 5');assert.equal(resumo.condutas[0],'CONDUTA LONGA EXCLUSIVA DO 4');
 // Uma gravação velha não é aceita se o paciente do mesmo leito mudou.
 const antiga=id(4);registros[4]=paciente(40);panel.salvarCondutasResumo(4,antiga,'NÃO PODE ENTRAR');assert.equal(registros[4].condutas[0],'ORIGINAL 40');
 // O listener real do leito recusa evento cruzado, sem identidade ou setor errado.
 const card=fs.readFileSync(repo+'/components/uti/leito-card.tsx','utf8'),aa=card.indexOf('  useEffect(() => {\n    const receberCondutas'),bb=card.indexOf('\n\n  useEffect',aa+1);let listener,atual=registros[5];
 const cg={useEffect:f=>f(),numero:5,setor,stateRef:{current:atual},identidadeCondutas:a.identidade.identidadeCondutas,update:fn=>{atual=fn(atual);cg.stateRef.current=atual},window:{addEventListener:(k,f)=>listener=f,removeEventListener:()=>{}}};
 new Function(...Object.keys(cg),compile(card.slice(aa,bb)))(...Object.values(cg));
 for(const detalhe of [{numero:5,condutas:['ERRADO']},{numero:5,setor,identidade:id(4),condutas:['ERRADO']},{numero:5,setor:'OUTRO',identidade:id(5),condutas:['ERRADO']}])listener({detail:detalhe});
 assert.equal(atual.condutas[0],'CONDUTA EXCLUSIVA DO 5');listener({detail:{numero:5,setor,identidade:id(5),condutas:['CERTO 5']}});assert.equal(atual.condutas[0],'CERTO 5');
 // Organização é manual; cada campo permanece uma célula na cópia.
 const c=ambiente(repo);c.render({identidade:id(5),value:['Uma conduta','Outra conduta'],onSave:()=>{}});assert.equal(c.all(n=>n.type==='textarea').length,1);
 c.find(n=>n.type==='button'&&n.props.children==='Organizar em colunas').props.onClick();c.render();assert.equal(c.all(n=>n.type==='textarea').length,2);
 c.all(n=>n.type==='textarea')[1].props.onChange({target:{value:'SEGUNDA\nCONTINUAÇÃO'}});c.render();assert.equal(c.all(n=>n.type==='textarea')[1].props.value,'SEGUNDA CONTINUAÇÃO');
 // A cópia mantém TSV quando o navegador oferece somente texto.
 let plain,htmlCalled=false;const clipboard=modulo(repo,'lib/copiar-condutas-colunas.ts',{}, {navigator:{clipboard:{writeText:async value=>plain=value}},ClipboardItem:class{}});
 const promise=clipboard.copiarCondutasPorColunas('Uma conduta\nOutra conduta');
 assert.equal(plain,'Uma conduta\tOutra conduta');assert.equal(htmlCalled,false);
 assert.ok(a.storage.has(a.identidade.chaveRascunhoCondutas(propsA.identidade)),'rascunho do paciente original preservado');
 console.log(repo+': troca 4↔5, timer antigo, paciente substituído, leitura imediata, colunas individuais e cópia por células passaram');
}
