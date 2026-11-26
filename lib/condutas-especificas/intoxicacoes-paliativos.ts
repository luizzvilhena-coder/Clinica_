import type { FonteConduta, MedicacaoConduta, ProtocoloConduta } from './types'

const revisadoEm = '2026-11-26'
const fonte = (titulo: string, url: string, ano: string): FonteConduta => ({ titulo, url, ano })
const antidotos = 'https://www.ciusss-capitalenationale.gouv.qc.ca/en/antidotes/'
const ahaTox = fonte('AHA — circunstâncias especiais: intoxicações', 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/adult-and-pediatric-special-circumstances-of-resuscitation/', '2025')
const ofidico = fonte('Ministério da Saúde — PCDT acidentes ofídicos, resumo', 'https://www.gov.br/conitec/pt-br/midias/protocolos/2026/pcdt-resumido/pcdt-resumido-acidentes-ofidicos', '2025 / resumo 2026')
const tratamentoOfidico = fonte('Ministério da Saúde — classificação e doses dos soros ofídicos', 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/a/animais-peconhentos/acidentes-ofidicos/tratamento/tratamento', 'PCDT 2025')
const bulaArac = fonte('Instituto Butantan — bula profissional soro antiaracnídico', 'https://butantan.gov.br/assets/arquivos/soros-e-vacinas/2026/soros/Atualizacao%20PT2/02_Bula%20Profissional%20-%20Soro%20antiaracn%C3%ADdico.pdf', '2026')
const manualPaliativo = fonte('Ministério da Saúde / Sírio-Libanês — Manual de Cuidados Paliativos, 2ª edição', 'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/guias-e-manuais/2023/manual-de-cuidados-paliativos-2a-edicao', '2023')
const sintomasNhs = fonte('NHS Ayrshire & Arran — sintomas em cuidados paliativos', 'https://aaamedicines.org.uk/guidelines/palliative-care/palliative-care-symptoms/', '2023')
const ultimosDiasNhs = fonte('NHS Ayrshire & Arran — últimos dias de vida', 'https://aaamedicines.org.uk/guidelines/palliative-care/palliative-care-last-days-of-life/', '2023')
const amibPaliativo = fonte('AMIB — boas práticas para cuidados de fim de vida em UTI', 'https://d1xe7tfg0uwul9.cloudfront.net/amib-portal/wp-content/uploads/2026/03/06155407/Orienta_es_Boas_Pr_ticas_CP_em_UTI.pdf', 'Comitê 2024–2025 / publicação 2026')
const carvao: MedicacaoConduta = {
  nome: 'Carvão ativado — somente após seleção toxicológica', dose: '1 g/kg, máximo usual 50 g', via: 'VO ou sonda, com via aérea protegida', intervalo: 'Dose única; maior benefício até 1 h da ingestão',
  diluicao: 'Suspensão aquosa da apresentação disponível; conferir concentração em g/mL. Não administrar por via EV.',
  observacoes: 'Não adsorve adequadamente etanol, metanol, etilenoglicol ou lítio. Evitar em cáusticos, obstrução/íleo e risco de aspiração. Doses repetidas apenas para toxinas selecionadas com CIATox.'
}
const fomepizol: MedicacaoConduta = {
  nome: 'Fomepizol — bloqueio da álcool-desidrogenase', dose: '15 mg/kg de ataque; depois 10 mg/kg por 4 doses; a seguir 15 mg/kg por dose', via: 'EV', intervalo: 'Ataque e manutenção a cada 12 h; cada dose em 30 min',
  diluicao: 'Apresentação de referência 1 g/mL: adicionar a dose calculada a pelo menos 100 mL de SF 0,9% ou SG 5%; infundir todo o volume em 30 min.',
  observacoes: 'Durante hemodiálise, administrar a cada 4 h; ajustar doses de início/fim conforme tabela da bula. Parar quando tóxico <20 mg/dL, pH normal e assintomático. Confirmar disponibilidade com CIATox; não atrasar bloqueio ou transferência por falta local.'
}
const fonteFomepizol = fonte('DailyMed — Fomepizole, dose e preparo', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1dea37fd-ec17-416e-b28e-980a87d49e1a', '2023; versão consultada 2026')

const base = (id: string, titulo: string, categoria: string, campos: Omit<ProtocoloConduta, 'id' | 'titulo' | 'categoria' | 'revisadoEm'>): ProtocoloConduta => ({ id, titulo, categoria, ...campos, revisadoEm })

export const protocolosIntoxicacoesPaliativos: ProtocoloConduta[] = [
  base('intoxicacao-exogena', 'Intoxicação exógena — abordagem inicial', 'Intoxicações', {
    aliases: ['envenenamento', 'toxicologia', 'toxíndrome', 'overdose'],
    contexto: 'Adulto com exposição tóxica suspeita ou confirmada. A identidade, formulação, quantidade e tempo orientam o tratamento.',
    avaliacao: ['ABCDE, glicemia imediata, ECG, temperatura, gasometria/eletrólitos, função renal; pesquisar coingestões.', 'Contatar CIATox e guardar embalagem/foto. Identificar depressão respiratória, choque, convulsões, QRS largo e acidose.'],
    conduta: ['Estabilizar ventilação/perfusão antes da descontaminação; proteger equipe e retirar roupas contaminadas.', 'Não induzir vômito nem fazer lavagem gástrica de rotina. Definir janela de observação conforme agente e liberação prolongada.'],
    medicacoes: [carvao, {
      nome: 'Naloxona — se toxíndrome opioide com hipoventilação', dose: '0,1–0,4 mg; iniciar 0,04 mg se dependência de opioide ou necessidade de preservar analgesia', via: 'EV', intervalo: 'Titular a cada 2–3 min à ventilação; recorrência pode exigir infusão de 2/3 da dose efetiva por hora',
      diluicao: 'Ampola 0,4 mg/mL: 1 mL + 9 mL de SF 0,9% = 10 mL a 0,04 mg/mL para titulação.',
      observacoes: 'Ventilar primeiro se apneia. Doses maiores podem ser necessárias; monitorar ressedações e abstinência. Não usar como teste de despertar isolado.'
    }],
    alertas: ['Não há antídoto universal. Flumazenil empírico em intoxicação desconhecida pode precipitar convulsões.', 'Toda dose depende da toxina e gravidade; não copiar todos os antídotos para uma prescrição.'],
    fontes: [ahaTox, fonte('Centre antipoison du Québec — carvão ativado', 'https://www.ciusss-capitalenationale.gouv.qc.ca/antidotes/charbon-de-bois-active', 'Consulta 2026'), fonte('Centre antipoison du Québec — naloxona hospitalar', antidotos + 'naloxone-hospital-administration', 'Consulta 2026')]
  }),
  base('intoxicacao-etanol', 'Intoxicação por etanol', 'Intoxicações', {
    aliases: ['álcool', 'embriaguez', 'encefalopatia de Wernicke'], contexto: 'Depressão neurológica atribuível ao etanol após excluir hipoglicemia, trauma e coingestão.',
    avaliacao: ['Glicemia, via aérea, trauma craniano, hipotermia e distúrbios eletrolíticos.', 'Avaliar dependência, desnutrição e risco de abstinência; ataxia, confusão ou oftalmoplegia sugerem Wernicke.'],
    conduta: ['Tratamento de suporte; administrar glicose imediatamente se hipoglicemia, sem aguardar tiamina.', 'Cristaloide somente quando há depleção; hidratação não acelera a eliminação do etanol. Observar até recuperação clínica e planejar seguimento.'],
    medicacoes: [{ nome: 'Tiamina — alto risco nutricional, sem Wernicke', dose: '200–300 mg', via: 'EV', intervalo: 'A cada 24 h por 3–5 dias, com revisão diária', diluicao: 'Na apresentação EV compatível: diluir a dose em 50–100 mL de SF 0,9%; infundir em 30 min conforme bula.', observacoes: 'Se Wernicke suspeita/confirmada: 300–500 mg EV a cada 8 h por 3–5 dias; reavaliar resposta e continuidade. Corrigir hipomagnesemia; vigiar anafilaxia.' }],
    alertas: ['Rebaixamento persistente não deve ser atribuído automaticamente à alcoolemia. Carvão não adsorve etanol.'],
    fontes: [fonte('Department of Health and Social Care — alcohol care in acute hospitals', 'https://www.gov.uk/guidance/clinical-guidelines-for-alcohol-treatment/16-alcohol-care-in-acute-hospitals', '2025; atualização 2026'), fonte('SmPC — Thiamine hydrochloride 50 mg/mL', 'https://www.medicines.org.uk/emc/product/100206/smpc', 'Consulta 2026')]
  }),
  base('intoxicacao-metanol', 'Intoxicação por metanol', 'Intoxicações', {
    aliases: ['álcool metílico', 'cegueira tóxica'], contexto: 'Suspeita de metanol com acidose de ânion gap, alteração visual ou exposição compatível; não aguardar dosagem para iniciar antídoto.',
    avaliacao: ['pH, bicarbonato, Na/Cl, osmolaridade medida, etanol, metanol e exame visual; hiatos normais isolados não excluem intoxicação tardia.'],
    conduta: ['Acionar CIATox e nefrologia imediatamente; corrigir acidemia com avaliação seriada.', 'EXTRIP indica hemodiálise se coma, convulsão, déficit visual novo, pH ≤7,15, acidose persistente, ânion gap >24 mmol/L ou disfunção renal; concentrações também indicam conforme antídoto (70 mg/dL com fomepizol, 60 com etanol, 50 sem bloqueador).', 'Manter bloqueador enzimático durante diálise. Etanol farmacêutico é alternativa protocolada se fomepizol indisponível, com controle de alcoolemia e glicemia pelo CIATox.'],
    medicacoes: [fomepizol, { nome: 'Ácido folínico (leucovorina) — adjuvante', dose: 'Sem acidose: 1 mg/kg, máximo 50 mg; com acidose: 2 mg/kg, máximo 100 mg', via: 'EV', intervalo: 'Sem acidose a cada 6 h; com acidose a cada 4–6 h', diluicao: 'Dose <100 mg: solução 10 mg/mL pode ser EV lenta. Dose ≥100 mg: diluir em 50 mL de SF 0,9% ou SG 5% e infundir em 15–60 min; máximo 160 mg/min.', observacoes: 'Adjuvante, não substitui bloqueador nem diálise. Continuar até eliminação do metanol e correção da acidose; validar apresentação e esquema com toxicologia.' }],
    alertas: ['Não confundir mg/L com mg/dL. A indicação de diálise não depende somente da dosagem do tóxico.'],
    fontes: [fonteFomepizol, fonte('EXTRIP — metanol', 'https://www.extrip-workgroup.org/methanol', '2015'), fonte('Centre antipoison du Québec — leucovorina', antidotos + 'leucovorin-calcium', 'Consulta 2026')]
  }),
  base('intoxicacao-etilenoglicol', 'Intoxicação por etilenoglicol', 'Intoxicações', {
    aliases: ['anticongelante', 'etilenoglicol'], contexto: 'Exposição com depressão neurológica, acidose, hipocalcemia ou lesão renal; oxalato urinário pode estar ausente.',
    avaliacao: ['Gasometria, eletrólitos incluindo cálcio, osmolaridade e dosagem do tóxico, creatinina/diurese; avaliar coingestão de etanol.'],
    conduta: ['Iniciar bloqueio enzimático diante de suspeita relevante e discutir nefrologia/CIATox.', 'EXTRIP recomenda diálise com coma, convulsão ou LRA KDIGO 2–3; ânion gap (Na + K − Cl − HCO 3) >27 mmol/L também indica. Com fomepizol, considerar se etilenoglicol >310 mg/dL; os limites mudam se etanol ou nenhum antídoto estiver disponível.', 'Corrigir distúrbios metabólicos; tratar hipocalcemia se sintomática. Não realizar diurese forçada.'], medicacoes: [fomepizol],
    alertas: ['Hiato osmolar baixo não afasta apresentação tardia. Referência EXTRIP 2023 usa ânion gap incluindo K; conferir fórmula antes de aplicar limites.'],
    fontes: [fonteFomepizol, fonte('EXTRIP — etilenoglicol', 'https://www.extrip-workgroup.org/ethylene-glycol', '2023')]
  }),
  base('intoxicacao-litio', 'Intoxicação por lítio', 'Intoxicações', {
    aliases: ['litemia elevada', 'toxicidade por lítio'], contexto: 'Exposição aguda, crônica ou aguda sobre uso crônico; gravidade neurológica pode ser desproporcional à litemia.',
    avaliacao: ['Litemias seriadas, função renal, Na, ECG, tremor/ataxia/confusão/convulsão; verificar liberação prolongada e horário de coleta.'],
    conduta: ['Suspender lítio e interações que reduzam depuração; corrigir depleção com cristaloide isotônico, guiado por volemia, Na e diurese.', 'EXTRIP recomenda diálise se disfunção renal e lítio >4 mEq/L, ou redução da consciência, convulsões ou arritmia ameaçadora independentemente da litemia.', 'Considerar também se >5 mEq/L, confusão ou tempo previsto >36 h para <1 mEq/L. Preferir hemodiálise intermitente quando viável; dosar por 12 h após interrupção para rebote.'], medicacoes: [],
    alertas: ['Não existe antídoto. Carvão não adsorve lítio; lavagem intestinal com polietilenoglicol é decisão toxicológica em ingestões selecionadas, não de rotina.'],
    fontes: [fonte('EXTRIP — lítio', 'https://www.extrip-workgroup.org/lithium', '2015')]
  }),
  base('intoxicacao-antipsicoticos', 'Intoxicação por antipsicóticos', 'Intoxicações', {
    aliases: ['quetiapina', 'olanzapina', 'haloperidol', 'distonia aguda', 'síndrome neuroléptica maligna'], contexto: 'A toxicidade varia por agente: sedação, hipotensão, anticolinergia, distonia, hipertermia e alterações eletrocardiográficas.',
    avaliacao: ['Identificar fármaco, formulação prolongada e coingestões; ECG seriado, K/Mg, temperatura, CK/creatinina e via aérea.'],
    conduta: ['Suporte respiratório/circulatório e correção de eletrólitos; carvão apenas em ingestão selecionada com via aérea segura.', 'Hipotensão persistente após reposição criteriosa requer vasopressor. Em quetiapina, preferir noradrenalina; adrenalina pode agravar hipotensão por bloqueio alfa.', 'Hipertermia com rigidez e disautonomia sugere síndrome neuroléptica maligna: suspender agente, resfriar, hidratar conforme perfusão e discutir terapêutica específica com toxicologia/neurologia.'],
    medicacoes: [{ nome: 'Difenidramina — apenas distonia extrapiramidal aguda', dose: '50 mg', via: 'EV', intervalo: 'Dose inicial; se recorrência, revisar diagnóstico e manutenção VO por 24–48 h', diluicao: 'Apresentação 50 mg/mL: pode administrar sem diluição em pelo menos 2 min, máximo 25 mg/min; diluição com SF pode facilitar aplicação.', observacoes: 'Não é antídoto da intoxicação global nem tratamento de delirium anticolinérgico. Pode agravar anticolinergia, sedação e retenção urinária.' }],
    alertas: ['Não administrar mais antipsicótico para tratar agitação sem avaliar a toxíndrome. Tratar torsades/QRS largo pelo protocolo correspondente com toxicologia.'],
    fontes: [ahaTox, fonte('Royal Children’s Hospital — quetiapina, mecanismo e manejo de suporte', 'https://www.rch.org.au/clinicalguide/guideline_index/Quetiapine_Poisoning/', '2019; limites de observação pediátricos não aplicados aqui'), fonte('Centre antipoison du Québec — difenidramina e reações extrapiramidais', antidotos + 'diphenhydramine', '2022')]
  }),
  base('intoxicacao-organofosforados', 'Organofosforados e carbamatos', 'Intoxicações', {
    aliases: ['pesticidas', 'agrotóxicos', 'síndrome colinérgica', 'chumbinho'], contexto: 'Broncorreia, broncoespasmo, bradicardia/hipotensão e sinais nicotínicos após anticolinesterásico.',
    avaliacao: ['Proteção da equipe, exposição cutânea, ventilação/aspiração, fasciculações, fraqueza e convulsões; não aguardar colinesterase para tratar.'],
    conduta: ['Retirar roupa e lavar pele; aspirar secreções e ventilar precocemente quando necessário.', 'Atropinizar pelo controle de broncorreia, ventilação e perfusão, sem usar pupila ou taquicardia isolada como alvo.', 'Oxime é adjuvante na intoxicação organofosforada com fraqueza/gravidade. Em carbamato conhecido o benefício é incerto; decidir com CIATox, sobretudo se agente desconhecido.'],
    medicacoes: [{ nome: 'Atropina', dose: '1–2 mg inicial; dobrar doses sucessivas até controle clínico', via: 'EV', intervalo: 'A cada 5 min na carga; manutenção usual 10–20% da carga total por hora, titulada', diluicao: 'Bolus EV direto. Para bomba, preparar concentração final de 0,1 mg/mL em SF 0,9%, contabilizando o volume das ampolas.', observacoes: 'Não há teto cumulativo fixo nesta toxíndrome. Atropina não reverte paralisia nicotínica; vigiar delirium anticolinérgico/íleo e recorrência de secreções.' }, { nome: 'Pralidoxima — quando indicada', dose: '1–2 g em 15–30 min; depois 8–10 mg/kg/h, máximo 650 mg/h no esquema desta fonte', via: 'EV', intervalo: 'Carga e infusão contínua; duração por toxina e resposta', diluicao: 'Frasco 1 g: reconstituir com 20 mL de água estéril (50 mg/mL); carga diluída em 100 mL de SF. Bomba: 2 g (40 mL) +210 mL de SF =250 mL a 8 mg/mL.', observacoes: 'Não substitui atropina. Reduzir/individualizar em disfunção renal; disponibilidade e esquema devem ser confirmados com CIATox.' }],
    alertas: ['Evitar succinilcolina quando houver inibição de colinesterase, pois a paralisia pode prolongar. Não usar dose de atropina de bradicardia como limite de intoxicação.'],
    fontes: [ahaTox, fonte('Centre antipoison du Québec — atropina', antidotos + 'atropine', 'Consulta 2026'), fonte('Atlantic Canada Poison Centre — pralidoxima adulto', 'https://atlanticcanadapoisoncentre.ca/pralidoxime-adult.html', '2024'), fonte('DailyMed — Protopam chloride', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2741d8fd-51c2-46be-880b-99f2b20a6137', '2026')]
  }),
  base('intoxicacao-herbicidas', 'Herbicidas — paraquat e outras formulações', 'Intoxicações', {
    aliases: ['paraquat', 'glifosato', 'diquat', 'herbicida'], contexto: 'A formulação define o risco. Ingestão de paraquat exige internação e contato imediato com CIATox, mesmo sem sintomas.',
    avaliacao: ['Identificar rótulo/concentração; avaliar lesão de mucosas, gasometria, função renal/hepática e progressão pulmonar.'],
    conduta: ['Descontaminar pele/olhos e oferecer suporte; não induzir vômito nem fazer lavagem gástrica de rotina.', 'Em paraquat, evitar hiperóxia desnecessária, mas tratar hipoxemia com a menor FiO2 eficaz. Avaliar precocemente estratégias extracorpóreas com toxicologia; benefício é incerto e tempo-dependente.', 'Não existe antídoto comprovado para paraquat. Corticoide/ciclofosfamida não constituem esquema universal validado; decisão especializada. Glifosato não recebe atropina automaticamente.'],
    medicacoes: [{ ...carvao, observacoes: 'No paraquat, considerar precocemente em paciente cooperativo ou com via aérea protegida, após avaliação do CIATox. Lesão cáustica/aspiração pode impedir administração.' }],
    alertas: ['Não extrapolar tratamento de organofosforado para todo agrotóxico. A restrição de oxigênio não autoriza deixar hipoxemia sem tratamento.'],
    fontes: [fonte('Australian Department of Health — acute chemical exposures, capítulo paraquat', 'https://www.health.gov.au/sites/default/files/documents/2022/07/australian-clinical-guidelines-for-acute-exposures-to-chemical-agents-of-health-concern.pdf', '2022'), fonte('CDC — paraquat', 'https://www.cdc.gov/chemical-emergencies/chemical-fact-sheets/paraquat.html', '2026'), fonte('Centre antipoison du Québec — carvão ativado', 'https://www.ciusss-capitalenationale.gouv.qc.ca/antidotes/charbon-de-bois-active', 'Consulta 2026')]
  }),
  base('intoxicacao-cianeto', 'Intoxicação por cianeto', 'Intoxicações', {
    aliases: ['inalação de fumaça', 'hidroxocobalamina'], contexto: 'Exposição compatível, colapso cardiovascular/neurológico e acidose láctica; em incêndio pode coexistir monóxido de carbono.',
    avaliacao: ['Via aérea/lesão inalatória, lactato, gasometria, ECG e carboxi-hemoglobina; colher exames antes do antídoto se não atrasar tratamento.'],
    conduta: ['Remover exposição, iniciar oxigênio a 100% e suporte ventilatório/hemodinâmico; antídoto não deve aguardar resultado do cianeto.', 'Se exposição a fumaça com CO, preferir hidroxocobalamina; nitritos podem agravar redução de transporte de oxigênio.'],
    medicacoes: [{ nome: 'Hidroxocobalamina — formulação antídoto', dose: '5 g; pode repetir 5 g conforme gravidade/resposta, total 10 g', via: 'EV', intervalo: 'Primeira dose em 15 min; segunda em 15 min a 2 h conforme condição', diluicao: 'Cyanokit 5 g: reconstituir com 200 mL de SF 0,9%, concentração 25 mg/mL. Usar equipo próprio; não misturar na mesma linha com outros fármacos.', observacoes: 'A formulação vitamínica em mg não equivale ao kit antídoto. Pode causar hipertensão, coloração vermelha, interferência laboratorial e nos detectores de fuga de sangue da diálise.' }],
    alertas: ['Confirmar acesso ao antídoto e transporte sem atrasar ressuscitação. Não presumir que todo incêndio indica hidroxocobalamina.'],
    fontes: [ahaTox, fonte('DailyMed — Cyanokit, posologia e reconstituição', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d56fcc8d-bd64-46ab-b0c0-2124bd745a6b', 'Versão consultada 2026')]
  }),
  base('intoxicacao-co', 'Intoxicação por monóxido de carbono', 'Intoxicações', {
    aliases: ['CO', 'carboxi-hemoglobina', 'COHb'], contexto: 'Exposição a combustão em ambiente fechado; saturação convencional pode parecer normal apesar da intoxicação.',
    avaliacao: ['COHb por co-oximetria, exame neurológico, ECG/troponina, gasometria e gestação. COHb isolada não mede toda a gravidade.'],
    conduta: ['Retirar da fonte, dar oxigênio a 100% até resolução dos sintomas, usualmente 4–5 h, com reavaliações neurológicas.', 'Discutir câmara hiperbárica se COHb>25–30%, perda de consciência, comprometimento neurológico/cardíaco ou acidose grave; considerar níveis menores conforme clínica. Gestantes exigem avaliação hiperbárica precoce.', 'Orientar seguimento para manifestações neurológicas tardias.'],
    medicacoes: [{ nome: 'Oxigênio', dose: 'FiO2 de 100%', via: 'Máscara com reservatório bem ajustada; via aérea avançada se indicada', intervalo: 'Contínuo até remissão clínica; reavaliar em série', diluicao: 'Não se aplica; ajustar equipamento para entregar alta FiO2.', observacoes: 'Não atrasar oxigênio para coletar COHb. Avaliação hiperbárica é clínica, incluindo gestação e lesão miocárdica.' }],
    alertas: ['Oxímetro de pulso comum não exclui CO. Avaliar cianeto associado em incêndios.'],
    fontes: [fonte('CDC — clinical guidance for carbon monoxide poisoning', 'https://www.cdc.gov/carbon-monoxide/hcp/clinical-guidance/index.html', '2026')]
  }),
  ...([
    { id: 'acidente-botropico', titulo: 'Acidente botrópico', aliases: ['jararaca', 'Bothrops'], dose: 'Leve: 3; moderado: 6; grave: 12 frascos-ampola', soro: 'Soro antibotrópico pentavalente (SABr); SABL ou SABC conforme disponibilidade', gravidade: 'Leve: edema até 1 segmento; moderado: 2 segmentos; grave: 3 segmentos ou hemorragia grave, choque ou LRA.', alerta: 'Coagulopatia pode ocorrer sem edema extenso; dosar coagulação/função renal e reavaliar resposta.' },
    { id: 'acidente-crotalico', titulo: 'Acidente crotálico', aliases: ['cascavel', 'Crotalus'], dose: 'Leve: 5; moderado: 10; grave: 20 frascos-ampola', soro: 'Soro anticrotálico (SACr) ou antibotrópico-anticrotálico (SABC)', gravidade: 'Progressão de neuroparalisia, mialgia e mioglobinúria; oligúria caracteriza gravidade.', alerta: 'Vigiar fraqueza respiratória, rabdomiólise e LRA; edema local discreto não exclui envenenamento grave.' },
    { id: 'acidente-laquetico', titulo: 'Acidente laquético', aliases: ['surucucu', 'Lachesis'], dose: 'Moderado: 10; grave: 20 frascos-ampola', soro: 'Soro antibotrópico-antilaquético (SABL)', gravidade: 'Não há classificação leve: síndrome local/hemorrágica; manifestações vagais e hemorragia intensa indicam gravidade.', alerta: 'Distinguir de botrópico para selecionar soro; vigiar bradicardia/hipotensão e hemorragia.' },
    { id: 'acidente-elapidico', titulo: 'Acidente elapídico', aliases: ['coral verdadeira', 'Micrurus'], dose: 'Leve: sem soro inicialmente; moderado: 5; grave: 10 frascos-ampola', soro: 'Soro antielapídico bivalente (SAEla)', gravidade: 'Leve: manifestações locais somente; moderado: ptose/fraqueza sem paralisia; grave: paralisia, disfagia ou falência respiratória.', alerta: 'Manifestações locais isoladas exigem observação hospitalar por possível progressão; preparar ventilação imediatamente quando há fraqueza bulbar/respiratória.' }
  ]).map(p => base(p.id, p.titulo, 'Animais peçonhentos', {
    aliases: p.aliases, contexto: 'Soroterapia hospitalar conforme PCDT aprovado 2025, resumo 2026. ' + p.gravidade,
    avaliacao: ['Classificação clínica, coagulação, hemograma, função renal e ventilação; acionar centro de referência/CIATox.'],
    conduta: ['Iniciar soro específico indicado precocemente; não fazer garrote, incisão ou injeção no local. Preparar manejo de anafilaxia.'],
    medicacoes: [{ nome: p.soro, dose: p.dose, via: 'EV', intervalo: 'Quantidade inicial integral em uma infusão; reavaliar, sem fracionar em horários', diluicao: 'SF 0,9% ou SG 5% conforme bula; SAEla: proporção de soro: diluente 1: 2 a 1: 5. PCDT orienta 8–12 mL/min, individualizando volume e tolerância.', observacoes: 'Conferir tipo, potência e volume do frasco; não substituir por soro veterinário. Interromper temporariamente e tratar reação grave; após controle, reavaliar reinício.' }],
    alertas: [p.alerta, 'Não confundir estas doses com tabelas antigas; mesma dose de antiveneno para adulto e criança, conforme gravidade.'],
    fontes: [tratamentoOfidico, ofidico]
  })),
  base('acidente-escorpionico', 'Acidente escorpiônico', 'Animais peçonhentos', {
    aliases: ['escorpião', 'Tityus', 'escorpionismo'], contexto: 'PCDT 2025/resumo 2026: distinguir efeito autonômico sistêmico de alterações discretas explicadas pela dor.',
    avaliacao: ['Dor, vômitos, sudorese, frequência cardíaca/PA, perfusão, edema pulmonar e disfunção miocárdica.'],
    conduta: ['Leve: tratamento da dor e observação; moderado/grave: antiveneno e vigilância hospitalar, pelo menos 24 h quando há soroterapia.', 'Corrigir insuficiência respiratória e choque; evitar sobrecarga volêmica.'],
    medicacoes: [{ nome: 'Soro antiescorpiônico (SAEsc); SAA se indisponível ou agente duvidoso', dose: 'Moderado: 3; grave: 6 frascos-ampola; leve: sem soro', via: 'EV', intervalo: 'Dose integral precoce; não ultrapassar 6 frascos neste PCDT', diluicao: 'SAEsc em SF 0,9% ou SG 5%, soro: diluente 1: 2 a 1: 5 (admite 1: 1); infundir em 10–15 min conforme tolerância. SAA: 20–60 min.', observacoes: 'Usar estrutura para anafilaxia e ajustar volume se cardiopatia/edema. O PCDT recente fixa 3/6, diferindo de faixas em bulas/tabelas antigas.' }],
    alertas: ['Antiveneno não substitui suporte cardiopulmonar. Não usar soro em quadro exclusivamente local sem indicação clínica.'],
    fontes: [fonte('Ministério da Saúde — PCDT acidentes escorpiônicos, resumo', 'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/a/animais-peconhentos/publicacoes/protocolo-clinico-e-diretrizes-terapeuticas-dos-acidentes-escorpionicos-resumido', '2025 / resumo 2026')]
  }),
  base('acidente-aranhas', 'Acidentes por aranhas — Phoneutria e Loxosceles', 'Animais peçonhentos', {
    aliases: ['aranha-armadeira', 'aranha-marrom', 'foneutrismo', 'loxoscelismo'], contexto: 'Foneutrismo: dor/autonomia sistêmica. Loxoscelismo: lesão sugestiva com possível hemólise e LRA.',
    avaliacao: ['Identificar síndrome; no loxoscelismo avaliar Hb, bilirrubina/LDH, urina e creatinina em série.'],
    conduta: ['Controlar dor e monitorar progressão; encaminhar comprometimento sistêmico a referência.', 'Hemólise exige avaliação urgente e suporte renal/transfusional conforme clínica. Soro não substitui esse suporte.'],
    medicacoes: [{ nome: 'Soro antiaracnídico (SAA) ou antiloxoscélico (SALox)', dose: 'Phoneutria: moderado 3/grave 6 frascos (GuiaMS 2024). Loxosceles: moderado 5/grave 10; leve: sem soro.', via: 'EV', intervalo: 'Quantidade integral em uma infusão, precoce, com vigilância', diluicao: 'BulaSAA: SF 0,9% ou SG 5%; infusão 20–60 min. Pode ser sem diluição se risco de sobrecarga, conforme fabricante e equipe.', observacoes: 'Phoneutria usaSAA; SALox é específico paraLoxosceles. A bulaSAA 2026 ainda traz faixas antigas dePhoneutria (2–4/5–10); confirmar protocolo do centro e registrar a referência adotada.' }],
    alertas: ['Não generalizar soroterapia para toda aranha. Latrodectus e outros agentes requerem avaliação e tratamento próprios com CIATox.'],
    fontes: [fonte('Ministério da Saúde — Guia de Vigilância 2024, antivenenos para aranhas', 'https://miniapps.saude.gov.br/animais-peconhentos/guia-de-vigilancia/antivenenos/acidentes-por-aranhas', '2024'), bulaArac]
  }),
  base('dor-aguda-uti', 'Dor aguda no paciente crítico', 'Dor e cuidados paliativos', {
    aliases: ['analgesia', 'dor no paciente crítico', 'BPS', 'CPOT'], contexto: 'Avaliar autorrelato quando possível; BPS/CPOT se incapaz de comunicar. Tratar causa e dor antes de aumentar sedação.',
    avaliacao: ['Intensidade e mecanismo, procedimentos, função renal/hepática, tolerância prévia a opioide, ventilação e PA.'],
    conduta: ['Combinar medidas não farmacológicas e analgesia multimodal; antecipar procedimentos dolorosos.', 'Opioide EV titulado é opção principal na dor não neuropática importante. Reavaliar escore e eventos adversos após cada ajuste.'],
    medicacoes: [{ nome: 'Fentanil — opção para infusão titulada', dose: 'Início usual 12,5–25 microgramas/h; ajustar à resposta', via: 'EV em bomba', intervalo: 'Contínuo, reavaliando dor e ventilação após ajustes', diluicao: 'Apresentação 50 microgramas/mL pode ser usada em bomba conforme bula/protocolo institucional; se houver diluição, registrar dose total e volume final.', observacoes: 'A dose é em microgramas. Pode acumular em infusão prolongada; vigiar rigidez, depressão respiratória e interaçãoCYP3A4. Dose de opioide tolerante precisa ser individualizada.' }],
    alertas: ['Dor e agitação não são equivalentes. Bloqueio neuromuscular não fornece analgesia ou sedação.'],
    fontes: [fonte('SCCM — ICU Liberation, analgesia e doses iniciais de opioides', 'https://www.sccm.org/clinical-resources/iculiberation-home/abcdef-bundles', 'PADIS 2018 / recurso consultado 2026'), fonte('DailyMed — Fentanyl citrate injection', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ce5db1c2-feb1-4ad2-847a-d02e865bd47e', '2026')]
  }),
  base('paliativo-fim-vida', 'Cuidados paliativos e fim de vida', 'Dor e cuidados paliativos', {
    aliases: ['paciente terminal', 'doença ameaçadora da vida', 'doença irreversível', 'morte iminente', 'conforto no fim da vida', 'terminalidade'],
    contexto: 'Cuidados paliativos acompanham tratamento modificador da doença; a prioridade de conforto é definida pelo contexto e pelos valores do paciente.',
    avaliacao: ['Reversibilidade/prognóstico, capacidade decisória, preferências/diretivas, sofrimento físico/psicossocial/espiritual e necessidades da família.'],
    conduta: ['Combinar objetivos e medidas proporcionais; registrar responsáveis, justificativa e plano de reavaliação.', 'Nos últimos dias, reduzir intervenções sem benefício de conforto e antecipar dor, dispneia, ansiedade, delirium e secreções. Favorecer presença familiar e cuidado da boca.'], medicacoes: [],
    alertas: ['Diagnóstico grave ou idade, isoladamente, não determina limitação de suporte. Prescrever medicamentos por sintoma e resposta, não pela etiqueta “paliativo”.'],
    fontes: [amibPaliativo]
  }),
  base('paliativo-dor-dispneia', 'Dor e dispneia em cuidados paliativos', 'Dor e cuidados paliativos', {
    aliases: ['dispneia paliativa', 'dor paliativa'], contexto: 'Adulto com objetivo de aliviar sintoma; tratar causas reversíveis que sejam compatíveis com suas metas.',
    avaliacao: ['Dor/dispneia percebida, opioide prévio nas últimas 24 h, função renal, sedação, via de administração e suporte desejado.'],
    conduta: ['Posicionar, reduzir esforço/ansiedade e oferecer ventilação ambiente direcionada ao rosto; oxigênio conforme hipoxemia/benefício percebido.', 'Escolher um regime e titular. Em uso crônico, calcular resgate a partir da dose total já utilizada e da via; não aplicar dose de iniciante a paciente tolerante.'],
    medicacoes: [{ nome: 'Morfina — paciente sem uso prévio regular de opioide', dose: '2 mg por dose', via: 'SC', intervalo: 'Dispneia: a cada 2 h se necessário; dor nos últimos dias: a cada 1 h se necessário, com reavaliação', diluicao: 'Usar solução injetável compatível com SC; bolus de pequeno volume geralmente dispensa diluição. Para bomba, compatibilidade e volume dependem da apresentação e combinação.', observacoes: 'Reduzir/individualizar em fragilidade. Na disfunção renal avançada, preferir avaliação de alternativa com menor acúmulo; não manter escalada de morfina sem revisão. ≥3 resgates em 4 h sem benefício exige avaliação urgente.' }],
    alertas: ['Morfina não é utilizada para induzir sedação paliativa. Monitorar conforto, sedação indesejada e toxicidade; titular para o sintoma.'],
    fontes: [sintomasNhs, ultimosDiasNhs]
  }),
  base('paliativo-ansiedade-delirium', 'Ansiedade, agitação e delirium no fim de vida', 'Dor e cuidados paliativos', {
    aliases: ['ansiedade paliativa', 'delirium paliativo', 'agitação terminal'], contexto: 'Distinguir ansiedade de delirium e avaliar retenção urinária, fecaloma, dor, efeitos de drogas e causas metabólicas tratáveis.',
    avaliacao: ['Tipo de sofrimento, flutuação cognitiva, medidas reversíveis proporcionais, QTc/Parkinson/corpos deLewy e medicamentos prévios.'],
    conduta: ['Ambiente calmo, familiar presente e comunicação simples; correção de causas quando alinhada às metas.', 'Medicamento é destinado a sofrimento/risco persistente, com menor dose eficaz e revisão. Evitar antipsicótico de rotina em delirium hipoativo sem sofrimento.'],
    medicacoes: [{ nome: 'Midazolam — ansiedade intensa nos últimos dias', dose: '2 mg', via: 'SC', intervalo: 'Até a cada 1 h se necessário, reavaliando antes de repetir', diluicao: 'Bolus SC da solução injetável apropriada; pequenos volumes podem ser usados sem diluir. Para infusão contínua, usar preparação validada pelo serviço.', observacoes: 'Pode piorar delirium fora da situação terminal; não substituir avaliação da causa. Fragilidade/insuficiência renal requerem dose menor. ≥3 resgates em 4 h sem efeito: revisão urgente.' }, { nome: 'Haloperidol — delirium angustiante selecionado', dose: '0,5 mg', via: 'SC — uso fora de bula conforme protocolo paliativo', intervalo: 'A cada 2 h se necessário; máximo 5 mg/24 h neste esquema', diluicao: 'Usar lactato de haloperidol, nunca decanoato. Pequeno volume de bolusSC; diluição e compatibilidade conforme apresentação/farmácia.', observacoes: 'Evitar QT prolongado, Parkinson/corpos deLewy e contraindicações. Se refratário, pedir equipe paliativa; não escalar automaticamente.' }],
    alertas: ['Preservar o nível de interação desejado. O objetivo e a intensidade da intervenção devem ser registrados.'],
    fontes: [ultimosDiasNhs, fonte('NHS Greater Manchester — controle de sintomas paliativos', 'https://gmmmg.nhs.uk/wp-content/uploads/2025/05/Palliative-Care-Pain-and-Symptom-Control-Guidelines-DIGITAL.pdf', '2025')]
  }),
  base('paliativo-boca-seca-secrecoes', 'Boca seca e secreções no fim de vida', 'Dor e cuidados paliativos', {
    aliases: ['xerostomia', 'sororoca', 'secreções respiratórias paliativas'], contexto: 'Distinguir desconforto do paciente de ruído respiratório que angustia familiares; avaliar hidratação e fármacos.',
    avaliacao: ['Mucosas, candidíase/lesões, deglutição, retenção de secreção e sobrecarga de fluidos.'],
    conduta: ['Higiene oral e umidificação frequentes; pequenos goles somente se deglutição segura, gel de saliva quando necessário.', 'Secreções: reposicionamento e revisão do aporte de fluidos; evitar aspiração profunda repetida e traumática. Explicar à família.'],
    medicacoes: [{ nome: 'Butilbrometo de escopolamina — secreção respiratória', dose: '20 mg', via: 'SC — conforme protocolo paliativo', intervalo: 'A cada 1 h se necessário; máximo 120 mg/24 h no esquemaNHS', diluicao: 'Solução injetável para bolusSC conforme apresentação; para bomba 24 h, validar diluente/compatibilidade na farmácia.', observacoes: 'Reduz produção nova, não remove secreção já acumulada; pode piorar boca seca e retenção urinária. Manter se houver benefício clínico.' }],
    alertas: ['Boca seca não é indicação automática de hidratação venosa; esta pode aumentar edema e secreções.'],
    fontes: [fonte('NHS GGC — sintomas paliativos e cuidados de boca', 'https://handbook.ggcmedicines.org.uk/guidelines/palliative-care-and-persistent-pain-in-older-patients/palliative-care-symptoms/', 'Consulta2026'), ultimosDiasNhs]
  }),
  base('paliativo-sedacao', 'Sintoma refratário e sedação paliativa proporcional', 'Dor e cuidados paliativos', {
    aliases: ['sofrimento refratário', 'sedação paliativa'], contexto: 'Sintoma intolerável e refratário após avaliação de alternativas; requer equipe experiente, decisão compartilhada e objetivo proporcional documentado.',
    avaliacao: ['Confirmar refratariedade e consentimento/representação, sintoma-alvo, profundidade desejada, função orgânica e tolerância a benzodiazepínicos.'],
    conduta: ['Acionar cuidados paliativos; registrar indicação e plano de monitorização do conforto. Titular à menor profundidade que alivie o sofrimento.', 'Manter analgesia quando necessária; nutrição/hidratação e limites de suporte são decisões independentes, individualizadas.'],
    medicacoes: [{ nome: 'Midazolam — esquema de referência, titulação presencial', dose: 'Bolus 2 mg e infusão inicial 1 mg/h; usar doses menores no frágil', via: 'EV ou SC (hipodermóclise), conforme protocolo', intervalo: 'Infusão contínua; reavaliar em 1 h. Se desconforto, novo bolus 2 mg e aumentar 1 mg/h sob supervisão', diluicao: 'Ampolas 50 mg/10 mL: 100 mg (20 mL) +80 mL deSF 0,9% =100 mL a 1 mg/mL. Outra concentração exige novo cálculo.', observacoes: 'Esquema do manualMS/Sírio 2023; titulação individual, não faixa para iniciar de uma vez. Se controle difícil ou necessidade crescente, reavaliar indicação e fármacos com especialista; não induzir sedação com opioide.' }],
    alertas: ['Não indicada apenas para facilitar cuidados ou abreviar a vida. Delirium refratário pode precisar de outro fármaco; não aumentar benzodiazepínico de modo automático.'],
    fontes: [manualPaliativo, fonte('Ministério da Saúde — finalidade e critérios da sedação paliativa', 'https://www.gov.br/saude/pt-br/composicao/saes/cuidados-paliativos/perguntas-frequentes-faq/cuidados-paliativos-envolvem-sedar-ou', '2025')]
  }),
  base('paliativo-decisoes-familia', 'Objetivos de cuidado, diretivas e apoio à família', 'Dor e cuidados paliativos', {
    aliases: ['limitação de suporte avançado de vida', 'suspensão de terapias de suporte', 'comunicação de más notícias', 'decisão compartilhada', 'diretivas antecipadas de vontade', 'obstinação terapêutica', 'conflitos de objetivos terapêuticos', 'luto e apoio à família'],
    contexto: 'Planejamento conjunto com paciente capaz ou representante, equipe e família, respeitando valores e situação clínica.',
    avaliacao: ['Compreensão da doença, preferências, diretivas existentes, representante e divergências; prognóstico e incerteza.'],
    conduta: ['Explicar opções em linguagem clara, ouvir prioridades e estabelecer metas de tempo limitado quando houver incerteza.', 'Registrar quais suportes são proporcionais, quais têm limite e plano de conforto. Resolver conflitos com equipe multiprofissional/ética assistencial.', 'Oferecer presença, privacidade, suporte espiritual/psicossocial e acompanhamento de luto.'], medicacoes: [],
    alertas: ['Retirar ou limitar suporte não significa suspender cuidado e alívio de sintomas. A medicação é escolhida pelo sintoma; não há fármaco indicado para uma diretiva ou decisão familiar.'],
    fontes: [amibPaliativo]
  })
]
