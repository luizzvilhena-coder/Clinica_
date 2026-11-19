const fs=require('fs'),assert=require('assert/strict'),path=require('path'),ts=require('typescript');
function load(file,imports={}){const m={exports:{}};new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,p=>imports[p]||{});return m.exports}
for(const n of [path.resolve(__dirname,'..')]){
 const id=load(n+'/lib/identidade-condutas.ts');const h=load(n+'/components/uti/protocolos-avancados/historico-instrumentos.tsx',{'react':{createContext:()=>({})},'@/lib/identidade-condutas':id});
 const a={nomeCompleto:'TESTE 1',prontuario:'1'},b={nomeCompleto:'TESTE 2',prontuario:'2'};
 const r={id:'a',nome:'qSOFA',realizadoEm:'2026-11-18T22:00:00Z',resultado:'2 pontos',entradas:{a:'1',b:'2'}};
 const identidade=id.identidadeCondutas(1,'UTI',a);const salvo=h.incluirAvaliacao(a,1,'UTI',identidade,r);
 assert.equal(a.avaliacoesInstrumentosP6,undefined);assert.equal(salvo.avaliacoesInstrumentosP6[0].resultado,'2 pontos');assert.equal(h.incluirAvaliacao(b,1,'UTI',identidade,r),b);
 const relido=JSON.parse(JSON.stringify(salvo));assert.equal(relido.avaliacoesInstrumentosP6[0].realizadoEm,r.realizadoEm);assert.deepEqual(relido.avaliacoesInstrumentosP6[0].entradas,r.entradas);
 const novo=h.incluirAvaliacao(relido,1,'UTI',identidade,{...r,id:'b',resultado:'3 pontos'});assert.equal(novo.avaliacoesInstrumentosP6.length,2);assert.equal(h.incluirAvaliacao(novo,1,'UTI',identidade,r),novo);
 for(const f of ['components/uti/protocolos-avancados/EscoresDoLeito.tsx','components/uti/protocolos-avancados/historico-instrumentos.tsx','components/uti/leito-card.tsx']){const d=ts.transpileModule(fs.readFileSync(n+'/'+f,'utf8'),{fileName:f,reportDiagnostics:true,compilerOptions:{jsx:4,module:1,target:99}}).diagnostics||[];assert.equal(d.filter(x=>x.category===1).length,0)}
 const s=fs.readFileSync(n+'/components/uti/protocolos-avancados/EscoresDoLeito.tsx','utf8');assert.equal((s.match(/<SalvarInstrumento /g)||[]).length,3);assert.ok(s.includes('registro.ultimo?.entradas'));console.log(n+': histórico preservado, reabertura, data/resultado/respostas, isolamento de paciente e três tipos de calculadora passaram');
}
