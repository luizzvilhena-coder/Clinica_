import type { ProtocoloConduta } from './types'

// Sínteses autorais para adultos; as diluições referem-se às apresentações descritas.
const revisadoEm = '2026-11-26'
const fonte = (titulo: string, url: string, ano: string) => ({ titulo, url, ano })
const fontes = {
  aki: fonte('KDIGO — Acute Kidney Injury, diretriz final', 'https://kdigo.org/wp-content/uploads/2016/10/KDIGO-2012-AKI-Guideline-English.pdf', '2012'),
  akiStatus: fonte('KDIGO — atualização AKI/AKD: situação editorial', 'https://kdigo.org/guidelines/acute-kidney-injury/', '2026'),
  furosemida: fonte('DailyMed — furosemida injetável, bula', 'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?audience=consumer&setid=71b48f4d-9936-448c-9e3a-33f1182e1039', '2026'),
  hipoNa: fonte('Society for Endocrinology — hiponatremia sintomática', 'https://www.endocrinology.org/media/xhrhxhxm/emergency-management-of-severe-and-moderately-severely-symptomatic-hyponatraemia-in-adult-patients-2022.pdf', '2022'),
  hipoNaRisco: fonte('CJASN — Treatment Guidelines for Hyponatremia: Stay the Course', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10843202/', '2024'),
  hiperEletr: fonte('Queensland Health — distúrbios eletrolíticos por excesso', 'https://www.health.qld.gov.au/clinical-practice/guidelines-procedures/medicines/safety/electrolyte-disturbances/hyper', '2026'),
  di: fonte('Society for Endocrinology — diabetes insípido descompensado', 'https://www.endocrinology.org/clinical-practice/clinical-guidance/arginine-vasopressin-deficiency-diabetes-insipidus/diabetes-insipidus-arginine-vasopressin-deficiency-information/', '2018'),
  ddavp: fonte('DailyMed — desmopressina 4 microgramas/mL, bula', 'https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=84dbb392-4535-4cbc-af60-75abb494f26e&type=display', '2026'),
  hipoK: fonte('NHS SPS — tratamento da hipocalemia aguda; atualização 24/11/2026', 'https://sps.nhs.uk/articles/hypokalaemia/', '2026'),
  hiperK: fonte('UK Kidney Association — hipercalemia no adulto', 'https://www.ukkidney.org/sites/default/files/FINAL%20VERSION%20-%20UKKA%20CLINICAL%20PRACTICE%20GUIDELINE%20-%20MANAGEMENT%20OF%20HYPERKALAEMIA%20IN%20ADULTS%20-%20191223.pdf', '2023'),
  resusEletr: fonte('Resuscitation Council UK — circunstâncias especiais, distúrbios eletrolíticos', 'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines', '2025'),
  hipoCa: fonte('Society for Endocrinology — hipocalcemia aguda', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5314808/', '2016 / adendo 2019'),
  hiperCa: fonte('Society for Endocrinology — hipercalcemia aguda', 'https://www.endocrinology.org/media/4277/emergency-guidance_acute-hypercalcaemia-in-adults.pdf', '2016'),
  zoledronico: fonte('DailyMed — ácido zoledrônico 4 mg/100 mL, bula', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=46c3a880-3723-45cf-979e-57ef6391662e', '2025'),
  hipoMg: fonte('NHS SPS — tratamento da hipomagnesemia aguda', 'https://sps.nhs.uk/articles/treating-acute-hypomagnesaemia-in-adults/', '2024'),
  hipoP: fonte('Worcestershire Acute Hospitals — hipofosfatemia, versão 6', 'https://apps.worcsacute.nhs.uk/KeyDocumentPortal/Home/DownloadFile/1560', '2025'),
  sevelamer: fonte('DailyMed — carbonato de sevelâmer, suspensão oral', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8ef0cb12-e9f6-4865-9158-02c8cc50a511', '2023'),
  acidose: fonte('SRLF/SFMU — diagnóstico e manejo da acidose metabólica', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6695455/', '2019'),
  bicar: fonte('BICARICU-2 — ensaio clínico randomizado', 'https://jamanetwork.com/journals/jama/fullarticle/2840824', '2025'),
  alcalose: fonte('North Central London NHS — acetazolamida em alcalose por furosemida', 'https://www.ncl-jointformulary.nhs.uk/chaptersSubDetails.asp?FormularySectionID=2&SubSectionID=A100&SubSectionRef=02.02.07', '2026'),
  acetazolamida: fonte('DailyMed — acetazolamida 500 mg injetável, bula', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=58093032-8480-4d0f-82be-92e643bdbea4', '2026'),
  acidBase: fonte('Think Kidneys/NHS — distúrbios ácido-base na lesão renal aguda', 'https://www.thinkkidneys.nhs.uk/aki/wp-content/uploads/sites/2/2016/02/AKI_Frontiers_Freebook.pdf', '2016'),
  niv: fonte('ERS/ATS — ventilação não invasiva na insuficiência respiratória aguda', 'https://publications.ersnet.org/lookup/doi/10.1183/13993003.02426-2016', '2017'),
  glicemia: fonte('SCCM — controle glicêmico no paciente crítico', 'https://www.sccm.org/clinical-resources/guidelines/guidelines/guidelines-on-glycemic-control-for-critically-ill', '2024'),
  insulina: fonte('DailyMed — insulina humana regular U-100, bula', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b519bd83-038c-4ec5-a231-a51ec5cc291f', '2025'),
  hipoG: fonte('JBDS — hipoglicemia hospitalar em adultos', 'https://abcd.care/sites/default/files/site_uploads/JBDS_Guidelines_Current/JBDS_01_Hypo_Guideline_with_QR_code_January_2023.pdf', '2023'),
  criseG: fonte('ADA/EASD/JBDS/AACE/DTS — crises hiperglicêmicas, consenso', 'https://link.springer.com/article/10.1007/s00125-024-06183-8', '2024'),
  dka: fonte('JBDS — cetoacidose diabética em adultos', 'https://abcd.care/sites/default/files/site_uploads/JBDS_Guidelines_Current/JBDS_02_DKA_Guideline_with_QR_code_March_2023.pdf', '2023'),
  hhs: fonte('JBDS — estado hiperosmolar, fluxo adulto', 'https://abcd.care/sites/default/files/site_uploads/JBDS_Guidelines_Current/JBDS_06_HHS_care_pathway_in_adults_2022.pdf', '2022'),
  tempestade: fonte('ETA/BTA/SfE/WEDS — consenso sobre tempestade tireotóxica', 'https://doi.org/10.1530/ETJ-26-0043', '2026'),
  ata: fonte('American Thyroid Association — hipertireoidismo, tabela 7', 'https://doi.org/10.1089/thy.2016.0229', '2016'),
  mixedema: fonte('ETA/BTA/SfE/WEDS — consenso sobre coma mixedematoso', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13452032/', '2026'),
  levo: fonte('DailyMed — levotiroxina liofilizada injetável, bula', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4e9adc35-3aba-4a0d-9c4e-7e7ee2ffdabd', '2026'),
  adrenal: fonte('Society for Endocrinology — crise adrenal', 'https://www.endocrinology.org/clinical-practice/clinical-guidance/adrenal-crisis/', '2020'),
  hidrocortisona: fonte('DailyMed — succinato de hidrocortisona, bula', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=386942d3-c75f-25f1-e063-6394a90a5af2', '2024'),
}
const insulinaDiluicao = 'Insulina regular U-100: 50 UI em SF 0,9% q.s.p. volume final de 50 mL (1 UI/mL); bomba e linha exclusiva conforme rotina de preparo do serviço.'
const hidroDiluicao = 'Succinato, frasco de 100 mg: reconstituir com 2 mL do diluente da bula (50 mg/mL); 50 mg = 1 mL. Injeção IV lenta: 100 mg em pelo menos 30 s, conforme produto. Infusão: SF 0,9% ou SG 5%, com concentração e estabilidade validadas para a apresentação.'

const protocolosRenalEndocrinoBase: ProtocoloConduta[] = [
  {
    id: 'lesao-renal-aguda', titulo: 'Lesão renal aguda', categoria: 'Renal e eletrólitos', aliases: ['LRA', 'IRA', 'Insuficiência renal aguda', 'Disfunção renal no paciente crítico'],
    contexto: 'Adulto com elevação aguda da creatinina e/ou oligúria. Estadiar pela creatinina basal e pelo débito urinário.',
    avaliacao: ['Rever volemia, perfusão, balanço, diurese horária, sedimento urinário e nefrotóxicos; excluir obstrução.', 'Dosar K, bicarbonato/pH e demais eletrólitos; revisar doses e modalidade de TRS.'],
    conduta: ['Corrigir causa e hipoperfusão; expansão apenas se indicada pela avaliação hemodinâmica, com reavaliação de congestão.', 'Acionar nefrologia. TRS urgente se distúrbio eletrolítico/acidobásico ou sobrecarga ameaçadores à vida e refratários; considerar quadro e tendência, além dos objetivos do cuidado.', 'Evitar dopamina renal; diurético não recupera a função renal. A atualização KDIGO 2026 estava em preparação editorial, não adotada como diretriz final.'],
    medicacoes: [{ nome: 'Furosemida — somente congestão com possibilidade de resposta', dose: '20–40 mg inicialmente em paciente não exposto; usuários crônicos podem necessitar dose maior individualizada.', via: 'IV', intervalo: 'Dose inicial; reavaliar em até 2 h antes de repetir/titular.', diluicao: 'Apresentação 10 mg/mL: 20–40 mg = 2–4 mL, IV lenta conforme bula; doses altas por infusão controlada.', observacoes: 'Não usar para prevenir LRA nem retardar TRS. Evitar na hipovolemia e anúria; monitorar eletrólitos, pressão e ototoxicidade.' }],
    alertas: ['Ureia ou creatinina isoladas não definem início da TRS.', 'A depuração estimada é pouco confiável durante mudança rápida da creatinina.'], fontes: [fontes.aki, fontes.akiStatus, fontes.furosemida], revisadoEm,
  },
  {
    id: 'hiponatremia', titulo: 'Hiponatremia', categoria: 'Renal e eletrólitos', aliases: ['Hiponatremia sintomática', 'SIADH'],
    contexto: 'Tratar primeiro a encefalopatia hiponatrêmica; em seguida estabelecer tonicidade, duração, volemia e etiologia.',
    avaliacao: ['Confirmar Na, glicemia/osmolalidade, sintomas, tempo de instalação; colher osmolalidade e Na urinários quando possível.', 'Identificar alto risco de desmielinização: Na muito baixo, alcoolismo, desnutrição, hipocalemia e hepatopatia avançada.'],
    conduta: ['Sintomas neurológicos importantes: bolus de NaCl 3% com Na após cada bolus; interromper quando houver melhora e aumento inicial de cerca de 4–6 mmol/L.', 'Limite usual: até 10 mmol/L nas primeiras 24 h e 8 mmol/L a cada 24 h seguintes. Alto risco: não exceder 8 mmol/L em qualquer 24 h; planejar margem abaixo do teto.', 'Vigiar diurese e Na frequentemente durante correção. Se ultrapassar limite: suspender correção e discutir relowering com água livre/SG 5% e desmopressina com especialista.'],
    medicacoes: [{ nome: 'Cloreto de sódio 3% — sintomas graves/moderadamente graves', dose: '150 mL em 20 min; repetir sob reavaliação clínica e do Na, até atingir resposta inicial.', via: 'IV', intervalo: 'Bolus condicionado à resposta; não programar repetições automáticas.', diluicao: 'Preferir solução pronta NaCl 3% (30 mg/mL; Na aproximadamente 513 mmol/L), sem diluição adicional. Se indisponível, preparo pela farmácia segundo protocolo institucional.', observacoes: 'Bolus não é indicado apenas pelo número do Na. Tratamento etiológico posterior: hipovolemia, SIADH e hipervolemia exigem planos distintos.' }],
    alertas: ['Reposição de K e aquarese também elevam Na; contar todas as fontes.', 'Fórmulas não substituem dosagens seriadas. Vaptanas não são tratamento da emergência sintomática.'], fontes: [fontes.hipoNa, fontes.hipoNaRisco], revisadoEm,
  },
  {
    id: 'hipernatremia', titulo: 'Hipernatremia', categoria: 'Renal e eletrólitos', aliases: ['Déficit de água livre', 'Diabetes insípido central'],
    contexto: 'Reposição de água e correção da causa, considerando choque, perdas atuais e cronicidade.',
    avaliacao: ['Avaliar Na/osmolalidade, glicemia, peso, volemia, balanço e perdas urinárias/digestivas; investigar diurese hipotônica.', 'Distinguir diabetes insípido central de diurese osmótica ou resistência renal à vasopressina.'],
    conduta: ['Se choque/hipoperfusão, restaurar circulação com cristaloide isotônico antes de corrigir déficit de água.', 'Preferir água enteral quando possível; alternativa IV: SG 5%, ajustado ao déficit, manutenção e perdas. Nunca administrar água estéril pura IV.', 'Na crônica ou de duração desconhecida, referência conservadora de queda ≤0,5 mmol/L/h e ≤10 mmol/L/24 h; medir Na a cada 4 h na fase inicial e ajustar. Casos agudos exigem especialista.'],
    medicacoes: [{ nome: 'Desmopressina — apenas diabetes insípido central confirmado/provável', dose: '1–2 microgramas na descompensação com diurese diluída excessiva.', via: 'IV; alternativa IM conforme apresentação/protocolo especializado.', intervalo: 'Reavaliar Na e diurese antes de nova dose; não repetir por relógio durante correção aguda.', diluicao: 'Apresentação IV de 4 microgramas/mL: 1–2 microgramas = 0,25–0,5 mL; bula dessa apresentação não requer diluição para diabetes insípido.', observacoes: 'Não trata diabetes insípido nefrogênico. Adequar água simultaneamente; risco de queda rápida do Na e retenção hídrica. Rever contraindicações da apresentação, especialmente disfunção renal.' }],
    alertas: ['A taxa de infusão depende do peso, déficit e perdas; não existe volume fixo universal.', 'Desmopressina e água em excesso podem converter hipernatremia em hiponatremia.'], fontes: [fontes.hiperEletr, fontes.di, fontes.ddavp], revisadoEm,
  },
  {
    id: 'hipocalemia', titulo: 'Hipocalemia', categoria: 'Renal e eletrólitos', aliases: ['Hipopotassemia'],
    contexto: 'Via enteral nos casos estáveis; IV se grave, sintomática, arritmia ou impossibilidade enteral.',
    avaliacao: ['ECG, K, Mg, função renal/diurese; revisar perdas e deslocamento intracelular.', 'Reposição reduzida e mais cautelosa na disfunção renal. Corrigir hipomagnesemia associada.'],
    conduta: ['Preferir soluções pré-diluídas e bomba. Repetir K após reposição e antes de novo ciclo, mais frequentemente em instabilidade.', 'Via periférica: concentração usual ≤40 mmol/L; velocidade usual até 10 mmol/h. Necessidade de maior concentração/velocidade requer UTI, acesso apropriado, ECG e protocolo local.'],
    medicacoes: [{ nome: 'Cloreto de potássio', dose: 'Inicial IV 20–40 mmol (mEq), conforme gravidade e função renal.', via: 'IV por infusão; nunca bolus.', intervalo: 'Reavaliar K antes de repetir; não há intervalo fixo seguro para todos.', diluicao: 'Exemplo periférico: 40 mmol em SF 0,9% q.s.p. 1.000 mL (40 mmol/L), até 250 mL/h = 10 mmol/h. Em restrição hídrica, preparo central específico do serviço.', observacoes: 'Prescrever mmol/mEq, concentração e velocidade. Não converter ampola em dose sem conferir: KCl 19,1% contém aproximadamente 2,56 mEq/mL; 10% aproximadamente 1,34 mEq/mL.' }],
    alertas: ['KCl concentrado IV direto pode causar parada cardíaca.', 'Monitorar ECG em hipocalemia grave/arritmia e reposições concentradas/rápidas; taxas de 20 mmol/h apenas com vigilância contínua e protocolo da UTI.'], fontes: [fontes.hipoK], revisadoEm,
  },
  {
    id: 'hipercalemia', titulo: 'Hipercalemia', categoria: 'Renal e eletrólitos', aliases: ['Hiperpotassemia'],
    contexto: 'Urgência se K ≥6,5 mmol/L, alteração eletrocardiográfica, fraqueza importante ou elevação rápida.',
    avaliacao: ['ECG urgente a partir de K ≥6; monitorização contínua se grave/ECG alterado. Excluir hemólise sem atrasar tratamento da instabilidade.', 'Dosar glicemia antes da insulina; rever LRA, fármacos e aportes.'],
    conduta: ['Três objetivos: proteger miocárdio, deslocar K e remover K. Cálcio não reduz potássio.', 'Suspender aportes/agentes causais; discutir diálise se refratária ou paciente dialítico. Reavaliar K em 1, 2, 4 e 6 h; glicemia por pelo menos 6 h após insulina.'],
    medicacoes: [
      { nome: 'Gluconato de cálcio 10% — alteração ECG', dose: '30 mL (3 g) em 10 min, conforme UKKA.', via: 'IV', intervalo: 'Reavaliar ECG e repetir se alterações persistirem/recorrerem.', diluicao: 'Solução 10%, IV lenta em acesso pérvio, conforme bula e compatibilidade local.', observacoes: 'Alternativa em PCR/peri-PCR: cloreto de cálcio 10%, 10 mL em 5 min, preferencialmente central. Não são equivalentes mL a mL; não misturar com bicarbonato.' },
      { nome: 'Insulina regular + glicose', dose: 'Insulina regular 10 UI + glicose 25 g em 15–30 min.', via: 'IV', intervalo: 'Uma administração inicial; nova dose somente após revisão de K/glicemia.', diluicao: 'Glicose 25 g = 250 mL de SG 10% ou 125 mL de SG 20%; conferir preparo de insulina com dupla checagem.', observacoes: 'Se glicemia inicial <126 mg/dL, UKKA orienta seguir com SG 10% a 50 mL/h por 5 h. Hipoglicemia tardia é frequente, sobretudo na LRA.' },
      { nome: 'Salbutamol — adjuvante', dose: '10–20 mg.', via: 'Nebulização', intervalo: 'Dose inicial; reavaliar resposta e tolerância.', diluicao: 'Usar apresentação para nebulização; completar com SF 0,9% ao volume de operação do nebulizador conforme bula.', observacoes: 'Não usar como monoterapia. Doses são superiores às usuais da broncodilatação; vigiar taquicardia/isquemia.' },
    ],
    alertas: ['Bicarbonato não é tratamento rotineiro isolado da hipercalemia.', 'Remoção corporal e controle da causa são necessários para evitar rebote.'], fontes: [fontes.hiperK, fontes.resusEletr], revisadoEm,
  },
  {
    id: 'hipocalcemia', titulo: 'Hipocalcemia', categoria: 'Renal e eletrólitos',
    contexto: 'Reposição IV na hipocalcemia sintomática ou grave, guiada preferencialmente por cálcio ionizado na UTI.',
    avaliacao: ['Cálcio ionizado, Mg, P, função renal, ECG e causa; não confiar somente em fórmulas de cálcio corrigido na doença crítica.', 'Sintomas de gravidade: tetania, convulsão, laringoespasmo, QT longo e arritmia.'],
    conduta: ['Corrigir Mg e causa simultaneamente. Monitorar ECG durante cálcio IV e repetir cálcio ionizado.', 'Na hipocalcemia persistente pode ser necessária infusão titulada e tratamento da deficiência de vitamina D/hipoparatireoidismo, com endocrinologia.'],
    medicacoes: [{ nome: 'Gluconato de cálcio 10%', dose: '10–20 mL (1–2 g do sal) em 10 min.', via: 'IV', intervalo: 'Repetir conforme sintomas/cálcio e ECG; não repetir automaticamente.', diluicao: 'Adicionar dose a 50–100 mL de SG 5% conforme protocolo SfE; administrar em 10 min. Documentar volume final real e apresentação.', observacoes: '10 mL contêm aproximadamente 2,2–2,3 mmol de Ca, conforme produto. Cloreto de cálcio é mais irritante e requer acesso central; não trocar gramas por gramas.' }],
    alertas: ['Evitar co-infusão com bicarbonato/fosfato. Cuidado em uso de digoxina.', 'Não aplicar grandes infusões de cálcio como rotina em paciente dialítico; individualizar com nefrologia.'], fontes: [fontes.hipoCa], revisadoEm,
  },
  {
    id: 'hipercalcemia', titulo: 'Hipercalcemia', categoria: 'Renal e eletrólitos',
    contexto: 'Hipercalcemia grave/sintomática requer expansão individualizada, investigação etiológica e terapia antirreabsortiva quando indicada.',
    avaliacao: ['Confirmar cálcio ionizado/total, volemia, função renal, P/Mg e ECG; colher PTH e investigar malignidade/medicamentos.', 'Revisar suplementos de cálcio/vitamina D e agentes causais.'],
    conduta: ['SF 0,9% IV para corrigir depleção, ajustado à congestão, idade e função renal; balanço e diurese frequentes.', 'Discutir diálise se hipercalcemia ameaçadora, refratária e/ou impossibilidade de hidratação na insuficiência renal.', 'Bisfosfonato exige tempo de resposta de dias. Tratamento pode incluir calcitonina/denosumabe conforme etiologia, gravidade, função renal e especialista.'],
    medicacoes: [{ nome: 'Ácido zoledrônico — hipercalcemia da malignidade/indicação especializada', dose: '4 mg.', via: 'IV', intervalo: 'Dose única; não repetir antes de 7 dias e sem nova avaliação.', diluicao: 'Apresentação pronta: 4 mg/100 mL (0,04 mg/mL); infundir por pelo menos 15 min. Não confundir com apresentação de 5 mg para osteoporose.', observacoes: 'Reidratar e avaliar função renal antes. Evitar solução com cálcio; monitorar hipocalcemia. Disfunção renal grave pode mudar a escolha do agente.' }],
    alertas: ['Diurético de alça não é terapia rotineira para baixar cálcio; reservar para sobrecarga.', 'Não aplicar esquema volumoso fixo a paciente congesto/anúrico.'], fontes: [fontes.hiperCa, fontes.zoledronico], revisadoEm,
  },
  {
    id: 'hipomagnesemia', titulo: 'Hipomagnesemia', categoria: 'Renal e eletrólitos',
    contexto: 'Reposição IV se grave/sintomática, arritmia ou impossibilidade enteral.',
    avaliacao: ['Mg, K, Ca, função renal, perdas e medicamentos; ECG se arritmia/tetania/convulsões.', 'A reserva intracelular pode continuar baixa após normalização sérica.'],
    conduta: ['Corrigir causa e distúrbios associados; reavaliar Mg após cada dose IV.', 'Na LRA, diálise ou DRC avançada, definir dose com especialista. Em disfunção renal leve/moderada, considerar redução inicial de 25–50%.'],
    medicacoes: [{ nome: 'Sulfato de magnésio — reposição, não protocolo de eclâmpsia/Torsades', dose: '5 g (aproximadamente 20 mmol de Mg) se grave/sintomática.', via: 'IV', intervalo: 'Infundir a 1–2 g/h; repetir somente após avaliação clínica/laboratorial.', diluicao: 'MgSO4 50%: 10 mL = 5 g. Diluir com SF 0,9% ou SG 5% a volume final de pelo menos 100 mL (≤5%) para veia periférica, em bomba.', observacoes: 'MgSO4 50% nunca IV puro. Vigiar PA, reflexos, ventilação e função renal. Esquemas de Torsades/eclâmpsia têm velocidades diferentes.' }],
    alertas: ['Dose em gramas de MgSO4 não equivale a gramas de magnésio elementar.', 'A reposição em excesso na LRA pode causar bloqueio neuromuscular e depressão respiratória.'], fontes: [fontes.hipoMg], revisadoEm,
  },
  {
    id: 'hipermagnesemia', titulo: 'Hipermagnesemia', categoria: 'Renal e eletrólitos',
    contexto: 'Gravidade depende de sintomas, função renal e velocidade de elevação, incluindo toxicidade iatrogênica do MgSO4.',
    avaliacao: ['ECG, reflexos, ventilação, PA, Mg/Ca e função renal; revisar infusões, laxantes e antiácidos.', 'Na gestante em MgSO4, envolver obstetrícia imediatamente.'],
    conduta: ['Suspender magnésio e suporte ABC. Cálcio antagoniza temporariamente toxicidade cardíaca/neuromuscular.', 'Promover excreção renal apenas se perfusão e função renal permitirem; evitar hidratação forçada no congesto/anúrico. Acionar nefrologia para diálise se grave, persistente ou com insuficiência renal.'],
    medicacoes: [{ nome: 'Gluconato de cálcio 10% — toxicidade sintomática', dose: '10 mL (1 g do sal; aproximadamente 2,2 mmol de Ca).', via: 'IV', intervalo: 'Em 5–10 min; repetir se necessário sob avaliação/ECG.', diluicao: 'Diluir em SF 0,9% conforme bula/protocolo da apresentação; acesso comprovadamente pérvio e administração lenta.', observacoes: 'Não reduz concentração de Mg e não substitui eliminação. Vigiar extravasamento e efeito transitório.' }],
    alertas: ['Perda de reflexos e depressão respiratória exigem intervenção imediata.', 'Hemodiálise pode ser necessária mesmo após melhora transitória com cálcio.'], fontes: [fontes.hiperEletr], revisadoEm,
  },
  {
    id: 'hipofosfatemia', titulo: 'Hipofosfatemia', categoria: 'Renal e eletrólitos',
    contexto: 'Reposição conforme valor, sintomas, via disponível e função renal; investigar realimentação e perdas.',
    avaliacao: ['Fósforo, Ca, K, Mg, função renal; avaliar fraqueza respiratória, hemólise, rabdomiólise e realimentação.', 'Conferir mmol de fosfato e carga de sódio/potássio da apresentação disponível.'],
    conduta: ['Preferir enteral se estável e possível. IV se grave (<0,3–0,32 mmol/L), sintomática ou sem via enteral.', 'Reavaliar P, Ca, K e Mg em 12 h na forma grave; reduzir dose em baixo peso e disfunção renal.'],
    medicacoes: [{ nome: 'Glicerofosfato de sódio — exemplo com 1 mmol de P/mL', dose: '20 mmol em hipofosfatemia com indicação IV; casos muito graves podem exigir 40 mmol/24 h, individualizados.', via: 'IV em bomba', intervalo: '20 mmol ao longo de 12 h; novo ciclo só após controle laboratorial.', diluicao: 'Protocolo WAHT: adicionar 20 mL (20 mmol) a 250 mL de SG 5% e infundir em 12 h (volume resultante aproximadamente 270 mL).', observacoes: 'Não substituir por fosfato de potássio ou outra concentração usando o mesmo volume. Não co-infudir cálcio; risco de precipitação, hipocalcemia e arritmia.' }],
    alertas: ['Não repor fosfato de rotina em toda CAD; corrigir deficiência clinicamente relevante.', 'Na síndrome de realimentação, ajustar aporte energético e tratar demais deficiências.'], fontes: [fontes.hipoP], revisadoEm,
  },
  {
    id: 'hiperfosfatemia', titulo: 'Hiperfosfatemia', categoria: 'Renal e eletrólitos',
    contexto: 'Distinguir excesso agudo por lise celular/intoxicação de retenção crônica na DRC.',
    avaliacao: ['Confirmar P, Ca ionizado, K, Mg e função renal; avaliar lise tumoral/rabdomiólise, hemólise e aportes.', 'Sintomas hipocalcêmicos, arritmia e LRA grave requerem avaliação urgente.'],
    conduta: ['Suspender fosfato e tratar causa. Hiperfosfatemia aguda intensa com LRA/hipocalcemia sintomática pode necessitar TRS.', 'Quelante enteral reduz absorção da dieta; não é resgate de lise tumoral ou substituto de diálise. Dieta e indicação de quelante devem ser revistas com nefrologia/nutrição.'],
    medicacoes: [{ nome: 'Carbonato de sevelâmer — indicação crônica em DRC, conforme nefrologia', dose: '800–1.600 mg por refeição como dose inicial de referência.', via: 'VO; sonda somente com formulação e compatibilidade validadas.', intervalo: '3 vezes/dia, junto às refeições; titular pela fosfatemia.', diluicao: 'Comprimido inteiro; não triturar para sonda. Pó de 0,8 g: suspender em pelo menos 30 mL de água; pó de 2,4 g: pelo menos 60 mL, conforme bula.', observacoes: 'Contraindicado em obstrução intestinal. Separar de fármacos com interação relevante; risco de lesão gastrointestinal.' }],
    alertas: ['Não corrigir hipocalcemia assintomática agressivamente quando P muito alto, pelo risco de precipitação; sintomas graves exigem decisão especializada.', 'A dose de quelante não é calculada somente pelo valor sérico isolado.'], fontes: [fontes.sevelamer, fontes.aki], revisadoEm,
  },
  {
    id: 'acidose-metabolica', titulo: 'Acidose metabólica', categoria: 'Renal e eletrólitos', aliases: ['Acidemia metabólica', 'Acidose láctica'],
    contexto: 'Tratar causa e perfusão. Bicarbonato tem uso selecionado; não normalizar pH automaticamente.',
    avaliacao: ['Gasometria, lactato, ânion gap corrigido pela albumina, K, função renal e compensação respiratória.', 'Investigar choque, CAD, perda de bicarbonato, LRA e intoxicações; distúrbios mistos podem exigir outro tratamento.'],
    conduta: ['Assegurar ventilação suficiente, perfusão e tratamento etiológico; bicarbonato pode gerar CO2 e piorar acidose se ventilação inadequada.', 'Discutir bicarbonato em acidemia metabólica pH ≤7,20 com LRA KDIGO 2–3 (população do BICARICU-2, PaCO2 ≤45 mmHg) ou perda de base mal tolerada. O ensaio não demonstrou redução de mortalidade, embora tenha reduzido uso de TRS.', 'TRS se acidemia refratária/ameaçadora e demais indicações clínicas; não aguardar esquema repetido de bicarbonato no paciente em deterioração.'],
    medicacoes: [{ nome: 'Bicarbonato de sódio — somente indicação selecionada', dose: 'Exemplo do BICARICU-2: solução 4,2%, 125–250 mL por infusão (62,5–125 mmol), com gasometria e reavaliação.', via: 'IV em bomba', intervalo: 'Infundir em 30 min; dosar gasometria em 1–4 h antes de novas infusões.', diluicao: '4,2% = 0,5 mmol/mL. Se partir de 8,4% (1 mmol/mL), diluição 1:1 com diluente compatível validado pela farmácia produz 4,2%. Linha separada de cálcio/catecolaminas.', observacoes: 'Regime de ensaio, não prescrição universal; no estudo máximo de 1.000 mL/24 h. Vigiar Na, Ca ionizado, K, volume e CO2.' }],
    alertas: ['Não aplicar rotineiramente na acidose respiratória, PCR ou CAD.', 'Bicarbonato não substitui controle da causa nem TRS quando indicada.'], fontes: [fontes.acidose, fontes.bicar], revisadoEm,
  },
  {
    id: 'alcalose-metabolica', titulo: 'Alcalose metabólica', categoria: 'Renal e eletrólitos', aliases: ['Alcalose pós-hipercápnica'],
    contexto: 'Distinguir depleção de cloro/volume de alcalose com congestão, excesso mineralocorticoide ou correção rápida da hipercapnia.',
    avaliacao: ['Gasometria, K, Mg, Cl, função renal; rever perdas gástricas, diuréticos e cloro urinário.', 'Avaliar volume antes de prescrever salina; hipocalemia perpetua alcalose.'],
    conduta: ['Na depleção de cloro/volume, repor SF 0,9% e KCl conforme déficit e tolerância. Reduzir perdas gástricas e rever diuréticos.', 'No congesto com alcalose por alça persistente, considerar acetazolamida com especialista após correção de K; monitorar pH/K/diurese.', 'Alcalemia extrema ou refratária com insuficiência renal pode exigir TRS.'],
    medicacoes: [{ nome: 'Acetazolamida — alcalose persistente selecionada; uso off-label', dose: '500 mg como dose IV de referência em protocolo especializado.', via: 'IV', intervalo: 'Dose diária, com reavaliação; até 3 dias no protocolo NHS citado, sem repetição automática.', diluicao: 'Frasco de 500 mg: reconstituir com pelo menos 5 mL de água para injetáveis; IV conforme bula da apresentação.', observacoes: 'Corrigir K antes; evitar em doença renal/hepática importante, acidose hiperclorêmica e hiponatremia/hipocalemia. Não há garantia de redução de tempo de VM.' }],
    alertas: ['A acetazolamida pode piorar hipocalemia e causar acidose.', 'Não administrar solução salina indiscriminadamente ao paciente hipervolêmico.'], fontes: [fontes.alcalose, fontes.acetazolamida, fontes.acidBase], revisadoEm,
  },
  {
    id: 'acidose-respiratoria', titulo: 'Acidose respiratória', categoria: 'Renal e eletrólitos', aliases: ['Hipercapnia', 'Acidose respiratória aguda sobre crônica'],
    contexto: 'O tratamento é restaurar ventilação alveolar e tratar a causa da hipoventilação.',
    avaliacao: ['Gasometria e compensação, nível de consciência, trabalho respiratório, oxigenação e causas: DPOC, sedativos, neuromuscular ou problema da VM.', 'Excluir obstrução/desconexão, auto-PEEP e pneumotórax no ventilado.'],
    conduta: ['Na exacerbação de DPOC com acidose (pH ≤7,35), considerar VNI bilevel quando apropriada e reavaliar precocemente.', 'Intubar/ajustar VM se falência de proteção de via aérea, hipoxemia/choque importantes, deterioração ou falha da VNI; não atrasar por tentativa prolongada.', 'Tratar broncoespasmo, intoxicação ou causa neuromuscular no protocolo específico. Evitar normalização abrupta da PaCO2 crônica.'],
    medicacoes: [],
    alertas: ['Não existe fármaco corretor universal nem indicação rotineira de bicarbonato.', 'Aumentar ventilação-minuto pode causar auto-PEEP/barotrauma; manter ventilação protetora e tratar a causa.'], fontes: [fontes.niv, fontes.acidBase], revisadoEm,
  },
  {
    id: 'alcalose-respiratoria', titulo: 'Alcalose respiratória', categoria: 'Renal e eletrólitos',
    contexto: 'Redução de PaCO2 por hiperventilação; pode coexistir com acidose metabólica e sepse.',
    avaliacao: ['Gasometria e distúrbios mistos; pesquisar hipoxemia, dor, sepse, TEP, doença neurológica, salicilato e ajuste excessivo da VM.', 'Não presumir ansiedade sem avaliar causa orgânica.'],
    conduta: ['Tratar causa e corrigir hipoxemia. No ventilado, revisar disparo, frequência e assincronia, preservando ventilação protetora.', 'Rever analgesia/sedação somente quando há indicação clínica; hiperventilação compensatória de acidose metabólica não deve ser suprimida.', 'Hiperventilação pode ter alvo temporário em herniação cerebral: seguir protocolo neurocrítico.'],
    medicacoes: [],
    alertas: ['Não usar reinalação em saco de papel no paciente crítico.', 'Não há medicação/diluição universal: a intervenção depende do diagnóstico causal.'], fontes: [fontes.acidBase, fontes.acidose], revisadoEm,
  },
  {
    id: 'hiperglicemia-uti', titulo: 'Hiperglicemia no paciente crítico', categoria: 'Endocrinologia', aliases: ['Controle glicêmico', 'Distúrbios do metabolismo da glicose'],
    contexto: 'Hiperglicemia persistente ≥180 mg/dL no adulto crítico, após excluir CAD/EHH.',
    avaliacao: ['Glicemia, K, nutrição, corticoide, função renal e HbA1c se pertinente; revisar interrupção de dieta.', 'Na instabilidade circulatória, confirmar valor com amostra venosa/arterial quando glicemia capilar não confiável.'],
    conduta: ['Preferir insulina IV por protocolo validado com ajuste explícito. Meta convencional de referência SCCM: 140–200 mg/dL; individualizar pelo serviço.', 'Monitorar em intervalos ≤1 h durante instabilidade e mudanças da infusão; ter resgate imediato da hipoglicemia.', 'Transição para SC após estabilização e planejamento nutricional; em DM1 preservar cobertura basal.'],
    medicacoes: [{ nome: 'Insulina humana regular', dose: 'Infusão titulada pelo algoritmo institucional e glicemias; não há taxa inicial única recomendada pela SCCM para todos os pacientes.', via: 'IV em bomba', intervalo: 'Contínua, com revisão pelo menos horária na fase instável.', diluicao: insulinaDiluicao, observacoes: 'Dose é em UI/h; não importar automaticamente 0,1 UI/kg/h da CAD. Disfunção renal, redução de corticoide e interrupção da dieta reduzem necessidade.' }],
    alertas: ['Evitar alvo intensivo 80–139 mg/dL de rotina, pelo risco de hipoglicemia.', 'Não prosseguir infusão sem glicemia e sem plano para interrupção de nutrição.'], fontes: [fontes.glicemia, fontes.insulina], revisadoEm,
  },
  {
    id: 'hipoglicemia', titulo: 'Hipoglicemia', categoria: 'Endocrinologia',
    contexto: 'Tratar imediatamente glicemia baixa, particularmente com sintomas ou alteração de consciência.',
    avaliacao: ['ABCDE e glicemia; suspender temporariamente insulina IV durante resgate e identificar causa.', 'Revisar insulina/sulfonilureia, jejum, sepse, insuficiência renal/hepática e adrenal.'],
    conduta: ['Paciente consciente com deglutição segura: 15–20 g de carboidrato rápido; repetir glicemia em 10–15 min.', 'Sem deglutição segura/jejum: glicose IV. Repetir glicemia em 10–15 min e novo resgate se necessário.', 'Após resgate, fornecer substrato de duração maior ou SG em infusão se jejum, com reavaliação; não retirar cobertura basal definitivamente no DM1.'],
    medicacoes: [
      { nome: 'Glicose — alternativa IV', dose: '20 g: 100 mL de SG 20% OU 200 mL de SG 10% em 15 min.', via: 'IV', intervalo: 'Reavaliar em 10–15 min e repetir conforme glicemia.', diluicao: 'Preferir bolsa pronta na concentração indicada; SG 10% = 0,1 g/mL; SG 20% = 0,2 g/mL.', observacoes: 'Confirmar acesso e vigiar extravasamento; medir resposta, não aplicar volume repetido sem controle.' },
      { nome: 'Glucagon — se sem acesso IV', dose: '1 mg.', via: 'IM', intervalo: 'Dose de resgate; obter acesso e reavaliar em 10–15 min.', diluicao: 'Reconstituir com o diluente do kit, conforme bula; não confundir com formulação nasal.', observacoes: 'Pode falhar em desnutrição, hepatopatia grave, álcool ou sulfonilureia; não atrasar glicose IV.' },
    ],
    alertas: ['Inconsciência: não oferecer líquido/alimento pela boca.', 'Sulfonilureia e insulina prolongada podem causar recorrência; manter observação e investigar necessidade de tratamento específico.'], fontes: [fontes.hipoG], revisadoEm,
  },
  {
    id: 'cetoacidose-diabetica', titulo: 'Cetoacidose diabética', categoria: 'Endocrinologia', aliases: ['CAD', 'Cetoacidose euglicêmica'],
    contexto: 'Deficiência de insulina com cetose e acidose; pode ocorrer com glicemia pouco elevada, especialmente com inibidor de SGLT2.',
    avaliacao: ['Glicose, β-hidroxibutirato, gasometria, K e função renal; identificar desencadeante.', 'Glicemia a cada 1–2 h e eletrólitos/pH/cetonas a cada 2–4 h, com maior frequência conforme gravidade.'],
    conduta: ['Iniciar cristaloide isotônico/balanceado conforme perfusão; adulto sem comprometimento cardíaco/renal: referência 500–1.000 mL/h nas primeiras 2–4 h. No idoso, cardiopata ou dialítico, pequenos bolus com reavaliação.', 'Se K <3,5 mmol/L: repor e adiar insulina até K >3,5. Repor K conforme controles, diurese e protocolo de segurança.', 'Quando glicemia <250 mg/dL: adicionar glicose 5–10% e reduzir insulina para 0,05 UI/kg/h, mantendo até resolução da cetose/acidose. Não usar só anion gap/cetonúria para declarar resolução.'],
    medicacoes: [
      { nome: 'Insulina regular', dose: '0,1 UI/kg/h; reduzir a 0,05 UI/kg/h quando glicemia <250 mg/dL, com glicose associada.', via: 'IV em bomba', intervalo: 'Contínua; titular por resposta metabólica.', diluicao: insulinaDiluicao, observacoes: 'Sem bolus rotineiro se infusão pode começar prontamente. Antes de iniciar verificar K; continuar cobertura basal e planejar sobreposição na transição SC.' },
      { nome: 'Glicose — após queda da glicemia ou CAD euglicêmica', dose: 'SG 5–10% titulado para permitir continuidade da insulina; JBDS usa SG 10% a 125 mL/h como referência inicial.', via: 'IV', intervalo: 'Contínua, ajustar à glicemia e balanço.', diluicao: 'Preferir bolsa pronta SG 10% (0,1 g/mL).', observacoes: 'Na CAD euglicêmica pode ser necessária desde o início. Somar ao aporte hídrico total.' },
    ],
    alertas: ['Bicarbonato e fosfato não são rotineiros. Bicarbonato pode ser considerado em acidemia extrema por intensivista, conforme consenso.', 'Suspender SGLT2 na crise. K pode cair rapidamente; insuficiência renal exige ajuste do plano.'], fontes: [fontes.criseG, fontes.dka, fontes.insulina, fontes.hipoK], revisadoEm,
  },
  {
    id: 'estado-hiperglicemico-hiperosmolar', titulo: 'Estado hiperglicêmico hiperosmolar', categoria: 'Endocrinologia', aliases: ['EHH', 'HHS', 'Estado hiperosmolar'],
    contexto: 'Hiperglicemia com hiperosmolalidade e desidratação; avaliar quadro misto com CAD.',
    avaliacao: ['Glicose, Na, K, osmolalidade, função renal, cetonas e pH; investigar infecção, IAM/AVC e omissão terapêutica.', 'Acompanhar osmolalidade e estado neurológico, além da glicemia; balanço e função cardíaca/renal.'],
    conduta: ['Reposição isotônica cautelosa e guiada pela perfusão; evitar quedas osmóticas rápidas. Referência de redução da osmolalidade: 3–8 mOsm/kg/h; Na não deve cair >10 mmol/L/24 h.', 'Insulina após avaliação da reposição volêmica e do K. Se há acidose/cetose significativa (quadro misto), seguir dose de CAD.', 'Adicionar glicose quando glicemia próxima de 250 mg/dL e continuar correção gradual. Revisar profilaxia de TEV e comorbidades.'],
    medicacoes: [{ nome: 'Insulina regular — EHH sem acidose/cetose significativa', dose: '0,05 UI/kg/h; na CAD/EHH misto, 0,1 UI/kg/h.', via: 'IV em bomba', intervalo: 'Contínua; revisar glicemia/osmolalidade e reduzir conforme resposta.', diluicao: insulinaDiluicao, observacoes: 'Adiar se K <3,5 mmol/L. Não usar bolus empírico nem tratar EHH como simples hiperglicemia isolada; evitar insulina precoce excessiva antes da reposição.' }],
    alertas: ['Elevação inicial do Na durante queda da glicose pode ser esperada e não indica automaticamente solução hipotônica.', 'Doença renal/cardíaca modifica volume e velocidade; risco de edema cerebral e sobrecarga.'], fontes: [fontes.criseG, fontes.hhs, fontes.insulina], revisadoEm,
  },
  {
    id: 'crise-tireotoxica', titulo: 'Crise tireotóxica', categoria: 'Endocrinologia', aliases: ['Tempestade tireoidiana', 'Tempestade tireotóxica', 'Tireotoxicose grave'],
    contexto: 'Diagnóstico clínico de tireotoxicose com descompensação sistêmica; tratar sem esperar todos os resultados.',
    avaliacao: ['ECG, função cardíaca, temperatura, TSH/T4/T3, glicose, eletrólitos e função hepática; procurar desencadeante.', 'Burch–Wartofsky/JTA auxiliam avaliação, sem substituir julgamento.'],
    conduta: ['Suporte intensivo, resfriamento e tratamento do precipitante. Avaliar função ventricular antes de betabloqueio.', 'Associar tionamida, corticoide e iodeto quando apropriado. Iodeto somente ≥1 h após tionamida.', 'Choque/miocardiopatia: betabloqueio pode precipitar colapso; preferir estratégia titulável definida com intensivista/endocrinologista. Refratariedade pode exigir terapias de resgate.'],
    medicacoes: [
      { nome: 'Tiamazol (metimazol)', dose: '60–80 mg/dia divididos, por exemplo 20 mg a cada 6 h (80 mg/dia).', via: 'VO/SNG', intervalo: '6/6 h no exemplo; reduzir após controle.', diluicao: 'Comprimido: sem diluição IV; para sonda, preparo enteral validado pela farmácia.', observacoes: 'Vigiar agranulocitose/hepatotoxicidade. Não inibe liberação de hormônio preformado em tireoidite destrutiva.' },
      { nome: 'Propiltiouracil — alternativa à tionamida acima', dose: 'Ataque 500–1.000 mg; depois 250 mg.', via: 'VO/SNG', intervalo: '4/4 h após ataque.', diluicao: 'Administração enteral; não possui diluição IV de rotina.', observacoes: 'Não associar às cegas ao tiamazol. Hepatotoxicidade grave favorece outra escolha; considerar gestação e etiologia com especialista.' },
      { nome: 'Propranolol — somente hemodinamicamente tolerado', dose: 'Referência 60–80 mg por dose em paciente estável; doses iniciais menores podem ser necessárias.', via: 'VO/SNG', intervalo: '4/4 h, titulado por FC e perfusão.', diluicao: 'Comprimido, sem diluição IV.', observacoes: 'Evitar em choque, disfunção sistólica importante, bloqueio ou broncoespasmo; avaliar alternativa IV de curta ação com monitorização.' },
      { nome: 'Hidrocortisona — esquema do consenso 2026', dose: '100 mg inicial, depois 50 mg.', via: 'IV', intervalo: '6/6 h após dose inicial.', diluicao: hidroDiluicao, observacoes: 'Monitorar glicose/K; reavaliar e reduzir após estabilização.' },
      { nome: 'Iodeto de potássio saturado (SSKI)', dose: '250 mg (0,25 mL de solução 1 g/mL; equivalente a 5 gotas somente se conta-gotas 0,05 mL/gota).', via: 'VO/SNG', intervalo: '6/6 h; iniciar ≥1 h após a tionamida.', diluicao: 'Diluir a dose em água/leite/suco conforme compatibilidade enteral. Conferir concentração e tamanho real da gota; Lugol não é equivalente gota a gota.', observacoes: 'Indicado em síntese aumentada selecionada; pouco útil em tireoidite destrutiva. Suspender após estabilização conforme endocrinologia.' },
    ],
    alertas: ['Evitar aspirina como antitérmico na crise.', 'Doses variam entre consensos; esquema de corticoide acima é do consenso conjunto de 2026.'], fontes: [fontes.tempestade, fontes.ata, fontes.hidrocortisona], revisadoEm,
  },
  {
    id: 'coma-mixedematoso', titulo: 'Coma mixedematoso', categoria: 'Endocrinologia', aliases: ['Hipotireoidismo grave descompensado'],
    contexto: 'Hipotireoidismo grave com alteração de consciência, hipotermia e disfunção orgânica; tratamento imediato na suspeita.',
    avaliacao: ['TSH/T4, cortisol antes do corticoide se não atrasar tratamento, glicemia, Na, gasometria e ECG; buscar precipitante.', 'Reavaliar ventilação, perfusão, temperatura e função cardíaca.'],
    conduta: ['Suporte de via aérea/ventilação quando necessário; aquecimento cauteloso, glicose e correção de distúrbios.', 'Administrar corticoide antes ou junto da reposição tireoidiana; tratar desencadeante.', 'Preferir levotiroxina IV inicial. T3 é opção especializada na ausência de resposta, considerando risco isquêmico/arrítmico.'],
    medicacoes: [
      { nome: 'Levotiroxina', dose: 'Ataque IV 200–400 microgramas; considerar 100–200 microgramas em idoso, baixo peso ou cardiopatia. Manutenção IV: cerca de 75% de 1,6 micrograma/kg/dia (aproximadamente 1,2 micrograma/kg/dia).', via: 'IV inicialmente', intervalo: 'Ataque único; manutenção a cada 24 h, ajustada à resposta.', diluicao: 'Bula do produto liofilizado citado: reconstituir com 5 mL de SF 0,9%; frasco 100/200/500 microgramas resulta em aproximadamente 20/40/100 microgramas/mL. Não adicionar a outras soluções IV.', observacoes: 'Confirmar bula do produto adquirido; preparados líquidos diferem. Dose é em microgramas, não mg. Monitorar ECG/T4 e reduzir exposição na cardiopatia.' },
      { nome: 'Hidrocortisona', dose: '100 mg inicial, depois 50 mg.', via: 'IV', intervalo: '6/6 h; alternativa 200 mg/24 h em infusão.', diluicao: hidroDiluicao, observacoes: 'Manter até excluir insuficiência adrenal e reavaliar necessidade; não aguardar cortisol para iniciar se instável.' },
    ],
    alertas: ['Absorção enteral pode ser imprevisível; alternativa VO/SNG deve ser definida com endocrinologia se IV indisponível.', 'Reposição excessiva pode causar IAM/arritmia. TSH não é marcador de resposta imediata.'], fontes: [fontes.mixedema, fontes.levo, fontes.hidrocortisona], revisadoEm,
  },
  {
    id: 'crise-adrenal', titulo: 'Insuficiência adrenal aguda / crise adrenal', categoria: 'Endocrinologia', aliases: ['Crise addisoniana', 'Transtornos da glândula adrenal'],
    contexto: 'Suspeitar em choque inexplicado, hiponatremia/hipoglicemia, sintomas digestivos e exposição/retirada de corticoides.',
    avaliacao: ['Cortisol/ACTH antes do tratamento se possível sem atraso, glicemia, Na, K, função renal e precipitante.', 'Investigar insuficiência adrenal prévia e retirada/interrupção de esteroide.'],
    conduta: ['Não atrasar hidrocortisona por confirmação laboratorial.', 'Reidratar com SF 0,9% e reavaliar pressão, congestão e Na; corrigir hipoglicemia. Volume inicial depende da perfusão e comorbidades.', 'Tratar causa precipitante; endocrinologia para redução do estresse e esquema de manutenção após recuperação.'],
    medicacoes: [{ nome: 'Hidrocortisona (succinato)', dose: '100 mg imediatamente; depois 200 mg/24 h.', via: 'IV; IM se acesso IV indisponível.', intervalo: 'Manutenção por infusão contínua OU 50 mg IV/IM a cada 6 h.', diluicao: hidroDiluicao, observacoes: 'Na infusão contínua documentar massa total/volume final e velocidade para 200 mg em 24 h, conforme estabilidade da apresentação. Com dose alta usualmente não há necessidade inicial de fludrocortisona.' }],
    alertas: ['Recuperação da retenção de água pode acelerar correção do Na: monitorar frequentemente.', 'Crise adrenal e choque séptico podem coexistir; não encerrar investigação após corticoide.'], fontes: [fontes.adrenal, fontes.hidrocortisona], revisadoEm,
  },
]

// Complementos após comparar apenas os trechos terapêuticos do exemplar enviado.
// As recomendações atuais prevalecem quando há diferenças de regime no tratado.
const tratado = (capitulo:string,paginas:string) => fonte('Tratado de Medicina Intensiva AMIB–SPCI, cap. '+capitulo+', p. '+paginas+' — referência bibliográfica do exemplar fornecido','https://amib.org.br/publicacoes-amib/tratado-de-medicina-intensiva/','2025')
type ComplementoRenal = Partial<Pick<ProtocoloConduta,'conduta'|'medicacoes'|'alertas'|'fontes'>>
const complementosRenais:Record<string,ComplementoRenal>={
  'lesao-renal-aguda':{
    conduta:['Após desobstrução urinária, vigiar diurese pós-obstrutiva e perdas de Na/K/Mg; reposição deve seguir volume, perfusão e controles, sem substituir automaticamente toda a urina por um volume fixo. Se causa intrínseca permanece incerta ou função não recupera, discutir investigação dirigida e eventual biópsia com nefrologia.'],
    fontes:[tratado('71','843–849')],
  },
  hiponatremia:{
    medicacoes:[{nome:'Desmopressina — resgate de sobrecorreção, com especialista',dose:'2 microgramas IV quando selecionada para controlar aquarese e interromper elevação excessiva do Na.',via:'IV',intervalo:'Não repetir em intervalo menor que 8 h; cada dose depende de Na e diurese.',diluicao:'Exemplo da apresentação 4 microgramas/mL: 0,5 mL = 2 microgramas; usar a apresentação parenteral e preparo da bula. Não converter a dose para spray nasal.',observacoes:'Uso fora de bula para sobrecorreção. Suspender o tratamento corretor e discutir água livre/SG 5% para relowering. Exige controle frequente de Na, balanço e diurese; pode causar retenção hídrica/queda excessiva do Na. Não é rotina em toda hiponatremia.'}],
    alertas:['Vigiar aquarese após recuperar volemia, suspender tiazídico ou tratar deficiência de cortisol: a autocorreção pode exceder o previsto mesmo após suspender salina. Não usar desmopressina sem controle da água administrada.'],
    fontes:[tratado('69','831–832'),fonte('ESE/ESICM/ERA — hiponatremia, seção 7.5: sobrecorreção','https://academic.oup.com/ejendo/article/170/3/G1/6668028','2014'),fontes.ddavp],
  },
  hipocalemia:{
    medicacoes:[{nome:'Cloreto de potássio enteral — alternativa no paciente estável',dose:'Hipocalemia leve: 24 mmol (mEq) por dose; moderada: 24–36 mmol por dose, reduzidos conforme função renal.',via:'VO/sonda com absorção preservada e apresentação apropriada.',intervalo:'Leve: até 2–3 vezes/dia; moderada: até 3–4 vezes/dia, condicionadas a nova dosagem e perdas. Não somar automaticamente à reposição IV.',diluicao:'Exemplo de solução oral de KCl 7,5%: aproximadamente 1 mmol/mL; 24 mmol correspondem a 24 mL. Conferir rótulo e diluição enteral do produto. Não usar ampola injetável no lugar do xarope sem validação farmacêutica.',observacoes:'Administrar com/após alimentação; doses grandes causam intolerância gastrointestinal. Evitar se íleo/absorção insuficiente ou necessidade de correção imediata; não triturar comprimido de liberação modificada.'}],
    alertas:['O tratado descreve reposições concentradas de KCl, que não devem ser extrapoladas para acesso periférico de rotina. Concentração, acesso e velocidade continuam sujeitos às barreiras de segurança indicadas acima.'],
    fontes:[tratado('69','833'),fontes.hipoK],
  },
  hipercalemia:{
    medicacoes:[{nome:'Ciclossilicato de zircônio sódico — remoção enteral adjuvante',dose:'10 g por dose na fase inicial, se selecionado e disponível.',via:'VO; via por sonda somente após confirmar compatibilidade do produto.',intervalo:'3 vezes/dia por até 48 h no esquema da bula citada; reavaliar K antes de manutenção. Paciente em hemodiálise tem regime próprio.',diluicao:'Suspender o conteúdo do sachê em aproximadamente 45 mL de água; mexer e ingerir imediatamente. Enxaguar o copo para completar a dose. Não administrar por via IV.',observacoes:'Não substitui cálcio, insulina/glicose ou diálise na emergência ameaçadora. Separar outros fármacos orais por pelo menos 2 h. Evitar em obstrução/constipação grave; vigiar edema/carga de sódio e hipocalemia.'}],
    fontes:[tratado('69','833–834'),fonte('DailyMed — Lokelma: fase de correção, preparo e interações','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8833d6e6-33ab-4ea9-b78f-3ec30a904ef8','2024; consulta 2026')],
  },
  hipocalcemia:{
    medicacoes:[{nome:'Gluconato de cálcio — infusão após resgate se hipocalcemia persiste',dose:'Referência de manutenção: 1,1–2,2 mmol de cálcio elementar/h, titulados pelo cálcio ionizado e sintomas.',via:'IV em bomba, acesso pérvio; ECG conforme gravidade.',intervalo:'Contínua até a causa ser tratada e o cálcio estabilizar; repetir cálcio ionizado para ajustar.',diluicao:'Exemplo calculado para o alvo SfE: 100 mL de gluconato 10% (10 g do sal; aproximadamente 22 mmol de Ca) + 900 mL de SF 0,9% ou SG 5% = 1.000 mL FINAIS, aproximadamente 22 mmol/L. A 50–100 mL/h fornece 1,1–2,2 mmol/h. Conferir cálcio elementar real do produto com a farmácia.',observacoes:'Não é uma segunda carga rápida. Na insuficiência renal avançada/diálise, hiperfosfatemia ou congestão, definir preparo e indicação com nefrologia. Não co-infundir com fosfato/bicarbonato; vigiar extravasamento.'}],
    fontes:[tratado('69','834–835'),fonte('Society for Endocrinology — adendo de equivalência e manutenção do cálcio','https://pmc.ncbi.nlm.nih.gov/articles/PMC8117371/','2019')],
  },
  hipercalcemia:{
    conduta:['Na hipercalcemia grave da malignidade, calcitonina pode fazer a ponte enquanto o antirreabsortivo age. Escolher bisfosfonato OU denosumabe conforme etiologia, rim, tratamento anterior e disponibilidade; não somar todos os agentes automaticamente.'],
    medicacoes:[
      {nome:'Calcitonina de salmão — redução rápida temporária',dose:'4 UI/kg por dose; resposta insuficiente em 1–2 dias pode justificar 8 UI/kg por dose com especialista.',via:'SC ou IM.',intervalo:'Inicialmente 12/12 h; limitar o curso a 48–72 h por taquifilaxia no contexto de hipercalcemia da malignidade.',diluicao:'Apresentação de referência 200 UI/mL, pronta para SC/IM, sem diluição. Conferir concentração; se volume >2 mL, a bula prefere IM com divisão dos locais.',observacoes:'Não usar apresentação nasal como resgate. Vigiar hipocalcemia e hipersensibilidade a salmão. Não substitui hidratação individualizada nem antirreabsortivo quando indicado.'},
      {nome:'Pamidronato — alternativa ao zoledrônico em indicação oncológica',dose:'60–90 mg; na hipercalcemia grave da malignidade, referência de bula 90 mg.',via:'IV em linha exclusiva.',intervalo:'Dose única em 2–24 h; infusão mais longa pode reduzir toxicidade renal. Não repetir antes de 7 dias e nova avaliação.',diluicao:'Bula citada para hipercalcemia: dose de 60–90 mg em 1.000 mL de SF 0,9%, SF 0,45% ou SG 5%. Conferir volume final real e apresentação; não usar Ringer ou solução com cálcio.',observacoes:'Alternativa, não associação rotineira a outro bisfosfonato. O volume pode ser inadequado no congesto; nesse caso rever escolha/preparo com farmácia e especialista. Verificar creatinina antes e suspender se deterioração renal.'},
      {nome:'Denosumabe — opção especializada na hipercalcemia da malignidade',dose:'120 mg.',via:'SC, nunca IV ou IM.',intervalo:'Dias 1, 8 e 15 do primeiro mês; depois a cada 4 semanas, segundo resposta e indicação especializada.',diluicao:'Xgeva de referência: 120 mg/1,7 mL (70 mg/mL), pronto para SC; não diluir nem trocar por seringa de 60 mg para osteoporose.',observacoes:'Bula inclui malignidade refratária a bisfosfonato; diretriz também o admite como opção inicial especializada. DRC avançada/diálise elevam muito o risco de hipocalcemia; avaliar vitamina D, Ca/Mg/P e risco de osteonecrose de mandíbula. Não é resgate imediato de qualquer hipercalcemia.'},
    ],
    fontes:[tratado('69','835'),fonte('Endocrine Society — tratamento da hipercalcemia da malignidade','https://academic.oup.com/jcem/article/108/3/507/6916871','2023'),fonte('DailyMed — calcitonina de salmão injetável','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=26f19d56-44fd-dc7a-46e8-afaaaba5734f','2025'),fonte('DailyMed — pamidronato: hipercalcemia e diluição específica','https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=c2ca033e-fa5f-4141-b702-11f8b4303da1&type=display','consulta 2026'),fonte('DailyMed — Xgeva: hipercalcemia e administração','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=628f0998-1206-4001-aeee-18133aa9f3bf','2026')],
  },
  'crise-tireotoxica':{
    conduta:['Se refratária ao tratamento máximo ou tionamidas contraindicadas, discutir troca plasmática como ponte e tireoidectomia urgente com centro experiente. Lítio tem risco de toxicidade e não deve ser alternativa automática na UTI.'],
    medicacoes:[
      {nome:'Esmolol — alternativa titulável ao propranolol, se hemodinamicamente elegível',dose:'Carga opcional de 500 microgramas/kg em 1 min; depois 50 microgramas/kg/min, ajustando até 200 microgramas/kg/min.',via:'IV em bomba.',intervalo:'Contínuo; ajustar em intervalos de pelo menos 4 min, conforme FC/perfusão.',diluicao:'Apresentação pronta 2.500 mg/250 mL = 10 mg/mL, sem diluição adicional. Conferir se o produto é bolsa pronta ou concentrado antes de preparar.',observacoes:'Uso por consenso na crise tireotóxica. Omitir carga se risco de hipotensão conforme especialista. Choque cardiogênico, IC descompensada, BAV e bradicardia são contraindicações da bula: meia-vida curta não torna seguro bloquear resposta compensatória no choque.'},
      {nome:'Colestiramina — adjuvante na tireotoxicose grave/refratária',dose:'4 g de resina por dose.',via:'VO; sonda somente após validação de preparo/permeabilidade.',intervalo:'8/8 h no consenso conjunto de 2026; curso e retirada conforme controle hormonal.',diluicao:'Suspender a dose em aproximadamente 60–180 mL de água/bebida não gaseificada conforme bula; nunca administrar pó seco. Peso total do sachê pode ser maior que os 4 g de resina ativa.',observacoes:'Uso fora de bula; não substitui tionamida/iodeto/corticoide. Administrar outros medicamentos pelo menos 1 h antes ou 4–6 h depois; vigiar constipação/íleo e interferência na absorção dos próprios antitireóideos.'},
    ],
    alertas:['O tratado cita colestiramina 4 g 4 vezes/dia; o regime complementar aqui segue o consenso de 2026 (3 vezes/dia). Não acumular os dois esquemas.'],
    fontes:[tratado('82','951–953'),fonte('DailyMed — esmolol, apresentação pronta e contraindicações','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=01ad7942-99c3-40ee-9cfb-272fb6c44e2b','2026'),fonte('DailyMed — colestiramina: suspensão e separação de outros fármacos','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=06261db5-1435-4b91-8b54-71bfcfb1368c','2025')],
  },
  'coma-mixedematoso':{
    medicacoes:[{nome:'Liotironina (T3) — resgate selecionado associado à T4',dose:'2,5–10 microgramas por dose; usar a menor dose em idoso/cardiopatia. Não iniciar carga alta automaticamente.',via:'IV, somente se formulação apropriada estiver disponível.',intervalo:'8/8 h, com endocrinologia; considerar sobretudo se resposta insuficiente após aproximadamente 24 h de levotiroxina.',diluicao:'Exemplo de solução IV pronta 10 microgramas/1 mL: retirar 0,25–1 mL para 2,5–10 microgramas. Preparo/administração devem seguir a apresentação adquirida; comprimidos não servem para preparo IV.',observacoes:'Opção controversa, não rotina nem substituto da T4. O esquema cauteloso é do consenso de 2026 e difere da carga maior da bula antiga; excesso pode causar isquemia/arrítmias fatais. Ajustar por evolução e T3/T4, não por TSH isolado.'}],
    alertas:['O livro descreve associação inicial de T3/T4; o consenso de 2026 permite estratégia inicial só com T4 e reserva T3 à resposta insatisfatória. Não tratar síndrome do eutireoidiano doente com este esquema.'],
    fontes:[tratado('82','949'),fonte('DailyMed — liotironina IV: apresentação e risco cardiovascular','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a8b39730-de19-497d-bde8-6594aa528403','2023')],
  },
  'cetoacidose-diabetica':{
    conduta:['Antes de suspender insulina IV, confirmar β-hidroxibutirato <0,6 mmol/L e pH venoso ≥7,3 OU bicarbonato ≥18 mmol/L; idealmente glicemia <200 mg/dL. Planejar insulina basal/bolus SC com sobreposição de 1–2 h para evitar recidiva.'],
    alertas:['O capítulo de glicose descreve abordagens históricas; manter o limiar atual de K >3,5 mmol/L para início da insulina, a redução para 0,05 UI/kg/h com glicose <250 mg/dL e critérios de resolução do consenso de 2024 já adotados nesta entrada.'],
    fontes:[tratado('81','944–946')],
  },
}

export const protocolosRenalEndocrino:ProtocoloConduta[]=protocolosRenalEndocrinoBase.map(p=>{
  const c=complementosRenais[p.id]
  return c?{...p,conduta:[...p.conduta,...(c.conduta||[])],medicacoes:[...p.medicacoes,...(c.medicacoes||[])],alertas:[...p.alertas,...(c.alertas||[])],fontes:[...p.fontes,...(c.fontes||[])]}:p
})
