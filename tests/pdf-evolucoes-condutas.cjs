const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const ts=require('typescript'),pdfLib=require('pdf-lib');
function load(repo,file,extra={}){const module={exports:{}};const context={module,exports:module.exports,URL,URLSearchParams,Blob,Uint8Array,crypto:require('crypto').webcrypto,console,...extra,require:p=>p==='pdf-lib'?pdfLib:{}};new Function(...Object.keys(context),ts.transpileModule(fs.readFileSync(repo+'/'+file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99}}).outputText)(...Object.values(context));return module.exports;}
(async()=>{for(const repo of [require('node:path').resolve(__dirname,'..')]){
 const copia=load(repo,'lib/copiar-condutas-colunas.ts');
 let d=copia.prepararCondutasPorColunas('Solicitar hemograma\r\n\r\nManter dieta\nReavaliar <Na> & K');
 assert.equal(d.quantidade,3);assert.equal(d.texto,'"Solicitar\nhemograma"\tManter dieta\t"Reavaliar <Na> &\nK"');assert.equal((d.html.match(/<td[ >]/g)||[]).length,3);assert.ok(d.html.includes('&lt;Na&gt; &amp;'));assert.equal((d.html.match(/<tr>/g)||[]).length,1);
 assert.equal(copia.prepararCondutasPorColunas('  \n').quantidade,0);
 let clipboard;
 const cp=load(repo,'lib/copiar-condutas-colunas.ts',{navigator:{clipboard:{writeText:async s=>{clipboard=s}}}});
 assert.equal(await cp.copiarCondutasPorColunas('Primeira\nSegunda'),2);assert.equal(clipboard,'Primeira\tSegunda');
 let saved,href,click=0;
 const localStorage={setItem:(k,v)=>saved={key:k,doc:JSON.parse(v)}};
 const aba={location:{},close:()=>{}};
 const abrir=load(repo,'lib/abrir-evolucoes-editaveis.ts',{window:{open:()=>aba,alert:()=>{}},localStorage});
 abrir.abrirEvolucoesEditaveis('evolucoes.pdf','EVOLUÇÕES UTI',[{heading:'LEITO 21',lines:['Texto de revisão']},{heading:'LEITO 22',lines:['Texto do segundo leito']}]);
 assert.ok(aba.location.href.startsWith('/evolucoes-editaveis?chave='));assert.equal(saved.doc.secoes[1].texto,'Texto do segundo leito');
 const gerador=load(repo,'lib/pdf-evolucoes-por-leito.ts');
 saved.doc.secoes[0].texto='CONDUTA EDITADA ANTES DE GERAR\n'+Array.from({length:95},(_,i)=>'REGISTRO '+String(i).padStart(3,'0')).join('\n');
 const bytes=await gerador.gerarEvolucoesPorLeitoPdf(saved.doc),pdf=await pdfLib.PDFDocument.load(bytes),form=pdf.getForm();
 assert.equal(pdf.getPageCount(),4);const campos=form.getFields();assert.equal(campos.length,12);
 const camposEvolucao=campos.filter(f=>f.getName().startsWith('evolucao_'));assert.equal(camposEvolucao.length,4);assert.ok(camposEvolucao.every(f=>!f.isReadOnly()&&f.isMultiline()));
 const texto=camposEvolucao.map(f=>f.getText()).join('\n');assert.ok(texto.includes('CONDUTA EDITADA ANTES DE GERAR'));assert.ok(texto.includes('REGISTRO 094'));assert.ok(texto.includes('Texto do segundo leito'));
 form.getTextField('evolucao_2_pagina_1').setText('EDITADO NO ARQUIVO PDF');
 const reaberto=await pdfLib.PDFDocument.load(await pdf.save());assert.equal(reaberto.getForm().getTextField('evolucao_2_pagina_1').getText(),'EDITADO NO ARQUIVO PDF');
 console.log(repo+': editor abre cópia, PDF multipágina editável reabre com edição salva e condutas viram uma linha de células');
}})().catch(e=>{console.error(e);process.exitCode=1});
