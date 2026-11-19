const path=require('path'),fs=require('fs'),assert=require('assert/strict'),ts=require('typescript');
for(const r of [path.resolve(__dirname,'..')]){
 const s=fs.readFileSync(r+'/components/uti/importar-prontuario-p6.tsx','utf8');const ast=ts.createSourceFile('x.tsx',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let funcs={};for(const st of ast.statements)if(ts.isFunctionDeclaration(st)&&st.name)funcs[st.name.text]=st.getText(ast);
 const src=ts.transpileModule([funcs.isoDate,funcs.validarAdmissaoDefinitiva].join('\n')+'\nmodule.exports={isoDate,validarAdmissaoDefinitiva}',{compilerOptions:{module:1,target:99}}).outputText;const m={exports:{}};new Function('module','exports',src)(m,m.exports);const v=m.exports.validarAdmissaoDefinitiva;
 assert.ok(v({destino:'admissaoImportadaP6',data:'',local:'CTI'}));assert.ok(v({destino:'admissaoImportadaP6',data:'2026-11-19',local:''}));assert.equal(v({destino:'admissaoImportadaP6',data:'2026-11-19',local:'CTI'}),'');assert.equal(v({destino:'admissaoRascunhoP6'}),'');
 // Execute the actual admission branch and verify no duplicate is appended on retry.
 const fn=funcs.applyRows;const branch=fn.slice(fn.indexOf("    if (key==='admissaoImportadaP6')"),fn.indexOf("    if (key===",fn.indexOf("    if (key==='admissaoImportadaP6')")+10));let id=0;
 const apply=new Function('next','key','value','date','row','norm','novoId','for(let i=0;i<1;i++){'+ts.transpileModule(branch,{compilerOptions:{target:99}}).outputText+'}return next');
 let state={};for(let i=0;i<2;i++)state=apply(state,'admissaoImportadaP6','TEXTO TESTE','2026-11-19',{local:'CTI'},s=>s.toLowerCase(),()=>String(++id));assert.equal(state.admissoesP6.length,1);assert.equal(state.admissoesP6[0].data,'2026-11-19');
 const p=fs.readFileSync(r+'/components/uti/painel.tsx','utf8');assert.equal((p.match(/value="rosa">Rosa pastel/g)||[]).length,2);assert.ok(p.includes('dataset.p6Paleta=paleta'));assert.ok(p.includes("localStorage.setItem('uti-painel:paleta',valor)"));
 for(const f of ['components/uti/painel.tsx','components/uti/importar-prontuario-p6.tsx','components/uti/leito-card.tsx']){const d=ts.transpileModule(fs.readFileSync(r+'/'+f,'utf8'),{fileName:f,reportDiagnostics:true,compilerOptions:{module:1,target:99,jsx:4}}).diagnostics||[];assert.equal(d.filter(x=>x.category===1).length,0)}
 console.log(r+': rosa persistente, data/local obrigatórios, admissão definitiva sem duplicar e sintaxe passaram');
}
