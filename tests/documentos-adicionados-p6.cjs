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
 for(const f of modelo.fields){const field=pdf.getForm().getField(f.name);assert.ok(field.acroField.getWidgets().length);if(f.kind==='text')assert.equal(field.getText(),'1');else if(f.kind==='select')assert.deepEqual(field.getSelected(),[valores[f.name]]);else if(f.kind==='radio')assert.equal(field.getSelected(),valores[f.name]);else assert.equal(field.isChecked(),true);}
});
