const assert=require('node:assert/strict');
const root=process.env.LAB_TARGET_ROOT||process.cwd(),load=require('./helpers/carregar-ts.cjs')(root);
const {parseLabText,separarLaboratoriosPorData,resumirValoresLaboratorio}=load('lib/lab-history.ts');
// Dados sintéticos. Formato de colunas baseado no exemplo público e anonimizado do HAOC:
// https://www.hospitaloswaldocruz.org.br/wp-content/uploads/2017/02/orientacoes-acesso-portal-paciente.pdf (p. 5-6).
const formatos=[
 'CREATININA: 1,34 mg/dL',
 'CREATININA\nMaterial: Soro\nMétodo: Cinético\nData da coleta: 28/11/2026 06:00\nResultado: 1,34 mg/dL',
 'Creatinina......................: 1,34 mg/dL',
 'CREATININA, plasma\nMétodo: Cinético Colorimétrico\nRESULTADO | VALORES DE REFERÊNCIA\n1,34 mg/dL | Adultos: 0,70 a 1,30 mg/dL',
 'CREATININA\n[DATA DA COLETA: 28/11/2026 06:52]\nMATERIAL - SANGUE\nMÉTODO: CINÉTICO\nRESULTADO: 1,34 mg/dL',
 'CREATININA Data da coleta: 28/11/2026 06:52 Material: Soro Método: Enzimático Resultado: 1,34 mg/dL Valores de referência: 0,70 a 1,30 mg/dL',
 'CREATININA\nMaterial: soro\nMétodo: '+('Descrição técnica '.repeat(40))+'\nResultado: 1,34 mg/dL',
 'CREATININA\nRESULTADO\nCreatinina\nINTERVALO DE REFERÊNCIA\n1,34 mg/dL\n0,70 a 1,30 mg/dL',
 'CREATININA (mg/dL)\n1,34\nValor de referência: 0,70 a 1,30',
 'Creatinina sérica: 1,34 mg/dL\nResultado anterior: 0,90 mg/dL',
 'CREATININA\nRESULTADO\n1,34 mg/dL\nUREIA\nRESULTADO\n56 mg/dL',
 'CREATININA: 1,34 mg/dL\nCREATININA URINÁRIA\nResultado: 80 mg/dL',
];
let n=0;
for(const [i,f] of formatos.entries())for(const transformar of [s=>s,s=>s.replace(/\n/g,'\r\n'),s=>s.replace(/ /g,'\u00a0'),s=>s.replace(/ /g,'\t')]){
 const raw='Paciente: EXEMPLO SINTÉTICO\nNascimento: 01/01/1980\nProntuário: 999999\n'+transformar(f)+'\nAssinado eletronicamente por: PROFISSIONAL FICTÍCIO';
 assert.equal(parseLabText(raw).creat,'1,34','formato '+i);
 assert.match(resumirValoresLaboratorio(parseLabText(raw),false).text,/CR 1,34/);
 const blocos=separarLaboratoriosPorData(raw,2026,true);assert.equal(blocos.length,1,'bloco '+i);assert.equal(blocos[0].values.creat,'1,34');n++;
}
for(const raw of [
 'CREATININA\nAguardando resultado\nUREIA\nRESULTADO: 56 mg/dL',
 'CREATININA\nVALORES DE REFERÊNCIA\n0,70 a 1,30 mg/dL',
 'CREATININA\nVALORES DE REFERÊNCIA\n0,70 mg/dL',
 'CREATININA URINÁRIA\nResultado: 80 mg/dL',
 'CREATININA\nResultado anterior: 0,90 mg/dL',
 'CREATININA\nUREIA\nResultado: 56 mg/dL',
]){assert.equal(parseLabText(raw).creat,undefined,'não importar referência/histórico/outro exame: '+raw);n++;}
const completo='HEMOGLOBINA\nResultado: 9,2 g/dL\nHEMATÓCRITO\nResultado: 28 %\nLEUCÓCITOS\nResultado: 12.750 /mm³\nPLAQUETAS\nResultado: 130.000 /mm³\nCREATININA\nResultado: 1,34 mg/dL\nUREIA\nResultado: 56 mg/dL\nSÓDIO\nResultado: 131 mEq/L\nPOTÁSSIO\nResultado: 4,2 mEq/L';
for(const [k,v]of Object.entries({hb:'9,2',ht:'28',leuco:'12.750',plaquetas:'130.000',creat:'1,34',ureia:'56',sodio:'131',potassio:'4,2'}))assert.equal(parseLabText(completo)[k],v,k);n++;
const datas='CREATININA\nData da coleta: 27/11/2026 06:00\nResultado: 2,3 mg/dL\nUREIA\nData da coleta: 27/11/2026 06:00\nResultado: 80 mg/dL\nCREATININA\nData da coleta: 28/11/2026 06:00\nResultado: 1,34 mg/dL\nUREIA\nData da coleta: 28/11/2026 06:00\nResultado: 56 mg/dL';
const blocos=separarLaboratoriosPorData(datas,2026,true);assert.deepEqual(blocos.map(b=>[b.date,b.values.creat,b.values.ureia]),[['2026-11-27','2,3','80'],['2026-11-28','1,34','56']]);n++;
for(const texto of ['HB 9,2 HT 28 CR 1,34 UR 56 NA 131 K 4,2','HB: 9,2 | HT: 28 | CREAT: 1,34 | UREIA: 56 | NA: 131 | K: 4,2','HB 9,2 / HT 28 / CR 1,34 / UR 56 / NA 131 / K 4,2']){assert.equal(parseLabText(texto).creat,'1,34');assert.equal(parseLabText(texto).potassio,'4,2');n++;}
assert.equal(parseLabText('MG2+ 1,8 K+ 4,2').magnesio,'1,8');n++;
assert.equal(parseLabText('EAS: Hemácias 20 Leucócitos 100\n\nCREATININA 1,34').leuco,undefined);n++;
console.log('OK: '+n+' cenários de laudo bruto, colunas, pontilhados, Unicode, método longo, metadados, datas, resumo e proteção contra referência, histórico, urina e outro exame.');
