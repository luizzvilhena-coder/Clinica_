const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito')
const {mudouPaciente,geracaoInvalidaEdicoesLeitoP6,reconciliarSnapshot}=load('lib/sincronizacao-leito')
const {mesmoConteudo,respostaLeitoComPrazoP6}=load('lib/confirmar-salvamento')
const originalFetch=global.fetch,originalDocument=global.document,originalNow=Date.now
let agora=10000,input,consultas=[],responder
global.document={visibilityState:'visible',addEventListener(tipo,fn){if(tipo==='input')input=fn}}
Date.now=()=>agora
const api=load('lib/leitura-leitos-em-lote-p6')
const resposta=(leitos=[{numero:1,dados:{nomeCompleto:'PACIENTE'},versao:4},{numero:2,dados:{},versao:9}],geracao=2)=>({ok:true,json:async()=>({leitos,geracao})})
global.fetch=async url=>{consultas.push(url);return resposta()}
async function testarLotes(){
 const linhas=await Promise.all(Array.from({length:10},(_,i)=>api.lerLeitoEmLoteP6('/api/leito?numero='+(i+1)+'&setor=UTI',i+1)))
 assert.equal(consultas.length,1)
 assert.equal(linhas[0].dados.nomeCompleto,'PACIENTE')
 assert.equal(linhas[1].dados,null);assert.equal(linhas[1].versao,9)
 assert.equal(linhas[9].versao,0);assert.equal(linhas[9].geracao,2)
 assert.ok(consultas[0].includes('todos=1'));assert.ok(!consultas[0].includes('numero='))
 await api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=ENFERMARIA',1)
 assert.equal(consultas.length,2)
 api.invalidarLeitosEmLoteP6()
 await api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=UTI',1)
 assert.equal(consultas.length,3)
 agora+=2001
 await api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=UTI',1)
 assert.equal(consultas.length,4)
 api.invalidarLeitosEmLoteP6()
 global.fetch=url=>{consultas.push(url);return new Promise(resolve=>{responder=resolve})}
 const lento=api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=UTI',1)
 agora+=10000
 const junto=api.lerLeitoEmLoteP6('/api/leito?numero=2&setor=UTI',2)
 assert.equal(consultas.length,5,'Consulta lenta deve continuar compartilhada')
 responder(resposta());await Promise.all([lento,junto])
 api.invalidarLeitosEmLoteP6()
 let tentativas=0
 global.fetch=async()=>{if(++tentativas===1)throw Error('offline');return resposta()}
 await assert.rejects(api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=UTI',1),/offline/)
 await api.lerLeitoEmLoteP6('/api/leito?numero=1&setor=UTI',1)
 assert.equal(tentativas,2)
 assert.equal(api.sincronizacaoEmPausaP6(),false)
 input();assert.equal(api.sincronizacaoEmPausaP6(),true)
 agora+=1500;assert.equal(api.sincronizacaoEmPausaP6(),false)
 document.visibilityState='hidden';assert.equal(api.sincronizacaoEmPausaP6(),true)
 document.visibilityState='visible'
}
async function testarFalhaDeSessao(){
 api.invalidarLeitosEmLoteP6()
 const rota='/api/leito?setor=UTI&numero=1',avisos=[],outro=[]
 const parar=api.observarLeituraLeitosP6('/api/leito?todos=1&setor=UTI',m=>avisos.push(m))
 const pararOutro=api.observarLeituraLeitosP6('/api/leito?setor=OUTRO',m=>outro.push(m))
 let chamadas=0
 global.fetch=async()=>{chamadas++;return {ok:false,status:401}}
 for(let n=1;n<=10;n++){
  await assert.rejects(api.lerLeitoEmLoteP6('/api/leito?setor=UTI&numero='+n,n),/Sessão/)
  agora+=80
 }
 assert.equal(chamadas,1)
 assert.equal(avisos.length,1)
 assert.match(avisos[0],/mesma conta/)
 agora+=15000
 await assert.rejects(api.lerLeitoEmLoteP6(rota,1),/Sessão/)
 assert.equal(chamadas,2)
 global.fetch=async()=>resposta()
 assert.equal((await api.lerLeitoEmLoteP6(rota,1,true)).versao,4)
 assert.equal(avisos.at(-1),'','retomar relê sem esperar a pausa de sessão')
 api.invalidarLeitosEmLoteP6()
 global.fetch=async()=>({ok:false,status:503})
 await assert.rejects(api.lerLeitoEmLoteP6(rota,1),/503/)
 assert.match(avisos.at(-1),/Falha na leitura/)
 assert.deepEqual(outro,[])
 parar();pararOutro()
}
async function testarRetomada(){
 const rota='/api/leito?numero=1&setor=UTI'
 const ler=(retomar=false)=>api.lerLeitoEmLoteP6(rota,1,retomar)
 const comColeta=versao=>resposta([{numero:1,versao,dados:{labHistory:[{id:'lab-'+versao}]}}])
 api.invalidarLeitosEmLoteP6()
 global.fetch=async()=>comColeta(3)
 assert.equal((await ler()).versao,3)
 global.fetch=async()=>comColeta(4)
 assert.equal((await ler(true)).versao,4,'ao voltar, consultar mesmo se o cache tiver menos de 2s')
 api.invalidarLeitosEmLoteP6()
 let anterior,liberar,leituras=0
 global.fetch=(_,opcoes)=>{
  leituras++
  if(leituras===1){
   anterior=opcoes.signal
   return new Promise(resolve=>{liberar=resolve})
  }
  return Promise.resolve(comColeta(5))
 }
 const obsoleta=assert.rejects(ler(),e=>e.name==='AbortError')
 const retomadas=await Promise.all(Array.from({length:10},(_,i)=>api.lerLeitoEmLoteP6('/api/leito?numero='+(i+1)+'&setor=UTI',i+1,true)))
 assert.equal(leituras,2,'uma única leitura nova por setor para os dez leitos')
 assert.ok(anterior.aborted)
 assert.equal(retomadas[0].dados.labHistory[0].id,'lab-5')
 liberar(comColeta(3))
 await obsoleta
 assert.equal((await ler()).versao,5,'resposta antiga não substitui a coleta recente')
 const timer=global.setTimeout,limpar=global.clearTimeout
 try{
  for(const etapa of ['rede','corpo']){
   api.invalidarLeitosEmLoteP6()
   let expirar,sinal
   global.setTimeout=(fn,ms)=>{assert.equal(ms,12000);expirar=fn;return 1}
   global.clearTimeout=()=>{}
   global.fetch=(_,opcoes)=>{
    sinal=opcoes.signal
    const travado=new Promise(()=>{})
    return etapa==='rede'?travado:Promise.resolve({ok:true,json:()=>travado})
   }
   const leitura=ler()
   await Promise.resolve()
   expirar()
   await assert.rejects(leitura,/Tempo esgotado/)
   assert.ok(sinal.aborted)
   global.fetch=async()=>comColeta(6)
   assert.equal((await ler()).dados.labHistory[0].id,'lab-6','uma consulta travada não bloqueia as próximas')
  }
 }finally{global.setTimeout=timer;global.clearTimeout=limpar}
}
const fonte=fs.readFileSync('components/uti/leito-card.tsx','utf8')
const inicio=fonte.indexOf('  const sincronizarLeito = useCallback('),fim=fonte.indexOf('\n  useEffect(()=>{',inicio)
assert.ok(inicio>0&&fim>inicio)
const inicioConfirmar=fonte.indexOf('  const confirmarSalvamento = useCallback(')
const fimConfirmar=fonte.indexOf('\n  useEffect(',inicioConfirmar)
assert.ok(inicioConfirmar>0&&fimConfirmar>inicioConfirmar)
const codigo=ts.transpileModule(fonte.slice(inicio,fim)+fonte.slice(inicioConfirmar,fimConfirmar)+';globalThis.sincronizar=sincronizarLeito;globalThis.confirmar=confirmarSalvamento',{compilerOptions:{target:99}}).outputText
function cenario(ajustar=()=>{}){
 const base={nomeCompleto:'PACIENTE',peso:'70',creatinina:'1',condutas:[]}
 const ctx={
  useCallback:fn=>fn,numero:1,setor:'UTI',hospital:'HOSPITAL',hoje:'2026-12-05',turno:'DIURNO',
  sincronizarCamposTexto(){},rotaSetor:url=>url,profissional:'TESTE',premium:false,somenteLeitura:false,
  atualizarEvolucaoConfirmadaP6:(_,st)=>st,chaveAutorEvolucaoP6:()=>'',identidadeCondutas:load('lib/identidade-condutas').identidadeCondutas,
  reciboRef:{current:null},leituraConfirmacaoRef:{current:null},
  window:{dispatchEvent(){},setTimeout(fn,ms){agora+=ms;fn()}},CustomEvent:class {},Date,
  dirtyRef:{current:true},sendingRef:{current:null},limpandoRef:{current:false},editSeqRef:{current:1},
  generationRef:{current:2},versionRef:{current:4},serverSnapshotRef:{current:base},
  cacheRestauradoRef:{current:false},readyRef:{current:true},recuperarSubstituindoRef:{current:false},
  stateRef:{current:{...base,peso:'75'}},rascunhoIsoladoRef:{current:false},snapshotIsoladoRef:{current:null},
  retryRef:{current:0},ultimoErroGravacao:{current:''},
  comVersoesAnterioresP6:load('lib/versoes-evolucao-p6').comVersoesAnterioresP6,
  cacheIncompativelP6:load('lib/sincronizacao-leito').cacheIncompativelP6,
  normalizarLeito:d=>d||{},mudouPaciente,geracaoInvalidaEdicoesLeitoP6,mesclarAlteracoesLocais,mesmoConteudo,respostaLeitoComPrazoP6,
  document:{visibilityState:'visible',documentElement:{dataset:{}}},
  localStorage:{setItem(){},removeItem(){}},invalidarLeitosEmLoteP6(){},
  setState(d){ctx.renderizado=d},setSavedAt(d){ctx.salvoEm=d},setSyncErro(d){ctx.erro=d},setSyncStatus(d){ctx.status=d},
  setModifiedAt(){ctx.reagendado=true},receberSnapshot(d){ctx.recebido=d},
  puts:[],fetch:async(url,options)=>{
   if(options?.method!=='PUT')return {ok:true,json:async()=>({dados:{...base,creatinina:'2'},versao:5,geracao:2})}
   ctx.puts.push(JSON.parse(options.body))
   return {ok:true,json:async()=>({ok:true,versao:6})}
  }
 }
 ajustar(ctx);vm.createContext(ctx);vm.runInContext(codigo,ctx);return ctx
}
async function testarGravacao(){
 let ctx=cenario()
 assert.equal(await ctx.sincronizar(),true)
 assert.equal(ctx.puts.length,1)
 assert.equal(ctx.puts[0].dados.peso,'75')
 assert.equal(ctx.puts[0].dados.creatinina,'2')
 assert.equal(ctx.puts[0].versao,5);assert.equal(ctx.puts[0].geracao,2)
 assert.equal(ctx.dirtyRef.current,false)
 ctx=cenario(c=>{c.fetch=async()=>({ok:true,json:async()=>{c.editSeqRef.current++;return {dados:c.serverSnapshotRef.current,versao:4,geracao:2}}})})
 assert.equal(await ctx.sincronizar(),false);assert.equal(ctx.puts.length,0);assert.equal(ctx.dirtyRef.current,true)
 ctx=cenario(c=>{const fetch=c.fetch;c.fetch=async(url,opt)=>{if(opt?.method==='PUT'){c.editSeqRef.current++;c.stateRef.current={...c.stateRef.current,peso:'80'}}return fetch(url,opt)}})
 await ctx.sincronizar()
 assert.equal(ctx.dirtyRef.current,true);assert.equal(ctx.stateRef.current.peso,'80');assert.equal(ctx.reagendado,true)
 ctx=cenario(c=>{const fetch=c.fetch;c.fetch=(url,opt)=>opt?.method==='PUT'?Promise.resolve({ok:false,status:409,json:async()=>({error:'conflito'})}):fetch(url,opt)})
 assert.equal(await ctx.sincronizar(),false);assert.equal(ctx.dirtyRef.current,true);assert.equal(ctx.versionRef.current,5)
 for(const remoto of [{dados:{nomeCompleto:'OUTRO PACIENTE'},versao:5,geracao:2},{dados:{nomeCompleto:'PACIENTE'},versao:5,geracao:3}]){
  ctx=cenario(c=>{c.fetch=async()=>({ok:true,json:async()=>remoto})})
  assert.equal(await ctx.sincronizar(),false);assert.equal(ctx.puts.length,0);assert.equal(ctx.recebido,remoto)
 }
 const registros={prescricaoHistorico:[{id:'receita'}],evolucoesEstruturadasP6:[{id:'evolucao'}]}
 ctx=cenario(c=>{
  c.setor='Sala Vermelha'
  c.stateRef.current={...c.stateRef.current,...registros}
  const fetch=c.fetch
  c.fetch=(url,opt)=>opt?.method==='PUT'?fetch(url,opt):Promise.resolve({ok:true,json:async()=>({dados:c.serverSnapshotRef.current,versao:4,geracao:3})})
 })
 const base=ctx.serverSnapshotRef.current
 const invalidou=geracaoInvalidaEdicoesLeitoP6('Sala Vermelha',2,4,base,3,4,base)
 const recebido=reconciliarSnapshot(base,ctx.stateRef.current,base,true,invalidou)
 assert.equal(recebido.pendente,true)
 assert.deepEqual(recebido.dados.prescricaoHistorico,registros.prescricaoHistorico)
 assert.equal(await ctx.sincronizar(),true)
 assert.equal(ctx.puts[0].geracao,3)
 for(const [campo,valor] of Object.entries(registros))assert.deepEqual(ctx.puts[0].dados[campo],valor)
 assert.equal(geracaoInvalidaEdicoesLeitoP6('Sala Vermelha',2,4,base,3,5,base),true)
 assert.equal(geracaoInvalidaEdicoesLeitoP6('Sala Vermelha',2,4,base,3,4,{nomeCompleto:'OUTRO PACIENTE'}),true)
 ctx=cenario(c=>{c.document.documentElement.dataset.p6ResumoPausado='true'})
 await ctx.sincronizar()
 assert.equal(ctx.renderizado,undefined,'Resumo aberto não deve reconstruir o prontuário encoberto')
 assert.equal(ctx.rascunhoIsoladoRef.current,true)
}
async function testarConfirmacoes(){
 const resposta=dados=>({ok:true,json:async()=>dados})
 let pausa,liberar
 const aguardar=new Promise(r=>{liberar=r})
 const iniciou=new Promise(r=>{pausa=r})
 let consultas=0,versao=4,emCurso=0
 const ctx=cenario(c=>{
  let banco=c.serverSnapshotRef.current
  c.fetch=async(url,opt)=>{
   if(opt?.method!=='PUT'){consultas++;return resposta({dados:banco,versao,geracao:2})}
   assert.equal(++emCurso,1,'só um PUT por leito')
   const corpo=JSON.parse(opt.body)
   c.puts.push(corpo)
   if(c.puts.length===1){pausa();await aguardar}
   assert.equal(corpo.versao,versao)
   banco=corpo.dados
   emCurso--
   return resposta({ok:true,versao:++versao,conteudoConfirmado:true,historicoSincronizado:true})
  }
 })
 let finalizou=false
 const primeira=ctx.confirmar(d=>d.peso==='75').then(ok=>{finalizou=true;return ok})
 await Promise.race([iniciou,primeira.then(()=>{throw Error('PUT não iniciado')})])
 const mesma=ctx.confirmar(d=>d.peso==='75')
 ctx.stateRef.current={...ctx.stateRef.current,creatinina:'3'}
 ctx.editSeqRef.current++
 const segunda=ctx.confirmar(d=>d.creatinina==='3')
 await Promise.resolve()
 assert.equal(consultas,1,'sem novas consultas enquanto a primeira gravação está pendente')
 assert.equal(finalizou,false)
 liberar()
 assert.deepEqual(await Promise.all([primeira,mesma,segunda]),[true,true,true])
 assert.equal(consultas,2,'cada PUT verificado dispensa outra leitura de confirmação')
 assert.equal(ctx.puts.length,2)
 assert.equal(ctx.puts[1].dados.peso,'75')
 assert.equal(ctx.puts[1].dados.creatinina,'3')
 assert.equal(ctx.dirtyRef.current,false)
 assert.equal(ctx.status,'salvo')
 const semRecibo=cenario(c=>{
  let leituras=0
  c.fetch=async(url,opt)=>{
   if(opt?.method==='PUT')return resposta({ok:true,versao:5})
   c.leituras=++leituras
   return resposta({dados:leituras===1?c.serverSnapshotRef.current:c.stateRef.current,versao:leituras===1?4:5,geracao:2})
  }
 })
 assert.equal(await semRecibo.confirmar(d=>d.peso==='75'),true)
 assert.equal(semRecibo.leituras,2,'sem comprovação da API, lê novamente o conteúdo do banco')
 let leiturasNegadas=0
 const negado=cenario(c=>{c.fetch=async()=>{leiturasNegadas++;return {ok:false,status:401,json:async()=>({})}}})
 assert.equal(await negado.confirmar(()=>true),false)
 assert.equal(leiturasNegadas,2,'interrompe a fila após confirmar que a sessão foi recusada')
 assert.equal(negado.dirtyRef.current,true)
 for(const etapa of ['rede','corpo']){
  let sinal
  await assert.rejects(respostaLeitoComPrazoP6(signal=>{
   sinal=signal
   const espera=new Promise(()=>{})
   return etapa==='rede'?espera:Promise.resolve({ok:true,json:()=>espera})
  },10),/Sem confirmação/)
  assert.equal(sinal.aborted,true)
 }
 const offline=cenario(c=>{c.fetch=async()=>{throw Error('offline')}})
 assert.equal(await offline.confirmar(()=>true),false)
 assert.equal(offline.dirtyRef.current,true)
 assert.equal(offline.status,'erro')
 const troca=cenario(c=>{
  const fetch=c.fetch
  c.fetch=async(url,opt)=>{
   if(opt?.method!=='PUT')return fetch(url,opt)
   c.stateRef.current={nomeCompleto:'OUTRO'}
   c.editSeqRef.current++
   return resposta({ok:true,versao:6,conteudoConfirmado:true})
  }
 })
 assert.equal(await troca.confirmar(()=>true),false,'não notificar sucesso no outro paciente')
 assert.equal(troca.stateRef.current.nomeCompleto,'OUTRO')
 const divergente=cenario(c=>{
  c.fetch=async(url,opt)=>opt?.method==='PUT'?resposta({ok:true,versao:5,conteudoConfirmado:false}):resposta({versao:c.versionRef.current,geracao:2,dados:{nomeCompleto:'PACIENTE',peso:'70'}})
 })
 assert.equal(await divergente.confirmar(d=>d.peso==='75'),false,'um PUT sem o valor esperado não basta')
}
;(async()=>{
 try{await testarLotes();await testarFalhaDeSessao();await testarRetomada();await testarGravacao();await testarConfirmacoes();console.log('OK: consultas agrupadas, setores isolados, pausa ao digitar, falha recuperável e preservação de edições concorrentes.')}
 finally{global.fetch=originalFetch;global.document=originalDocument;Date.now=originalNow}
})().catch(e=>{console.error(e);process.exitCode=1})
