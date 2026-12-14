// Exemplo de regressão desidentificado: preserva estrutura, resultados e referências.
const hemo=`Hemácias: 2,65 milhões/mm³ 4,50 milhões/mm³ a 6,10 milhões/mm³
Hemoglobina: 7,6 g/dL 12,8 g/dL a 17,8 g/dl
Hematócrito: 22,9 % 39 % a 53 %
VCM: 86,4 fL 80 fL a 98 fL
HCM: 28,6 pg 24,3 fL a 33,2 pg
CHCM: 33,1 g/dL 32 g/dL a 35 g/dL
RDW: 14,6 % 12 % a 15 %
LEUCOGRAMA Valores de referência:
Leucócitos: 10.250 /mm³ 3.600 /mm³ a 11.000 /mm³
Blastos: 0,0 % 0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³
Promielócitos: 0,0 % 0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³
Mielócitos: 0,0 % 0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³
Metamielócitos: 0,0 % 0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³
Bastões: 0,0 % 0 /mm³ 0,0 % a 3,0 % 0 /mm³ a 300 /mm³
Segmentados: 75,3 % 7.720 /mm³ 45,0 % a 70,0 % 1.500 /mm³ a 7.000 /mm³
Eosinófilos: 7,0 % 720 /mm³ 0,0 % a 7,0 % 100 /mm³ a 500 /mm³
Basófilos: 0,2 % 20 /mm³ 0,0 % a 3,0 % 0 /mm³ a 200 /mm³
.Linfócitos: 13,1 % 1.340 /mm³ 20,0 % a 50,0 % 1.000 /mm³ a 4.500 /mm³
Linfócitos atípicos: 0,0 % 0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³
Monócitos: 4,4 % 450 /mm³ 2,0 % a 10,0 % 100 /mm³ a 1.000 /mm³
PLAQUETOGRAMA Valores de referência:
Plaquetas: 383.000 /mm³ 150.000 /mm³ a 450.000 /mm³
VPM: 11,50 fL 7,5 fL a 11,2 fL
PDW: 16,60 % 15,0 % a 17,0 %`
const rodape='Paciente....: PACIENTE FICTÍCIO\nCadastro: 08/12/2026 - 19:40\nEmissão.: 12/12/2026 - 22:53 Nº pág.: 1/6'
const coleta='Material: Soro Coleta...: 08/12/2026 - 19:41'
const bio=[
 ['AMILASE','67 U/L','Até 125 U/L','06/12/2026 - 71 | 02/12/2026 - 34 | 30/11/2026 - 65'],
 ['CÁLCIO IÔNICO','1,11 mEq/L','Adultos e crianças: 1,09 a 1,30 mEq/L\nRecém-nascidos até 24h: 1,10 a 1,46 mEq/L','06/12/2026 - 1,03 | 05/12/2026 - 1,13 | 04/12/2026 - 1,11'],
 ['COLESTEROL TOTAL','86 mg/dL','Ótimo: Inferior a 200 mg/dL\nModeradamente alto: 200 a 239 mg/dL\nAlto: Superior ou igual a 240 mg/dL',''],
 ['COLESTEROL HDL','11,0 mg/dL','0 a 20 anos (com ou sem jejum): Superior a 45 mg/dL\nAcima de 21 anos: Superior a 40 mg/dL',''],
 ['COLESTEROL LDL','43,24 mg/dL',`Valores de alvo terapêutico sugerido para categoria de risco cardiovascular
+----------------------+--------------------------------------------------+
| CATEGORIA DE RISCO META (COM OU SEM JEJUM) mg/dL |
| COLESTEROL LDL COLESTEROL NÃO-HDL |
| RISCO BAIXO INFERIOR A 130 mg/dL INFERIOR A 160 mg/dL |
| RISCO INTERMEDIARIO INFERIOR A 100 mg/dL INFERIOR A 130 mg/dL |
| RISCO ALTO INFERIOR A 70 mg/dL INFERIOR A 100 mg/dL |
| RISCO MUITO ALTO INFERIOR A 50 mg/dL INFERIOR A 80 mg/dL |
+----------------------+--------------------------------------------------+
- LDL e VLDL calculados a partir da Fórmula de Martin.`,''],
 ['TRIGLICERÍDEOS','270 mg/dL','Crianças 0 a 9 anos: Inferior a 75 mg/dL\nAcima de 20 anos: Inferior a 150 mg/dL','07/12/2026 - 288'],
 ['CREATININA','0,5 mg/dL','Homem: 0,7 a 1,3 mg/dL\nMulheres: 0,6 a 1,1 mg/dL\nRecém-nascidos até 30 dias: 0,40 a 1,40 mg/dL','07/12/2026 - 0,7 | 06/12/2026 - 0,7 | 05/12/2026 - 0,5'],
 ['LIPASE','66,27 U/L','De 13 a 60 U/L','06/12/2026 - 55,00 | 02/12/2026 - 22,40 | 30/11/2026 - 33,10'],
 ['MAGNÉSIO','2,02 mg/dL','1,7 a 2,5 mg/dL','07/12/2026 - 2,03 | 06/12/2026 - 2,33 | 05/12/2026 - 2,36'],
 ['POTÁSSIO','2,80 mEq/L','3,5 a 5,1 mEq/L','07/12/2026 - 3,20 | 06/12/2026 - 3,00 | 05/12/2026 - 3,10'],
 ['PROTEÍNA C REATIVA','61,66 mg/L','Inferior a 5 mg/L','07/12/2026 - 72,20 | 06/12/2026 - 83,70 | 05/12/2026 - 145,66'],
 ['UREIA','22 mg/dL','26 a 43 mg/dL','07/12/2026 - 22 | 06/12/2026 - 26 | 05/12/2026 - 28'],
]
const tfg=`TAXA DE FILTRAÇÃO
GLOMERULAR
> 90,0 ml/min/1,73m2
Valores de referência: Adultos maiores de 18 anos: superior a 90 mL/min/1,73 m2
Resultados anteriores: 07/12/2026 - > 90,0 | 06/12/2026 - > 90,0
- Após os 40 anos de idade, espera-se uma redução de cerca de 1 mL/min por ano.`
const texto=hemo+'\n'+rodape+'\n'+bio.map(([nome,valor,ref,anterior])=>nome+'\n'+coleta+'\nMétodo..: Automatizado Liberação: 09/12/2026 - 01:55\nResultado: '+valor+'\nValores de referência: '+ref+(anterior?'\nResultados anteriores: '+anterior:'')+(nome==='CREATININA'?'\n'+tfg:'')+'\nLiberado eletronicamente por PROFISSIONAL FICTÍCIO\n'+rodape).join('\n')
module.exports={texto,hemo,bio}
