const assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {narrarItemBundleP6:narrar}=load('lib/narrativa-bundle-p6');
const {createLeito}=load('lib/uti'),{linhasBundleEvolucaoP6:gerar,secoesBundleEvolucaoP6}=load('lib/bundle-evolucao-p6');
const pares=[
 ['dieta','Progressão da dieta proposta nesta revisão','Planejo progredir a dieta'],
 ['dieta','Evolução da dieta registrada: Mantida.','Mantenho a dieta atual'],
 ['hidratacao','Congestão: Sem sinais identificados','Não identifico sinais de congestão'],
 ['hidratacao','Ajuste de hidratação realizado: Não','Não realizo ajuste da hidratação nesta revisão'],
 ['bundle-dor','Sedação: Manter.','Mantenho a sedação atual'],
 ['bundle-dor','Sedação: Reduzir.','Planejo reduzir a sedação'],
 ['bundle-dor','Meta RASS mantida: -1.','Mantenho a meta de RASS em -1'],
 ['bundle-tre','TRE: Elegível / programado.','Programo teste de respiração espontânea'],
 ['bundle-tre','Despertar: Não indicado no momento.','Não indico despertar / redução da sedação no momento'],
 ['bundle-delirium','Ciclo dia/noite e sono: Não realizada · instabilidade','Não realizo ciclo dia/noite e sono · instabilidade'],
 ['9','Conclusão da revisão de 2026-12-03: Manter HNF','Registro minha conclusão sobre as profilaxias em 2026-12-03: Manter HNF'],
 ['bundle-mobilizacao','Mobilização: Progredir.','Planejo progredir a mobilização'],
 ['bundle-dispositivos','CVC — Planejar retirada, Sem indicação','Planejo a retirada de CVC, Sem indicação'],
 ['21','Meropenem — revisão cadastrada: Manter; duração: 7 dias.','Mantenho Meropenem; duração: 7 dias'],
 ['bundle-glicemia','Glicemia na revisão: 145 mg/dL.','Registro glicemia de 145 mg/dL'],
 ['bundle-cabeceira','Alvo: 30°.','Defino cabeceira alvo em 30°'],
 ['bundle-familia','Contato: Tentativa sem sucesso — familiar','Registro tentativa de contato com a família sem sucesso — familiar'],
];
for(const [id,entrada,saida] of pares)assert.equal(narrar(id,entrada),saida);
assert.equal(narrar('hidratacao','Reavalio em 2h.'),'Reavalio em 2h');
assert.equal(narrar('hidratacao','Conferir Na/K em 2h.'),'Registro: Conferir Na/K em 2h');
assert.equal(narrar('bundle-mobilizacao','Revisão em 2026-12-03 às 10:00: ajustes não realizados; instabilidade.'),'Registro ajustes não realizados em 2026-12-03 às 10:00; instabilidade');
const chave='2026-12-03:Diurno',s=createLeito();
s.dietaVia='Zero';s.bps='3';s.rass='-1';s.cabeceiraGraus='30';s.o2Sim=true;s.o2Interface='iot';
s.atbSim=true;s.atbs=[{nome:'Meropenem',data:'2026-12-01'}];
s.p6Integracoes={rassMeta:'-1',despertar:'Possível / programado',tre:'Elegível / programado',atbRevisoes:{'Meropenem-2026-12-01-0':{conduta:'Manter',duracao:'7 dias',renal:'Sem ajuste',culturas:'Aguardar',justificativa:'Foco infeccioso em tratamento'}},dispositivos:[{id:'cvc',nome:'CVC',data:'2026-12-01',local:'JID',debito:'',aspecto:'',revisao:'Manter',justificativa:'DVA'}]};
s.revisoesProfilaxiasP6={'2026-12-03':{conclusao:'Manter HNF'}};
s.bundleUtiP6={plantoes:{[chave]:{contatoId:'familia',dados:{dietaPodeProgredir:'Não',dietaChoque:'sim',fluidosCongestao:'Sinais de congestão',revisaoSedacao:'Manter','motivoBundle:bundle-dor':'Conforto e adaptação à ventilação mecânica','motivoBundle:bundle-mobilizacao':'Progressão funcional conforme tolerância',deliriumStatus0:'Realizada',mobilizacaoEvolucao:'Progredir',glicemiaAtual:'145',cabeceiraAlvo:'45'}}},contatos:{familia:{status:'Realizada',nome:'Familiar',forma:'Telefone',horario:'10:00',resumo:'Converso sobre o quadro e esclareço dúvidas.'}}};
// A avaliação sem uma conduta escolhida não pode gerar uma ação em primeira pessoa.
assert.doesNotMatch(gerar(s,'2026-12-03','UTI',chave).join(' '),/Mantenho hidratação/)
s.bundleUtiP6.plantoes[chave].dados['condutaBundle:bundle-hidratacao']='Mantenho a hidratação atual'
const linhas=gerar(s,'2026-12-03','UTI',chave),texto=linhas.join('\n');
const secoes=secoesBundleEvolucaoP6(s,'2026-12-03','UTI',chave).filter(sec=>sec.linhas.length);
assert.equal(secoes.length,12);
assert.deepEqual(linhas,secoes.map(sec=>sec.linhas.join(' ')));
for(const sec of secoes)assert(!linhas.some(l=>l.startsWith(sec.titulo+':')),sec.titulo);
assert.match(texto,/Mantenho hidratação/);assert.match(texto,/Mantenho sedação por Conforto/);assert.match(texto,/meta de RASS -1/i);assert.match(texto,/Planejo progredir a mobilização/);assert.match(texto,/Mantenho CVC/);assert.match(texto,/Mantenho Meropenem/);assert.match(texto,/Converso sobre o quadro e esclareço dúvidas/);
assert(!texto.includes('revisão cadastrada'));assert(!texto.includes('não confirma progressão realizada'));assert(!texto.includes('Realizo teste de respiração espontânea'));
const {textoResumoBundle}=load('lib/resumo-bundle');assert.match(textoResumoBundle(s,chave),/Mantenho a sedação atual/);
console.log('OK: primeira pessoa nos 12 tópicos; planos, ações realizadas, impedimentos e texto livre preservados.');
