const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('assert/strict');const cache={};function load(file){file=path.resolve(file);if(cache[file])return cache[file];const m={exports:{}};cache[file]=m.exports;new Function('module','exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:99}}).outputText)(m,m.exports,k=>k.startsWith('.')?load(path.resolve(path.dirname(file),k+'.ts')):require(k));return m.exports}
const {criteriosUti:defs}=load('components/uti/protocolos-avancados/criterios-uti.ts');assert.equal(defs.length,48);assert.deepEqual(defs.map(d=>d.proposta),Array.from({length:48},(_,i)=>i+1));assert.equal(new Set(defs.map(d=>d.name)).size,48);
for(const d of defs){assert.ok(d.source);assert.ok(d.items.length>=2);assert.equal(new Set(d.items.map(i=>i.key)).size,d.items.length);for(const i of d.items){assert.ok(i.choices.length>=2);for(const c of i.choices)assert.ok(Number.isFinite(c.points));}for(const values of [d.items.map(i=>i.choices[0].points),d.items.map(i=>i.choices.at(-1).points)]){const result=d.interpretar(values);assert.equal(typeof result,'string');assert.ok(result.length>12);assert.doesNotMatch(result,/undefined|NaN/);}}
const check=(id,values,pattern)=>{const d=defs.find(x=>x.proposta===id);assert.equal(values.length,d.items.length,'campos '+id);assert.match(d.interpretar(values),pattern,'resultado '+id)};
const cases=[
[1,[1,1,4],/tipo 5/],[2,[1,3,0],/estágio 3/],[3,[1,1,2,2,1],/suspeita de lesão tubular/],[4,[1,1,1,0],/compatíveis com rabdomiólise/],
[5,[3,0,2,1,1],/profunda.*hipotônica.*hipervolemia/],[6,[1,1,1,1,1,1],/compatíveis com SIADH/],[7,[1,1,1,0],/euvolêmica.*água livre.*aguda/],[8,[3,1,1],/grave/],
[9,[1,1,1],/compatíveis.*hipoxêmica/],[10,[1,1,1,1],/agudizada sobre crônica/],[11,[2,1,1,1],/Contexto de PAV.*suspeita/],[12,[1,1,1],/pneumonia aspirativa/],
[13,[1,1,1,1],/compatíveis.*cardiogênico/],[14,[1,0,1,1,1],/intermediário-alto/],[15,[1,1,1,0],/compatíveis.*DPOC/],[16,[1,0,0,1],/quase fatal/],
[17,[1,1,1],/compatíveis.*sepse/],[18,[1,1,1,1],/compatíveis.*choque séptico/],[19,[1,0,1,0,0,0],/SCAI C/],[20,[1,1,0,0],/choque hemorrágico/],
[21,[1,3,1],/obstrutivo.*pneumotórax/],[22,[1,0,0,0,0,1,1],/compatíveis.*anafilaxia/],[23,[1,1,1,0],/tipo 1/],[24,[1,1,1,1],/compatíveis.*tamponamento/],
[25,[0,0,0,1],/Suspeita de herniação/],[26,[0,1,1],/não convulsivo documentado/],[27,[1,1,3],/compatíveis.*isquêmico/],[28,[1,1,1,0],/compatíveis.*hemorragia intracerebral/],
[29,[1,1,0,1],/subaracnóidea aneurismática/],[30,[1,2,0],/compatíveis.*meningite bacteriana/],[31,[1,1,1,1,0,0,0,0],/encefalite provável/],[32,[1,1,1,1],/compatíveis.*encefalopatia associada/],
[33,[1,1,1,1,0],/CAD.*Faixa leve/],[34,[1,1,1,1],/quatro componentes.*hiperosmolar/],[35,[0,1,1],/nível 3/],[36,[1,1,0,0],/Forte suspeita.*crise adrenal/],
[37,[1,1,1,0,0,0,1],/TS1/],[38,[1,20,30,20,0,0,0,0,0,0,0,0,0,0,0,0],/70 pontos.*altamente sugestivo/],[39,[1,1,2,3,0,1],/realimentação grave/],[40,[3,1],/Hipocalemia grave/],
[41,[1,2,3,2,1],/8 pontos.*CIVD manifesta/],[42,[1,1,1,1],/compatíveis.*neutropenia febril/],[43,[1,1,1,0,0,1],/lise tumoral clínica/],[44,[1,1,1,1],/compatíveis.*insuficiência hepática aguda/],
[45,[1,1,0,2,0],/Atlanta grave/],[46,[1,1,1,0,1],/grau III/],[47,[3,1],/síndrome compartimental/],[48,[1,1,0,1],/fulminante/]
];cases.forEach(c=>check(...c));
// Discriminating cases: combined criteria, hierarchy, exclusion and diagnostic boundaries.
check(2,[0,0,0],/Não atinge/);check(2,[1,0,0],/estágio 1/);check(2,[0,2,0],/estágio 2/);check(2,[0,0,1],/estágio 3/);
check(6,[1,1,1,1,0,1],/não estabelece SIADH/);check(14,[1,1,0,0,0],/alto risco/);check(14,[1,0,0,0,0],/baixo risco/);check(14,[0,1,1,1,1],/não confirmado/);
check(17,[1,1,0],/não estabelece sepse/);check(18,[1,1,0,1],/não estabelece choque/);
check(19,[1,0,0,0,0,0],/SCAI A/);check(19,[1,1,0,0,0,0],/SCAI B/);check(19,[1,0,1,1,0,0],/SCAI D/);check(19,[1,0,1,1,1,1],/SCAI E.*parada/);
check(22,[1,1,1,0,0,0,0],/compatíveis.*anafilaxia/);check(22,[1,1,0,0,0,0,0],/não estabelece anafilaxia/);
check(23,[1,0,1,0],/Lesão miocárdica aguda/);check(27,[1,1,1],/não classificar/);
check(31,[1,1,1,0,0,0,0,0],/possível/);check(31,[0,1,1,1,1,1,1,1],/Critério maior não/);
check(33,[1,1,0,3,2],/Não preenche/);check(33,[1,1,1,1,2],/grave/);check(34,[1,1,0,0],/crise mista/);
check(35,[2,0,1],/nível 2/);check(35,[1,0,1],/nível 1/);check(37,[1,0,1,1,0,0,1],/TS2/);check(37,[1,0,1,1,1,0,1],/TS1/);
check(39,[0,3,3,3,1,1],/não preenchida/);check(39,[1,1,0,0,0,1],/realimentação leve/);check(39,[1,2,0,0,0,1],/realimentação moderada/);
check(41,[0,2,3,2,1],/não aplicável/);check(45,[1,0,0,2,1],/Menos de dois/);check(45,[1,1,0,0,0],/Atlanta leve/);check(45,[1,1,0,1,0],/moderadamente grave/);
check(46,[1,1,0,1,1],/suspeita/);check(47,[2,1],/sem PIA >20/);check(48,[0,1,1,1],/não estabelecido/);
// Use the existing calculator/history wiring, now with 72 diagnostic entries (24 existing +48).
let source=fs.readFileSync('components/uti/protocolos-avancados/EscoresDoLeito.tsx','utf8')+'\nexport const inventario=[...criterios.map(c=>c.name),nomeLight]';const mod={exports:{}};
new Function('module','exports','require',ts.transpileModule(source,{compilerOptions:{module:1,target:99,jsx:4}}).outputText)(mod,mod.exports,k=>k.startsWith('./')&&!/historico|calculadora-pps/.test(k)?load('components/uti/protocolos-avancados/'+k.slice(2)+'.ts'):{});
assert.equal(mod.exports.inventario.length,72);assert.equal(new Set(mod.exports.inventario).size,72);
console.log('OK: 48 critérios selecionáveis, 48 casos positivos, cenários discriminantes, estágios e catálogo de 72 instrumentos diagnósticos.');
const transpile=file=>ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:1,target:99,jsx:4}}).outputText;
const identidade={};new Function('exports',transpile('lib/identidade-condutas.ts'))(identidade);
const hist={};new Function('exports','require',transpile('components/uti/protocolos-avancados/historico-instrumentos.tsx'))(hist,k=>k==='react'?{createContext:()=>({})}:k==='@/lib/identidade-condutas'?identidade:{});
let paciente={nomeCompleto:'Paciente fictício',prontuario:'123'},idPaciente=identidade.identidadeCondutas(1,'UTI',paciente);
for(const [id,values] of cases){const def=defs.find(d=>d.proposta===id),entradas=Object.fromEntries(def.items.map((item,i)=>[item.key,String(item.choices.findIndex(c=>c.points===values[i])+1)]));const registro={id:'criterio-'+id,nome:def.name,entradas,resultado:def.interpretar(values),realizadoEm:'2026-11-22T12:00:00.000Z'};paciente=hist.incluirAvaliacao(paciente,1,'UTI',idPaciente,registro);}
const relido=JSON.parse(JSON.stringify(paciente));assert.equal(relido.avaliacoesInstrumentosP6.length,48);for(const salvo of relido.avaliacoesInstrumentosP6){assert.ok(salvo.realizadoEm);assert.ok(salvo.resultado);const def=defs.find(d=>d.name===salvo.nome),values=def.items.map(item=>item.choices[Number(salvo.entradas[item.key])-1].points);assert.equal(def.interpretar(values),salvo.resultado,'reabrir preserva resultado e respostas de '+def.name)}
console.log('OK: 48 avaliações salvas e reabertas com data, respostas e resultados preservados no histórico do paciente.');
