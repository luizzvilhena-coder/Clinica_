import type { ScoreDef } from './escores-referencia'
import { binario, fator, fatores, opcoes, pesos, soma, type Regra } from './itens-escala'

export const rass = pesos('rass', 'RASS observado', [
  ['-5 · Sem reação à voz ou estímulo físico', -5],
  ['-4 · Reage somente ao estímulo físico', -4],
  ['-3 · Move-se ou abre os olhos à voz, sem contato visual', -3],
  ['-2 · Contato visual à voz por menos de 10 segundos', -2],
  ['-1 · Contato visual à voz por pelo menos 10 segundos', -1],
  ['0 · Alerta e calmo', 0],
  ['+1 · Inquieto, sem agressividade', 1],
  ['+2 · Movimentos frequentes sem finalidade ou luta contra ventilador', 2],
  ['+3 · Muito agitado, agressivo ou tenta retirar dispositivos', 3],
  ['+4 · Combativo, com perigo imediato à equipe', 4],
])

const avaliarCam = ([nivel, flutua, atencao, pensamento]: (number | undefined)[]) => {
  if (nivel === undefined) return
  if (nivel < -3) return 'CAM-ICU não avaliável neste nível de sedação.'
  if (flutua === 0 || atencao === 0) return 'CAM-ICU negativo.'
  if (flutua === 1 && atencao === 1) {
    if (nivel !== 0 || pensamento === 1) return 'CAM-ICU positivo.'
    if (pensamento === 0) return 'CAM-ICU negativo.'
  }
}

export const regrasPlantao: Regra[] = [
  {
    name: 'CAM-ICU', description: 'Rastreio de delirium na UTI. Use o teste padronizado de atenção e pensamento.',
    source: 'Vanderbilt University Medical Center / OPAS, algoritmo CAM-ICU',
    items: [
      rass,
      fator('flutuacao', 'Alteração aguda do estado mental ou flutuação nas últimas 24 h'),
      fator('atencao', 'Desatenção: pelo menos 3 erros no teste padronizado'),
      fator('pensamento', 'Pensamento desorganizado: pelo menos 2 erros nas perguntas e comando'),
    ],
    parcial: avaliarCam,
    interpretar: pontos => avaliarCam(pontos) ?? 'Complete os itens necessários.',
  },
  {
    name: 'SIC · coagulopatia induzida por sepse',
    description: 'Em sepse. Use o subtotal SOFA respiratório, cardiovascular, hepático e renal.',
    source: 'Iba et al., BMJ Open 2017. doi:10.1136/bmjopen-2017-017046',
    items: [
      opcoes('plaq', 'Plaquetas (×10⁹/L)', ['≥150', '100 a <150', '<100']),
      opcoes('inr', 'INR', ['≤1,2', '>1,2 a 1,4', '>1,4']),
      opcoes('sofa', 'Subtotal SOFA dos quatro órgãos', ['0', '1', '≥2']),
    ],
    interpretar: ([plaq, inr, sofa]) => {
      const total = plaq + inr + sofa
      const coag = plaq + inr
      return `SIC ${total}/6. Subtotal de coagulação ${coag}/4. ${total >= 4 && coag > 2 ? 'Atinge os critérios do escore.' : 'Abaixo dos critérios do escore.'}`
    },
  },
]

