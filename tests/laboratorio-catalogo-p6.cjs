const test=require('node:test'),assert=require('node:assert/strict'),load=require('./helpers/carregar-ts.cjs')();
const {CATALOGO_SOLICITACOES_P6}=load('lib/catalogo-solicitacoes-p6.ts');
const {CATALOGO_IMPORTACAO_LABORATORIO_P6:catalogo,reconhecerExameCatalogoP6:reconhecer}=load('lib/catalogo-importacao-laboratorio-p6.ts');
const {lerLaboratorioLocalP6:ler}=load('lib/importacao-laboratorio-local-p6.ts'),{salvarLabGasoP6:salvar}=load('lib/laboratorio-gasometria-p6.ts');
const {catalogoCadastroP6}=load('lib/dicionario-clinico-p6.ts');
const buscar=(blocos,e)=>blocos.flatMap(b=>e.campo?[b.values[e.campo]].filter(v=>v!==undefined):(b.values.outrosExames||[]).filter(v=>v.nome===e.rotulo).map(v=>v.valor));
const completo=(nome,valor='17')=>`${nome}\nMaterial: Soro Coleta: 13/12/2026 07:00\nMétodo: Automatizado Liberação: 14/12/2026 01:30\nResultado: ${valor}\nValores de referência: 90 a 200\nResultados anteriores: 12/12/2026 - 999`;
test('todo o catálogo laboratorial do app e seus sinônimos têm um destino sem misturar imagem',()=>{
 const exames=CATALOGO_SOLICITACOES_P6.filter(e=>['Laboratoriais','Culturas e microbiologia','Sorologias e testes infecciosos'].includes(e.grupo));assert.equal(exames.length,212);
 for(const e of exames)assert.ok(reconhecer(e.nome),e.nome);
 for(const e of catalogo)for(const alias of e.aliases){assert.equal(reconhecer(alias)?.nome,e.nome,alias);assert.equal(reconhecer(alias.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''))?.nome,e.nome,alias);}
 assert.equal(reconhecer('TC de crânio'),undefined);assert.ok(catalogoCadastroP6('LABORATORIO').includes('Complemento C3'));assert.ok(catalogoCadastroP6('LABORATORIO').includes('Dengue IgM'));
});
test('cada analito e cada sinônimo são lidos no laudo completo, usando resultado e coleta',()=>{
 // These are panel headings: their constituent results are exercised by existing CBC/gasometry/EAS tests.
 const paineis=/^(?:Hemograma completo|Gasometria|Urina tipo|Bilirrubinas total|Proteínas totais)/;
 for(const e of catalogo){if(paineis.test(e.nome))continue;for(const nome of new Set(e.aliases)){
  const {blocos}=ler(completo(nome),[],2026);assert.deepEqual(buscar(blocos,e),['17'],nome);assert.ok(blocos.every(b=>b.date==='2026-12-13'&&b.horaColeta==='07:00'),nome);assert.doesNotMatch(blocos.map(b=>b.text).join(' '),/999|90 a 200/);
 }}
});
test('um relatório amplo conserva nomes, títulos, qualitativos e diferenças entre testes',()=>{
 const exemplos=[['C-3','0'],['Fração C4 do complemento','12'],['FAN','1:160'],['Anti dsDNA','3,5'],['Anti CCP','9'],['TSH ultrassensível','0,02'],['Vitamina B-12','230'],['Vancocinemia','18'],['Calprotectina nas fezes','120'],
 ['HBs Ag','Não reagente'],['Anti HBs','150'],['Anti HBc total','Reagente'],['Anti HBc IgM','Não reagente'],['Toxo IgG','Reagente'],['Toxo IgM','Não reagente'],['CMV IgG','Reagente'],['CMV IgM','Não reagente'],
 ['Dengue NS1','Negativo'],['Dengue IgM','Indeterminado'],['Dengue IgG','Reagente'],['PCR CMV','1,2e3'],['PCR SARS CoV 2','Não detectado'],['Creatinina urinária','80'],['PCR','6,2']];
 const {blocos}=ler(exemplos.map(([n,v])=>completo(n,v)).join('\n'),[],2026);
 for(const [n,v]of exemplos)assert.deepEqual(buscar(blocos,reconhecer(n)),[v],n);
 const nomesComDigitos=ler('C 3 85\nC 4 12\nHIV 1 e 2 Não reagente',[],2026);assert.deepEqual(buscar(nomesComDigitos.blocos,reconhecer('C3')),['85']);assert.deepEqual(buscar(nomesComDigitos.blocos,reconhecer('HIV')),['Não reagente']);
 const semTitulos=ler('Coleta: 13/12/2026 07:00\n'+exemplos.map(([n,v])=>n+': '+v).join('\n'),[],2026);for(const [n,v]of exemplos)assert.deepEqual(buscar(semTitulos.blocos,reconhecer(n)),[v],n);
 assert.deepEqual(buscar(blocos,reconhecer('PCR')),['6,2']);assert.equal(blocos.flatMap(b=>Object.keys(b.values)).includes('creat'),false);
 for(const b of blocos){const deNovo=ler(b.text,[],2026);for(const e of b.values.outrosExames||[])assert.ok(deNovo.blocos.some(x=>x.values.outrosExames?.some(v=>v.nome===e.nome&&v.valor===e.valor)),e.nome)}
});
test('tabela com referência antes do resultado preserva qualitativos, títulos e a coluna certa',()=>{
 const {blocos}=ler('Coleta: 13/12/2026 07:00\nExame | Referência | Resultado | Unidade\nC3 | 90 a 180 | 0 | mg/dL\nFAN | Não reagente | 1:320 |\nHBsAg | Não reagente | Reagente |\nAnti HBs | Inferior a 10 | 150 | mUI/mL\nAnti CCP | Inferior a 20 | 8 | U/mL',[],2026);
 for(const[n,v]of [['C3','0'],['FAN','1:320'],['HBsAg','Reagente'],['Anti HBs','150'],['Anti CCP','8']])assert.deepEqual(buscar(blocos,reconhecer(n)),[v],n);
});
test('repetições de coleta, ausência de resultado e texto de culturas continuam distintos',()=>{
 const texto=['07:00','19:00'].map((h,i)=>`C3\nMaterial: Soro Coleta: 13/12/2026 ${h}\nResultado: ${i?'80':'90'}`).join('\n');const {blocos}=ler(texto,[],2026);assert.equal(blocos.length,2);assert.deepEqual(blocos.map(b=>b.horaColeta),['07:00','19:00']);let s=salvar({labHistory:[]},blocos);assert.equal(s.labHistory.length,2);s=salvar(s,[{...blocos[1],values:{c3:'81'}}]);assert.equal(s.labHistory.length,2);assert.equal(s.labHistory.find(b=>b.id===blocos[1].id).values.c3,'81');
 for(const nome of ['HIV 1 e 2','C3','Vitamina B12'])assert.throws(()=>ler(nome+'\nColeta: 13/12/2026\nValores de referência: 90 a 200',[],2026));
 const cultura=ler(completo('Urocultura','Escherichia coli'),[],2026).blocos[0];assert.deepEqual(buscar(ler(cultura.text,[],2026).blocos,reconhecer('Urocultura')),['Escherichia coli']);
 assert.deepEqual(buscar(ler(completo('Urocultura','Escherichia coli'),[],2026).blocos,reconhecer('Urocultura')),['Escherichia coli']);
 for(const [a,b]of [['Toxo IgG','Toxo IgM'],['HBsAg','Anti-HBs'],['Anti-HBc total','Anti-HBc IgM'],['PCR','PCR CMV'],['Creatinina','Creatinina urinária'],['c-ANCA','Anti PR3']])assert.notEqual(reconhecer(a).nome,reconhecer(b).nome);
});
