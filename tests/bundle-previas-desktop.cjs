const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript')
const source=fs.readFileSync('lib/bundle-uti.ts','utf8')
const tsx=fs.readFileSync('components/uti/sections/bundle-uti.tsx','utf8')
assert.equal(ts.createSourceFile('bundle.ts',source,99,true,3).parseDiagnostics.length,0)
assert.equal(ts.createSourceFile('bundle.tsx',tsx,99,true,4).parseDiagnostics.length,0)
const m={};new Function('exports',ts.transpileModule(source,{compilerOptions:{module:1,target:99}}).outputText)(m)
const key='2026-11-24:Diurno'
const s={dietaVia:'Via Oral',dietaTipo:'Assistida',hidroVia:'venosa',hidroSol:'SF 0,9%',hidroVol:'1000',
 bps:'4',sedo:{fentanil:{on:true}},atbSim:true,atbs:[{nome:'Meropenem',data:'2026-11-23'}],
 p6Integracoes:{revisaoSedacao:'Reduzir',despertar:'Realizado',tre:'Realizado',resultadoTre:'Tolerado',dispositivos:[{nome:'CVC',data:'2026-11-21'}]},
 camIcu:[{data:'2026-11-24',turno:'Diurno',resultado:'Negativo'}],cabeceiraGraus:'30',
 bundleUtiP6:{plantoes:{[key]:{dados:{imsAtual:'0',imsAlvo:'2',glicemiaAtual:'180',protocoloInsulina:'Institucional',cabeceiraAlvo:'45'},contatoId:'1'}},contatos:{'1':{status:'Realizada',forma:'Telefone',horario:'17:00'}}}}
const p=m.previasBundleUti(s,key)
assert.ok(p['6'].some(x=>x.includes('Via Oral'))&&p['6'].some(x=>x.includes('SF 0,9%')))
assert.deepEqual(p['bundle-dor'],['Fentanil','BPS 4','Sedação: reduzir'])
assert.deepEqual(p['bundle-tre'],['Despertar realizado','TRE realizado · Tolerado'])
assert.deepEqual(p['bundle-delirium'],['CAM-ICU Negativo'])
assert.deepEqual(p['bundle-mobilizacao'],['IMS atual 0','IMS alvo 2'])
assert.deepEqual(p['bundle-dispositivos'],['CVC · 21/11'])
assert.deepEqual(p['21'],['Meropenem · D1 23/11'])
assert.deepEqual(p['bundle-glicemia'],['Glicemia 180 mg/dL','Protocolo definido'])
assert.deepEqual(p['bundle-cabeceira'],['Cabeceira 30°','Alvo 45°'])
assert.deepEqual(p['bundle-familia'],['Comunicação realizada · Telefone · 17:00'])
const sem=m.previasBundleUti({camIcu:[],p6Integracoes:{despertar:'Pendente',tre:'Pendente'}},key)
assert.deepEqual(sem['bundle-tre'],[])
assert.deepEqual(sem['bundle-delirium'],[])
assert.deepEqual(sem['bundle-familia'],[])
assert.match(tsx,/data-p6-profilaxia-sinal=\{s.tevSim\?'sim':'nao'\}/)
assert.match(tsx,/p6-bundle-pendente/)
const css=fs.readFileSync('app/globals.css','utf8')
assert.match(css,/desktop|Desktop/)
assert.match(css,/data-p6-bundle-card="true"/)
console.log('OK: previews do Bundle, alertas e TEV/LAMG em tablet/PC sem inferência')
