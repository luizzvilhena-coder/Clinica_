const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm'),ts=require('typescript');const repo=path.resolve(__dirname,'..');
(async()=>{const fonte=fs.readFileSync(repo+'/components/uti/leito-card.tsx','utf8');const start=fonte.indexOf('    const editarExportacao=');const end=fonte.indexOf("    window.addEventListener('uti:editar-exportar-conduta'",start);assert.ok(start>=0&&end>start);let dados={prontuario:'A',condutas:['ORIGINAL'],evolucaoRascunhoP6:'EVOLUÇÃO ORIGINAL'},ok;const ctx={numero:1,setor:'UTI',somenteLeitura:false,stateRef:{current:dados},identidadeCondutas:(n,s,d)=>d.prontuario,Date,update:fn=>{dados=fn(dados);ctx.stateRef.current=dados},confirmarSalvamento:async fn=>fn(dados)};vm.createContext(ctx);vm.runInContext(ts.transpileModule(fonte.slice(start,end)+';globalThis.editar=editarExportacao',{compilerOptions:{target:99}}).outputText,ctx);
const enviar=(identidade,texto)=>ctx.editar({detail:{numero:1,setor:'UTI',identidade,texto,confirmar:true,concluir:v=>ok=v}});
enviar('A','CONDUTA ESCRITA NO CELULAR\nSEGUNDA CONDUTA');await Promise.resolve();assert.equal(ok,true);const computador=JSON.parse(JSON.stringify(dados));assert.equal(computador.exportarCondutaP6.texto,'CONDUTA ESCRITA NO CELULAR\nSEGUNDA CONDUTA');enviar('A','EDITADO NO COMPUTADOR');await Promise.resolve();const celular=JSON.parse(JSON.stringify(dados));assert.equal(celular.exportarCondutaP6.texto,'EDITADO NO COMPUTADOR');assert.equal(dados.evolucaoRascunhoP6,'EVOLUÇÃO ORIGINAL');assert.deepEqual(dados.condutas,['ORIGINAL']);
for(const fora of [{setor:'Enfermaria'},{numero:2}]){
 ctx.editar({detail:{numero:1,setor:'UTI',identidade:'A',texto:'CRUZADO',...fora,concluir:()=>assert.fail('evento de outro leito')}});
}
ctx.somenteLeitura=true;enviar('A','BLOQUEADO');assert.equal(ok,false);assert.equal(dados.exportarCondutaP6.texto,'EDITADO NO COMPUTADOR');
ctx.somenteLeitura=false;ctx.confirmarSalvamento=async()=>{throw Error('offline')};ok=undefined;enviar('A','PENDENTE');await new Promise(resolve=>setImmediate(resolve));assert.equal(ok,false);
ok=undefined;dados={prontuario:'B'};ctx.stateRef.current=dados;enviar('A','EDIÇÃO ATRASADA DO PACIENTE A');assert.equal(ok,false);assert.equal(dados.exportarCondutaP6,undefined);
const painel=fs.readFileSync(repo+'/components/uti/painel.tsx','utf8'),editor=fs.readFileSync(repo+'/components/uti/evolucao-completa-resumo.tsx','utf8');assert.ok(!painel.includes('<ExportarCondutaResumo'));assert.ok(editor.includes("id:'excel',nome:'Exportar para Excel'"));
const modal=fs.readFileSync(repo+'/components/uti/exportar-excel-modal.tsx','utf8');
assert.ok(modal.includes('copiarCondutasPorColunas(texto)'));
assert.ok(!modal.includes('uti:editar-exportar-conduta'));
assert.ok(editor.includes('<ExportarExcelModal'));assert.ok(!editor.includes('Condutas para copiar ao Excel'));
console.log('Exportar conduta: mesmo campo nos dois sentidos, confirmação de salvamento, evolução preservada e edição antiga bloqueada em outro paciente.');})().catch(e=>{console.error(e);process.exitCode=1})

