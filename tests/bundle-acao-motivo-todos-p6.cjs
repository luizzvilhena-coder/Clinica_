const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {createLeito}=load('lib/uti'),{CONDUTAS_BUNDLE,campoCondutaBundle:acao,campoMotivoBundle:motivo}=load('lib/condutas-bundle-p6'),{relatosClinicosBundleP6:relatos}=load('lib/relato-clinico-bundle-p6'),{relatoHidratacaoIntegradaP6:hidratacao}=load('lib/hidratacao-integrada-bundle-p6');
const chave='2026-12-03:Diurno',hoje='2026-12-03';
const base=()=>({...createLeito(),peso:'80',idade:'40',hidroVia:'venosa',hidroSol:'SF 0,9%',hidroMlH:'60'});
const gerar=(s,d={})=>relatos({...s,bundleUtiP6:{...s.bundleUtiP6,plantoes:{[chave]:{dados:d}}}},chave);
const sec=(s,d,id)=>gerar(s,d).find(x=>x.id===id)?.linhas||[];
// Todas as opções principais respeitam a seleção, inclusive as que não são a primeira.
for(const [id,c] of Object.entries(CONDUTAS_BUNDLE)){
 if(id==='bundle-hidratacao')continue;
 for(const escolha of c.opcoes){
  const d={[acao(id)]:escolha,[motivo(id)]:'Motivo informado pelo médico',cabeceiraAlvo:'30'};
  const linhas=sec(base(),d,id==='6'?'dieta':id);
  assert(linhas.some(v=>v.includes('Motivo informado pelo médico')),id+': motivo ausente para '+escolha);
  if(!['bundle-cabeceira','bundle-glicemia'].includes(id))assert(linhas.some(v=>v.startsWith(escolha)),id+': ação substituída: '+escolha);
  if(!escolha.startsWith('Mantenho'))assert(!linhas.some(v=>/^Mantenho/.test(v)),id+': manteve sem seleção: '+escolha);
 }
}
let d={[acao('bundle-hidratacao')]:'Aumento a hidratação venosa',[motivo('bundle-hidratacao')]:'Perdas adicionais quantificadas',fluidosNovaVazao:'80',fluidosEstadoConduta:'Realizada',fluidosHoras:'24',fluidosDiurese:'2500',fluidosEntradas:'3100',fluidosOutrasPerdas:'0',fluidosMetaBalanco:'0'};
let linhas=hidratacao(base(),d,hoje);assert.equal(linhas.length,1);assert.match(linhas[0],/^Aumento hidratação venosa para 80 mL\/h por Perdas adicionais quantificadas/);assert.match(linhas[0],/diurese: 2.500/);assert.match(linhas[0],/meta de BH: neutro/);assert(!linhas.some(v=>/^Diurese|^BH|^Outras perdas/.test(v)));
for(const escolha of ['Mantenho a hidratação atual','Ajusto a hidratação','Reduzo a hidratação venosa','Suspendo a hidratação venosa']){const x={...d,[acao('bundle-hidratacao')]:escolha,fluidosVazaoAntes:'60',fluidosNovaVazao:escolha.startsWith('Reduzo')?'40':'80'};const t=hidratacao(base(),x,hoje).join(' ');assert.match(t,/ por Perdas adicionais/);if(!escolha.startsWith('Mantenho'))assert(!/^Mantenho/.test(t));}
assert.deepEqual(hidratacao(base(),{...d,[acao('bundle-hidratacao')]:''},hoje),[]);assert.match(hidratacao(base(),{...d,[motivo('bundle-hidratacao')]:''},hoje)[0],/^Aumento hidratação venosa/);
for(const [revisao,verbo] of [['Manter','Mantenho CVC'],['Reavaliar','Reavalio a indicação de CVC'],['Planejar retirada','Planejo retirada de CVC']]){const s={...base(),p6Integracoes:{dispositivos:[{id:'cvc1',nome:'CVC',local:'Jugular',data:hoje,revisao,justificativa:'Infusão de droga vasoativa',debito:'',aspecto:''}]}};const t=sec(s,{},'bundle-dispositivos').join(' ');assert(t.startsWith(verbo+' por Infusão de droga vasoativa'));}
const semAcao={...base(),p6Integracoes:{dispositivos:[{id:'cvc1',nome:'CVC',data:hoje,revisao:'',justificativa:'Infusão de droga vasoativa',debito:'',aspecto:''}]},bundleUtiP6:{dispositivos:{cvc1:{funcionamento:'Adequado'}}}};assert.deepEqual(sec(semAcao,{},'bundle-dispositivos'),[],'CVC não ganha Mantenho sem escolha');
for(const [conduta,verbo] of [['Manter','Mantenho'],['Suspender','Suspendo'],['Trocar','Defino troca de'],['Descalonar','Defino descalonamento de'],['Escalonar','Defino escalonamento de']]){const s={...base(),atbSim:true,atbs:[{nome:'Meropenem',data:hoje}],p6Integracoes:{atbRevisoes:{['Meropenem-'+hoje+'-0']:{conduta,justificativa:'Cultura e evolução clínica'}}}};const t=sec(s,{},'21').join(' ');assert(t.startsWith(verbo+' Meropenem por Cultura e evolução clínica'));}
const tot={...base(),p6Integracoes:{tre:'Realizado',resultadoTre:'Não tolerado',viaAereaPosTre:'Permanece intubado'}};assert.match(sec(tot,{motivoViaAerea:'Insuficiência respiratória'},'bundle-tre').join(' '),/Mantenho o paciente intubado por Insuficiência respiratória/);
for(const tipo of ['tev','lamg'])for(const conduta of ['Mantenho','Inicio','Suspendo','Não indico']){const s={...base(),revisoesProfilaxiasP6:{[hoje]:{[tipo+'Conduta']:conduta,[tipo+'Motivo']:'Indicação revista pelo médico'}}};const t=sec(s,{},'9').join(' ');assert(t.startsWith(conduta+' profilaxia de '),t);assert(t.includes(' por Indicação revista pelo médico'));}
for(const [status,verbo] of [['Realizada','Realizo comunicação'],['Tentativa sem sucesso','Registro tentativa'],['Não aplicável','Registro comunicação familiar não aplicável']]){const s={...base(),bundleUtiP6:{contatos:{familia1:{id:'familia1',plantao:chave,atualizadoEm:hoje,profissional:'Médico',status,nome:'Familiar',vinculo:'Filho',forma:'Presencial',horario:'10:00',resumo:'',pendencias:'',motivo:'Atualização clínica'}}}};s.bundleUtiP6.plantoes={[chave]:{contatoId:'familia1',dados:{}}};const linha=relatos(s,chave).find(x=>x.id==='bundle-familia').linhas.join(' ');assert(linha.startsWith(verbo));assert(linha.includes(' por Atualização clínica'));}
console.log('OK: todas as opções de dieta, dor/sedação, delirium, mobilização, glicemia, cabeceira, hidratação; CVC e ATB respeitam ação e motivo; TOT preservado; nenhum Mantenho fabricado.');
// Uma justificativa ausente não pode apagar uma escolha explícita.
for(const [id,c] of Object.entries(CONDUTAS_BUNDLE))for(const escolha of c.opcoes){const linhas=sec(base(),{[acao(id)]:escolha,cabeceiraAlvo:'30'},id==='6'?'dieta':id==='bundle-hidratacao'?'hidratacao':id);assert(linhas.length>0,id+': escolha desapareceu sem motivo: '+escolha);assert(!linhas.some(v=>/ por [.;]| por$/.test(v)),id+': motivo vazio anexado');}
for(const tipo of ['tev','lamg'])assert(sec({...base(),revisoesProfilaxiasP6:{[hoje]:{[tipo+'Conduta']:'Suspendo'}}},{},'9').join(' ').startsWith('Suspendo profilaxia'));
const cvcEscolhido={...semAcao,p6Integracoes:{dispositivos:[{...semAcao.p6Integracoes.dispositivos[0],revisao:'Reavaliar',justificativa:''}]}};assert.match(sec(cvcEscolhido,{},'bundle-dispositivos').join(' '),/^Reavalio a indicação de CVC/);
