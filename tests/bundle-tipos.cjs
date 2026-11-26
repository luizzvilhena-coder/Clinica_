const ts=require('typescript'),path=require('path'),assert=require('assert/strict');
const file=ts.readConfigFile('tsconfig.json',ts.sys.readFile);if(file.error)throw Error(ts.flattenDiagnosticMessageText(file.error.messageText,'\n'));
const config=ts.parseJsonConfigFileContent(file.config,ts.sys,process.cwd());
const touched=new Set(['lib/bundle-uti.ts','lib/revisao-fluidos.ts','components/uti/sections/bundle-uti.tsx','components/uti/revisao-fluidos.tsx','components/uti/protocolo-glicemico.tsx','lib/revisao-dieta.ts','lib/revisao-profilaxias.ts','components/uti/revisao-dieta.tsx','components/uti/revisao-profilaxias.tsx','components/uti/calculadora-insensiveis.tsx','components/uti/sections/terapias.tsx'].map(p=>path.resolve(p)));
const program=ts.createProgram(config.fileNames,{...config.options,noEmit:true,incremental:false});
const errors=ts.getPreEmitDiagnostics(program).filter(d=>d.category===ts.DiagnosticCategory.Error&&d.file&&touched.has(path.resolve(d.file.fileName)));
if(errors.length)console.error(ts.formatDiagnosticsWithColorAndContext(errors,{getCanonicalFileName:p=>p,getCurrentDirectory:ts.sys.getCurrentDirectory,getNewLine:()=> '\n'}));
assert.equal(errors.length,0,'tipos dos arquivos alterados');
console.log('OK: TypeScript nos componentes e cálculos alterados.');
