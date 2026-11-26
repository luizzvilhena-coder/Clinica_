import type { FonteConduta, MedicacaoConduta, ProtocoloConduta } from './types'

const fonte = (titulo: string, url: string, ano: string): FonteConduta => ({ titulo, url, ano })
const enls = fonte('Neurocritical Care Society — ENLS 6.0, hipertensão intracraniana', 'https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0_Intracranial%20Hypertension%20and%20Herniation.pdf', '2024')
const farm = fonte('Neurocritical Care Society — ENLS 6.0, farmacoterapia', 'https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0_Pharmacotherapy.pdf', '2024')
const tce = fonte('American College of Surgeons — Best Practices: Traumatic Brain Injury', 'https://www.facs.org/media/vgfgjpfk/best-practices-guidelines-traumatic-brain-injury.pdf', '2024')
const trauma = fonte('Diretriz europeia de hemorragia e coagulopatia no trauma, 6ª edição', 'https://link.springer.com/article/10.1186/s13054-023-04327-7', '2023')
const levBula = fonte('DailyMed — bula de levetiracetam IV, preparo e ajuste renal', 'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=80019d2e-4aec-41f0-ab91-03ca9ffd798d', '2026')
const igBula = fonte('DailyMed — Privigen 10%, preparo e infusão', 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=7e5649da-75be-4a42-8eeb-4aeba562c401', '2026')
const mpBula = fonte('DailyMed — metilprednisolona succinato, reconstituição e infusão', 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=77a8d96c-37df-4f3a-9757-b2d4131ff82b', '2025')
const txBula = fonte('DailyMed — ácido tranexâmico, preparo intravenoso', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=246a3c6c-a7fb-45c7-9509-49a48a5bdcc6', '2026')
const renalTx = fonte('KDIGO — cuidado do receptor de transplante renal, capítulo 6', 'https://kdigo.org/wp-content/uploads/2026/04/KDIGO-2009-Transplant-Recipient-Guideline.pdf', '2009')
const heartTx = fonte('ISHLT — cuidado do receptor de transplante cardíaco', 'https://www.ishlt.org/docs/default-source/standards-guidelines/2022_guideline_ishlt_careofhtxrecipients.pdf', '2023')
const cirurgiaCardiaca = fonte('ERAS Cardiac/ERAS International/STS — cuidado perioperatório em cirurgia cardíaca', 'https://doi.org/10.1016/j.athoracsur.2023.12.006', '2024')

const manitol: MedicacaoConduta = { nome: 'Manitol — opção de resgate de hipertensão intracraniana', dose: '0,5–1 g/kg por dose (solução 20%: 2,5–5 mL/kg).', via: 'IV', intervalo: 'Bolus em 10–20 min; repetir apenas após resposta e revisão laboratorial, sem horário fixo.', diluicao: 'Solução comercial 20% = 200 mg/mL, sem diluição adicional; inspecionar cristais e seguir instruções do fabricante/equipo com filtro.', observacoes: 'Avaliar volemia, função renal, eletrólitos e osmolaridade/hiato osmolar. Evitar em hipovolemia/hipotensão importantes; escolher entre manitol e salina hipertônica conforme contexto.' }
const salina: MedicacaoConduta = { nome: 'Cloreto de sódio 3% — alternativa de resgate', dose: '5 mL/kg por dose, conforme ENLS adulto; titular à resposta clínica/PIC.', via: 'IV', intervalo: 'Bolus em 5–20 min; nova dose somente após reavaliação.', diluicao: 'Usar solução final 3% (30 mg/mL), preparada e conferida pela farmácia ou comercial pronta. Não administrar a ampola concentrada de NaCl como se fosse solução 3%.', observacoes: 'Monitorar Na, Cl, função renal e congestão. Hiponatremia crônica concomitante exige limite próprio de correção. Concentrações >3% requerem acesso central no protocolo ENLS.' }
const levManutencao: MedicacaoConduta = { nome: 'Levetiracetam — manutenção quando indicada', dose: '500–1.500 mg por dose; selecionar conforme crise, resposta e função renal.', via: 'IV ou VO/sonda', intervalo: '12/12 h; ajustar intervalo/dose em disfunção renal e diálise.', diluicao: 'IV: apresentação 100 mg/mL; dose de 500–1.500 mg em 100 mL de SF 0,9% ou SG 5%, infundir em 15 min. Se restringir volume, não exceder 15 mg/mL conforme bula consultada.', observacoes: 'Não é indicação automática em todo paciente neurológico. Para carga no estado de mal ver protocolo próprio; VO e IV usam mesma dose diária equivalente.' }
const tranexamico: MedicacaoConduta = { nome: 'Ácido tranexâmico — hemorragia traumática significativa', dose: '1 g de ataque, seguido de 1 g de manutenção.', via: 'IV', intervalo: 'Ataque em 10 min e manutenção em 8 h; iniciar até 3 h do trauma.', diluicao: 'Exemplo final 10 mg/mL com apresentação 100 mg/mL: ataque 1 g (10 mL) + 90 mL SF 0,9% = 100 mL. Para respeitar estabilidade de 4 h da bula consultada, manutenção pode usar duas preparações consecutivas de 500 mg (5 mL) + 45 mL SF = 50 mL, cada uma a 12,5 mL/h por 4 h; preparar a segunda imediatamente antes de usá-la.', observacoes: 'Conferir apresentação e estabilidade institucional. Não iniciar tardiamente (>3 h) de rotina. Rever função renal/risco trombótico. Exclusivamente IV: nunca intratecal/epidural; não misturar com sangue ou penicilinas. Dose de trauma é por diretriz, distinta da indicação odontológica da bula.' }
const imunoglobulina = (dose: string, intervalo: string): MedicacaoConduta => ({ nome: 'Imunoglobulina humana intravenosa — alternativa à plasmaférese', dose, via: 'IV', intervalo, diluicao: 'Preparo depende do produto: exemplo Privigen 10% = 100 mg/mL, solução pronta; 0,4 g/kg equivale a 4 mL/kg. Usar linha exclusiva e não extrapolar diluentes/velocidades entre marcas.', observacoes: 'Privigen: início 0,5 mg/kg/min (0,005 mL/kg/min), aumentar só conforme tolerância/bula e protocolo institucional. Em LRA, congestão ou risco trombótico usar menor velocidade praticável e reavaliar. GBS e crise miastênica são usos por diretriz, que podem ser fora de bula conforme produto/país.' })
const metil = (dose: string): MedicacaoConduta => ({ nome: 'Metilprednisolona — somente rejeição aguda definida pela equipe transplantadora', dose, via: 'IV', intervalo: '24/24 h por 3 dias, com reavaliação da resposta.', diluicao: 'Reconstituir o succinato com o diluente específico da apresentação. Depois pode-se infundir em SF 0,9% ou SG 5%; volume final deve ser padronizado pela farmácia. Pulsoterapia em pelo menos 30 min, evitando injeção rápida.', observacoes: 'Monitorar glicemia, PA, eletrólitos, infecção e arritmias. Não tratar toda disfunção de enxerto como rejeição; não mudar imunossupressão sem equipe transplantadora.' })

export const protocolosNeuroTrauma: ProtocoloConduta[] = [
  {
    id: 'hipertensao-intracraniana', titulo: 'Hipertensão intracraniana e herniação cerebral', categoria: 'Neurologia', aliases: ['Edema cerebral', 'HIC', 'Disfunção neurológica grave'],
    contexto: 'Crise de PIC ou sinais de herniação em adulto: emergência neurocirúrgica. A etiologia define o tratamento definitivo.',
    avaliacao: ['Pupilas, Glasgow, déficit focal, ventilação, pressão arterial e TC sem contraste; acionar neurocirurgia imediatamente.'],
    conduta: ['Cabeceira 30–45°, cabeça alinhada; corrigir hipóxia, hipotensão, febre e crises.', 'Resgate hiperosmolar enquanto se organiza drenagem de líquor/cirurgia, se indicadas. Escalonar sedação e terapia de PIC com neurointensivista.', 'Hiperventilação breve pode ser ponte na herniação; evitar hipocapnia profilática prolongada.'],
    medicacoes: [manitol, salina],
    alertas: ['Escolher a solução hiperosmolar e reavaliar; não administrar ambos em esquema fixo.', 'Corticoide não é tratamento genérico de edema cerebral e é contraindicado como rotina no TCE.'], fontes: [enls, farm, fonte('NCS — tratamento agudo de edema cerebral', 'https://www.neurocriticalcare.org/Portals/0/Docs/Resources/Cook2020_Article_GuidelinesForTheAcuteTreatment.pdf', '2020')], revisadoEm: '2026-11-26',
  },
  {
    id: 'coma', titulo: 'Coma e alteração aguda da consciência', categoria: 'Neurologia', aliases: ['Rebaixamento do nível de consciência', 'Encefalopatia aguda'],
    contexto: 'Síndrome com tratamento dirigido à causa; investigar lesão estrutural, crise não convulsiva, toxinas e distúrbios metabólicos em paralelo à estabilização.',
    avaliacao: ['Avaliar proteção de via aérea, glicemia imediatamente, pupilas e focalidade; buscar medicações/sedativos e tempo de início.', 'TC urgente; angio-TC se suspeita vascular, inclusive oclusão basilar. EEG se coma persistente ou suspeita de estado de mal.'],
    conduta: ['Corrigir hipoxemia, choque e causas reversíveis. Usar o protocolo de hipoglicemia se presente e de intoxicação por opioides se houver hipoventilação compatível.', 'Investigar Na, Ca, gasometria, função renal/hepática, infecção e intoxicação; tratar a causa identificada.'],
    medicacoes: [], alertas: ['Não usar flumazenil empiricamente em coma indiferenciado (risco de convulsão/abstinência).', 'Glicose e antídotos são condicionados à avaliação; não existe um medicamento universal para coma.'],
    fontes: [fonte('Neurocritical Care Society — ENLS 6.0, abordagem do coma', 'https://www.neurocriticalcare.org/Portals/0/Protocol%20V6_0_Approach%20to%20the%20Patient%20With%20Coma.pdf', '2024')], revisadoEm: '2026-11-26',
  },
  {
    id: 'estado-mal-epileptico', titulo: 'Convulsão prolongada e estado de mal epiléptico', categoria: 'Neurologia', aliases: ['Status epilepticus', 'Crise convulsiva', 'Estado de mal não convulsivo'],
    contexto: 'Crise convulsiva por ≥5 min ou recorrência sem recuperar consciência: tratar imediatamente. Persistência após benzodiazepínico e segunda linha é estado de mal refratário.',
    avaliacao: ['Glicemia, via aérea, oxigenação, ECG e eletrólitos; buscar causa sem atrasar anticonvulsivante.', 'EEG contínuo no refratário ou se não despertar após cessarem movimentos.'],
    conduta: ['Primeira linha: escolher um benzodiazepínico e conferir as doses já recebidas.', 'Persistência: carga de um agente de segunda linha. Falha: intubação, anestésico em infusão e EEG, mantendo anticonvulsivante de longa ação.'],
    medicacoes: [
      { nome: 'Lorazepam — primeira linha se disponível', dose: '0,1 mg/kg, máximo 4 mg por dose.', via: 'IV', intervalo: 'Administrar em ≥2 min; pode repetir uma vez após 3–5 min se persistir.', diluicao: 'Diluir com igual volume de SF 0,9% ou SG 5%; exemplo 4 mg/2 mL + 2 mL = 1 mg/mL. Velocidade ≤2 mg/min.', observacoes: 'Monitorar ventilação e PA. Alternativa sem acesso venoso: midazolam IM.' },
      { nome: 'Midazolam — alternativa inicial sem acesso IV', dose: '10 mg se adulto >40 kg; 5 mg se 13–40 kg.', via: 'IM', intervalo: 'Dose inicial única; reavaliar imediatamente e prosseguir algoritmo.', diluicao: 'Solução injetável compatível com via IM, sem diluição; conferir concentração da ampola.', observacoes: 'Não confundir esta dose IM de emergência com infusão sedativa contínua.' },
      { nome: 'Levetiracetam — opção de segunda linha', dose: '60 mg/kg, máximo 4.500 mg de ataque; depois manutenção individualizada.', via: 'IV', intervalo: 'Carga única em aproximadamente 15 min; manutenção usual 500–1.500 mg 12/12 h, ajustada à função renal.', diluicao: 'SF 0,9% ou SG 5%, concentração final ≤15 mg/mL pela bula consultada: 4.500 mg exigem volume final de pelo menos 300 mL. Preparação de carga conforme farmácia.', observacoes: 'Carga de estado de mal é uso por protocolo; não confundir com dose usual da bula para epilepsia.' },
      { nome: 'Fenitoína — alternativa à carga de levetiracetam', dose: '20 mg/kg IV; limite de 1.500 mg no algoritmo ENLS de estado de mal consultado.', via: 'IV', intervalo: 'Carga única, ≤50 mg/min; manutenção individualizada por nível sérico e resposta.', diluicao: 'Somente SF 0,9%, concentração final não inferior a 5 mg/mL, filtro em linha 0,22–0,55 micra. Não diluir em glicose.', observacoes: 'ECG e PA contínuos; risco de arritmia, hipotensão e lesão local. Interpretar fração livre na hipoalbuminemia/LRA. A carga de diretriz difere da bula consultada.' },
      { nome: 'Midazolam — estado de mal refratário, paciente intubado', dose: 'Ataque 0,2 mg/kg em 2–5 min; iniciar infusão 0,1 mg/kg/h. Faixa de manutenção ENLS 0,05–2 mg/kg/h.', via: 'IV em bomba', intervalo: 'Contínuo, titulado por EEG e perfusão; bolus adicionais só pela equipe de neurointensivismo.', diluicao: 'Exemplo da bula: solução 5 mg/mL diluída em SF 0,9% ou SG 5% para 0,5 mg/mL (50 mg em volume final 100 mL). Altas doses podem exigir concentração institucional específica.', observacoes: 'Exige suporte ventilatório, ECG/PA e EEG contínuo; acúmulo em disfunção renal/hepática. Não é dose para sedação habitual.' },
    ],
    alertas: ['Não empilhar benzodiazepínicos sem conferir doses e suporte ventilatório.', 'Eclâmpsia requer sulfato de magnésio e avaliação obstétrica; ver protocolo próprio.'],
    fontes: [fonte('NCS — ENLS 6.0, estado de mal epiléptico', 'https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0%20Status%20Epilepticus.pdf', '2024'), fonte('AES — medicamentos anticonvulsivantes, 4ª edição', 'https://cms.aesnet.org/docs/default-source/pdfs-clinical/42981132_aes_summary_of_antiseizure_medications_available_in_the_united_states_4th_edition_april_2024.pdf', '2024'), levBula, fonte('DailyMed — lorazepam IV', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5140798d-8571-41fb-84a4-e182aac3f64c', '2026'), fonte('DailyMed — fenitoína IV', 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=889dd22c-46f0-48d0-b18e-a3783c5fa653', '2026'), fonte('DailyMed — midazolam, preparo da infusão', 'https://dailymed.nlm.nih.gov/dailymed/downloadpdffile.cfm?setId=c9c15206-e694-42f2-af87-9c115de2ce37', '2025')], revisadoEm: '2026-11-26',
  },
  {
    id: 'hemorragia-subaracnoidea', titulo: 'Hemorragia subaracnoidea aneurismática', categoria: 'Neurologia', aliases: ['HSA', 'HSA aneurismática'],
    contexto: 'Urgência neurovascular: confirmar sangramento, identificar aneurisma e encaminhar para tratamento definitivo.',
    avaliacao: ['TC/angio-TC e neurocirurgia/neurointervenção; avaliar hidrocefalia, deterioração e isquemia cerebral tardia.'],
    conduta: ['Ocluir aneurisma o mais precocemente possível, preferencialmente em 24 h; tratar hidrocefalia sintomática.', 'Manter euvolemia; individualizar PA evitando hipotensão e grandes oscilações. Não induzir hipervolemia profilática.'],
    medicacoes: [{ nome: 'Nimodipina enteral', dose: '60 mg por dose.', via: 'VO ou sonda gástrica', intervalo: '4/4 h por 21 dias; iniciar precocemente (bula: até 96 h do início).', diluicao: 'Exemplo solução oral 3 mg/mL: 20 mL = 60 mg. Usar seringa enteral; lavar sonda conforme bula. Comprimidos/cápsulas exigem instruções próprias da apresentação.', observacoes: 'Monitorar PA e interações CYP3A4. Cirrose: bula da solução orienta 30 mg 4/4 h. Hipotensão/variabilidade importante exigem ajuste pela equipe; nunca administrar formulação oral por via IV.' }],
    alertas: ['Antifibrinolítico, magnésio ou estatina não devem ser usados rotineiramente para melhorar desfecho na HSA.', 'Anticonvulsivante profilático depende de risco; não é obrigatório em toda HSA.'],
    fontes: [fonte('AHA/ASA — HSA aneurismática', 'https://www.ahajournals.org/doi/10.1161/STR.0000000000000436', '2023'), fonte('DailyMed — nimodipina oral 3 mg/mL', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f829de8b-fabd-4aec-ac8d-c9aaef7be55b', '2024')], revisadoEm: '2026-11-26',
  },
  {
    id: 'delirium', titulo: 'Delirium e síndrome confusional aguda', categoria: 'Neurologia', aliases: ['Delirium hiperativo', 'Delirium hipoativo'],
    contexto: 'Investigar causa orgânica e reduzir fatores precipitantes. Agitação e delirium não são sinônimos.',
    avaliacao: ['RASS e CAM-ICU/ICDSC quando aplicáveis; avaliar dor, hipóxia, infecção, retenções, abstinência, sono e medicamentos.'],
    conduta: ['Reorientação, óculos/aparelho auditivo, contato familiar, sono e mobilização conforme tolerância; rever sedativos e anticolinérgicos.', 'Tratar causa e dor. Medicamento para agitação perigosa exige alvo explícito e reavaliação, não um esquema fixo para todo delirium.'],
    medicacoes: [{ nome: 'Dexmedetomidina — opção de sedação leve no paciente em VM', dose: '0,2–0,7 mcg/kg/h inicialmente, titulada ao alvo de sedação.', via: 'IV em bomba', intervalo: 'Contínuo; reavaliar diariamente a necessidade.', diluicao: 'Ampola 200 mcg/2 mL + 48 mL SF 0,9% = 50 mL finais, 4 mcg/mL. Formulações prontas não devem ser rediluídas como concentrado.', observacoes: 'Considerar sobretudo quando agitação impede desmame/extubação e sedação leve é prioritária. Evitar bolus em paciente crítico; monitorar bradicardia/hipotensão e reduzir em hepatopatia. Não representa terapia curativa de todo delirium.' }],
    alertas: ['PADIS 2025 não estabelece recomendação a favor ou contra antipsicóticos como tratamento rotineiro do delirium.', 'Benzodiazepínicos podem agravar delirium, exceto indicações próprias como abstinência alcoólica.'],
    fontes: [fonte('SCCM — atualização PADIS', 'https://www.sccm.org/clinical-resources/guidelines/guidelines/focused-update-padis-guideline', '2025'), fonte('DailyMed — dexmedetomidina concentrada', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c116d83f-35da-19ca-e053-2a95a90a017d', '2026')], revisadoEm: '2026-11-26',
  },
  {
    id: 'guillain-barre', titulo: 'Síndrome de Guillain–Barré', categoria: 'Neurologia', aliases: ['Polirradiculoneuropatia inflamatória aguda', 'Doenças neuromusculares'],
    contexto: 'Fraqueza progressiva com risco respiratório, bulbar e autonômico; avaliação neurológica urgente.',
    avaliacao: ['Força, deglutição, tosse e função respiratória seriadas; ECG/PA para disautonomia. Líquor e eletroneuromiografia conforme contexto.'],
    conduta: ['UTI se piora rápida, disfunção bulbar, disautonomia ou risco ventilatório; não esperar dessaturação para reconhecer falência muscular.', 'Escolher IVIG ou plasmaférese. A diretriz descreve 4–5 trocas em 1–2 semanas; definir volumes com equipe de aférese.'],
    medicacoes: [imunoglobulina('0,4 g/kg/dia, total 2 g/kg.', '24/24 h por 5 dias.')],
    alertas: ['Não recomendar corticoide como tratamento da GBS.', 'Não repetir curso de IVIG somente por prognóstico desfavorável nem combinar plasmaférese seguida imediatamente de IVIG de rotina.', 'Succinilcolina pode causar hipercalemia grave em doença neuromuscular.'],
    fontes: [fonte('EAN/PNS — diagnóstico e tratamento de Guillain–Barré', 'https://onlinelibrary.wiley.com/doi/10.1111/ene.16073', '2023'), igBula], revisadoEm: '2026-11-26',
  },
  {
    id: 'crise-miastenica', titulo: 'Crise miastênica', categoria: 'Neurologia', aliases: ['Miastenia gravis descompensada', 'Insuficiência respiratória neuromuscular'],
    contexto: 'Fraqueza bulbar/respiratória por miastenia: priorizar ventilação e terapia de resgate com neurologia.',
    avaliacao: ['Avaliar capacidade vital, força inspiratória, tosse, secreções e deglutição em série; buscar infecção, cirurgia e drogas precipitantes.'],
    conduta: ['UTI e intubação antecipada se falência ventilatória/proteção de via aérea; VNI somente em casos selecionados com vigilância.', 'Plasmaférese ou IVIG são primeira linha de resgate. Individualizar piridostigmina durante VM por secreções e planejar imunossupressão com neurologia.'],
    medicacoes: [imunoglobulina('Total 2 g/kg, dividido em 3–5 dias; exemplo 0,4 g/kg/dia por 5 dias.', 'Diário durante o curso de resgate.')],
    alertas: ['Corticoide pode causar piora inicial; início/aumento deve ser planejado, especialmente sem via aérea protegida.', 'Evitar magnésio IV e revisar aminoglicosídeos, fluoroquinolonas, betabloqueadores e bloqueadores neuromusculares.'],
    fontes: [fonte('European Journal of Neurology — orientação para miastenia generalizada', 'https://onlinelibrary.wiley.com/doi/full/10.1111/ene.16229', '2024'), igBula], revisadoEm: '2026-11-26',
  },
  {
    id: 'politrauma', titulo: 'Politraumatismo grave e hemorragia traumática', categoria: 'Trauma e cirurgia', aliases: ['Politraumatizado', 'Trauma grave', 'Coagulopatia traumática'],
    contexto: 'Controle imediato da hemorragia e reanimação dirigida; ativar equipe de trauma e transfusão maciça quando indicada.',
    avaliacao: ['ABCDE, sangramento externo, E-FAST, choque, hipotermia, lactato, Hb, fibrinogênio, coagulação e cálcio ionizado.'],
    conduta: ['Compressão/torniquete quando indicado, estabilização pélvica e hemostasia cirúrgica/endovascular sem atraso.', 'Usar hemocomponentes por protocolo; evitar excesso de cristaloide, corrigir hipotermia e hipocalcemia.', 'Hipotensão permissiva depende da lesão; não aplicar ao TCE com risco de hipoperfusão cerebral.'],
    medicacoes: [tranexamico],
    alertas: ['Antibiótico e profilaxia antitetânica dependem de ferida/contaminação; não há esquema único para todo trauma.', 'Vasopressor não substitui hemostasia e reposição de sangue.'], fontes: [trauma, txBula], revisadoEm: '2026-11-26',
  },
  {
    id: 'tce', titulo: 'Traumatismo cranioencefálico', categoria: 'Trauma e cirurgia', aliases: ['TCE', 'Trauma craniano'],
    contexto: 'Evitar lesão cerebral secundária; TCE grave ou deterioração exigem neurocirurgia e tratamento guiado por TC/exame/PIC.',
    avaliacao: ['Glasgow/pupilas seriados, TC e lesões associadas; conferir anticoagulantes e necessidade de reversão.'],
    conduta: ['Evitar hipóxia e hipotensão; individualizar metas de perfusão cerebral e tratar PIC elevada.', 'Anticonvulsivante profilático pode ser considerado em alto risco de crise precoce, geralmente por até 7 dias se não houver crise; não previne epilepsia tardia.', 'Herniação/crise de PIC: abrir protocolo de hipertensão intracraniana.'],
    medicacoes: [levManutencao],
    alertas: ['Não usar corticoide ou hipotermia profilática como rotina.', 'Sem indicação específica, não estender profilaxia anticonvulsivante indefinidamente.'], fontes: [tce, levBula, fonte('Brain Trauma Foundation — TCE grave, 4ª edição', 'https://braintrauma.org/coma/guidelines/severe-tbi', '2016; atualização cirúrgica 2020')], revisadoEm: '2026-11-26',
  },
  {
    id: 'trauma-raquimedular', titulo: 'Traumatismo raquimedular e choque neurogênico', categoria: 'Trauma e cirurgia', aliases: ['Lesão medular aguda', 'TRM'],
    contexto: 'Proteger coluna e perfusão medular, excluindo hemorragia como causa de choque.',
    avaliacao: ['Exame neurológico/ASIA, TC e RM quando indicada; disfunção respiratória, bradicardia e retenções.'],
    conduta: ['Avaliação urgente de cirurgia de coluna para descompressão/estabilização.', 'Diretriz 2024 sugere, com evidência muito baixa, aumentar PAM a pelo menos 75–80 mmHg, sem aumentá-la ativamente acima de 90–95 mmHg, por 3–7 dias.', 'Vasopressor individualizado se necessário; abrir protocolo de choque e vigiar arritmias.'],
    medicacoes: [], alertas: ['Não reduzir uma PAM espontaneamente >95 mmHg só por esse limite; ele se refere ao aumento ativo com drogas.', 'Não iniciar metilprednisolona em altas doses como rotina; discutir qualquer uso excepcional com equipe de coluna.', 'Não existe vasopressor superior estabelecido nessa diretriz.'],
    fontes: [fonte('AO Spine/Praxis — hemodinâmica na lesão medular aguda', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10964888/', '2024'), fonte('ACS — Best Practices, lesão de coluna', 'https://www.facs.org/media/3iknlu30/acs-tqip-best-practices-spine-injury-guidelines.pdf', '2022')], revisadoEm: '2026-11-26',
  },
  {
    id: 'trauma-toracico', titulo: 'Traumatismo torácico', categoria: 'Trauma e cirurgia', aliases: ['Pneumotórax traumático', 'Hemotórax traumático', 'Tórax instável', 'Contusão pulmonar'],
    contexto: 'Reconhecer lesões que ameaçam vida antes de exames demorados; o tratamento principal pode ser drenagem/cirurgia.',
    avaliacao: ['E-FAST/RX no instável; TC contrastada no estável. Investigar pneumotórax hipertensivo, hemotórax, tamponamento e lesão de via aérea/aorta.'],
    conduta: ['Pneumotórax hipertensivo: descompressão imediata seguida de drenagem, por equipe habilitada.', 'Hemotórax e sangramento persistente: dreno e avaliação cirúrgica; contusão pulmonar: analgesia, higiene brônquica e suporte ventilatório conforme necessidade.', 'Considerar estabilização de costelas em tórax instável/fraturas selecionadas; revisar risco de sangramento antes de bloqueio regional.'],
    medicacoes: [], alertas: ['Nenhum medicamento substitui descompressão no pneumotórax hipertensivo.', 'Antibiótico profilático depende de trauma penetrante, drenagem e protocolo cirúrgico; não usar em todo trauma torácico fechado.'],
    fontes: [fonte('WSES-AAST — trauma torácico', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12522690/', '2025'), trauma], revisadoEm: '2026-11-26',
  },
  {
    id: 'trauma-abdominal', titulo: 'Traumatismo abdominal', categoria: 'Trauma e cirurgia', aliases: ['Lesão de víscera oca', 'Trauma abdominal penetrante', 'Trauma abdominal fechado'],
    contexto: 'Tratamento depende de estabilidade, peritonite e órgão lesado; avaliação de trauma/cirurgia imediata.',
    avaliacao: ['E-FAST no instável; TC contrastada no estável. Exame e Hb/lactato seriados não devem ser substituídos por uma TC isolada.'],
    conduta: ['Instabilidade com sangramento abdominal ou peritonite: controle cirúrgico urgente.', 'Tratamento não operatório apenas em pacientes selecionados, ambiente com observação e capacidade de intervenção.', 'Perfuração/contaminação: controle de foco e antibiótico conforme protocolo de infecção intra-abdominal.'],
    medicacoes: [], alertas: ['Na hemorragia significativa, aplicar protocolo de trauma/TXA no tempo indicado.', 'Lesão intestinal pode ser inicialmente oculta; piora clínica exige reavaliação e eventual reimagem/cirurgia.'],
    fontes: [fonte('WSES — lesões intestinais traumáticas', 'https://link.springer.com/article/10.1186/s13017-022-00418-y', '2022')], revisadoEm: '2026-11-26',
  },
  {
    id: 'trauma-gestante', titulo: 'Trauma na gestante', categoria: 'Trauma e cirurgia', aliases: ['Traumatismo na gravidez', 'Trauma obstétrico'],
    contexto: 'Reanimação materna é prioritária; envolver obstetrícia e trauma precocemente.',
    avaliacao: ['Idade gestacional, vitalidade fetal quando viável, contrações/sangramento, RhD e pesquisa de hemorragia fetomaterna.'],
    conduta: ['Aplicar atendimento de trauma com deslocamento uterino à esquerda na gestação avançada; não atrasar exame de imagem necessário à mãe.', 'Monitorização fetal/uterina conforme idade gestacional e gravidade; investigar descolamento placentário mesmo sem sangramento externo.'],
    medicacoes: [{ nome: 'Imunoglobulina anti-D — quando gestante RhD negativa não sensibilizada', dose: '300 microgramas (1.500 UI) como esquema de referência para evento sensibilizante em gestação mais avançada; doses adicionais conforme hemorragia fetomaterna.', via: 'IM, usando produto autorizado para essa via', intervalo: 'O mais cedo possível, idealmente até 72 h do trauma.', diluicao: 'Apresentação pronta conforme fabricante; sem diluição para aplicação IM. Não trocar produto IM por IV sem conferir bula.', observacoes: 'Confirmar RhD, anticorpos, idade gestacional e RhD fetal quando conhecido. Dose/indicação no início da gestação e complemento devem seguir obstetrícia/hemoterapia.' }],
    alertas: ['Não administrar anti-D indiscriminadamente em gestante RhD positiva ou já sensibilizada.', 'A necessidade de transfusão urgente tem prioridade sobre exames e profilaxias.'],
    fontes: [fonte('ACEP — trauma na paciente obstétrica', 'https://www.acep.org/by-medical-focus/trauma/trauma-in-the-obstetric-patient-a-bedside-tool', 'recurso institucional'), fonte('Women and Newborn Health Service — trauma abdominal na gravidez', 'https://www.kemh.health.wa.gov.au/~/media/HSPs/NMHS/Hospitals/WNHS/Documents/Clinical-guidelines/Obs-Gyn-Guidelines/Abdominal-trauma-management-of-during-Pregnancy.pdf', '2025')], revisadoEm: '2026-11-26',
  },
  {
    id: 'grande-queimado', titulo: 'Grande queimado', categoria: 'Trauma e cirurgia', aliases: ['Queimadura grave', 'Choque por queimadura', 'Lesão inalatória'],
    contexto: 'Protocolo adulto de reanimação inicial para queimaduras extensas; acionar centro de queimados.',
    avaliacao: ['Superfície corporal queimada de espessura parcial/profunda, hora do acidente, peso, perfusão, diurese e suspeita de lesão inalatória/CO/cianeto.'],
    conduta: ['Proteger via aérea se edema/inalação; retirar fonte térmica, cobrir e evitar hipotermia. Considerar escarotomia em comprometimento ventilatório/vascular.', 'A fórmula é ponto de partida: titular fluidos hora a hora à perfusão e diurese; grandes queimaduras podem se beneficiar de albumina sob protocolo especializado.'],
    medicacoes: [{ nome: 'Ringer lactato — referência inicial de reanimação', dose: 'ABA: iniciar estimativa de 2 mL × peso (kg) × % de superfície corporal queimada nas primeiras 24 h em adultos com ≥20% SCQ.', via: 'IV em infusão', intervalo: 'Referência inicial: metade nas primeiras 8 h e metade nas 16 h seguintes, contadas da queimadura. Descontar o volume já recebido; ajustar a cada hora pela resposta.', diluicao: 'Solução pronta; não diluir. A estimativa não é dose fixa nem deve ser somada automaticamente a outros volumes.', observacoes: 'Taxa inicial na apresentação imediata = volume de 24 h ÷ 16. Se apresentação tardia, recalcular tempo/volume restante com o centro de queimados; não reiniciar a contagem de 24 h nem compensar atraso com bolus. Meta adulta usual ~0,5 mL/kg/h; lesão elétrica, rabdomiólise, cardiopatia e LRA exigem metas próprias.' }],
    alertas: ['Antibiótico sistêmico profilático não é automático em queimadura sem infecção.', 'Analgesia, profilaxia antitetânica, cuidado da ferida e tratamento de intoxicação inalatória são definidos separadamente.'],
    fontes: [fonte('American Burn Association — reanimação do choque por queimadura', 'https://doi.org/10.1093/jbcr/irad125', '2024'), fonte('PHSA — fluidos e monitorização na queimadura grave, cronograma 8 h/16 h', 'https://www.phsa.ca/health-professionals-site/Documents/ICU_Fluid_Resuscitation_and_Monitoring_Dec_2025.pdf', '2025'), fonte('UTHealth McGovern — reanimação de queimados adultos', 'https://med.uth.edu/surgery/burn-resuscitation-protocol/', '2024')], revisadoEm: '2026-11-26',
  },
  {
    id: 'morte-encefalica', titulo: 'Morte encefálica e potencial doador', categoria: 'Neurologia', aliases: ['Diagnóstico de morte encefálica', 'Potencial doador de órgãos'],
    contexto: 'Determinação de morte exige protocolo legal completo e profissionais habilitados. Não equivale a coma nem a decisão de cuidados paliativos.',
    avaliacao: ['Causa conhecida e irreversível, exclusão de sedativos/bloqueadores e causas confundidoras; cumprir pré-requisitos da resolução CFM vigente.'],
    conduta: ['Aplicar integralmente exames clínicos, teste de apneia e exame complementar previstos no CFM; comunicar família com clareza.', 'Após confirmação, acionar coordenação de transplantes. Suporte ao potencial doador é dirigido a perfusão, ventilação, temperatura, eletrólitos e diabetes insípido.'],
    medicacoes: [], alertas: ['Não existe fármaco que reverta morte encefálica confirmada.', 'Não usar esta ficha como checklist legal completo ou para antecipar suspensão de suporte antes da conclusão diagnóstica.'],
    fontes: [fonte('CFM — Resolução 2.173/2017, critérios de morte encefálica', 'https://portal.cfm.org.br/images/PDF/morte_encefalica_hideraldo.pdf', '2017'), fonte('AMIB/ABTO/BRICNet/CGSNT — manejo do potencial doador', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7736434/', '2020')], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-neurocirurgia', titulo: 'Complicações após neurocirurgia', categoria: 'Trauma e cirurgia', aliases: ['Pós-operatório neurocirúrgico'],
    contexto: 'O procedimento e a complicação determinam a terapia; não existe esquema único de drogas para todo pós-operatório neurocirúrgico.',
    avaliacao: ['Exame neurológico comparado ao basal, pupilas, drenos, ferida, PA, Na e sangramento; TC urgente se deterioração.'],
    conduta: ['Novo déficit/rebaixamento: excluir hematoma, hidrocefalia, isquemia e convulsão; acionar neurocirurgião imediatamente.', 'Crise de PIC e estado de mal: abrir os protocolos específicos. Ajustar analgesia/sedação ao exame e proteção de via aérea.', 'Profilaxia de crise e corticoide dependem da cirurgia/lesão; registrar indicação e duração.'],
    medicacoes: [], alertas: ['Não administrar corticoide ou anticonvulsivante indefinidamente só por estar em pós-operatório.', 'Infecção de SNC pós-neurocirúrgica exige esquema próprio e culturas, não profilaxia prolongada genérica.'], fontes: [enls, tce], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-cirurgia-cardiaca', titulo: 'Complicações após cirurgia cardíaca', categoria: 'Trauma e cirurgia', aliases: ['Pós-operatório cardíaco'],
    contexto: 'Diferenciar hipovolemia, tamponamento, baixo débito, disfunção ventricular e vasoplegia antes de escolher drogas.',
    avaliacao: ['Ecocardiografia, ECG, perfusão/lactato, sangramento/drenos e ritmo; revisar procedimento e circulação extracorpórea.'],
    conduta: ['Sangramento importante/tamponamento: avaliação cirúrgica urgente; inotrópico não substitui drenagem/revisão.', 'Baixo débito: tratar mecanismo e abrir protocolo de choque cardiogênico; vasoplegia: protocolo de choque distributivo.', 'Arritmia: protocolo de ritmo com atenção a fios de marcapasso temporário. Planejar analgesia, desmame ventilatório e mobilização.'],
    medicacoes: [], alertas: ['Vasoativo, anticoagulante e antiagregante dependem da operação, prótese, sangramento e função ventricular; não iniciar um esquema universal.'],
    fontes: [cirurgiaCardiaca], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-cirurgia-vascular', titulo: 'Complicações após cirurgia vascular', categoria: 'Trauma e cirurgia', aliases: ['Pós-operatório vascular', 'Trombose de enxerto vascular', 'Isquemia aguda de membro pós-operatória'],
    contexto: 'Isquemia nova, sangramento ou deterioração após cirurgia vascular exigem avaliação imediata do cirurgião.',
    avaliacao: ['Pulsos/Doppler, dor, palidez, déficit motor/sensitivo, ferida e compartimentos; Hb, lactato, K e função renal conforme lesão.'],
    conduta: ['Isquemia aguda de membro: classificar viabilidade e organizar revascularização sem demora.', 'Discutir heparina IV imediatamente se trombose/isquemia e sem contraindicação; sangramento ativo, cirurgia recente específica ou necessidade de reoperação mudam o plano.', 'Após reperfusão, vigiar hipercalemia, rabdomiólise e síndrome compartimental.'],
    medicacoes: [], alertas: ['Anticoagulação pós-operatória exige liberação vascular e nomograma com monitorização; não é indicada só pelo rótulo pós-operatório.', 'Fasciotomia/revascularização não devem ser atrasadas por tratamento farmacológico.'],
    fontes: [fonte('ESVS — antitrombóticos em doenças vasculares, isquemia aguda', 'https://esvs.org/wp-content/uploads/2024/03/Chapter-4B-Article-1.pdf', '2023')], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-transplante-cardiaco', titulo: 'Complicações após transplante cardíaco', categoria: 'Trauma e cirurgia', aliases: ['Pós-transplante cardíaco', 'Rejeição cardíaca aguda', 'Disfunção primária do enxerto cardíaco'],
    contexto: 'Comunicar centro transplantador; diferenciar disfunção primária, rejeição, tamponamento e infecção.',
    avaliacao: ['Ecocardiograma/hemodinâmica, perfusão, ritmo, função renal, interações e níveis de imunossupressores; biópsia e pesquisa de anticorpos conforme equipe.'],
    conduta: ['Disfunção primária grave pode exigir suporte circulatório mecânico precoce.', 'Rejeição com disfunção: tratamento depende de biópsia, mecanismo celular/humoral e instabilidade; pulsoterapia é apenas parte do plano especializado.'],
    medicacoes: [metil('500–1.000 mg/dia quando rejeição aguda com indicação de pulso pela equipe transplantadora.')],
    alertas: ['Não aplicar pulso empiricamente a toda disfunção do enxerto ou sepse.', 'Doses de tacrolimo/ciclosporina dependem do tempo pós-transplante, níveis, função orgânica e interações; não adotar dose fixa universal.'],
    fontes: [heartTx, mpBula], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-transplante-renal', titulo: 'Complicações após transplante renal', categoria: 'Trauma e cirurgia', aliases: ['Pós-transplante renal', 'Rejeição renal aguda', 'Disfunção do enxerto renal'],
    contexto: 'Oligúria ou creatinina elevada exigem avaliar perfusão, obstrução, trombose, toxicidade e rejeição com a equipe transplantadora.',
    avaliacao: ['Diurese, creatinina/eletrólitos, ultrassom Doppler, níveis de inibidor de calcineurina e suspeita infecciosa; biópsia antes de tratar rejeição quando não atrasar assistência necessária.'],
    conduta: ['Corrigir causa hemodinâmica/obstrutiva e investigar complicação vascular urgente.', 'Rejeição celular confirmada: corticoide de primeira linha; refratária/humoral requer terapia específica com transplante.'],
    medicacoes: [metil('250–500 mg/dia por 3 dias é esquema de pulso descrito pelo KDIGO para rejeição celular aguda.')],
    alertas: ['KDIGO reconhece que dose/duração ideais do pulso não foram definidas por ensaios; seguir plano do centro.', 'Não tratar toda LRA com corticoide; aumentar imunossupressão pode agravar infecção/BK.'],
    fontes: [renalTx, mpBula], revisadoEm: '2026-11-26',
  },
  {
    id: 'pos-cirurgia-oncologica', titulo: 'Complicações após cirurgia oncológica', categoria: 'Trauma e cirurgia', aliases: ['Pós-operatório oncológico'],
    contexto: 'Identificar a complicação concreta e o procedimento realizado; câncer/pós-operatório não define um único tratamento medicamentoso.',
    avaliacao: ['Sangramento, deiscência/fístula, obstrução, perfusão, função orgânica, infecção e tromboembolismo; revisar terapias oncológicas recentes.'],
    conduta: ['Sangramento: hemostasia e protocolo de hemorragia. Infecção/fístula: controle de foco e protocolo de sepse/infecção intra-abdominal.', 'Suspeita de TEP, insuficiência respiratória ou LRA: usar protocolo da síndrome correspondente.', 'Planejar alimentação, analgesia, profilaxias e objetivos de cuidado com cirurgia/oncologia.'],
    medicacoes: [], alertas: ['Não usar quimioterapia, corticoide ou antibiótico empírico de forma indistinta apenas pelo diagnóstico oncológico.', 'Reavaliar risco hemorrágico antes de anticoagulação e função renal antes de drogas.'],
    fontes: [fonte('NICE — cuidado perioperatório de adultos', 'https://www.nice.org.uk/guidance/ng180/chapter/recommendations', '2020'), fonte('WSES — princípios de avaliação e cirurgia em lesões intestinais', 'https://link.springer.com/article/10.1186/s13017-022-00418-y', '2022')], revisadoEm: '2026-11-26',
  },
]
