const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript');
const comp=s=>ts.transpileModule(s,{compilerOptions:{target:99,module:1}}).outputText;
function modulo(repo,global={}){const m={exports:{}};new Function('module','exports','require','Blob',...Object.keys(global),comp(fs.readFileSync(repo+'/lib/copiar-condutas-colunas.ts','utf8')))(m,m.exports,()=>({}),Blob,...Object.values(global));return m.exports}
(async()=>{for(const repo of [require('node:path').resolve(__dirname,'..')]){
 let formatos,payload;const c=modulo(repo,{ClipboardItem:class{constructor(data){this.data=data}},navigator:{clipboard:{write:async items=>{payload=items[0].data}}}});
 const n=await c.copiarCondutasPorColunas('SUPORTE INTENSIVO\nSEGUIMENTO COM A EQUIPE\nREAVALIAR <Na> & K',v=>formatos=v);
 assert.equal(n,3);assert.equal(formatos,true);assert.equal(await payload['text/plain'].text(),'"SUPORTE\nINTENSIVO"\t"SEGUIMENTO COM A\nEQUIPE"\t"REAVALIAR <Na> &\nK"');
 const html=await payload['text/html'].text();assert.equal((html.match(/<td[ >]/g)||[]).length,3);assert.equal((html.match(/<tr>/g)||[]).length,1);assert.ok(html.includes('text-align:center'));assert.ok(html.includes('vertical-align:middle'));assert.ok(html.includes('white-space:normal'));assert.ok(html.includes('&lt;Na&gt; &amp;'));assert.ok(!/colspan|rowspan|width=|height=/.test(html));
 let texto;const simple=modulo(repo,{navigator:{clipboard:{writeText:async t=>texto=t}}});await simple.copiarCondutasPorColunas('A\nB',v=>formatos=v);assert.equal(formatos,false);assert.equal(texto,'A\tB');

 console.log(repo+': clipboard formatado, células independentes e aviso de fallback verificados');
}})().catch(e=>{console.error(e);process.exitCode=1});
