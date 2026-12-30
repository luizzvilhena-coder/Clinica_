const {test}=require('node:test')
const assert=require('node:assert/strict')
const load=require('./helpers/carregar-ts.cjs')()
const {createLeito}=load('lib/uti')
const {lerFontePlanilha,planejarSincronizacaoPlanilha}=load('lib/planilha-clinica')
const {executarPlanoPlanilha}=load('lib/planilha-clinica-server')
const {guardarHistoricoUnico}=load('lib/historico-unico')

function preparar(modo){
 const grade=Array.from({length:11},()=>[])
 Object.assign(grade[8],{3:'DN',7:'PEP',117:'T E X T O',129:'DATA'})
 for(const i of [1,2])Object.assign(grade[8+i],{1:'UTI '+i,2:'FICTÍCIO '+i,3:'01/01/1970',14:'19/12/26',29:'ORDEM DA PLANILHA'})
 const pacientes=lerFontePlanilha(grade)
 const leitos=pacientes.map((p,i)=>({setor:'UTI',numero:i+1,versao:1,dados:{...createLeito(),nomeCompleto:p.nome,dataNascimento:p.nascimento}}))
 const plano=planejarSincronizacaoPlanilha(pacientes,leitos)
 const primeiro=leitos[0]
 primeiro.versao=2
 primeiro.dados.condutas=['ANOTAÇÃO LOCAL']
 primeiro.dados.prescManual=['ORDEM LOCAL','']
 if(modo==='ocupante')primeiro.dados.nomeCompleto='OUTRA FICHA'
 const tentativas=[]
 const db={
  async rpc(nome,args){
   if(nome==='p6_guardar_historico')return {data:'arquivo'}
   assert.equal(nome,'p6_salvar_leito')
   const l=leitos[args.p_numero-1]
   tentativas.push([l.numero,args.p_versao])
   if(modo==='geracao')return {data:{error:'painel_atualizado'}}
   if(modo==='rede')return {error:{message:'sem confirmação'}}
   if(args.p_versao!==l.versao||modo==='ocupado'&&l.numero===1)return {data:{error:'conflito'}}
   l.dados=JSON.parse(JSON.stringify(args.p_dados))
   return {data:{versao:++l.versao}}
  },
  from(tabela){
   const q={select(){return q},eq(k,v){q[k]=v;return q},gt(){return q},order(){return q},async limit(){return {data:[]}},
    async single(){assert.equal(tabela,'uti_leitos');return {data:structuredClone(leitos[q.numero-1])}}}
   return q
  }
 }
 return {plano,leitos,tentativas,executar:()=>executarPlanoPlanilha(db,plano,1,'TESTE',pacientes)}
}

test('o conflito refaz o plano com a edição mais nova e mantém a prescrição local',async()=>{
 const t=preparar('edicao')
 assert.equal((await t.executar()).gravados,2)
 assert.deepEqual(t.tentativas,[[1,1],[1,2],[2,1]])
 assert.deepEqual(t.leitos[0].dados.condutas,['ANOTAÇÃO LOCAL'])
 assert.deepEqual(t.leitos[0].dados.prescManual,['ORDEM LOCAL','ORDEM DA PLANILHA',''])
})

test('mudança de paciente ou novo conflito protege o leito e permite seguir no próximo',async()=>{
 for(const modo of ['ocupante','ocupado']){
  const t=preparar(modo),original=structuredClone(t.leitos[0])
  assert.equal((await t.executar()).gravados,1)
  assert.deepEqual(t.leitos[0],original)
  assert.equal(t.plano.detalhes[0].situacao,'alteracao_concorrente')
  assert.equal(t.plano.detalhes[1].situacao,'gravado')
  assert.equal(t.tentativas.length,modo==='ocupante'?2:3)
 }
})

test('não repete uma gravação de outra geração nem uma tentativa sem confirmação da rede',async()=>{
 for(const modo of ['geracao','rede']){
  const t=preparar(modo)
  await assert.rejects(t.executar())
  assert.deepEqual(t.tentativas,[[1,1]])
 }
})

test('o histórico lê fichas completas apenas para identidades coincidentes e confere a identidade de novo',async()=>{
 const alvo={nomeCompleto:'FICTÍCIO',dataNascimento:'1970-01-01'}
 let alterado=false,gravacoes=0
 const db={from(tabela){
  assert.equal(tabela,'uti_historico')
  const q={select(c){q.colunas=c;return q},gt(){return q},
   order(){
    if(!q.ids)return q
    assert.deepEqual(q.ids,['correto'])
    return {data:[{id:'correto',dados:{...alvo,nomeCompleto:alterado?'OUTRO':alvo.nomeCompleto,prescricaoHistorico:[{id:'anterior'}]}}]}
   },
   limit(){
    assert.ok(!q.colunas.split(',').includes('dados'))
    return {data:[{id:'correto',nomeCompleto:'Ficticio',dataNascimento:'01/01/1970'},{id:'outra-data',nomeCompleto:'FICTÍCIO',dataNascimento:'1971-01-01'}]}
   },
   in(k,v){assert.equal(k,'id');q.ids=v;return q},
   update(p){assert.equal(p.dados.prescricaoHistorico[0].id,'anterior');gravacoes++;return q},
   eq(k,v){assert.deepEqual([k,v],['id','correto']);return {error:null}}
  }
  return q
 }}
 const salvar=()=>guardarHistoricoUnico(db,1,alvo,'TESTE','2026-12-19','')
 assert.equal(await salvar(),'correto')
 alterado=true
 await assert.rejects(salvar(),/histórico mudou/)
 assert.equal(gravacoes,1)
})
