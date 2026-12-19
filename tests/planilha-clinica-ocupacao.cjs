const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {createLeito}=load('lib/uti');
const {planejarSincronizacaoPlanilha,complementarPacientePlanilha}=load('lib/planilha-clinica');
const {executarPlanoPlanilha}=load('lib/planilha-clinica-server');
const paciente=(nome,leito)=>{const celulas=Array(265).fill('');Object.assign(celulas,{1:'UTI '+leito,2:nome,3:'01/01/1970',7:nome,14:'19/12/26',21:'CEFTRIAXONA 2G EV 24/24H',31:'CETAMINA 50MG EV',40:'NORADRENALINA EV',91:'CVC 19/12/2026',96:'CEFTRIAXONA',97:'19/12/26',109:'HDA '+nome});return {linha:leito+11,leito:'UTI '+leito,nome,nascimento:'1970-01-01',prontuario:nome,admissao:'',celulas,registros:[],hash:nome}};
const ficha=nome=>({...createLeito(),nomeCompleto:nome,dataNascimento:'1970-01-01',prontuario:nome,hdaP6:'DADO EXCLUSIVO '+nome});
const leito=(numero,nome)=>({setor:'UTI',numero,dados:ficha(nome),versao:7});
const p=paciente('PACIENTE NOVO',3),anterior=leito(3,'PACIENTE ANTERIOR');
const plano=planejarSincronizacaoPlanilha([p],[anterior]);
assert.equal(plano.operacoes.length,1);const op=plano.operacoes[0];
assert(op.substituicao);assert.equal(op.dados.nomeCompleto,p.nome);assert.equal(op.dados.hdaP6,'HDA '+p.nome);
assert(!JSON.stringify(op.dados).includes('PACIENTE ANTERIOR'),'A ficha nova não herda dados do ocupante anterior');
assert.equal(op.destino.dados.hdaP6,anterior.dados.hdaP6,'A operação conserva a ficha integral a arquivar');
assert.equal(op.dados.sexo,'','Sexo ausente não vira masculino por padrão');
assert(op.dados.atbSim);assert(op.dados.cvcSim);assert(op.dados.prescManual.includes('CEFTRIAXONA 2G EV 24/24H'));assert(op.dados.prescManual.includes('CETAMINA 50MG EV'));assert(op.dados.prescManual.includes('NORADRENALINA EV'));
const repetido=planejarSincronizacaoPlanilha([p],[{...anterior,dados:op.dados}]);assert.equal(repetido.operacoes.length,0);
const tres=[paciente('A',1),paciente('B',2),paciente('C',3)];
const troca=planejarSincronizacaoPlanilha(tres,[leito(1,'C'),leito(2,'A'),leito(3,'B')]);
assert.equal(troca.operacoes.filter(o=>o.tipo==='troca').length,2);
for(const o of troca.operacoes.filter(o=>o.tipo==='gravar')){assert(!o.substituicao);assert.equal(o.dados.hdaP6,'DADO EXCLUSIVO '+o.dados.nomeCompleto)}
assert.throws(()=>planejarSincronizacaoPlanilha([p,paciente('OUTRO',3)],[anterior]));
assert.throws(()=>planejarSincronizacaoPlanilha([p,{...p,leito:'UTI 4'}],[anterior]));
function banco({falhaArquivo=false,falhaSalvar=false,arquivoDivergente=false}={}){
 const historicos=new Map(),salvos=[];let dados=anterior.dados,versao=anterior.versao;
 return {historicos,salvos,async rpc(nome,args){
  if(nome==='p6_guardar_historico'){if(falhaArquivo)return {error:{message:'indisponível'}};const id='historico-'+historicos.size;historicos.set(id,structuredClone(args.p_dados));return {data:id}}
  if(nome==='p6_salvar_leito'){if(falhaSalvar||args.p_versao!==versao)return {data:{error:'conflito'}};dados=structuredClone(args.p_dados);versao++;salvos.push(dados);return {data:{versao}}}
  throw Error(nome)
 },from(tabela){const q={select(){return q},eq(k,v){q[k]=v;return q},gt(){return q},order(){return q},async limit(){return {data:[]}},async single(){return {data:tabela==='uti_historico'?{dados:arquivoDivergente?{}:historicos.get(q.id)}:{dados,versao}}}};return q}};
}
(async()=>{
 const db=banco(),r=await executarPlanoPlanilha(db,structuredClone(plano),1,'TESTE');
 assert.equal(r.substituidos,1);assert.equal(r.gravados,1);assert.deepEqual(db.historicos.get('historico-0'),anterior.dados);
 for(const flags of [{falhaArquivo:true},{arquivoDivergente:true},{falhaSalvar:true}]){const b=banco(flags);await assert.rejects(executarPlanoPlanilha(b,structuredClone(plano),1,'TESTE'));assert.equal(b.salvos.length,0)}
 console.log('OK: planilha define ocupante, arquivo integral confirmado antes da troca, isolamento dos dados, ciclo de leitos, repetição e falhas sem sobrescrita.');
})().catch(e=>{console.error(e);process.exitCode=1});
