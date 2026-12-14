const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),{PDFDocument}=require('pdf-lib');
const root=path.resolve(__dirname,'..'),meta=require('../lib/documentos-adicionados-p6.json');
function load(file){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:1,target:99,esModuleInterop:true}}).outputText)(m,m.exports,p=>p.startsWith('.')?require(path.resolve(root,'lib',p)):require(p));return m.exports}
const {aplicarPadraoParenteralP6}=load('lib/padroes-parenteral-p6.ts'),{preencherDocumentoAdicionadoP6}=load('lib/pdf-documentos-adicionados-p6.ts'),campos=meta.parenteral.fields.map(f=>f.name);
const {calcularAporteParenteralP6}=load('lib/aporte-parenteral-p6.ts');
// Valores das quatro colunas da tabela anterior, na ordem: AA10, G50, G10, G5, lip20, insulina.
const esperados={padrao21:[500,500,0,0,0,0],padrao31:[500,350,0,0,150,0],nefro:[250,500,150,0,100,0],diabete:[500,300,0,100,100,10]};
for(const[padrao,esperado]of Object.entries(esperados))test(padrao+': copia etapas e concentrações exatas e gera novo PDF editável',async()=>{
 const v=aplicarPadraoParenteralP6({nome:'PACIENTE TESTE',peso:'70',viaCentral:'Yes','np-agua-1':'999','volumeTotal-1':'9999'},padrao,campos);
 for(const etapa of [1,2]){for(const[k,i]of [['amino10',0],['glicose50',1],['glicose10',2],['glicose5',3],['lip20',4],['insulina',5]])assert.equal(v['np-'+k+'-'+etapa],esperado[i]?String(esperado[i]):'',k);for(const k of ['nacl10','kcl10','mg10','fosfato2'])assert.equal(v['np-'+k+'-'+etapa],'10');assert.equal(v['np-calcio10-'+etapa],etapa===2?'10':'');for(const k of ['agua','heparina5000','nacl20','kcl191','mg50','mg1','fosfato10','frutovitam','oligo4','oligo5','lip10','tcm10','tcm20'])assert.equal(v['np-'+k+'-'+etapa],'');}
 assert.equal(v.nome,'PACIENTE TESTE');assert.equal(v.viaCentral,'Yes');assert.equal(v.peso,'70');assert.equal(v['volumeTotal-1'],'');assert.match(v.referenciaPadrao,/Conferir complexo B/);
 const out=await preencherDocumentoAdicionadoP6(fs.readFileSync(path.join(root,'public',meta.parenteral.pdf)),'parenteral',v),pdf=await PDFDocument.load(out);
 for(const f of meta.parenteral.fields){const field=pdf.getForm().getField(f.name);assert.ok(field.acroField.getWidgets().length);if(f.kind==='text')assert.equal(field.getText()||'',v[f.name]||'');}
 assert.ok(meta.parenteral.fields.find(f=>f.name==='np-insulina-1').label.endsWith('(UI)'));
});
test('individual mantém edição; trocar padrão limpa composição anterior sem alterar identificação',()=>{
 const base=aplicarPadraoParenteralP6({nome:'PACIENTE TESTE'},'nefro',campos);base['np-amino10-1']='333';
 const livre=aplicarPadraoParenteralP6(base,'individual',campos);assert.equal(livre['np-amino10-1'],'333');
 const outro=aplicarPadraoParenteralP6(livre,'diabete',campos);assert.equal(outro['np-amino10-1'],'500');assert.equal(outro['np-glicose10-1'],'');assert.equal(outro['np-insulina-1'],'10');assert.equal(outro.nome,base.nome);assert.equal(base['np-amino10-1'],'333');
});

const calcular = valores => calcularAporteParenteralP6(valores, meta.parenteral.fields);
const proximo = (valor, esperado) => assert.ok(Math.abs(valor - esperado) < 1e-8, `${valor} ≠ ${esperado}`);

test('recalcula a mesma composição a 25, 26 e 100 mL/h e limita a oferta ao volume preparado', () => {
 const valores = {'np-glicose50-1':'500','np-amino10-1':'300','np-lip20-1':'100',volumeFinal:'1.000,0'};
 for (const [gotejamento, volume, kcal, proteina] of [['25',600,702,18],['26',624,730.08,18.72],['100',1000,1170,30]]) {
  const resultado = calcular({...valores,gotejamento});
  assert.deepEqual(resultado.total,{volume:1000,kcal:1170,proteina:30});
  assert.equal(resultado.dia.volume,volume);
  proximo(resultado.dia.kcal,kcal);
  proximo(resultado.dia.proteina,proteina);
 }
});

test('usa a porção realmente infundida de cada mistura em duas etapas diferentes', () => {
 const resultado = calcular({'np-amino10-1':'300','np-glicose50-1':'200','volumeTotal-1':'500',
  'np-glicose10-2':'600','np-tcm20-2':'100','np-insulina-2':'10','np-frutovitam-2':'1',
  'npt-kcal-tcm20':'1,908',bolsasDia:'2',gotejamento:'25,5'});
 assert.equal(resultado.total.volume,1210);
 proximo(resultado.total.kcal,854.8);
 assert.deepEqual({volume:resultado.dia.volume,proteina:resultado.dia.proteina},{volume:612,proteina:30});
 proximo(resultado.dia.kcal,460 + 394.8 * 112 / 710);
});

test('usa os volumes dos padrões e detecta dados ausentes ou inconsistentes', () => {
 const base = aplicarPadraoParenteralP6({},'padrao31',campos);
 const resultado = calcular({...base,gotejamento:'25'});
 assert.equal(resultado.total.volume,2090);
 assert.equal(resultado.dia.volume,600);
 assert.equal(resultado.volumeEstimado,true);
 assert.match(calcular(base).motivoDia,/velocidade/);
 assert.match(calcular({...base,gotejamento:'25',bolsasDia:'3'}).motivoDia,/bolsas/);
 assert.match(calcular({...base,'np-oligo5-2':'1'}).aviso,/volume total/);
 assert.match(calcular({...base,'volumeTotal-2':'900'}).aviso,/volume total/);
 assert.match(calcular({...base,'np-amino10-1':'-1'}).aviso,/Aminoácidos/);
 assert.match(calcular({...base,'npt-kcal-lip20':'0'}).aviso,/kcal\/mL/);
 assert.equal(calcular({...base,'np-outros-2':'5'}).componentesDesconhecidos,true);
 assert.match(calcular({'np-amino10-1':'300','volumeTotal-2':'200'}).aviso,/componentes da 2ª etapa/);
 assert.deepEqual(calcular({...base,gotejamento:'0'}).dia,{volume:0,kcal:0,proteina:0});
});
