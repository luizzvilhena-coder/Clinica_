const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),load=require('./helpers/carregar-ts.cjs')(),{PDFDocument}=require('pdf-lib')
const {FICHAS_SINAN_P6,buscarFichasSinanP6}=load('lib/catalogo-sinan-p6.ts'),{dadosSinanP6,chavePacienteSinanP6,valorCampoSinanP6,celulasCampoSinanP6,editarCelulaSinanP6}=load('lib/sinan-p6.ts'),{preencherSinanPdfP6}=load('lib/sinan-pdf-p6.ts'),{createLeito}=load('lib/uti.ts'),modelos=require('../lib/sinan-modelos-p6.json')
;(async()=>{
 const paciente={...createLeito(),nomeCompleto:'PACIENTE EXEMPLO DA SILVA',nomeMae:'MARIA EXEMPLO DA SILVA',dataNascimento:'1980-12-05',cartaoSus:'123456789012345',prontuario:'1234567.8',sexo:'Masculino'}
 const valores=dadosSinanP6(paciente,'2026-12-05','HPSM DR HUMBERTO MARADEI PEREIRA')
 assert.equal(valores.nome,paciente.nomeCompleto);assert.equal(valores.mae,paciente.nomeMae);assert.equal(valores.cns,paciente.cartaoSus);assert.equal(valores.nascimento,'05/12/1980');assert.equal(valores.sintomas,'');assert.equal(valores.endereco,'');assert.equal(valores.municipioResidencia,'');assert.equal(valores.cnes,'2694778');assert.equal(valores.ufNotificacao,'PA')
 assert.notEqual(chavePacienteSinanP6(paciente),chavePacienteSinanP6({...paciente,prontuario:'OUTRO'}));assert.notEqual(chavePacienteSinanP6(paciente),chavePacienteSinanP6({...paciente,dataNascimento:'1990-01-01'}))
 for(const termo of ['dengue','meningite','tuberculose','violencia','cobra','mpox','chik','HIV','caxumba','oropouche','brucelose','esporotricose'])assert.ok(buscarFichasSinanP6(termo).length,termo)
 assert.equal(new Set(FICHAS_SINAN_P6.map(f=>f.id)).size,FICHAS_SINAN_P6.length)
 for(const ficha of FICHAS_SINAN_P6)assert.ok(modelos[ficha.modelo],ficha.nome)
 for(const [id,modelo] of Object.entries(modelos)){
  const bytes=fs.readFileSync('public'+modelo.pdf);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),modelo.sha256)
  for(const page of modelo.pages)assert.ok(fs.existsSync('public'+page.imagem),id+' imagem')
  const preenchido=await preencherSinanPdfP6(bytes,modelo,{...valores,agravo:'ESPOROTRICOSE HUMANA'}),pdf=await PDFDocument.load(preenchido)
  assert.equal(pdf.getPageCount(),modelo.pages.length,id+' páginas preservadas')
  for(const f of modelo.fields){const texto=valorCampoSinanP6(f,({...valores,agravo:'ESPOROTRICOSE HUMANA'})[f.key]||''),cells=celulasCampoSinanP6(f);if(cells.length){for(const [i,c] of cells.entries()){const field=pdf.getForm().getTextField('p6_'+f.id+'_digito_'+(i+1));assert.equal(field.getText()||'',texto[i]==='_'?'':texto[i]||'',id+' '+f.key+' dígito '+i);const r=field.acroField.getWidgets()[0].getRectangle();assert.ok(Math.abs((r.x+r.width/2)-(c.x+c.w/2))<.1,id+' centro do quadrinho')}}else assert.equal(pdf.getForm().getTextField('p6_'+f.id).getText()||'',texto,id+' '+f.key)}
 }
 const dengue=modelos['sinan-18'];for(const key of ['gestante','raca','escolaridade','bairro','numero','complemento','tipoNotificacao'])assert.ok(dengue.fields.some(f=>f.key===key),key);assert.ok(dengue.fields.some(f=>f.page===1&&f.label.includes('Data')));assert.ok(dengue.fields.some(f=>f.key.startsWith('notificanteNome')));const nascimento=dengue.fields.find(f=>f.key==='nascimento');assert.equal(celulasCampoSinanP6(nascimento).length,8);assert.equal(editarCelulaSinanP6(nascimento,'05121980',2,''),'05_21980');assert.equal(editarCelulaSinanP6(nascimento,'',0,'05/12/1980'),'05121980');assert.equal(celulasCampoSinanP6(dengue.fields.find(f=>f.key==='cns')).length,15);const modelo=modelos['sinan-18'],bytes=fs.readFileSync('public'+modelo.pdf),extra={id:'extra-teste',key:'extra-teste',label:'Observação',page:0,x:60,y:740,w:200,h:30}
 const pdf=await PDFDocument.load(await preencherSinanPdfP6(bytes,modelo,{'extra-teste':'Observação clínica de teste'},[extra]));assert.equal(pdf.getForm().getTextField('p6_extra-teste').getText(),'OBSERVAÇÃO CLÍNICA DE TESTE')
 await assert.rejects(()=>preencherSinanPdfP6(bytes,{...modelo,sha256:'modelo-alterado'},valores),/modelo foi atualizado/)
 await assert.rejects(()=>preencherSinanPdfP6(bytes,modelo,valores,[{...extra,x:9999}]),/fora da página/)
 console.log('OK: '+FICHAS_SINAN_P6.length+' opções, '+Object.keys(modelos).length+' PDFs; busca, dados do paciente, páginas, campos editáveis, integridade e isolamento verificados.')
})().catch(e=>{console.error(e);process.exitCode=1})