export const escoresPlantao: ScoreDef[] = [
  soma('RASS', 'Classifica agitação e nível de sedação. Avalie observação, resposta à voz e depois a estímulo físico, conforme necessário.',
    'Sessler et al., AJRCCM 2002. doi:10.1164/rccm.2107138', [rass],
    pontos => `RASS ${pontos > 0 ? '+' : ''}${pontos} · ${pontos === 0 ? 'Alerta e calmo' : pontos > 0 ? 'Agitação' : 'Sedação ou rebaixamento'}.`),
  soma('BPS · dor na ventilação invasiva', 'Escala comportamental para adultos intubados incapazes de autorrelatar dor.',
    'Payen et al., Crit Care Med 2001. PMID 11801819', [
      pesos('face', 'Expressão facial', [['Relaxada', 1], ['Parcialmente contraída', 2], ['Muito contraída', 3], ['Careta', 4]]),
      pesos('bracos', 'Membros superiores', [['Imóveis', 1], ['Flexão parcial', 2], ['Flexão completa com dedos fletidos', 3], ['Retração persistente', 4]]),
      pesos('vm', 'Sincronia com o ventilador', [['Tolera a ventilação', 1], ['Tosse, mas tolera a maior parte do tempo', 2], ['Luta contra o ventilador', 3], ['Sem sincronia com o ventilador', 4]]),
    ], pontos => `BPS ${pontos}/12. Quanto maior o valor, mais comportamentos associados à dor foram observados.`),
  soma('Ramsay · sedação', 'Selecione a resposta predominante durante a avaliação.',
    'Ramsay et al., BMJ 1974. doi:10.1136/bmj.2.5920.656', [
      pesos('sedacao', 'Nível observado', [
        ['Ansioso, agitado ou inquieto', 1], ['Cooperativo, orientado e tranquilo', 2], ['Responde somente a comandos', 3],
        ['Resposta rápida à percussão glabelar leve ou som forte', 4], ['Resposta lenta ao mesmo estímulo', 5], ['Sem resposta ao estímulo', 6],
      ]),
    ], pontos => `Ramsay ${pontos}/6.`),
  soma('SAS · Sedation-Agitation Scale', 'Escala de Riker para adultos na UTI.',
    'Riker et al., Crit Care Med 1999. PMID 10446827', [
      pesos('nivel', 'Nível observado', [
        ['Irresponsivo a comandos; reação mínima ou ausente à dor', 1], ['Desperta com estímulo físico, sem obedecer a comandos', 2],
        ['Desperta e obedece a comandos simples, depois volta a dormir', 3], ['Calmo, desperta facilmente e coopera', 4],
        ['Ansioso ou agitado, acalma com orientação verbal', 5], ['Muito agitado, persiste apesar de orientação verbal', 6],
        ['Agitação perigosa com risco de lesão ou retirada de dispositivos', 7],
      ]),
    ], pontos => `SAS ${pontos}/7.`),
  soma('FOUR · escala de coma', 'Avalie olhos, resposta motora, reflexos de tronco e respiração.',
    'Wijdicks et al., Ann Neurol 2005. doi:10.1002/ana.20611', [
      opcoes('olhos', 'Resposta ocular', [
        'Olhos fechados à dor', 'Abre à dor', 'Abre à voz alta', 'Olhos abertos sem rastreamento',
        'Rastreia ou pisca sob comando',
      ]),
      opcoes('motor', 'Resposta motora', [
        'Sem resposta à dor ou estado mioclônico generalizado', 'Extensão à dor', 'Flexão à dor',
        'Localiza a dor', 'Executa gesto com a mão sob comando',
      ]),
      opcoes('tronco', 'Reflexos de tronco', [
        'Ausência de reflexos pupilar, corneano e de tosse', 'Ausência dos pupilares e corneanos',
        'Ausência de reflexo pupilar ou corneano', 'Uma pupila dilatada e fixa', 'Reflexos pupilares e corneanos presentes',
      ]),
      opcoes('resp', 'Respiração', [
        'Apneia ou respira na frequência do ventilador', 'Respira acima da frequência do ventilador',
        'Respiração irregular sem intubação', 'Cheyne–Stokes sem intubação', 'Respiração regular sem intubação',
      ]),
    ], pontos => `FOUR ${pontos}/16. Use o perfil dos quatro componentes para comparação seriada.`),
  soma('HAS-BLED', 'Marcadores de risco hemorrágico na fibrilação atrial. Faça revisão individual dos fatores modificáveis.',
    'Pisters et al., Chest 2010. doi:10.1378/chest.10-0134', [
      ...['PAS não controlada >160 mmHg', 'Diálise crônica, transplante renal ou creatinina ≥2,26 mg/dL',
        'Cirrose ou bilirrubina >2× LSN com AST, ALT ou FA >3× LSN', 'AVC prévio',
        'História ou predisposição a sangramento importante', 'INR lábil durante antagonista da vitamina K (TTR <60% ou INR instável)',
        'Idade >65 anos', 'Uso concomitante de antiagregante ou AINE', 'Abuso de álcool'].map(binario),
    ], pontos => pontos >= 3 ? 'Faixa ≥3, de maior risco hemorrágico no modelo.' : 'Faixa 0–2 no instrumento.'),
  soma('Pádua · risco de TEV', 'Avaliação de risco tromboembólico em adultos internados por doença clínica.',
    'Barbar et al., J Thromb Haemost 2010. doi:10.1111/j.1538-7836.2010.04044.x', fatores([
      ['Câncer ativo', 3], ['TEV prévio, exceto trombose venosa superficial', 3], ['Mobilidade reduzida prevista por ≥3 dias', 3],
      ['Trombofilia conhecida', 3], ['Trauma ou cirurgia ≤1 mês', 2], ['Idade ≥70 anos', 1],
      ['Insuficiência cardíaca ou respiratória', 1], ['IAM ou AVC isquêmico agudo', 1],
      ['Infecção aguda ou doença reumatológica ativa', 1], ['IMC ≥30 kg/m²', 1], ['Tratamento hormonal em curso', 1],
    ]), pontos => pontos >= 4 ? 'Faixa ≥4, risco elevado no modelo de Pádua.' : 'Faixa 0–3 no modelo de Pádua.'),
  soma('Khorana · TEV em câncer', 'Modelo original para pacientes ambulatoriais antes de iniciar quimioterapia.',
    'Khorana et al., Blood 2008. doi:10.1182/blood-2007-10-116327', [
      opcoes('tumor', 'Sítio tumoral do modelo original', ['Outros', 'Pulmão, linfoma, ginecológico, bexiga ou testículo', 'Estômago ou pâncreas']),
      ...['Plaquetas ≥350.000/mm³', 'Hemoglobina <10 g/dL ou uso de estimulador de eritropoiese',
        'Leucócitos >11.000/mm³', 'IMC ≥35 kg/m²'].map(binario),
    ], pontos => pontos === 0 ? 'Risco baixo no modelo original.' : pontos <= 2 ? 'Risco intermediário no modelo original.' : 'Risco alto no modelo original.'),
  soma('Lee · RCRI', 'Índice cardíaco revisado para cirurgia não cardíaca.',
    'Lee et al., Circulation 1999. doi:10.1161/01.CIR.100.10.1043', [
      'Cirurgia intraperitoneal, intratorácica ou vascular suprainguinal', 'Cardiopatia isquêmica',
      'Insuficiência cardíaca', 'Doença cerebrovascular', 'Diabetes tratado com insulina', 'Creatinina >2,0 mg/dL',
    ].map(binario), pontos => `RCRI classe ${['I', 'II', 'III', 'IV'][Math.min(pontos, 3)]}. O risco absoluto depende da população e do procedimento.`),
  soma('NYHA · classe funcional', 'Classificação de sintomas de insuficiência cardíaca conforme a limitação de atividade.',
    'American Heart Association, classes funcionais NYHA', [
      pesos('classe', 'Limitação funcional', [
        ['Atividade habitual sem sintomas limitantes', 1], ['Confortável em repouso; sintomas na atividade habitual', 2],
        ['Confortável em repouso; sintomas com atividade inferior à habitual', 3], ['Sintomas em repouso e agravamento com qualquer esforço', 4],
      ]),
    ], pontos => `NYHA classe ${['', 'I', 'II', 'III', 'IV'][pontos]}.`),
  soma('ASA · estado físico pré-operatório', 'Selecione a classe clínica. A letra E é atribuída quando a cirurgia é de emergência.',
    'American Society of Anesthesiologists, ASA Physical Status Classification System', [
      pesos('classe', 'Estado físico', [
        ['Paciente saudável', 1], ['Doença sistêmica leve', 2], ['Doença sistêmica grave', 3],
        ['Doença sistêmica grave com ameaça constante à vida', 4], ['Moribundo que provavelmente não sobreviverá sem a cirurgia', 5],
        ['Morte encefálica declarada para doação de órgãos', 6],
      ]),
    ], pontos => `ASA ${['', 'I', 'II', 'III', 'IV', 'V', 'VI'][pontos]}.`),
  soma('Forrest · sangramento em úlcera péptica', 'Selecione o estigma endoscópico mais relevante.',
    'ESGE, diretriz de hemorragia digestiva alta não varicosa 2021. doi:10.1055/a-1369-5274', [
      opcoes('estigma', 'Achado endoscópico', [
        'Jato arterial', 'Sangramento em porejamento', 'Vaso visível sem sangramento',
        'Coágulo aderido', 'Mancha plana pigmentada', 'Base limpa',
      ]),
    ], pontos => `Forrest ${['Ia', 'Ib', 'IIa', 'IIb', 'IIc', 'III'][pontos]}. ${pontos <= 2 ? 'Estigma de alto risco.' : pontos === 3 ? 'Coágulo aderido.' : 'Estigma de menor risco.'}`),
  soma('Fisher · escala original', 'Graduação tomográfica original na hemorragia subaracnoidea.',
    'Fisher et al., Neurosurgery 1980. PMID 7354892', [
      pesos('tc', 'Padrão na TC', [
        ['Sem sangue detectável', 1], ['Sangue subaracnoideo difuso em camada <1 mm', 2],
        ['Coágulo subaracnoideo localizado ou camada ≥1 mm', 3],
        ['Coágulo intraventricular ou intraparenquimatoso, com HSA difusa ou ausente', 4],
      ]),
    ], pontos => `Fisher original grau ${pontos}/4.`),
  soma('Mottling · perfusão periférica', 'Selecione a extensão do mosqueamento cutâneo a partir do joelho.',
    'Ait-Oufella et al., Intensive Care Med 2011. doi:10.1007/s00134-011-2163-y', [
      opcoes('extensao', 'Maior extensão', [
        'Ausente', 'Pequena área central no joelho', 'Até a borda superior da patela', 'Até a metade da coxa',
        'Até a prega inguinal', 'Ultrapassa a prega inguinal',
      ]),
    ], pontos => `Mottling ${pontos}/5. Maior extensão representa pior perfusão periférica observada.`),
  soma('MASCC · neutropenia febril', 'Estratificação em adultos com câncer e neutropenia febril.',
    'Klastersky et al., J Clin Oncol 2000. doi:10.1200/JCO.2000.18.16.3038', [
      pesos('sintomas', 'Intensidade dos sintomas', [['Graves', 0], ['Moderados', 3], ['Ausentes ou leves', 5]]),
      ...fatores([['Sem hipotensão (PAS >90 mmHg)', 5], ['Sem DPOC', 4],
        ['Tumor sólido ou neoplasia hematológica sem infecção fúngica prévia', 4], ['Sem desidratação que exija fluidos EV', 3],
        ['Início da febre fora da internação', 3], ['Idade <60 anos', 2]]).map(item => ({ ...item, key: 'mascc-' + item.key })),
    ], pontos => pontos >= 21 ? 'Faixa ≥21, risco baixo pelo índice.' : 'Faixa <21, risco elevado pelo índice.'),
  soma('McIsaac · Centor modificado', 'Probabilidade de faringite estreptocócica em pacientes com dor de garganta a partir de 3 anos.',
    'McIsaac et al., CMAJ 1998. PMID 9475915', [
      ...['Temperatura >38 °C', 'Ausência de tosse', 'Linfonodos cervicais anteriores dolorosos', 'Exsudato ou edema amigdaliano'].map(binario),
      pesos('idade', 'Idade', [['3–14 anos', 1], ['15–44 anos', 0], ['≥45 anos', -1]]),
    ], pontos => pontos <= 1 ? 'Probabilidade menor na coorte de validação.' : pontos <= 3 ? 'Probabilidade intermediária na coorte de validação.' : 'Probabilidade maior na coorte de validação.'),
  soma('SCC · graduação da angina', 'Classifique a limitação provocada pela angina aos esforços habituais.',
    'Canadian Cardiovascular Society, classificação funcional de Campeau', [
      pesos('classe', 'Esforço que desencadeia angina', [
        ['Somente esforço intenso, rápido ou prolongado', 1], ['Limitação discreta da atividade habitual', 2],
        ['Limitação acentuada das atividades habituais', 3], ['Qualquer atividade ou em repouso', 4],
      ]),
    ], pontos => `SCC classe ${['', 'I', 'II', 'III', 'IV'][pontos]}.`),
  soma('Karnofsky · KPS', 'Classifique o desempenho funcional em oncologia e cuidados paliativos.',
    'National Cancer Institute, Karnofsky Performance Status', [
      pesos('kps', 'Desempenho funcional', [
        ['Atividade normal sem queixas', 100], ['Atividade normal com sinais ou sintomas leves', 90],
        ['Atividade normal com esforço', 80], ['Autocuidado preservado, incapaz de manter atividade normal ou trabalho', 70],
        ['Precisa de ajuda ocasional; mantém a maioria das atividades pessoais', 60], ['Precisa de ajuda considerável e de cuidados médicos frequentes', 50],
        ['Incapacidade com necessidade de assistência especial', 40], ['Incapacidade grave, com indicação de hospitalização', 30],
        ['Muito doente, exige hospitalização e suporte ativo', 20], ['Moribundo', 10], ['Óbito', 0],
      ]),
    ], pontos => `Karnofsky ${pontos}%.`),
  soma('PPI · índice prognóstico paliativo', 'Estimativa prognóstica populacional em câncer avançado.',
    'Morita et al., Support Care Cancer 1999. doi:10.1007/s005200050242', [
      pesos('pps', 'Palliative Performance Scale', [['≥60%', 0], ['30–50%', 2.5], ['10–20%', 4]]),
      pesos('ingestao', 'Ingestão oral', [['Normal', 0], ['Moderadamente reduzida', 1], ['Muito reduzida', 2.5]]),
      fator('edema', 'Edema'), fator('dispneia', 'Dispneia em repouso', 3.5),
      fator('delirium', 'Delirium (exceto se atribuído exclusivamente a medicamento)', 4),
    ], pontos => pontos > 6 ? 'Faixa associada a sobrevida inferior a 3 semanas na coorte original.'
      : pontos > 4 ? 'Faixa associada a sobrevida inferior a 6 semanas na coorte original.'
      : 'Faixa de menor risco de mortalidade de curto prazo na coorte original.'),
  soma('Aldrete–Kroulik · modificado', 'Avaliação fisiológica na recuperação pós-anestésica.',
    'Aldrete, J Clin Anesth 1995. doi:10.1016/0952-8180(94)00001-W', [
      opcoes('atividade', 'Movimenta voluntariamente ou sob comando', ['Nenhum membro', 'Dois membros', 'Quatro membros']),
      opcoes('resp', 'Respiração', ['Apneia', 'Dispneia ou respiração limitada', 'Respira profundamente e tosse']),
      opcoes('pa', 'Diferença de PA em relação ao pré-anestésico', ['≥50%', '20 a <50%', '<20%']),
      opcoes('consciencia', 'Consciência', ['Sem resposta', 'Desperta quando chamado', 'Totalmente desperto']),
      opcoes('spo2', 'Saturação de oxigênio', ['SpO₂ <90% mesmo com O₂', 'Precisa de O₂ para manter SpO₂ ≥90%', 'SpO₂ >92% em ar ambiente']),
    ], pontos => pontos >= 9 ? 'Faixa ≥9/10. Avalie também os critérios de alta do serviço.' : 'Abaixo de 9/10.'),
  soma('Ranson · etiologia não biliar', 'Na pancreatite aguda não biliar, preencha os dados da admissão e das primeiras 48 horas.',
    'Ranson et al., Surg Gynecol Obstet 1974. PMID 4834279', [
      'Admissão · idade >55 anos', 'Admissão · leucócitos >16.000/mm³', 'Admissão · glicemia >200 mg/dL',
      'Admissão · LDH >350 U/L', 'Admissão · AST >250 U/L', '48 h · queda do hematócrito >10 pontos percentuais',
      '48 h · aumento de BUN >5 mg/dL após fluidos', '48 h · cálcio total <8 mg/dL', '48 h · PaO₂ <60 mmHg',
      '48 h · déficit de base >4 mEq/L', '48 h · terceiro espaço estimado >6 L',
    ].map(binario), pontos => `Ranson ${pontos}/11. A pontuação aumenta com a gravidade prognóstica observada.`),
  soma('Ranson · etiologia biliar', 'Use a variante biliar. Complete as variáveis das primeiras 48 horas.',
    'Ranson, Surg Clin North Am 1982. PMID 7079873', [
      'Admissão · idade >70 anos', 'Admissão · leucócitos >18.000/mm³', 'Admissão · glicemia >220 mg/dL',
      'Admissão · LDH >400 U/L', 'Admissão · AST >250 U/L', '48 h · queda do hematócrito >10 pontos percentuais',
      '48 h · aumento de BUN >2 mg/dL após fluidos', '48 h · cálcio total <8 mg/dL',
      '48 h · déficit de base >5 mEq/L', '48 h · terceiro espaço estimado >4 L',
    ].map(binario), pontos => `Ranson ${pontos}/10. A pontuação aumenta com a gravidade prognóstica observada.`),
  soma('Tisdale · prolongamento do QTc', 'Estima risco em adultos internados conforme o modelo original.',
    'Tisdale et al., Circ Cardiovasc Qual Outcomes 2013. doi:10.1161/CIRCOUTCOMES.113.000152', [
      ...fatores([['Idade ≥68 anos', 1], ['Sexo feminino', 1], ['Diurético de alça', 1],
        ['K ≤3,5 mEq/L', 2], ['QTc inicial ≥450 ms', 2], ['IAM agudo', 2],
        ['Sepse', 3], ['Insuficiência cardíaca', 3]]),
      pesos('drogas', 'Número de medicamentos que prolongam QTc', [['Nenhum', 0], ['Um', 3], ['Dois ou mais', 6]]),
    ], pontos => `Risco ${pontos <= 6 ? 'baixo' : pontos <= 10 ? 'moderado' : 'alto'} de prolongamento do QTc pelo modelo.`),
  soma('Candida score · León', 'Validação em pacientes críticos não neutropênicos colonizados por Candida.',
    'León et al., Crit Care Med 2006. doi:10.1097/01.CCM.0000202208.37364.7D', fatores([
      ['Nutrição parenteral total', 1], ['Cirurgia antes da admissão na UTI', 1],
      ['Colonização por Candida em múltiplos sítios', 1], ['Sepse grave conforme a definição original do estudo', 2],
    ]), pontos => pontos >= 3 ? 'Acima de 2,5 na versão com pesos inteiros.' : 'Abaixo do corte de 2,5 da versão com pesos inteiros.'),
  soma('4C · mortalidade na COVID-19', 'Modelo de admissão para adultos hospitalizados na coorte original de COVID-19.',
    'Knight et al., BMJ 2020. doi:10.1136/bmj.m3339', [
      pesos('idade', 'Idade', [['<50', 0], ['50–59', 2], ['60–69', 4], ['70–79', 6], ['≥80', 7]]),
      fator('sexo', 'Sexo masculino'),
      opcoes('comorb', 'Número de comorbidades definidas pelo estudo', ['Nenhuma', 'Uma', 'Duas ou mais']),
      opcoes('fr', 'FR (irpm)', ['<20', '20–29', '≥30']),
      fator('spo', 'SpO₂ <92% em ar ambiente', 2), fator('gcs', 'Glasgow <15', 2),
      pesos('ureia', 'Ureia total (mmol/L)', [['<7', 0], ['7 a 14', 1], ['>14', 3]]),
      opcoes('pcr', 'Proteína C-reativa (mg/L)', ['<50', '50 a <100', '≥100']),
    ], pontos => `Risco ${pontos <= 3 ? 'baixo' : pontos <= 8 ? 'intermediário' : pontos <= 14 ? 'alto' : 'muito alto'} na coorte original.`),
]

export const pram = soma('PRAM · asma pediátrica', 'Gravidade da exacerbação asmática em crianças e adolescentes.',
  'Ducharme et al., J Pediatr 2008. doi:10.1016/j.jpeds.2007.08.034', [
    opcoes('spo', 'SpO₂ em ar ambiente', ['≥95%', '92–94%', '<92%']),
    fator('retracao', 'Retração supraesternal', 2), fator('escalenos', 'Contração dos escalenos', 2),
    opcoes('entrada', 'Entrada de ar', ['Normal', 'Reduzida nas bases', 'Reduzida em ápice e base', 'Mínima ou ausente']),
    opcoes('sibilo', 'Sibilância', ['Ausente', 'Somente expiratória', 'Inspiratória, com ou sem expiratória', 'Audível sem estetoscópio ou tórax silencioso']),
  ], pontos => `PRAM ${pontos}/12. Exacerbação ${pontos <= 3 ? 'leve' : pontos <= 7 ? 'moderada' : 'grave'} pelo instrumento.`)
