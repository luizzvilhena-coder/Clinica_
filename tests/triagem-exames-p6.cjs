const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const ts=require('typescript')
const load=require('./helpers/carregar-ts.cjs')()
const {identidadePortal}=load('lib/portal-imagem')
const {VERSAO_LEITOR_LAB_P6:versaoLeitor}=load('lib/unidade-consulta-laboratorio-p6')
const fonte=readFileSync('lib/exames-automaticos-server-p6.ts','utf8')+'\nexport {planejarFila,chaveConta};'
const js=ts.transpileModule(fonte,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const alvo={setor:'Sala Amarela',numero:3,unidade:'2694778'}
const paciente={nomeCompleto:'Paciente Fictício',prontuario:'TESTE',dataNascimento:'1970-02-01',admissaoHospital:''}
const identidade=identidadePortal(paciente)
const hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'}).format(new Date())
const bloco={date:hoje,id:'coleta-sintetica',values:{hb:'10'},text:'HB 10'}
const fila={estado:'fila',solicitadoEm:123,tentativas:0,unidade:alvo.unidade,versaoLeitor,identidade}
const linha={...alvo,estado:'fila',solicitadoEm:123,tipo:'laboratorio',versaoLeitor}
process.env.ECLINIC_LAB_GUAMA_USUARIO='CONTA SINTETICA'
process.env.ECLINIC_LAB_GUAMA_SENHA='SENHA SINTETICA'

function simular(consulta=fila){
 const sim={triagem:{hospital:null,bloqueios:{},fila:[linha]},rpc:0,leituras:0,completos:0,gravacoes:0,aberturas:0,metricas:[],meta:{},versao:1,
  dados:{...paciente,condutas:['texto local'],examesAutomaticosP6:{laboratorio:consulta}}}
 const db={
  rpc(nome){assert.equal(nome,'p6_triagem_exames');sim.rpc++;return {abortSignal:async()=>({data:structuredClone(sim.triagem)})}},
  from(tabela){
   assert.equal(tabela,'p6_setor_leitos')
   const filtros={}
   let campos,novo
   const q={
    select(v){campos=v;return q},eq(k,v){filtros[k]=v;return q},update(v){novo=v;return q},
    async maybeSingle(){
     assert.equal(filtros.setor,sim.setor||alvo.setor);assert.equal(filtros.numero,3)
     sim.leituras++
     const d=sim.dados
     if(campos.startsWith('dados,')){sim.completos++;return {data:structuredClone({dados:d,versao:sim.versao})}}
     assert.match(campos,/consulta:dados->examesAutomaticosP6->laboratorio/)
     return {data:structuredClone({...paciente,nomeCompleto:d.nomeCompleto,consulta:d.examesAutomaticosP6.laboratorio,
      ...(campos.includes('labHistory')?{labHistory:d.labHistory,gasometriasP6:d.gasometriasP6}:{})})}
    },
    then(ok){
     if(filtros.versao!==sim.versao)return ok({data:[]})
     sim.dados=structuredClone(novo.dados);sim.versao++;sim.gravacoes++
     return ok({data:[{versao:sim.versao}]})
    }
   }
   return q
  }
 }
 const meta={CHAVE_PORTAIS:'privado',bancoPortaisP6:()=>db,abrirSessaoPortalP6:x=>x,guardarSessaoPortalP6:x=>x,
  mudarMetadadosP6:async fn=>{sim.meta=fn(sim.meta);if(sim.aposReserva)sim.aposReserva();return sim.meta}}
 const browser={abrirPortal:async host=>{
  sim.host=host
  sim.aberturas++
  return {page:{context:()=>({storageState:async()=>({})}),frames:()=>[],url:()=>''},fechar:async()=>{}}
 },falhaPortal:()=>({codigo:'erro_sintetico'})}
 const lab={consultarCulturasGuamaP6:async()=>{
  sim.culturas=(sim.culturas||0)+1
  return {limpo:true,culturas:{consultadoEm:Date.now(),parcial:false,itens:[]}}
 },lerDiagnogest:async(page,acesso,p,unidade,etapa,ctx)=>{
  if(ctx.naFicha)await ctx.naFicha({})
  sim.retomados=Array.from(ctx.anteriores);sim.unidade=unidade
  if(sim.durante)await sim.durante()
  return {estado:'liberado',blocos:[bloco]}
 }}
 sim.instancia=()=>{
  const m={exports:{}}
  const req=p=>{
   if(p==='./medmais-server-p6')return {lerMedmaisP6:async(page,acesso,paciente,etapa,ctx)=>{
    sim.medmais=true;sim.retomados=Array.from(ctx.anteriores)
    return {estado:'liberado',blocos:[bloco],pendentes:1}
   }}
   if(p==='./metadados-portais-server-p6')return meta
   if(p==='./mobilemed-server'||p==='./diagnogest-server'){sim.carregouPortal=true;return p==='./mobilemed-server'?browser:lab}
   return p.startsWith('./')?load('lib/'+p.slice(2)):require(p)
  }
  const log=s=>sim.metricas.push(JSON.parse(s))
  new Function('require','module','exports','console',js)(req,m,m.exports,{info:log,warn:log})
  return m.exports
 }
 return sim
}
test('sem pendências ou com a conta reservada usa apenas a triagem',async()=>{
 const s=simular(),f=s.instancia()
 const ate=Date.now()+60000
 s.triagem.fila=[{...linha,tentarEm:ate,estado:'pendente'},{...linha,estado:'identificacao'},
  {...linha,estado:'consultando',solicitadoEm:Date.now()},{...linha,estado:'erro',tentarEm:ate}]
 await f.processarFilaExamesP6()
 s.triagem.fila=[linha]
 s.triagem.bloqueios[f.chaveConta('laboratorio',alvo.unidade)]=ate
 await f.processarFilaExamesP6()
 assert.equal(s.rpc,2);assert.equal(s.leituras,0);assert.equal(s.aberturas,0);assert(!s.carregouPortal)
 assert(s.metricas.every(m=>m.semPendencias&&m.consultas===0&&m.leiturasCompletas===0))
})
test('novos pacientes, vencimentos, leitor antigo, conta restaurada e UTIs privadas',()=>{
 const f=simular().instancia(),agora=Date.now()
 const nova={tipo:'laboratorio',setor:'UTI',numero:1}
 const {jobs}=f.planejarFila({hospital:'Guamá',bloqueios:{},fila:[
  nova,{...nova,setor:'UTI privada:teste',numero:2},
  {...linha,estado:'parcial',tentarEm:agora},{...linha,numero:4,estado:'consultando',solicitadoEm:agora-270001},
  {...linha,numero:5,estado:'atualizado',versaoLeitor:0,tentarEm:agora+60000},
  {...linha,numero:6,estado:'erro',semConta:true,tentarEm:agora+60000},
  {...linha,numero:7,tipo:'imagem',setor:'UTI privada:teste',unidade:'2337339'},
  {...linha,numero:8,prioridade:true} ]},agora)
 assert.deepEqual(jobs.laboratorio.map(j=>j.alvo.numero),[8,1,3,4,5,6])
 assert.equal(jobs.imagem[0].alvo.unidade,'2337339')
})
test('reconcilia um resultado pendente de gravação sem reabrir o portal ou repetir a escrita',async()=>{
 const c={...fila,estado:'atualizado',tentarEm:Date.now()+60000,laboratorio:[bloco]}
 const s=simular(c),f=s.instancia()
 s.triagem.fila=[{...linha,estado:c.estado,tentarEm:c.tentarEm,reconciliar:true}]
 await f.processarFilaExamesP6()
 await f.processarFilaExamesP6()
 assert.equal(s.completos,1);assert.equal(s.gravacoes,1);assert.equal(s.aberturas,0)
 assert.equal(s.dados.labHistory[0].id,bloco.id);assert.equal(s.metricas[0].reconciliacoes,1)
 assert.deepEqual(s.dados.condutas,['texto local'])
})
test('duas instâncias e um clique manual preservam uma única consulta e a retomada',async()=>{
 const s=simular({...fila,retomar:true,unidadeConsultada:'2694778',concluidos:['anterior'],laboratorio:[bloco]})
 const a=s.instancia(),b=s.instancia()
 s.durante=async()=>{s.manual=await b.solicitarExamesP6(alvo,'laboratorio',true)}
 await Promise.all([a.processarFilaExamesP6(),b.processarFilaExamesP6()])
 assert.equal(s.manual.estado,'consultando');assert.equal(s.aberturas,1)
 assert.equal(s.dados.examesAutomaticosP6.laboratorio.estado,'atualizado')
 assert.deepEqual(s.retomados,['anterior']);assert.equal(s.dados.labHistory.length,1)
 assert.equal(s.metricas.reduce((n,m)=>n+m.consultas,0),1)
 assert(!/Fictício|PACIENTE|SENHA|coleta-sintetica|Sala Vermelha|2694778/.test(JSON.stringify(s.metricas)))
 const manual=await b.solicitarExamesP6(alvo,'laboratorio',true)
 assert.equal(manual.estado,'fila');assert(manual.prioridade)
})
test('uma reserva tardia não reabre o trabalho finalizado nem consulta o próximo paciente',async()=>{
 for(const troca of [false,true]){
  const s=simular(),f=s.instancia()
  s.aposReserva=()=>{
   if(troca)s.dados.nomeCompleto='Pessoa Nova'
   else s.dados.examesAutomaticosP6.laboratorio={...fila,estado:'atualizado',solicitadoEm:124}
  }
  await f.processarFilaExamesP6()
  assert.equal(s.gravacoes,0);assert.equal(s.aberturas,0)
 }
})
test('conta ocupada após a triagem adia o lote antes de ler prontuários',async()=>{
 const s=simular(),f=s.instancia()
 const conta=f.chaveConta('laboratorio',alvo.unidade)
 s.meta={privado:{contas:{[conta]:{ate:Date.now()+60000,token:'outra-instancia'}}}}
 s.triagem.fila=[linha,{...linha,numero:4},{...linha,numero:5}]
 await f.processarFilaExamesP6()
 assert.equal(s.leituras,0);assert.equal(s.gravacoes,0);assert.equal(s.aberturas,0)
 assert.equal(s.metricas[0].adiadas,3);assert.equal(s.metricas[0].falhas,0)
 assert.equal(s.meta.privado.contas[conta].token,'outra-instancia')
})
test('Sala Vermelha troca a fila antiga pelo MED+ e respeita uma escolha nova',async()=>{
 process.env.ECLINIC_LAB_MACEDO_USUARIO='CONTA SINTETICA'
 process.env.ECLINIC_LAB_MACEDO_SENHA='SENHA SINTETICA'
 const s=simular({...fila,unidadeConsultada:'2337339',concluidos:['antigo']})
 s.setor='Sala Vermelha'
 const velha={...linha,setor:s.setor,unidadeConsultada:'2337339',reconciliar:true}
 const f=s.instancia()
 s.triagem={hospital:'Guamá',bloqueios:{},fila:[velha,{...velha,tipo:'imagem'}]}
 const tarefas=f.planejarFila(s.triagem,Date.now())
 assert.equal(tarefas.jobs.imagem.length,0);assert.equal(tarefas.conferir.length,0)
 await f.processarFilaExamesP6()
 const c=s.dados.examesAutomaticosP6.laboratorio
 assert.equal(s.host,'medmaispara.uniexames.com.br');assert(s.medmais);assert(!s.unidade)
 assert.equal(c.unidade,'4635612');assert.equal(c.unidadeConsultada,c.unidade)
 assert.equal(c.estado,'atualizado');assert.deepEqual(s.retomados,[]);assert.equal(s.dados.labHistory.length,1)
 const planos=f.planejarFila({...s.triagem,fila:[{setor:s.setor,numero:1,tipo:'laboratorio'},
  {...velha,numero:2,versaoLeitor:c.versaoLeitor},{...velha,numero:3,...c}]},Date.now())
 assert.deepEqual(planos.jobs.laboratorio.map(j=>[j.alvo.numero,j.alvo.unidade]).sort(),[[1,'4635612'],[2,'2694778']])
})
test('culturas usam a mesma sessão do Guamá, evitam repetição e aceitam atualização manual',async()=>{
 const sim=simular(),f=sim.instancia()
 await f.processarExameP6(alvo,'laboratorio')
 const primeira=sim.dados.examesAutomaticosP6.laboratorio
 assert.equal(sim.aberturas,1)
 assert.equal(sim.culturas,1)
 assert.equal(primeira.culturasDgs.parcial,false)
 assert.equal(primeira.laboratorio[0].id,bloco.id)
 primeira.tentarEm=0
 await f.solicitarExamesP6(alvo,'laboratorio')
 await f.processarExameP6(alvo,'laboratorio')
 assert.equal(sim.culturas,1)
 assert.deepEqual(sim.dados.examesAutomaticosP6.laboratorio.culturasDgs,primeira.culturasDgs)
 await f.solicitarExamesP6(alvo,'laboratorio',true)
 await f.processarExameP6(alvo,'laboratorio')
 assert.equal(sim.culturas,2)
 assert.equal(sim.aberturas,3)
})
test('a sessão do Pinotti não pesquisa nem reaproveita culturas do Guamá',async()=>{
 process.env.ECLINIC_LAB_PINOTTI_USUARIO='PINOTTI SINTETICO'
 process.env.ECLINIC_LAB_PINOTTI_SENHA='SENHA SINTETICA'
 const s=simular({...fila,unidadeConsultada:'2337339',culturasDgs:{itens:[],consultadoEm:1}})
 await s.instancia().processarExameP6(alvo,'laboratorio')
 assert.equal(s.unidade,'2337339')
 assert.equal(s.culturas,undefined)
 assert.equal(s.dados.examesAutomaticosP6.laboratorio.culturasDgs,undefined)
})
