const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),{PDFDocument}=require('pdf-lib');
const root=path.resolve(__dirname,'..'),modelos=require('../lib/documentos-adicionados-p6.json');
const m={exports:{}};
new Function('module','exports','require',ts.transpileModule(fs.readFileSync(path.join(root,'lib/pdf-documentos-adicionados-p6.ts'),'utf8'),{compilerOptions:{module:1,target:99,esModuleInterop:true}}).outputText)(m,m.exports,p=>p.startsWith('.')?require(path.resolve(root,'lib',p)):require(p));
for(const[id,modelo]of Object.entries(modelos))test(id+': preserva campos editáveis e opções nativas',async()=>{
 const bytes=fs.readFileSync(path.join(root,'public',modelo.pdf));
 const vazio=await PDFDocument.load(await m.exports.preencherDocumentoAdicionadoP6(bytes,id,{}));
 for(const f of modelo.fields){const field=vazio.getForm().getField(f.name);if(f.kind==='radio')assert.equal(field.getSelected(),undefined);if(f.kind==='check')assert.equal(field.isChecked(),false);}
 const valores=Object.fromEntries(modelo.fields.map(f=>[f.name,f.kind==='text'?'1':f.options[0]||'Yes']));
 const original=await PDFDocument.load(bytes),pdf=await PDFDocument.load(await m.exports.preencherDocumentoAdicionadoP6(bytes,id,valores));
 assert.equal(pdf.getForm().getFields().length,original.getForm().getFields().length);
 for(const f of modelo.fields){
  const field=pdf.getForm().getField(f.name);
  assert.ok(field.acroField.getWidgets().length);
  if(f.kind==='text')assert.equal(field.getText(),id==='parenteralPinotti'&&f.name==='gotejamento'?'1 mL/h':'1');
  else if(f.kind==='select')assert.deepEqual(field.getSelected(),[valores[f.name]]);
  else if(f.kind==='radio')assert.equal(field.getSelected(),valores[f.name]);
  else assert.equal(field.isChecked(),true);
 }
});
const dadosModule={exports:{}};
new Function('module','exports',ts.transpileModule(fs.readFileSync(path.join(root,'lib/documentos-adicionados-p6.ts'),'utf8'),{compilerOptions:{module:1,target:99}}).outputText)(dadosModule,dadosModule.exports);
const {dadosDocumentoAdicionadoP6,alterarValorDocumentoP6}=dadosModule.exports;
test('preenche identificação e conselho sem escolher esquema clínico',()=>{
 const s={nomeCompleto:'PACIENTE TESTE',prontuario:'123456.7',idade:'50',peso:'70',cartaoSus:'123456789012345',nomeMae:'MAE TESTE',sexo:'Feminino'},auto={notificacao:'06/12/2026',nascimento:'01/01/1976',cnes:'1234567',unidade:'HOSPITAL TESTE'};
 const np=dadosDocumentoAdicionadoP6('parenteral',s,3,'Enfermaria','MEDICO TESTE — CRM PA 1234',auto);
 assert.equal(np.nome,s.nomeCompleto);assert.equal(np.peso,'70');assert.equal(np.leito,'3');assert.equal(np.viaCentral,undefined);assert.equal(np.padrao21,undefined);
 const pep=dadosDocumentoAdicionadoP6('pep',s,3,'Enfermaria','MEDICO TESTE — CRM PA 1234',auto);
 assert.equal(pep['06-CNS'],s.cartaoSus);assert.equal(pep['11-Nome_mãe'],s.nomeMae);assert.equal(pep['12-dt_nasc'],auto.nascimento);assert.equal(pep['UF-cons'],'PA');assert.equal(pep.Text66,'1234');assert.equal(pep['p6-prescritor'],'MEDICO TESTE');assert.equal(pep.Group1,undefined);
});
test('trocar via, formulação ou esquema remove a marcação anterior',()=>{
 for(const [a,b]of [['viaCentral','viaPeriferica'],['padrao21','padrao31'],['padrao31','nefro'],['nefro','diabete'],['Group1','Group3']]){
  const anterior={[a]:'Yes',nome:'PACIENTE TESTE'},novo=alterarValorDocumentoP6(anterior,b,'Yes');assert.equal(novo[a],'');assert.equal(novo[b],'Yes');assert.equal(novo.nome,anterior.nome);assert.equal(anterior[a],'Yes');assert.equal(alterarValorDocumentoP6(novo,b,'')[b],'');
 }
});
for(const[id,modelo]of Object.entries(modelos))test(id+': todos os campos têm posição na ficha',()=>{for(const f of modelo.fields){const p=modelo.pages[f.page];assert.ok(p);assert.ok(f.w>0&&f.h>0);assert.ok(f.x>=0&&f.y>=0&&f.x+f.w<=p.w+.01&&f.y+f.h<=p.h+.01,f.name);}});

test('a ficha de NPT escolhida determina a prévia e o PDF em qualquer local de plantão',()=>{
 const load=require('./helpers/carregar-ts.cjs')()
 const {DocumentosAdicionadosP6}=load('components/uti/documentos-adicionados-p6')
 const {HOSPITAIS_DOCUMENTOS}=load('lib/hospitais-documentos-p6')
 const {createLeito}=load('lib/uti')
 const {renderToStaticMarkup}=require('react-dom/server')
 const props={s:{...createLeito(),nomeCompleto:'Paciente fictício'},setor:'UTI',numero:1,hoje:'2026-12-16',profissional:'Teste',update(){},confirmarSalvamento:async()=>true}
 for(const hospital of [...HOSPITAIS_DOCUMENTOS.map(h=>h.nome),'']){
  for(const [id,arquivo] of [['parenteral','parenteral-hm'],['parenteralPinotti','parenteral']]){
   const ficha=DocumentosAdicionadosP6({...props,hospital,id})
   assert.equal(ficha.props.id,id,hospital+' / '+id)
   assert.equal(modelos[ficha.props.id].pdf,'/modelos/medicos/'+arquivo+'.pdf')
   const html=renderToStaticMarkup(ficha)
   assert.ok(html.includes('/modelos/medicos/'+arquivo+'.png'))
   assert.ok(html.includes(modelos[id].nome))
  }
  assert.equal(DocumentosAdicionadosP6({...props,hospital,id:'pep'}).props.id,'pep')
 }
})
