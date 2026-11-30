const fs=require('fs'),path=require('path'),ts=require('typescript'),assert=require('assert/strict');
function loader(root){const cache={};function load(f){f=path.resolve(root,f);if(cache[f])return cache[f].exports;const m={exports:{}};cache[f]=m;const source=fs.readFileSync(f,'utf8');const req=s=>{if(s==='react')return {};const p=s.startsWith('@/')?s.slice(2):path.relative(root,path.resolve(path.dirname(f),s));return load(p+'.ts')};new Function('module','exports','require',ts.transpileModule(source,{fileName:f,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(m,m.exports,req);return m.exports}return load;}
const texto=String.raw`|   |
| - |
&#x20; **NOME: PACIENTE TESTE**
**MÃE:**
**REG: 123456.7**
**DN: 21/03/1952**
**ID: 74 ANOS**
**ENT HOSP: 14/11/2026**
**ENT CTI: 15/11/2026**
## LEITO: 10
**PROCD: SALA VERMELHA**
**SUS: 000000000000000**
**HD: HSA FISHER 2**
**AMP:** &#x48;AS + ETILISTA
**MUC:** &#x43;ARBAMAZEPINA 200 MG (01 CP 08 E 20 H); RISPERIDONA 1 MG
**ALERGIAS: NEGA**
**HDA/ADMISSÃO:** PACIENTE COM QUEDA. RECEBO PACIENTE VIGIL, GLASGOW 15.
**EVOLUÇÃO:** PACIENTE DESORIENTADO, GLASGOW 14. AGUARDA MEDICAÇÃO INDISPONÍVEL.
**ANTIBIÓTICOS ATUAIS: CEFTRIAXONA + CLINDAMICINA (DI 17/11)**
**ANTIBIÓTICOS PRÉVIOS: SEM**
**AVALIAÇÃO ESPECIALIZADA:**
-**- AVALIAÇÃO DA NEUROCIRURGIA (15/11):** CD: MANTER CONTROLE DA PA.
**CONDIÇÃO CLÍNICA:** ( X ) GRAVE
**EXAME FÍSICO:**
**- GERAL:** AFEBRIL.\&#xA;**- NEURO:** GLASGOW 15.\&#xA;**- CARD:** PA 158 X 99 MMHG.
HI: AFEBRIL. LEUCO: 13.920>8.610
HB: 13 / HT: 36,9 / PLAQ: 172.000
**OUTROS EXAMES:**
\- TC DE CRÂNIO (14/11): HSA FISHER 2, SEM FRATURAS.
**PROBLEMAS ATIVOS:**
\- DEPENDÊNCIA DE NIPRIDE
\- HSA
**CONDUTAS:**
1. CUIDADOS INTENSIVOS
2. AGUARDO CULTURAS (17/11)
3. AGUARDA TRANSFERÊNCIA.
`;
for(const n of [path.resolve(__dirname,'..')]){const load=loader(path.resolve(n)),{lerAdmissaoRapida}=load('lib/admissao-rapida.ts');const rows=lerAdmissaoRapida(texto,2026);const find=k=>rows.find(r=>r.destino===k);assert.equal(find('nomeCompleto').valor,'PACIENTE TESTE');assert.equal(find('prontuario').valor,'123456.7');assert.equal(find('idade').valor,'74');assert.equal(find('admissaoHospital').valor,'2026-11-14');assert.equal(find('admissaoSetor').valor,'2026-11-15');assert.ok(find('reconciliacaoMedicamentosa').valor.startsWith('CARBAMAZEPINA'));assert.ok(find('antecedentes').valor.includes('HAS'));assert.equal(find('hdaP6').valor,'PACIENTE COM QUEDA.');assert.ok(find('admissaoImportadaP6').valor.startsWith('RECEBO'));assert.equal(find('admissaoImportadaP6').data,'2026-11-15');assert.ok(find('exameFisicoP6').valor.includes('GLASGOW 15'));assert.ok(find('evolucaoRascunhoP6').valor.includes('GLASGOW 14'));assert.equal(find('atbAtualP6').data,'2026-11-17');assert.equal(find('avaliacaoEspecialistaP6').especialidade,'Neurocirurgia');assert.ok(find('exameImagemP6').valor.includes('HSA'));assert.ok(find('condutasP6').valor.includes('3. AGUARDA TRANSFERÊNCIA.'));for(const row of rows)assert.equal(row.evidencia,texto.slice(row.inicio,row.fim).trim());console.log(n,rows.map(r=>r.destino).join(','));}

const load=loader(path.resolve(__dirname,'..')), {lerAdmissaoRapida}=load('lib/admissao-rapida.ts'),{formatarValorImportado}=load('lib/formatar-texto-importado.ts')
for(const titulo of ['MEDICAÇÕES EM USO','MEDICAMENTOS EM USO','MEDICAÇÕES HABITUAIS','MEDICAMENTOS DE USO CONTÍNUO','MUC','MEDICAÇÕES DOMICILIARES','RECONCILIAÇÃO MEDICAMENTOSA']){
 const original='NOME: PACIENTE TESTE\n\n'+titulo+':\n\n- LOSARTANA  50 MG\n\n\n- METFORMINA 850 MG\n\nALERGIAS: NEGA'
 const rows=lerAdmissaoRapida(original,2026),row=rows.find(r=>r.destino==='reconciliacaoMedicamentosa')
 assert.ok(row,titulo);assert.equal(formatarValorImportado(row.destino,row.valor),'- LOSARTANA 50 MG\n- METFORMINA 850 MG');assert.equal(row.evidencia,original.slice(row.inicio,row.fim).trim());assert.ok(rows.some(r=>r.destino==='alergias'));assert.ok(!rows.some(r=>r.destino==='prescManualP6'))
}
assert.equal(formatarValorImportado('hdaP6','  PACIENTE  VIGIL\n\nPA 100/60\n\n  FC 80 '),'PACIENTE VIGIL\nPA 100/60\nFC 80')
assert.equal(formatarValorImportado('prescManualP6','Nome: X\n\nVia: EV'),'Nome: X\n\nVia: EV')
console.log('OK: aliases de reconciliação, formatação compacta, linhas e evidência preservadas.')
