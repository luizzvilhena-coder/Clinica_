// Dados fictícios, sem identificação de paciente, unidade ou assinaturas.
const linhasHemo=[
 ['hemacias','Hemácias','1,76','milhões/mm³','4,50 milhões/mm³ a 6,10 milhões/mm³'],
 ['hb','Hemoglobina','5,0','g/dL','12,8 g/dL a 17,8 g/dL'],
 ['ht','Hematócrito','15,0','%','39 % a 53 %'],['vcm','VCM','85,2','fL','80 fL a 98 fL'],
 ['hcm','HCM','28,4','pg','24,3 a 33,2 pg'],['chcm','CHCM','33,3','g/dL','32 a 35 g/dL'],['rdw','RDW','16,6','%','12 % a 15 %'],
 ['leuco','Leucócitos','5.990','/mm³','3.600 /mm³ a 11.000 /mm³'],
 ['blastos','Blastos','0,0','%','0 /mm³ 0,0 % a 0,0 % 0 /mm³ a 0 /mm³'],
 ['neutrofilos','Segmentados','90,9','%','5.450 /mm³ 45,0 % a 70,0 % 1.500 /mm³ a 7.000 /mm³'],
 ['eosinofilos','Eosinófilos','0,2','%','10 /mm³ 0,0 % a 7,0 % 100 /mm³ a 500 /mm³'],
 ['basofilos','Basófilos','0,0','%','0 /mm³ 0,0 % a 3,0 % 0 /mm³ a 200 /mm³'],
 ['linfocitos','Linfócitos','5,0','%','300 /mm³ 20,0 % a 50,0 % 1.000 /mm³ a 4.500 /mm³'],
 ['monocitos','Monócitos','3,9','%','230 /mm³ 2,0 % a 10,0 % 100 /mm³ a 1.000 /mm³'],
 ['plaquetas','Plaquetas','117.000','/mm³','150.000 /mm³ a 450.000 /mm³'],['vpm','VPM','13,40','fL','7,5 fL a 11,2 fL'],['pdw','PDW','16,80','%','15,0 % a 17,0 %'],
]
const hemo=linhasHemo.map(([campo,nome,valor,unidade,ref])=>({campo,nome,valor,unidade,evidencia:`${nome}: ${valor} ${unidade} ${ref}`}))
const coleta='Material: Soro Coleta...: 11/12/2026 - 19:19'
const bio=[['calcio','CÁLCIO IÔNICO','1,12','mEq/L','05:51','1,09 a 1,30','1,02'],['creat','CREATININA','1,6','mg/dL','01:12','0,7 a 1,3','2,9'],['tfg','TAXA DE FILTRAÇÃO GLOMERULAR','63,6','ml/min/1,73m2','01:12','superior a 90','31,1'],['dhl','DESIDROGENASE LÁCTICA','740','U/L','01:12','120 a 246','349'],['magnesio','MAGNÉSIO','1,97','mg/dL','04:09','1,7 a 2,5','1,90'],['pcr','PROTEÍNA C REATIVA','66,78','mg/L','04:02','inferior a 5','55,50'],['potassio','POTÁSSIO','3,60','mEq/L','01:26','3,5 a 5,1','4,10'],['tgo','ASPARTATO AMINO TRANSFERASE (TGO/AST)','68','U/L','01:12','até 38','53'],['tgp','ALANINA AMINO TRANSFERASE (TGP)','38','U/L','01:26','até 41','30'],['ureia','UREIA','229','mg/dL','01:12','26 a 43','239']].map(([campo,nome,valor,unidade,hora,ref,ant])=>{
 const evidencia=`${nome}\n${coleta}\nMétodo: Automatizado Liberação: 12/12/2026 - ${hora}\nResultado: ${valor} ${unidade}`
 return {texto:evidencia+`\nValores de referência: ${ref}\nResultados anteriores: 10/12/2026 - ${ant}`,grupo:{evidenciaColeta:coleta,evidenciaLiberacao:`Liberação: 12/12/2026 - ${hora}`,amostra:'soro',exames:[{campo,nome,valor,unidade,evidencia}]}}
})
const tp='TEMPO DE PROTROMBINA\nMaterial: Plasma com citrato Coleta...: 11/12/2026 - 19:19\nMétodo: Coagulométrico Liberação: 12/12/2026 - 00:53\nValores de referência\nResultado.: 11,2 segundos 10,0 a 14,0 segundos\nAtividade.: 113 % 70 a 130 %\nINR.......: 0,94 Normal: 1,0 a 1,3\nUso de anticoagulante: 2,0 a 3,5'
const ttpa='TEMPO DE TROMBOPLASTINA PARCIAL ATIVADO (TTPa)\nMaterial: Plasma com citrato Coleta...: 11/12/2026 - 19:19\nMétodo: Coagulométrico Liberação: 12/12/2026 - 00:53\nValores de referência\nResultado.: 29 segundos 24 a 35 segundos\nRátio.....: 1,0 até 03 meses: 25 a 60 segundos'
const gruposCoag=[{evidenciaColeta:'Coleta...: 11/12/2026 - 19:19',evidenciaLiberacao:'Liberação: 12/12/2026 - 00:53',amostra:'plasma',exames:[{campo:'tp',nome:'TEMPO DE PROTROMBINA',valor:'11,2',unidade:'segundos',evidencia:tp},{campo:'tpAtividade',nome:'Atividade',valor:'113',unidade:'%',evidencia:tp},{campo:'inr',nome:'INR',valor:'0,94',unidade:'',evidencia:tp}]},{evidenciaColeta:'Coleta...: 11/12/2026 - 19:19',evidenciaLiberacao:'Liberação: 12/12/2026 - 00:53',amostra:'plasma',exames:[{campo:'ttpa',nome:'TEMPO DE TROMBOPLASTINA PARCIAL ATIVADO (TTPa)',valor:'29',unidade:'segundos',evidencia:ttpa},{campo:'ttpaRatio',nome:'Rátio',valor:'1,0',unidade:'',evidencia:ttpa}]}]
const texto='Liberação: 12/12/2026 - 00:18\nERITROGRAMA Valores de referência:\n'+hemo.map(e=>e.evidencia).join('\n')+'\nObservações: Anisocitose +\nEmissão: 12/12/2026 - 17:49\n'+tp+'\n'+ttpa+'\n'+bio.map(b=>b.texto).join('\n')
const resposta={coletas:[{evidenciaColeta:'',evidenciaLiberacao:'Liberação: 12/12/2026 - 00:18',amostra:'sangue',exames:hemo,observacaoHemograma:'Anisocitose +'},...gruposCoag,...bio.map(b=>b.grupo)],pendencias:[]}
module.exports={texto,resposta}
