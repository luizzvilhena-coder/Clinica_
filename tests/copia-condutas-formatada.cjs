const fs=require('fs'),assert=require('assert/strict'),ts=require('typescript');
const comp=s=>ts.transpileModule(s,{compilerOptions:{target:99,module:1}}).outputText;
function modulo(repo,global={}){const m={exports:{}};new Function('module','exports','require','Blob',...Object.keys(global),comp(fs.readFileSync(repo+'/lib/copiar-condutas-colunas.ts','utf8')))(m,m.exports,()=>({}),Blob,...Object.values(global));return m.exports}
(async()=>{for(const repo of [require('node:path').resolve(__dirname,'..')]){
 let formatos,payload;const c=modulo(repo,{ClipboardItem:class{constructor(data){this.data=data}},navigator:{clipboard:{write:async items=>{payload=items[0].data}}}});
 const linhas=['SUPORTE INTENSIVO','SEGUIMENTO COM A EQUIPE','REAVALIAR <NA> & K','ACOMPANHAMENTO MULTIPROFISSIONAL','ELETROENCEFALOGRAMA']
 const entrada='- Suporte intensivo\r\n\r\n– Seguimento com a equipe\nReavaliar <Na> & K\nAcompanhamento\tmultiprofissional\nEletroencefalograma'
 const n=await c.copiarCondutasPorColunas(entrada,v=>formatos=v)
 assert.equal(n,linhas.length)
 assert.equal(formatos,true)
 assert.equal(await payload['text/plain'].text(),linhas.join('\t'))
 const html=await payload['text/html'].text()
 assert.equal((html.match(/<td[ >]/g)||[]).length,linhas.length)
 assert.equal((html.match(/<tr>/g)||[]).length,1)
 assert.match(html,/text-align:center/)
 assert.match(html,/vertical-align:middle/)
 assert.match(html,/white-space:normal/)
 assert.ok(html.includes('&lt;NA&gt; &amp;'))
 assert.ok(html.includes('ACOMPANHAMENTO MULTIPROFISSIONAL</td>'))
 assert.ok(html.includes('ELETROENCEFALOGRAMA</td>'))
 assert.doesNotMatch(html,/<br\b|[\r\n]|colspan|rowspan|width[=:]|height[=:]|font-(?:family|size|weight)/i)
 let texto
 const simple=modulo(repo,{navigator:{clipboard:{writeText:async t=>texto=t}}})
 await simple.copiarCondutasPorColunas(entrada,v=>formatos=v)
 assert.equal(formatos,false)
 assert.equal(texto,linhas.join('\t'))
 const saidas={}
 let evento
 const document={
  createElement:()=>({style:{},focus(){},select(){},remove(){}}),body:{appendChild(){}},
  addEventListener:(_,fn)=>{evento=fn},removeEventListener:()=>{evento=null},
  execCommand:()=>{evento({clipboardData:{setData:(k,v)=>{saidas[k]=v}},preventDefault(){}});return true}
 }
 const nativo=modulo(repo,{document,navigator:{}})
 await nativo.copiarCondutasPorColunas(entrada,v=>formatos=v)
 assert.equal(formatos,true)
 assert.equal(saidas['text/plain'],texto)
 assert.equal(saidas['text/html'],html)
 assert.equal(evento,null)
 console.log('OK. Uma célula por conduta, alinhamento central e palavras inteiras nos três modos de cópia.')
}})().catch(e=>{console.error(e);process.exitCode=1});
