const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..');

async function main(){
 // The browser resolves fontkit's ESM entry, whose only export is default.
 // Reproduce that export shape instead of Node's different CommonJS entry.
 const pkg=JSON.parse(fs.readFileSync(require.resolve('@pdf-lib/fontkit/package.json'),'utf8'));
 const esm=await import(require('node:url').pathToFileURL(path.join(path.dirname(require.resolve('@pdf-lib/fontkit/package.json')),pkg.module)));
 const cache=new Map();
 function load(file){
  const base=path.resolve(root,file),resolved=[base,base+'.ts',base+'.tsx'].find(f=>fs.existsSync(f));
  if(cache.has(resolved))return cache.get(resolved).exports;
  const module={exports:{}};cache.set(resolved,module);
  const req=p=>p==='@pdf-lib/fontkit'?{__esModule:true,default:esm.default}:p.startsWith('.')||p.startsWith('@/')?load(p.startsWith('@/')?p.slice(2):path.resolve(path.dirname(resolved),p)):require(p);
  new Function('module','exports','require',ts.transpileModule(fs.readFileSync(resolved,'utf8'),{fileName:resolved,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText)(module,module.exports,req);
  return module.exports;
 }
 const {dadosAutomaticosPhm,gerarPdfPhm}=load('lib/phm-pdf'),s=load('lib/uti').createLeito();
 Object.assign(s,{nomeCompleto:'PACIENTE DE TESTE',nomeMae:'MÃE DE TESTE',cartaoSus:'123456789012345',prontuario:'TESTE-001',labHistory:[{date:'2026-11-28',text:'',values:{hb:'6,1',ht:'18,2'}},{date:'2026-11-27',text:'',values:{hb:'8,0'}}]});
 const campos=dadosAutomaticosPhm(s,10,'2026-11-29','MÉDICO TESTE',new Date(2026,10,29,9,7));
 assert.equal(campos.hora,'09:07');assert.equal(campos.mae,s.nomeMae);assert.equal(campos.cns,s.cartaoSus);assert.equal(campos.hb,'6,1');
 const nomes=['montserrat-regular','montserrat-bold','lexend-bold','lexend-regular','roboto-mono-bold','roboto-mono-regular'];
 const fontes=Object.fromEntries(nomes.map(n=>[n,fs.readFileSync(path.join(root,'public/modelos/phm-fontes',n+'.woff'))]));
 const bytes=await gerarPdfPhm(fs.readFileSync(path.join(root,'public/modelos/phm-original-limpo.pdf')),{...campos,hora:'15:42',urgente:'sim'},fontes);
 const {PDFDocument}=require('pdf-lib'),pdf=await PDFDocument.load(bytes),form=pdf.getForm();
 assert.equal(pdf.getPageCount(),2);
 for(const p of [0,1]){assert.equal(form.getTextField('hora_'+p).getText(),'15:42');assert.equal(form.getTextField('nome_'+p).getText(),s.nomeCompleto);assert.equal(form.getTextField('mae_'+p).getText(),s.nomeMae);assert.equal(pdf.getPage(p).getWidth(),842);assert.equal(pdf.getPage(p).getHeight(),595)}
 assert(form.getCheckBox('urgente').isChecked());assert(!form.getCheckBox('extrema').isChecked());
 console.log('PASS: browser ESM fontkit export, editable two-page PDF, automatic device time with leading zero, manual time preserved on both pages, mother/CNS/latest labs and checkboxes.');
}
main().catch(error=>{console.error(error);process.exitCode=1});
