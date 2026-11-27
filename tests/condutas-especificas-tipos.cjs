const ts=require('typescript'),path=require('path'),assert=require('node:assert/strict');
const cfg=ts.readConfigFile('tsconfig.json',ts.sys.readFile);const config=ts.parseJsonConfigFileContent(cfg.config,ts.sys,process.cwd());
const program=ts.createProgram(config.fileNames,{...config.options,noEmit:true,incremental:false});
const alvos=['lib/condutas-especificas/','components/uti/condutas-especificas.tsx','components/uti/dose-pediatrica-conduta.tsx','lib/acidobasico.ts','lib/etiologias-acidobasicas.ts','components/uti/sections/interpretacao-gasometria.tsx','components/uti/sections/evolucao-clinica-p6.tsx','app/api/condutas-especificas/route.ts','components/uti/navegacao-topicos.tsx'];
alvos.push('components/uti/evolucao-diaria.tsx','lib/evolucao-pediatrica.ts','lib/cabecalho-evolucao-p6.ts','lib/uti.ts','components/uti/documentos-evolucao-p6.tsx','components/uti/evolucao-completa-resumo.tsx','components/uti/pediatria-historico.tsx','components/uti/sections/identificacao.tsx');
const errors=ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error&&d.file&&alvos.some(p=>path.relative(process.cwd(),d.file.fileName).startsWith(p)));
if(errors.length)console.error(ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:p=>p,getCurrentDirectory:ts.sys.getCurrentDirectory,getNewLine:()=> '\n'}));
assert.equal(errors.length,0,'catálogo e consulta sem erros de tipos');console.log('OK: tipos do catálogo, interface, busca, API e navegação.');
