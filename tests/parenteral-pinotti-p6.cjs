const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{PDFDocument}=require('pdf-lib');
const load=require('./helpers/carregar-ts.cjs')(),meta=require('../lib/documentos-adicionados-p6.json'),root=path.resolve(__dirname,'..');
const {aplicarPadraoPinottiP6,alterarFichaPinottiP6,recuperarFichaPinottiP6,valoresCalculoPinottiP6,CAMPOS_CALCULO_PINOTTI_P6}=load('lib/parenteral-pinotti-p6.ts');
const {calcularAporteParenteralP6}=load('lib/aporte-parenteral-p6.ts'),{preencherDocumentoAdicionadoP6}=load('lib/pdf-documentos-adicionados-p6.ts');
const calcular=v=>calcularAporteParenteralP6(valoresCalculoPinottiP6(v),CAMPOS_CALCULO_PINOTTI_P6),perto=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
for(const [padrao,kcal,proteina]of [['padrao21',2100,100],['padrao31',2190,100],['nefro',2402,50],['diabete',1854,100]])test(padrao+': composição original, volume, kcal e proteínas com limite de 24 h',()=>{
 const v=aplicarPadraoPinottiP6({nome:'PACIENTE FICTÍCIO',viaCentral:'Yes'},padrao),a=calcular(v);
 assert.deepEqual(a.total,{volume:2099,kcal,proteina});assert.equal(v.calorias,String(kcal));assert.equal(v.proteinas,String(proteina));assert.equal(v[padrao],'Yes');assert.equal(v['componente-9-2'],'2');assert.equal(v['componente-10-1'],'2');assert.equal(v['componente-11-1'],'5');assert.equal(v.viaCentral,'Yes');
 for(const vazao of ['25','26','100']){const r=alterarFichaPinottiP6(v,'gotejamento',vazao),oferta=calcular(r);assert.equal(oferta.dia.volume,Math.min(2099,24*Number(vazao)));if(vazao==='100'){assert.deepEqual(oferta.dia,oferta.total);assert.equal(r.calorias,String(kcal))}else{perto(oferta.dia.kcal,(kcal/2)*24*Number(vazao)/1047);perto(oferta.dia.proteina,(proteina/2)*24*Number(vazao)/1047)}}
});
test('edição individual e vazão inválida não deixam calorias antigas; zero e etapa vazia são aceitos',()=>{
 const renal=aplicarPadraoPinottiP6({},'nefro'),editado=alterarFichaPinottiP6(renal,'componente-0-1','0');assert.equal(editado.nefro,'');assert.equal(editado.padraoParenteral,'individual');assert.equal(calcular(editado).total.proteina,25);assert.equal(renal['componente-0-1'],'250');
 const errado=alterarFichaPinottiP6(editado,'gotejamento','abc');assert.equal(errado.calorias,'');assert.equal(errado.proteinas,'');
 const unico=alterarFichaPinottiP6({},'componente-0-1','300');assert.equal(calcular(unico).total.volume,300);assert.equal(unico.proteinas,'30');assert.equal(unico.calorias,'120');
 const recuperado=recuperarFichaPinottiP6({nefro:'Yes',gotejamento:'25'});assert.equal(recuperado['componente-0-1'],'250');assert.equal(recuperado.padraoParenteral,'nefro');
});
test('PDF Mário Pinotti conserva campos editáveis e valores calculados sem alterar o modelo atual',async()=>{
 assert.equal(meta.parenteral.pdf,'/modelos/medicos/parenteral-hm.pdf');assert.equal(meta.parenteralPinotti.pdf,'/modelos/medicos/parenteral.pdf');
 const v=alterarFichaPinottiP6(aplicarPadraoPinottiP6({nome:'PACIENTE FICTÍCIO',peso:'70',data:'13/12/2026'},'nefro'),'gotejamento','25');
 const original=fs.readFileSync(path.join(root,'public',meta.parenteralPinotti.pdf)),bytes=await preencherDocumentoAdicionadoP6(original,'parenteralPinotti',v),pdf=await PDFDocument.load(bytes),form=pdf.getForm();
 for(const f of meta.parenteralPinotti.fields){const field=form.getField(f.name);assert.ok(field.acroField.getWidgets().length);if(f.kind==='text')assert.equal(field.getText()||'',f.name==='gotejamento'?'25 mL/h':v[f.name]||'');}
 assert.equal(form.getCheckBox('nefro').isChecked(),true);assert.equal(form.getCheckBox('diabete').isChecked(),false);assert.equal(form.getTextField('componente-0-1').getText(),'250');assert.equal(form.getTextField('calorias').getText(),v.calorias);
 if(process.env.PINOTTI_PDF_TESTE)fs.writeFileSync(process.env.PINOTTI_PDF_TESTE,bytes);
});
