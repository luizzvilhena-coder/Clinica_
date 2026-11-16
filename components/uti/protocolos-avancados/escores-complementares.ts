import { fator, fatores, pesos, soma } from './itens-escala'
import type { EscoreNumerico } from './escores-numericos'

const timiMortalidade = [0.8, 1.6, 2.2, 4.4, 7.3, 12.4, 16.1, 23.4, 26.8, 35.9]

export const escoresComplementares = [
  soma('TIMI · IAM com supra (STEMI)', 'Prognóstico de mortalidade em 30 dias no IAM com supra. Modelo original da era da fibrinólise.',
    'Morrow et al., Circulation 2000. doi:10.1161/01.CIR.102.17.2031', [
      pesos('idade', 'Idade', [['<65', 0], ['65–74', 2], ['≥75', 3]]),
      ...fatores([['Diabetes, hipertensão ou angina prévia', 1], ['PAS <100 mmHg', 3], ['FC >100 bpm', 2],
        ['Killip II–IV', 2], ['Peso <67 kg', 1], ['Supra anterior ou BRE', 1], ['Tempo até o tratamento >4 horas', 1]]),
    ], p => `TIMI ${p}/14. Mortalidade em 30 dias na coorte original: ${String(timiMortalidade[Math.min(p, 9)]).replace('.', ',')}%${p >= 9 ? ' na faixa agrupada de 9–14 pontos' : ''}.`),
  soma('GRACE · mortalidade intra-hospitalar', 'Modelo por pontos para síndrome coronariana aguda. Use os dados da apresentação.',
    'Granger et al., Arch Intern Med 2003. doi:10.1001/archinte.163.19.2345', [
      pesos('killip', 'Classe Killip', [['I', 0], ['II', 20], ['III', 39], ['IV', 59]]),
      pesos('pas', 'PAS (mmHg)', [['<80', 58], ['80–99', 53], ['100–119', 43], ['120–139', 34], ['140–159', 24], ['160–199', 10], ['≥200', 0]]),
      pesos('fc', 'FC (bpm)', [['<50', 0], ['50–69', 3], ['70–89', 9], ['90–109', 15], ['110–149', 24], ['150–199', 38], ['≥200', 46]]),
      pesos('idade', 'Idade (anos)', [['<30', 0], ['30–39', 8], ['40–49', 25], ['50–59', 41], ['60–69', 58], ['70–79', 75], ['80–89', 91], ['≥90', 100]]),
      pesos('creat', 'Creatinina (mg/dL)', [['<0,40', 1], ['0,40 a <0,80', 4], ['0,80 a <1,20', 7], ['1,20 a <1,60', 10], ['1,60 a <2,00', 13], ['2,00 a <4,00', 21], ['≥4,00', 28]]),
      ...fatores([['Parada cardíaca na apresentação', 39], ['Desvio do segmento ST', 28], ['Biomarcador cardíaco elevado', 14]]),
    ], p => `GRACE ${p} pontos. Na SCA sem supra, faixa de risco intra-hospitalar ${p <= 108 ? 'baixo (≤108)' : p <= 140 ? 'intermediário (109–140)' : 'alto (>140)'}.`),
  soma('Hipertermia maligna · escala de Larach', 'Classificação retrospectiva de episódio perioperatório. Em cada domínio, selecione o achado de maior peso. Em crise suspeita, a resposta clínica é imediata.',
    'Larach et al., Anesthesiology 1994. doi:10.1097/00000542-199404000-00008', [
      fator('rigidez', 'Rigidez generalizada ou espasmo de masseter após succinilcolina', 15),
      pesos('musculo', 'Lesão muscular', [['Sem achado', 0], ['K >6 mEq/L sem insuficiência renal', 3], ['Mioglobina urinária >60 mg/L ou sérica >170 mg/L', 5], ['Urina cor de cola no perioperatório', 10], ['CK >20.000 U/L após succinilcolina ou >10.000 U/L sem succinilcolina', 15]]),
      pesos('resp', 'Acidose respiratória', [['Sem achado', 0], ['Taquipneia inadequada', 10], ['Hipercapnia inadequada, ou ETCO₂ >55 / PaCO₂ >60 em ventilação controlada, ou ETCO₂ >60 / PaCO₂ >55 em espontânea (mmHg)', 15]]),
      pesos('temp', 'Temperatura', [['Sem achado', 0], ['Temperatura perioperatória inadequadamente >38,8 °C', 10], ['Elevação inadequadamente rápida', 15]]),
      fator('card', 'Taquicardia sinusal inexplicada, TV ou FV', 3),
      fator('acid', 'Déficit de base >8 mEq/L ou pH arterial <7,25', 10),
      fator('dantrolene', 'Reversão rápida dos sinais com dantrolene', 5),
      fator('ck', 'CK de repouso elevada em contexto familiar compatível', 10),
      pesos('familia', 'História familiar de hipertermia maligna', [['Ausente', 0], ['Parente mais distante com história compatível', 5], ['Parente de primeiro grau com história compatível', 15]]),
    ], p => `Grau ${p === 0 ? '1 · improvável' : p <= 9 ? '2 · pouco provável' : p <= 19 ? '3 · menos que provável' : p <= 34 ? '4 · mais que provável' : p <= 49 ? '5 · muito provável' : '6 · quase certa'} pela escala.`),
]

const simNao = (label: string) => ({ label, opcoes: [{ label: 'Não', valor: 0 }, { label: 'Sim', valor: 1 }] })

export const framingham: EscoreNumerico = {
  name: 'Framingham · risco cardiovascular global em 10 anos',
  description: 'Equação lipídica de D’Agostino para prevenção primária entre 30 e 74 anos, sem doença cardiovascular estabelecida.',
  source: 'D’Agostino et al., Circulation 2008. doi:10.1161/CIRCULATIONAHA.107.699579',
  campos: [
    { label: 'Sexo conforme variável original do modelo', opcoes: [{ label: 'Masculino', valor: 0 }, { label: 'Feminino', valor: 1 }] },
    { label: 'Idade (anos)', min: 30, max: 74, inteiro: true },
    { label: 'Colesterol total (mg/dL)', min: 1 }, { label: 'HDL (mg/dL)', min: 1 },
    { label: 'PAS (mmHg)', min: 1 }, simNao('Tratamento anti-hipertensivo'),
    simNao('Tabagismo atual'), simNao('Diabetes'),
  ],
  calcular: ([feminino, idade, total, hdl, pas, tratado, tabagismo, diabetes]) => {
    if (hdl >= total) return 'Confira os valores de colesterol total e HDL.'
    const [a, c, h, pa, t, d, media, sobrevivencia] = feminino
      ? [2.32888, 1.20904, -0.70833, tratado ? 2.82263 : 2.76157, 0.52873, 0.69154, 26.1931, 0.95012]
      : [3.06117, 1.12370, -0.93263, tratado ? 1.99881 : 1.93303, 0.65451, 0.57367, 23.9802, 0.88936]
    const efeito = a * Math.log(idade) + c * Math.log(total) + h * Math.log(hdl) + pa * Math.log(pas) + t * tabagismo + d * diabetes
    const risco = 100 * (1 - Math.pow(sobrevivencia, Math.exp(efeito - media)))
    return `Risco estimado de evento cardiovascular em 10 anos: ${risco.toFixed(1).replace('.', ',')}%.`
  },
}
