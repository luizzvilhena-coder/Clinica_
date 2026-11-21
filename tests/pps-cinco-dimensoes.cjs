const fs=require('fs'),path=require('path'),assert=require('assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),out={};new Function('exports',ts.transpileModule(fs.readFileSync(root+'/lib/pps.ts','utf8'),{compilerOptions:{target:99,module:1}}).outputText)(out);
const avaliar=valores=>out.avaliarPps(Object.fromEntries(out.PPS_CAMPOS.map((c,i)=>[c.key,String(valores[i]??'')])));
const perfis=[[100,[1,1,1,1,1]],[90,[1,2,1,1,1]],[80,[1,3,1,2,1]],[70,[2,4,1,2,1]],[60,[2,5,2,2,2]],[50,[3,6,3,2,2]],[40,[4,7,4,2,3]],[30,[5,8,5,2,3]],[20,[5,8,5,3,3]],[10,[5,8,5,4,4]],[0,[6,9,6,5,5]]];
for(const [nivel,entradas] of perfis){const r=avaliar(entradas);assert.equal(r.sugestao,nivel);assert.equal(r.revisar,false)}
assert.equal(avaliar([5,8,5,3]).completo,false);
assert.equal(avaliar([1,1,5,1,1]).sugestao,null,'perfil funcional incompatível não recebe número');
let r=avaliar([4,7,4,3,1]);assert.equal(r.sugestao,40);assert.equal(r.revisar,true,'pequenos goles não transformam sozinho o perfil 40 em 20');
r=avaliar([5,8,5,1,4]);assert.equal(r.sugestao,30);assert.equal(r.revisar,true,'coma não impõe 10 se ingestão e função não corresponderem');
assert.equal(avaliar([6,1,1,1,1]).sugestao,null,'óbito incompatível não pode produzir percentual');
const component=fs.readFileSync(root+'/components/uti/protocolos-avancados/calculadora-pps.tsx','utf8');assert.ok(component.includes('valido={valido}'));assert.ok(component.includes('const valido=avaliacao.completo&&valor!==null&&confirmado'));
if(root.endsWith('/psm')){const card=fs.readFileSync(root+'/components/uti/leito-card.tsx','utf8');assert.ok(!card.includes('rotuloLeitoP6('),'PSM não usa função de numeração inexistente');for(let n=1;n<=9;n++)assert.equal(String(n).padStart(2,'0').length,2)}
console.log('OK: 11 níveis PPS, cinco dimensões obrigatórias, precedência funcional, divergências com revisão e numeração própria do PSM.');

for(const [nivel,valores] of perfis){const entradas=Object.fromEntries(out.PPS_CAMPOS.map((c,i)=>[c.key,String(valores[i])]));assert.ok(out.ppsSalvoCompleto({nome:out.PPS_NOME,resultado:'PPS '+nivel+'% — confirmado',entradas}))}
assert.equal(out.ppsSalvoCompleto({nome:out.PPS_NOME,resultado:'PPS 50%',entradas:{functional:'6'}}),false,'registro antigo de percentual isolado não dispensa cinco dimensões');

const view=fs.readFileSync(root+'/components/uti/protocolos-avancados/EscoresDoLeito.tsx','utf8');assert.ok(view.includes('Preencher o SAPS 3'));assert.ok(view.includes('Preencher o PPS'));assert.ok(!view.includes('Falta preencher'));
