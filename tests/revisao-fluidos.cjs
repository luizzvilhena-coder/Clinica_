const fs=require('fs'),ts=require('typescript'),assert=require('assert/strict'),lib={};new Function('exports',ts.transpileModule(fs.readFileSync('lib/revisao-fluidos.ts','utf8'),{compilerOptions:{module:1,target:99}}).outputText)(lib);
const d={fluidosHoras:'24',fluidosEntradas:'2000',fluidosDiurese:'780',fluidosOutrasPerdas:'200'};let r=lib.calcularRevisaoFluidos(d,'65');assert.equal(r.diureseKgHora,.5);assert.equal(r.balanco,1020);assert.equal(r.balancoEstimado,null);
r=lib.calcularRevisaoFluidos({...d,fluidosInsensiveis:'500',fluidosMetodo:'Estimativa clínica documentada'},'65');assert.equal(r.balanco,1020);assert.equal(r.balancoEstimado,520);assert.equal(lib.calcularRevisaoFluidos({...d,fluidosInsensiveis:'500'},'65').balancoEstimado,null,'não somar estimativa sem método');
assert.equal(lib.calcularRevisaoFluidos({...d,fluidosDiurese:'0'},'65').diureseKgHora,0);for(const horas of ['','0','-1','169','NaN'])assert.equal(lib.calcularRevisaoFluidos({...d,fluidosHoras:horas},'65').diureseKgHora,null);
assert.equal(lib.calcularRevisaoFluidos(d,'').diureseKgHora,null);assert.equal(lib.calcularRevisaoFluidos({...d,fluidosOutrasPerdas:''},'65').balanco,null,'ausência de perda não equivale a zero');assert.equal(lib.calcularRevisaoFluidos({...d,fluidosOutrasPerdas:'0'},'65').balanco,1220);
assert.equal(lib.statusUrgenciaTrs({}),'')
assert.equal(lib.statusUrgenciaTrs(Object.fromEntries(lib.criteriosTrs.map(([k])=>[k,'Não']))),'Não')
for(const [k] of lib.criteriosTrs)assert.equal(lib.avaliarSuporteRenal({[k]:'Sim'},'65').urgencia,'imediata')
assert.equal(lib.perfilManutencao({fluidosHorasPlano:'24',fluidosIdosoFragil:'sim'},'65').volume,1300)
assert.equal(lib.perfilManutencao({fluidosHorasPlano:'24'},'65').volume,1625)
console.log('OK: diurese por peso e período, zero explícito, dados ausentes e balanço medido separado da estimativa.');
const s={peso:'65',p6Integracoes:{diureseMl:'650',diureseHoras:'12'},labHistory:[{date:'2026-11-20',values:{creat:'1'}},{date:'2026-11-22',values:{creat:'1.4',sodio:'140'}}]};
assert.equal(lib.dadosFluidosComProntuario({},s).fluidosHoras,'12');assert.equal(lib.dadosFluidosComProntuario({},s).fluidosDiurese,'650');assert.equal(lib.dadosFluidosComProntuario({fluidosHoras:''},s).fluidosHoras,'','não repor campo apagado manualmente');assert.equal(lib.laboratorioFluidos(s,'2026-11-22').alertaRenal,true);assert.equal(lib.laboratorioFluidos(s,'2026-11-21').values.creat,'1');
const plano={fluidosHoras:'12',fluidosDiurese:'650',fluidosManutencao:'sim',fluidosPerfusao:'Adequada',fluidosCongestao:'Sem sinais identificados',fluidosRenal:'Sem disfunção identificada',fluidosEletrolitos:'Sem alteração relevante',fluidosCasoComplexo:'Não',fluidosAlvoKgDia:'25',fluidosAportePlanejado:'100',fluidosReposicao:'100'};
assert.equal(lib.planoFluidos(plano,'65').total,812.5);assert.equal(lib.planoFluidos(plano,'65').restante,812.5);assert.equal(lib.planoFluidos({...plano,fluidosAportePlanejado:'1000'},'65').restante,0);for(const [campos,renal] of [[{},true],[{fluidosDiurese:'10'},false],[{fluidosPerfusao:'Comprometida'},false],[{fluidosCasoComplexo:'Sim'},false]]){const x=lib.planoFluidos({...plano,...campos},'65',renal);assert.equal(x.restante,812.5,'simulação aritmética continua disponível');assert.equal(x.elegivel,false,'individualização sinalizada separadamente');}
console.log('OK: vínculo ao suporte, histórico de laboratório, conversão do alvo e alerta em situações que exigem avaliação individual.');
const React=require('react'),component={},form=Object.fromEntries(['Field','Grid','TextInput','TextArea','SelectInput','Alert','Checkbox'].map(x=>[x,()=>null]));new Function('exports','require',ts.transpileModule(fs.readFileSync('components/uti/revisao-fluidos-avancada.tsx','utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(component,k=>k==='@/lib/revisao-fluidos'?lib:k==='./form'?form:k==='./calculadora-insensiveis'?{CalculadoraInsensiveis:()=>null}:require(k));let dados={};const walk=(n,f)=>{if(!n||typeof n!=='object')return null;if(f(n))return n;for(const c of [n.props?.children].flat(Infinity)){const v=walk(c,f);if(v)return v}return null};const render=()=>component.RevisaoFluidosAvancada({s,dados,dado:(k,v)=>{dados={...dados,[k]:v}},hoje:'2026-11-22'});const findLabel=label=>React.Children.toArray(walk(render(),n=>n.type===form.Field&&n.props.label===label).props.children)[0];assert.equal(findLabel('Período avaliado [h]').props.value,'12');assert.equal(findLabel('Diurese [mL]').props.value,'650');for(const causa of ['Febre / sudorese','Taquipneia'])walk(render(),n=>n.type===form.Checkbox&&n.props.children===causa).props.onChange(true);assert.equal(dados.fluidosPerdas,'Febre / sudorese|Taquipneia');findLabel('Perfusão').props.onChange('Comprometida');assert.equal(dados.fluidosPerfusao,'Comprometida');walk(render(),n=>n.type==='button'&&n.props.children==='Usar sugestão no plano').props.onClick();assert.match(dados.fluidosPlano,/Perfusão comprometida/);console.log('OK: interface preenche dados do suporte, guarda perdas múltiplas e permite aplicar sugestão no plano.');

assert.equal(lib.dadosFluidosComProntuario({}, {svdDebito:'300',p6Integracoes:{diureseHoras:'12',diureseMl:'999'}}).fluidosDiurese,'300');assert.equal(lib.diureseDoProntuario({svdDebito:'12/300',p6Integracoes:{diureseHoras:'12'}}).volume,'300');assert.equal(lib.diureseDoProntuario({svdDebito:'300/12',p6Integracoes:{diureseHoras:'12'}}).volume,'300');assert.equal(lib.diureseDoProntuario({svdDebito:'12/300'}).volume,'','sem período explícito não inferir a ordem');
assert.equal(findLabel('Peso de cálculo [kg]').props.value,'65','peso registrado aparece no campo');

// Inputs really administered: explicit mode avoids adding an old total twice.
const itens=Object.fromEntries(lib.entradasFluidos.map(([k])=>[k,'0']));
const detalhes={...d,...itens,fluidosEntradasModo:'detalhar',fluidosEntradaEnteral:'600',fluidosEntradaEv:'1000',fluidosEntradaMedicacoes:'250',fluidosEntradas:'9999'};
assert.equal(lib.somarEntradasFluidos(detalhes),1850);
assert.equal(lib.calcularRevisaoFluidos(lib.dadosParaCalculoFluidos(detalhes),'65').balanco,870);
assert.equal(lib.somarEntradasFluidos({...detalhes,fluidosEntradaNpt:''}),null);
assert.equal(lib.dadosParaCalculoFluidos({...detalhes,fluidosEntradaNpt:''}).fluidosEntradas,'');
assert.equal(lib.dadosParaCalculoFluidos({...detalhes,fluidosEntradasModo:'total'}).fluidosEntradas,'9999');
for(const invalid of ['-10','abc','1e3'])assert.equal(lib.somarEntradasFluidos({...detalhes,fluidosEntradaEv:invalid}),null);
// Observation period is separate from the planning horizon, weight override is explicit.
let x=lib.planoFluidos({...plano,fluidosHorasPlano:'24',fluidosAportePlanejado:'400',fluidosReposicao:'200'},'65');
assert.equal(x.total,1625);assert.equal(x.restante,1425);assert.equal(x.mlHora,1425/24);
assert.deepEqual(x.referencias.map(v=>v.volume),[1300,1625,1950]);
assert.equal(lib.planoFluidos({...plano,fluidosPesoCalculo:'80'},'65').total,1000);
assert.equal(lib.planoFluidos({...plano,fluidosPesoCalculo:''},'65').total,null,'peso apagado não reaparece silenciosamente');
x=lib.planoFluidos({...plano,fluidosAlvoModo:'total',fluidosAlvoTotal:'1000',fluidosAportePlanejado:'1500',fluidosReposicao:'100'},'');
assert.equal(x.restante,0);assert.equal(x.excesso,400);assert.match(x.sugestoes.join(' '),/excedem/);
assert.equal(lib.planoFluidos({...plano,fluidosHorasPlano:'25'},'65').total,null);
assert.equal(lib.planoFluidos({...plano,fluidosAportePlanejado:''},'65').restante,null);
// Clinical scenarios: no automatic diuresis/bolus decision from oliguria or fluid balance alone.
const revisar=(d)=>lib.avaliarCondutaFluidos(d,'65');
const congestao={...plano,fluidosCongestao:'Sinais de congestão',fluidosFase:'Estabilizado / sem necessidade de expansão'};
assert.match(revisar(congestao).orientacoes.join(' '),/considerar diurético de alça/);
assert.doesNotMatch(revisar({...congestao,fluidosFase:'Expansão necessária / DVA em escalada'}).orientacoes.join(' '),/considerar diurético de alça/);
assert.match(revisar({...congestao,fluidosPerfusao:'Comprometida'}).titulo,/avaliação imediata/);
assert.doesNotMatch(revisar({...congestao,fluidosPerfusao:'Comprometida'}).orientacoes.join(' '),/considerar diurético de alça/);
assert.match(revisar({...plano,fluidosPerfusao:'Comprometida',fluidosResponsividade:'Responsivo'}).orientacoes.join(' '),/considerar reposição monitorizada/);
assert.doesNotMatch(revisar({...plano,fluidosPerfusao:'Comprometida',fluidosResponsividade:'Não responsivo'}).orientacoes.join(' '),/considerar reposição monitorizada/);
assert.match(revisar({...plano,fluidosResponsividade:'Responsivo'}).orientacoes.join(' '),/isolada não é indicação/);
assert.match(revisar({...plano,fluidosDiurese:'10'}).orientacoes.join(' '),/isolada não indica reposição/);
assert.match(revisar({...congestao,fluidosDiureticoResposta:'Insuficiente'}).orientacoes.join(' '),/suporte renal/);
assert.match(revisar({...congestao,fluidosRenal:'Terapia renal substitutiva'}).orientacoes.join(' '),/meta de remoção/);
assert.match(revisar({...plano,fluidosEdemaPulmonar:'Sim'}).titulo,/Comprometimento respiratório/);
assert.match(lib.planoFluidos({...plano,fluidosReavaliar:'em 2h'},'65').sugestoes.join(' '),/em 2h/);
// The interface uses registered weight, persists each field and never changes a prescription.
findLabel('Período do planejamento [h]').props.onChange('24');
assert.equal(dados.fluidosHorasPlano,'24');
walk(render(),n=>n.type==='button'&&Array.isArray(n.props.children)&&n.props.children.includes(25)).props.onClick();
assert.equal(dados.fluidosAlvoModo,'peso');assert.equal(dados.fluidosAlvoKgDia,'25');
walk(render(),n=>n.type===form.Checkbox&&n.props.children==='Detalhar entradas e somar automaticamente').props.onChange(true);
walk(render(),n=>n.type==='button'&&n.props.children==='Zerar itens não utilizados').props.onClick();
assert.equal(lib.somarEntradasFluidos(dados),0);
findLabel('Soluções EV [mL]').props.onChange('500');assert.equal(lib.somarEntradasFluidos(dados),500);
findLabel('Reavaliar em / próximo horário').props.onChange('em 2h');
walk(render(),n=>n.type==='button'&&n.props.children==='Usar sugestão no plano').props.onClick();
assert.match(dados.fluidosPlano,/em 2h/);
console.log('OK: entradas detalhadas, peso, períodos independentes, alvos/ajustes, excedente, cenários de congestão/hipoperfusão e interface persistida.');

assert.match(revisar({...plano,fluidosFase:'Expansão necessária / DVA em escalada'}).titulo,/Fase aguda/);
assert.equal(lib.planoFluidos({fluidosHoras:'',fluidosAlvoKgDia:'25'},'65').referencias[1].volume,1625,'referência disponível sem período de diurese');

assert.equal(lib.planoFluidos({...plano,fluidosFase:'Expansão necessária / DVA em escalada'},'65').elegivel,false);
assert.equal(lib.planoFluidos({...plano,fluidosEdemaPulmonar:'Sim'},'65').elegivel,false);

assert.ok(!walk(render(),n=>n.type===form.Alert),'avisos em caixas removidos a pedido; avaliação clínica permanece como resultado');

for(const [raw,want] of [['-500','-500'],['+250','250'],['−125,5 mL','-125.5'],['0','0'],['',''],['abc',''],['1e3','']]){
 assert.equal(lib.dadosFluidosComProntuario({}, {balanco:raw}).fluidosBalancoInformado,want)
}
assert.equal(lib.dadosFluidosComProntuario({fluidosBalancoInformado:'-300'}, {balanco:'-500'}).fluidosBalancoInformado,'-300')
assert.equal(lib.dadosFluidosComProntuario({fluidosBalancoInformado:''}, {balanco:'-500'}).fluidosBalancoInformado,'')
assert.equal(lib.calcularRevisaoFluidos({fluidosHoras:'24',fluidosEntradas:'500',fluidosDiurese:'1000',fluidosOutrasPerdas:'0'},'65').balanco,-500)
assert.equal(lib.calcularRevisaoFluidos({fluidosHoras:'24',fluidosBalancoInformado:'-500'},'65').balanco,null,'BH informado não substitui cálculo de entradas e perdas')
console.log('OK: BH com sinal, origem nos sinais vitais, edição manual e cálculo independente.')

