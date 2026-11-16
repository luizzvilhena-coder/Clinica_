import { fator, pesos, soma, type Regra } from './itens-escala'

export const apache2: Regra = {
  name: 'APACHE II · gravidade em UTI',
  description: 'Use os valores que geram a maior pontuação nas primeiras 24 horas em UTI adulta. Informe Glasgow estimado antes da sedação, quando aplicável.',
  source: 'Knaus et al., Crit Care Med 1985. PMID 3928249',
  items: [
    pesos('temp', 'Temperatura central (°C)', [
      ['<30', 4], ['30 a <32', 3], ['32 a <34', 2], ['34 a <36', 1], ['36 a <38,5', 0],
      ['38,5 a <39', 1], ['39 a <41', 3], ['≥41', 4],
    ]),
    pesos('pam', 'PAM (mmHg)', [['<50', 4], ['50 a <70', 2], ['70 a <110', 0], ['110 a <130', 2], ['130 a <160', 3], ['≥160', 4]]),
    pesos('fc', 'FC (bpm)', [['<40', 4], ['40 a <55', 3], ['55 a <70', 2], ['70 a <110', 0], ['110 a <140', 2], ['140 a <180', 3], ['≥180', 4]]),
    pesos('fr', 'FR (irpm)', [['<6', 4], ['6 a <10', 2], ['10 a <12', 1], ['12 a <25', 0], ['25 a <35', 1], ['35 a <50', 3], ['≥50', 4]]),
    pesos('oxigenacao', 'Oxigenação (mmHg)', [
      ['FiO₂ <0,50 · PaO₂ <55', 4], ['FiO₂ <0,50 · PaO₂ 55 a 60', 3], ['FiO₂ <0,50 · PaO₂ >60 a 70', 1], ['FiO₂ <0,50 · PaO₂ >70', 0],
      ['FiO₂ ≥0,50 · gradiente A–a <200', 0], ['FiO₂ ≥0,50 · gradiente A–a 200 a <350', 2],
      ['FiO₂ ≥0,50 · gradiente A–a 350 a <500', 3], ['FiO₂ ≥0,50 · gradiente A–a ≥500', 4],
    ]),
    pesos('acidobase', 'pH arterial ou bicarbonato venoso na ausência de gasometria arterial', [
      ['pH <7,15', 4], ['pH 7,15 a <7,25', 3], ['pH 7,25 a <7,33', 2], ['pH 7,33 a <7,50', 0],
      ['pH 7,50 a <7,60', 1], ['pH 7,60 a <7,70', 3], ['pH ≥7,70', 4],
      ['HCO₃⁻ <15', 4], ['HCO₃⁻ 15 a <18', 3], ['HCO₃⁻ 18 a <22', 2], ['HCO₃⁻ 22 a <32', 0],
      ['HCO₃⁻ 32 a <41', 1], ['HCO₃⁻ 41 a <52', 3], ['HCO₃⁻ ≥52', 4],
    ]),
    pesos('na', 'Sódio (mmol/L)', [
      ['≤110', 4], ['>110 a <120', 3], ['120 a <130', 2], ['130 a <150', 0],
      ['150 a <155', 1], ['155 a <160', 2], ['160 a <180', 3], ['≥180', 4],
    ]),
    pesos('k', 'Potássio (mmol/L)', [['<2,5', 4], ['2,5 a <3', 2], ['3 a <3,5', 1], ['3,5 a <5,5', 0], ['5,5 a <6', 1], ['6 a <7', 3], ['≥7', 4]]),
    pesos('creat', 'Creatinina (mg/dL)', [['<0,6', 2], ['0,6 a <1,5', 0], ['1,5 a <2', 2], ['2 a <3,5', 3], ['≥3,5', 4]]),
    fator('ira', 'Insuficiência renal aguda conforme definição do instrumento'),
    pesos('ht', 'Hematócrito (%)', [['<20', 4], ['20 a <30', 2], ['30 a <46', 0], ['46 a <50', 1], ['50 a <60', 2], ['≥60', 4]]),
    pesos('leuco', 'Leucócitos (×10⁹/L)', [['<1', 4], ['1 a <3', 2], ['3 a <15', 0], ['15 a <20', 1], ['20 a <40', 2], ['≥40', 4]]),
    pesos('gcs', 'Glasgow', Array.from({ length: 13 }, (_, i) => [String(15 - i), i])),
    pesos('idade', 'Idade (anos)', [['≤44', 0], ['45–54', 2], ['55–64', 3], ['65–74', 5], ['≥75', 6]]),
    pesos('cronico', 'Insuficiência orgânica crônica grave ou imunossupressão antes da internação', [
      ['Ausente', 0], ['Presente · pós-operatório eletivo', 2], ['Presente · admissão clínica ou pós-operatório de emergência', 5],
    ]),
  ],
  interpretar: pontos => {
    const creatinina = pontos[8]
    const aguda = pontos[9]
    const total = pontos.reduce((soma, valor) => soma + valor, 0) - aguda + aguda * creatinina
    return `APACHE II ${total}/71. A mortalidade estimada no modelo original também depende do diagnóstico de admissão e do tipo de cirurgia.`
  },
}

