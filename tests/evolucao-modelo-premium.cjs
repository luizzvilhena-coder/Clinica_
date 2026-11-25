const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript');
function load(file,imports={}){
 const exports={};
 new Function('exports','require',ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:1,target:99,jsx:4}}).outputText)(exports,p=>imports[p]||{});
 return exports;
}
const gaso=load('lib/gasometria.ts');
const lab=load('lib/lab-history.ts',{'./gasometria':gaso});
const escala=load('lib/escala-neurologica.ts');
const uti=load('lib/uti.ts',{'@/lib/lab-history':lab,'./preparos-infusao':{padraoInfusao:()=>({})},'./escala-neurologica':escala});
const {evolutionText}=load('components/uti/evolucao-plantao.tsx',{'@/lib/uti':uti,'@/lib/lab-history':lab,'@/lib/escala-neurologica':escala});
const base=()=>({...uti.createLeito(),estadoGeralP6:'grave',o2Sim:true,o2Interface:'Macro',o2Litros:'5',glasgowOcular:'4',glasgowVerbal:'2',glasgowMotora:'6',fc:'Normocárdico',pa:'Normotenso',temp:'38,9',tempStatus:'Febre',febreSim:true,dietaVia:'Zero',glicemia:'Euglicêmico',glicemiaValor:'144',evac:'nao'});
const s={...base(),dvaSim:true,dva:{noradrenalina:{on:true,conc:'',vazao:''},vasopressina:{on:true,conc:'',vazao:''},adrenalina:{on:false,vazao:'2'}},labHistory:[
 {date:'2026-11-23',values:{creat:'2,3',ureia:'112',potassio:'6,1'},text:'CR 2,3 | UR 112 | K 6,1'},
 {date:'2026-11-25',values:{creat:'4,6',ureia:'90',sodio:'131',leuco:'12.750',potassio:'4,0',outrosExames:[{nome:'Exame especial',valor:'reagente'}]},text:'CR 2,3 CR 4,6 UR 112 UR 90'}
],outrosLaboratorios:'CR 2,3 UR 112 K 6,1'};
const texto=evolutionText(s,'2026-11-25');
assert.match(texto,/HEMODINAMICAMENTE ESTÁVEL, EM USO DE NORADRENALINA E VASOPRESSINA/);
assert.doesNotMatch(texto,/USO DE ADRENALINA/);
assert.match(texto,/EM SUPORTE DE O2 POR MACRO A 5 L\/MIN/);
assert.match(texto,/GLASGOW 12 \(AO 4, RV 2, RM 6\)/);
assert.match(texto,/FEBRIL 38,9 °C/);
assert.match(texto,/CREATININA ELEVADA 4,6 \(MG\/DL\)/);
assert.match(texto,/UREIA ELEVADA 90 \(MG\/DL\)/);
assert.match(texto,/LEUCOCITOSE 12.750/);
assert.equal((texto.match(/CREATININA ELEVADA/g)||[]).length,1);
assert.doesNotMatch(texto,/2,3|112|HIPERCALEMIA|POTÁSSIO 4|K 4/);
assert.match(texto,/EXAMES SEM INTERPRETAÇÃO AUTOMÁTICA: EXAME ESPECIAL REAGENTE/);
for(const [status,temperatura,perfil] of [['Normotermia','36,5','AFEBRIL'],['Subfebril','37,7','SUBFEBRIL'],['Febre','38,9','FEBRIL'],['Hipotermia','34','HIPOTÉRMICO']]){
 assert.ok(evolutionText({...base(),tempStatus:status,temp:temperatura,febreSim:false,hipotermiaSim:false},'2026-11-25').includes(perfil+' '+temperatura+' °C'));
}
const mulher=evolutionText({...base(),sexo:'Feminino',tempStatus:'Hipotermia',temp:'34',febreSim:false,hipotermiaSim:true},'2026-11-25');
assert.match(mulher,/HIPOTÉRMICA 34 °C/);
const cru=evolutionText({...base(),outrosLaboratorios:'LAB 23/11/2026: CR 2,3 | K 6,1\nLAB 25/11/2026: CR 4,6 | NA 131'},'2026-11-25');
assert.match(cru,/CREATININA ELEVADA 4,6/);assert.doesNotMatch(cru,/2,3|HIPERCALEMIA/);
const normal=evolutionText({...base(),labHistory:[{date:'2026-11-25',values:{creat:'1,0',sodio:'140'},text:'CR 9 NA 120'}]},'2026-11-25');
assert.doesNotMatch(normal,/CREATININA ELEVADA|HIPONATREMIA|EXAMES SEM INTERPRETAÇÃO/);
const repetido=evolutionText({...base(),labHistory:[{date:'2026-11-25',values:{},text:'CR 2,3 CR 4,6'}]},'2026-11-25');
assert.equal((repetido.match(/CREATININA ELEVADA/g)||[]).length,1);assert.match(repetido,/4,6/);
const sng=evolutionText({...base(),sngSim:true,sngDebito:'1200',sngAspecto:'fecaloide',sngImplante:'2026-11-25'},'2026-11-25');
assert.match(sng,/REALIZADA PASSAGEM DE SNG COM DÉBITO DE 1200 ML DE CONTEÚDO FECALOIDE/);
console.log('OK: modelo corrido, drogas ativas, quatro perfis térmicos, Glasgow, O2, SNG, última coleta sem duplicação e exames sem interpretação.');
