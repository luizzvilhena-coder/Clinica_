const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ts=require('typescript');
const compile=(src,name)=>ts.transpileModule(src,{fileName:name,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function load(repo,name){const src=fs.readFileSync(repo+'/lib/'+name+'.ts','utf8'),module={exports:{}};vm.runInNewContext(compile(src,name+'.ts'),{module,exports:module.exports,require:p=>load(repo,p.replace('./',''))});return module.exports;}
const clone=x=>JSON.parse(JSON.stringify(x));
const patient=(n='TESTE A')=>({nomeCompleto:n,dataNascimento:'1970-01-01',prontuario:n,diag:'Teste',fc:'80',pa:'120',saps3Justificativas:[],desfecho:{tipo:'Alta',data:'2026-11-18',hora:'12:00'}});
const vazio=()=>({nomeCompleto:'',dataNascimento:'',prontuario:'',diag:'',fc:'',pa:'',saps3Justificativas:[],desfecho:{tipo:'',data:'',hora:''}});
function harness(repo,db,local=db.dados){
 const src=fs.readFileSync(repo+'/components/uti/leito-card.tsx','utf8');
 const trecho=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
 const effect=trecho('  useEffect(() => {\n    let cancelled=false','  const sincronizarLeito');
 let script=trecho('  const receberSnapshot =','  useEffect(() => {\n    let cancelled=false')+effect+trecho('  const sincronizarLeito','\n  useEffect(()=>{\n    if(savedAt===null');
 script+=trecho('  const clear =','  const update =')+trecho('  const update =','  useEffect(()=>{\n    const listener=');
 script+=trecho('  useEffect(()=>{\n    if(!dirtyRef.current)return\n    const tentarNovamente','  // Leitura de volta do banco');
 // includes adicionarJustificativa, excludes unrelated component hooks
 script+=trecho('  const confirmarSalvamento =','\n  useEffect(')+trecho('  const confirmarSaps=','  const arquivar=');
 const state={dados:clone(local||vazio()),status:'',error:'',modified:0,savedAt:1,archived:[],puts:0,deletes:0};
 const ref=x=>({current:x}),storage=new Map(),events={},effects=[];
 const ctx={crypto:require('node:crypto').webcrypto,loadLeito:()=>state.disco,...load(repo,'versoes-evolucao-p6'),...load(repo,'sincronizacao-leito'),...load(repo,'mesclar-alteracoes-leito'),...load(repo,'confirmar-salvamento'),
  premium:false,somenteLeitura:false,modifiedAt:1,syncStatus:'pendente',reciboRef:ref(null),leituraConfirmacaoRef:ref(null),ultimoErroGravacao:ref(''),
  rascunhoIsoladoRef:ref(false),snapshotIsoladoRef:ref(null),sincronizacaoEmPausaP6:()=>false,invalidarLeitosEmLoteP6(){},
  lerLeitoEmLoteP6:async url=>(await ctx.fetch(url)).json(),
  identidadeCondutas:load(repo,'identidade-condutas').identidadeCondutas,
  preservarRegistrosMedicosP6:load(repo,'preservar-registros-medicos-p6').preservarRegistrosMedicosP6,
  marcarAlteracoesResumoP6:(_,v)=>v,atualizarEvolucaoConfirmadaP6:(_,v)=>v,chaveAutorEvolucaoP6:()=>'teste',
  CustomEvent:class {},stateRef:ref(state.dados),serverSnapshotRef:ref(clone(local||vazio())),versionRef:ref(db.versao),generationRef:ref(db.geracao),
  readyRef:ref(true),dirtyRef:ref(false),sendingRef:ref(null),limpandoRef:ref(false),revisaoLimpezaRef:ref(0),cacheRestauradoRef:ref(false),recuperarSubstituindoRef:ref(false),editSeqRef:ref(0),retryRef:ref(0),
  numero:1,setor:'UTI',hospital:'teste',hoje:'2026-11-18',turno:'Diurno',profissional:'Teste',savedAt:1,initialData:clone(local),
  createLeito:vazio,normalizarLeito:d=>({...vazio(),...(d||{})}),reconcileProblems:(base,d)=>d,
  useCallback:f=>f,useEffect:f=>effects.push(f),setState:d=>state.dados=d,
  setSyncStatus:s=>state.status=s,setSyncErro:e=>state.error=e,setHistoricoErro:e=>state.error=e,setLimpezaAviso:e=>state.aviso=e,
  setLimpando:()=>{},desfechoCompletoParaLimpeza:()=>true,
  setSavedAt:x=>state.savedAt=typeof x==='function'?x(state.savedAt):x,setModifiedAt:x=>state.modified=typeof x==='function'?x(state.modified):x,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  saveLeito:(n,d,t)=>storage.set('dados',clone(d)),removeLeito:()=>storage.delete('dados'),
  sincronizarCamposTexto:()=>{},rotaSetor:x=>x,listarHistorico:async()=>{},
  document:{documentElement:{dataset:{}},visibilityState:'visible',addEventListener:(e,f)=>events[e]=f,removeEventListener:()=>{}},
  window:{dispatchEvent(){},clearTimeout,setTimeout:f=>setTimeout(f,0),setInterval:f=>{events.poll=f;return 1},clearInterval:()=>{},addEventListener:(e,f)=>events[e]=f,removeEventListener:()=>{}},
  sapsRequerJustificativa:()=>true,identidadeSaps:d=>d.nomeCompleto,perguntarSaps:async()=>({tipo:'justificar',registro:{id:'JUST-TESTE',texto:'Justificativa de teste'}}),abrirSapsDoLeito:()=>{},
  URLSearchParams,Date,Blob,console,
  fetch:async(url,opts={})=>{
   const method=opts.method||'GET';
   const response=(body,status=200)=>({ok:status===200,status,json:async()=>clone(body)});
   if(method==='GET'){
    const body=clone(db);
    if(state.delayRead){const delay=state.delayRead;state.delayRead=null;await delay;}
    return response(body);
   }
   if(method==='PUT'){
    state.puts++;const b=JSON.parse(opts.body);
    if(b.versao!==db.versao||b.geracao!==db.geracao)return response({error:'conflito'},409);
    db.dados=b.dados;db.versao++;db.saved_at=Date.now();return response({ok:true,versao:db.versao,geracao:db.geracao});
   }
   if(method==='DELETE'){
    state.deletes++;
    if(state.onDelete){const fn=state.onDelete;state.onDelete=null;fn(db);}
    const q=new URLSearchParams(url.split('?')[1]);
    if(Number(q.get('versao'))!==db.versao)return response({error:'conflito'},409);
    state.archived.push(clone(db.dados));db.dados=null;db.versao++;return response({ok:true,versao:db.versao,geracao:db.geracao});
   }
   throw Error('request inesperado');
  },
 };
 vm.createContext(ctx);vm.runInContext(compile(script+'\nglobalThis.api={receberSnapshot,sincronizarLeito,clear,update,confirmarSaps,confirmarSalvamento};','hooks.ts'),ctx);
 return {ctx,state,storage,events,effects,api:ctx.api,db};
}
(async()=>{
for(const repo of [require('node:path').resolve(__dirname,'..')]){
 let db={dados:patient(),versao:9,geracao:1},h=harness(repo,db);
 // A página fechou depois de o leito mudar de paciente, com uma cópia de disco antiga.
 {
  const banco={dados:patient('PACIENTE B'),versao:8,geracao:3}
  const pc=harness(repo,banco)
  pc.storage.set('uti-painel:pending-1','1')
  pc.storage.set('uti-painel:server-base-1',JSON.stringify(banco.dados))
  pc.state.disco={data:patient('PACIENTE A'),savedAt:10}
  const fim=pc.effects[0]()
  assert.equal(pc.state.dados.nomeCompleto,'PACIENTE B')
  await new Promise(r=>setImmediate(r))
  await pc.api.sincronizarLeito()
  assert.equal(pc.state.puts,0)
  assert.equal(JSON.parse(pc.storage.get('uti-painel:resgate-1')).dados.nomeCompleto,'PACIENTE A')
  fim()
 }
 // Quota indisponível após o PUT não invalida a gravação nem provoca uma repetição.
 {
  const banco={dados:patient(),versao:1,geracao:3}
  const pc=harness(repo,banco)
  pc.api.update(d=>({...d,fc:'78'}))
  pc.ctx.localStorage.setItem=()=>{throw Error('quota')}
  assert.equal(await pc.api.sincronizarLeito(),true)
  assert.equal(pc.state.status,'salvo')
  assert.equal(pc.storage.has('uti-painel:pending-1'),false)
  assert.equal(banco.dados.fc,'78')
  await pc.api.sincronizarLeito()
  assert.equal(pc.state.puts,1)
 }
 // Falha de rede com o resumo aberto. A reconexão precisa gravar uma única vez.
 {
  const banco={dados:patient(),versao:1,geracao:1}
  const pc=harness(repo,banco),fetch=pc.ctx.fetch
  pc.ctx.document.documentElement.dataset.p6ResumoPausado='true'
  pc.api.update(d=>({...d,fc:'83'}))
  pc.ctx.fetch=async()=>{throw Error('offline')}
  assert.equal(await pc.api.sincronizarLeito(),false)
  assert.equal(pc.ctx.dirtyRef.current,true)
  const fim=pc.effects[1]()
  pc.ctx.fetch=fetch;pc.events.online()
  await new Promise(r=>setImmediate(r))
  assert.equal(banco.dados.fc,'83');assert.equal(pc.state.puts,1)
  assert.equal(pc.ctx.dirtyRef.current,false);fim()
 }
 // Nenhuma gravação em modo de leitura, mesmo que o dispositivo tenha pendências.
 {
  const pc=harness(repo,{dados:patient(),versao:1,geracao:1})
  pc.ctx.dirtyRef.current=true;pc.ctx.somenteLeitura=true
  assert.equal(await pc.api.sincronizarLeito(),false);assert.equal(pc.state.puts,0)
 }
 // Troca de versão entre o GET e o PUT. A repetição não mistura o texto do PC
 // com a evolução do tablet e conserva o campo independente da edição local.
 {
  const doc=texto=>({id:'1',data:'2026-12-16',profissional:'Teste',salvoEm:'2026-12-16T12:00:00Z',texto})
  const banco={dados:{...patient(),evolucoesRecentesP6:{teste:doc('primeira')}},versao:3,geracao:1}
  const pc=harness(repo,banco),tablet=harness(repo,banco),fetch=pc.ctx.fetch
  pc.api.update(s=>({...s,pa:'125',evolucoesRecentesP6:{teste:doc('PC')}}))
  tablet.api.update(s=>({...s,evolucoesRecentesP6:{teste:doc('tablet')}}))
  pc.ctx.fetch=async(url,opts)=>{
   if(opts?.method==='PUT'){pc.ctx.fetch=fetch;assert.equal(await tablet.api.sincronizarLeito(),true)}
   return fetch(url,opts)
  }
  assert.equal(await pc.api.sincronizarLeito(),false)
  assert.equal(pc.ctx.dirtyRef.current,true)
  assert.equal(await pc.api.sincronizarLeito(),true)
  assert.equal(banco.dados.evolucoesRecentesP6.teste.texto,'tablet')
  assert.equal(banco.dados.pa,'125')
  assert.deepEqual(banco.dados.versoesEvolucaoP6.teste.map(v=>v.texto),['primeira'])
 }
 {
  const banco={dados:patient(),versao:5,geracao:1},celular=harness(repo,banco)
  celular.ctx.document.documentElement.dataset.p6ResumoPausado='true'
  const fim=celular.effects[0]()
  await new Promise(r=>setImmediate(r))
  banco.dados.condutas=['ALTERAÇÃO NO PC'];banco.versao++;celular.events.focus()
  await new Promise(r=>setImmediate(r))
  assert.deepEqual(celular.state.dados.condutas,['ALTERAÇÃO NO PC'])
  assert.equal(celular.state.puts,0);fim()
 }
 // PC e celular têm estados separados e o mesmo banco. O resumo mantém os
 // prontuários atrás dele pausados, mas o laboratório é aberto pelo próprio card.
 {
  const {salvarLabGasoP6,labGasoSalvoP6}=require('./helpers/carregar-ts.cjs')()('lib/laboratorio-gasometria-p6')
  const banco={dados:patient(),versao:3,geracao:1}
  const pc=harness(repo,banco),celular=harness(repo,banco)
  celular.ctx.document.documentElement.dataset.p6ResumoPausado='true'
  const desmontar=celular.effects[0]()
  await new Promise(r=>setImmediate(r))
  const b={id:'coleta-pc',date:'2026-05-18',horaColeta:'08:15',values:{hb:'12,3',creat:'1,2'},text:'HB 12,3 / CR 1,2'}
  pc.api.update(d=>salvarLabGasoP6(d,[b]))
  assert.equal(await pc.api.confirmarSalvamento(d=>labGasoSalvoP6(d,b)),true)
  celular.events.visibilitychange()
  await new Promise(r=>setImmediate(r))
  assert.ok(labGasoSalvoP6(celular.ctx.stateRef.current,b),'o celular recebeu a coleta')
  assert.ok(labGasoSalvoP6(celular.state.dados,b),'a engrenagem do laboratório deve exibir a mesma coleta')
  assert.equal(celular.state.puts,0)
  desmontar()
 }
 // Uma consulta anterior à suspensão não pode bloquear ou desfazer a atualização.
 {
  const banco={dados:patient(),versao:4,geracao:1}
  const celular=harness(repo,banco)
  let liberar
  celular.state.delayRead=new Promise(r=>liberar=r)
  const desmontar=celular.effects[0]()
  banco.dados.labHistory=[{id:'nova',date:'2026-05-19',text:'HB 12',values:{hb:'12'}}]
  banco.versao++
  celular.events.pageshow()
  await new Promise(r=>setImmediate(r))
  assert.equal(celular.state.dados.labHistory[0].id,'nova')
  liberar()
  await new Promise(r=>setImmediate(r))
  assert.equal(celular.state.dados.labHistory[0].id,'nova')
  assert.equal(celular.state.puts,0)
  desmontar()
 }
 // Telefone atualiza e o PC recebe todos os campos.
 db.dados.fc='110';db.versao++;
 h.api.receberSnapshot(db);assert.equal(h.state.dados.fc,'110');
 // A limpeza remota prevalece mesmo com edição local pendente, sem ressuscitar cache.
 h.api.update(d=>({...d,pa:'100'}));db.dados=null;db.versao++;
 h.api.receberSnapshot(db);assert.equal(h.state.dados.nomeCompleto,'');assert.equal(h.ctx.dirtyRef.current,false);assert.equal(h.storage.has('uti-painel:resgate-1'),true);
 // Cache antigo com conflito recebe o conteúdo remoto e conserva campos independentes.
 const base=patient(),local={...base,fc:'90',pa:'100'},remote={...base,fc:'115'};
 const result=load(repo,'sincronizacao-leito').reconciliarSnapshot(base,local,remote,true,false,true);
 assert.equal(result.dados.fc,'115');assert.equal(result.dados.pa,'100');
 // SAPS -> gravar justificativa -> arquivar versão atual -> liberar.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);
 db.dados.fc='125';db.versao=7;
 assert.equal(await h.api.confirmarSaps('limpar'),true);
 await h.api.clear();assert.equal(h.state.error,'');assert.equal(db.dados,null);assert.equal(h.state.archived[0].fc,'125');assert.equal(h.state.archived[0].saps3Justificativas[0].id,'JUST-TESTE');assert.equal(h.state.dados.nomeCompleto,'');
 // Nova admissão no leito limpo usa versão da limpeza, sem colisão com versão zero.
 h.api.update(()=>patient('TESTE B'));assert.equal(await h.api.sincronizarLeito(),true);assert.equal(db.dados.nomeCompleto,'TESTE B');
 // Exclusão com versão antiga atualiza automaticamente, sem sobrescrever o telefone.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);db.dados.pa='90';db.versao=12;
 await h.api.clear();assert.equal(h.state.archived[0].pa,'90');assert.equal(h.state.puts,0);
 // Outra edição entre GET e DELETE provoca nova leitura e preserva a última versão.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);h.state.onDelete=d=>{d.versao++;d.dados.fc='140'};
 await h.api.clear();assert.equal(h.state.deletes,2);assert.equal(h.state.archived[0].fc,'140');
 // Se o paciente mudou na corrida, nenhuma exclusão do novo paciente é feita.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);h.state.onDelete=d=>{d.versao++;d.dados=patient('TESTE B')};
 await h.api.clear();assert.equal(db.dados.nomeCompleto,'TESTE B');assert.equal(h.state.archived.length,0);assert.equal(h.state.dados.nomeCompleto,'TESTE B');
 // A sincronização de cache velho nunca escreve por cima de outro paciente/geração.
 db={dados:patient('TESTE B'),versao:12,geracao:2};h=harness(repo,db,patient());h.ctx.generationRef.current=1;h.ctx.dirtyRef.current=true;
 assert.equal(await h.api.sincronizarLeito(),false);assert.equal(h.state.puts,0);assert.equal(h.state.dados.nomeCompleto,'TESTE B');assert.equal(h.ctx.dirtyRef.current,false);
 // Leito recriado por uma versão antiga do aplicativo pode ter versão menor.
 db={dados:patient('TESTE B'),versao:1,geracao:1};h=harness(repo,db,patient());h.ctx.versionRef.current=20;
 h.effects[0]();await new Promise(r=>setImmediate(r));assert.equal(h.state.dados.nomeCompleto,'TESTE B');
 // Retornar ao PC com edição antiga recebe a alteração posterior do celular.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);h.effects[0]();await new Promise(r=>setImmediate(r));
 h.api.update(d=>({...d,fc:'85',pa:'99'}));db.dados.fc='130';db.versao++;h.events.focus();await new Promise(r=>setImmediate(r));assert.equal(h.state.dados.fc,'130');
 assert.equal(h.state.dados.pa,'99');assert.equal(h.ctx.dirtyRef.current,true);
 assert.equal(JSON.parse(h.storage.get('uti-painel:resgate-1')).dados.fc,'85');
 // Uma edição iniciada após o retorno à aba não é uma edição antiga.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);h.effects[0]();await new Promise(r=>setImmediate(r));
 let concluir;h.state.delayRead=new Promise(r=>concluir=r);db.dados.fc='100';db.versao++;h.events.focus();
 h.api.update(d=>({...d,fc:'90'}));concluir();await new Promise(r=>setImmediate(r));assert.equal(h.state.dados.fc,'90');
 // Cache órfão sem base não pode ressuscitar um paciente já liberado.
 const orfao=load(repo,'sincronizacao-leito').reconciliarSnapshot(null,patient(),vazio(),true,false,true);assert.equal(orfao.pendente,false);assert.equal(orfao.dados.nomeCompleto,'');
 // Resposta iniciada antes da limpeza chega depois e deve ser ignorada.
 db={dados:patient(),versao:2,geracao:1};h=harness(repo,db);
 let release;h.state.delayRead=new Promise(r=>release=r);h.effects[0]();
 await h.api.clear();release();await new Promise(r=>setImmediate(r));
 assert.equal(h.state.dados.nomeCompleto,'');assert.equal(db.dados,null);
 console.log(repo+': Cenários de sincronização entre dispositivos passaram');
}
})().catch(e=>{console.error(e);process.exitCode=1});