export const saps2 = soma('SAPS II · gravidade em UTI', 'Use as variáveis com maior pontuação nas primeiras 24 horas de UTI adulta.',
  'Le Gall et al., JAMA 1993. doi:10.1001/jama.1993.03510240069035', [
    pesos('anos', 'Idade (anos)', [['<40', 0], ['40–59', 7], ['60–69', 12], ['70–74', 15], ['75–79', 16], ['≥80', 18]]),
    pesos('fc', 'FC (bpm)', [['<40', 11], ['40–69', 2], ['70–119', 0], ['120–159', 4], ['≥160', 7]]),
    pesos('pas', 'PAS (mmHg)', [['<70', 13], ['70–99', 5], ['100–199', 0], ['≥200', 2]]),
    fator('temp', 'Temperatura ≥39 °C', 3),
    pesos('gcs', 'Glasgow antes da sedação', [['14–15', 0], ['11–13', 5], ['9–10', 7], ['6–8', 13], ['<6', 26]]),
    pesos('pafi', 'Ventilação mecânica ou CPAP: PaO₂/FiO₂ (mmHg)', [['Sem VM ou CPAP', 0], ['≥200', 6], ['100 a <200', 9], ['<100', 11]]),
    pesos('du', 'Diurese em 24 horas (L)', [['≥1', 0], ['0,5 a <1', 4], ['<0,5', 11]]),
    pesos('ureia', 'BUN (mg/dL) ou ureia total (mmol/L)', [
      ['BUN <28 ou ureia <10', 0], ['BUN 28 a <84 ou ureia 10 a <30', 6], ['BUN ≥84 ou ureia ≥30', 10],
    ]),
    pesos('leuco', 'Leucócitos (×10⁹/L)', [['<1', 12], ['1 a <20', 0], ['≥20', 3]]),
    pesos('k', 'Potássio (mmol/L)', [['<3', 3], ['3 a <5', 0], ['≥5', 3]]),
    pesos('na', 'Sódio (mmol/L)', [['<125', 5], ['125 a <145', 0], ['≥145', 1]]),
    pesos('bicarb', 'Bicarbonato sérico (mmol/L)', [['<15', 6], ['15 a <20', 3], ['≥20', 0]]),
    pesos('bili', 'Bilirrubina total (mg/dL)', [['<4', 0], ['4 a <6', 4], ['≥6', 9]]),
    pesos('doenca', 'Comorbidade de maior pontuação', [['Nenhuma das opções', 0], ['Neoplasia metastática', 9], ['Neoplasia hematológica', 10], ['AIDS', 17]]),
    pesos('admissao', 'Tipo de admissão', [['Cirurgia eletiva', 0], ['Clínica', 6], ['Cirurgia de urgência', 8]]),
  ], pontos => {
    const logit = -7.7631 + 0.0737 * pontos + 0.9971 * Math.log(pontos + 1)
    const mortalidade = 100 / (1 + Math.exp(-logit))
    return `SAPS II ${pontos}/163. Mortalidade hospitalar estimada pelo modelo original: ${mortalidade.toFixed(1).replace('.', ',')}%.`
  })

export const crusade = soma('CRUSADE · sangramento no IAM sem supra', 'Use valores iniciais. Calcule o clearance pela fórmula de Cockcroft–Gault.',
  'Subherwal et al., Circulation 2009. doi:10.1161/CIRCULATIONAHA.108.828541', [
    pesos('ht', 'Hematócrito (%)', [['<31', 9], ['31 a <34', 7], ['34 a <37', 3], ['37 a <40', 2], ['≥40', 0]]),
    pesos('clcr', 'Clearance de creatinina (mL/min)', [['≤15', 39], ['>15 a 30', 35], ['>30 a 60', 28], ['>60 a 90', 17], ['>90 a 120', 7], ['>120', 0]]),
    pesos('fc', 'FC (bpm)', [['≤70', 0], ['71–80', 1], ['81–90', 3], ['91–100', 6], ['101–110', 8], ['111–120', 10], ['≥121', 11]]),
    fator('sexo', 'Sexo feminino', 8), fator('ic', 'Sinais de insuficiência cardíaca à apresentação', 7),
    fator('vascular', 'Doença arterial periférica ou AVC prévio', 6), fator('dm', 'Diabetes mellitus', 6),
    pesos('pas', 'PAS (mmHg)', [['≤90', 10], ['91–100', 8], ['101–120', 5], ['121–180', 1], ['181–200', 3], ['≥201', 5]]),
  ], pontos => `Risco ${pontos <= 20 ? 'muito baixo' : pontos <= 30 ? 'baixo' : pontos <= 40 ? 'moderado' : pontos <= 50 ? 'alto' : 'muito alto'} de sangramento maior intra-hospitalar no modelo original.`)
