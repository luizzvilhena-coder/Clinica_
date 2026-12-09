const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {mesclarAlteracoesLocais}=load('lib/mesclar-alteracoes-leito')
const {mudouPaciente,geracaoInvalidaEdicoesLeitoP6,reconciliarSnapshot}=load('lib/sincronizacao-leito')
const {mesmoConteudo}=load('lib/confirmar-salvamento')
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
const fonte=fs.readFileSync('components/uti/leito-card.tsx','utf8')
const inicio=fonte.indexOf('  const sincronizarLeito = useCallback('),fim=fonte.indexOf('\n  useEffect(()=>{',inicio)
assert.ok(inicio>0&&fim>inicio)
const codigo=ts.transpileModule(fonte.slice(inicio,fim)+';globalThis.sincronizar=sincronizarLeito',{compilerOptions:{target:99}}).outputText
function cenario(ajustar=()=>{}){
 const base={nomeCompleto:'PACIENTE',peso:'70',creatinina:'1',condutas:[]}
 const ctx={
  useCallback:fn=>fn,numero:1,setor:'UTI',hospital:'HOSPITAL',hoje:'2026-12-05',turno:'DIURNO',
  sincronizarCamposTexto(){},rotaSetor:url=>url,
  dirtyRef:{current:true},sendingRef:{current:false},limpandoRef:{current:false},editSeqRef:{current:1},
  generationRef:{current:2},versionRef:{current:4},serverSnapshotRef:{current:base},
  cacheRestauradoRef:{current:false},readyRef:{current:true},recuperarSubstituindoRef:{current:false},
  stateRef:{current:{...base,peso:'75'}},rascunhoIsoladoRef:{current:false},snapshotIsoladoRef:{current:null},
  retryRef:{current:0},ultimoErroGravacao:{current:''},
  normalizarLeito:d=>d||{},mudouPaciente,geracaoInvalidaEdicoesLeitoP6,mesclarAlteracoesLocais,mesmoConteudo,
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
;(async()=>{
 try{await testarLotes();await testarGravacao();console.log('OK: consultas agrupadas, setores isolados, pausa ao digitar, falha recuperável e preservação de edições concorrentes.')}
 finally{global.fetch=originalFetch;global.document=originalDocument;Date.now=originalNow}
})().catch(e=>{console.error(e);process.exitCode=1})
