type CampoNumerico = {
  label: string
  min?: number
  max?: number
  inteiro?: boolean
}
type CampoEscolha = {
  label: string
  opcoes: { label: string; valor: number }[]
}
export type EscoreNumerico = {
  name: string
  description: string
  source: string
  campos: (CampoNumerico | CampoEscolha)[]
  calcular: (valores: number[]) => string
}

const faixa = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, valor))
const positivo = (label: string): CampoNumerico => ({ label, min: 0.001 })
const escolha = (label: string, ...opcoes: [string, number][]): CampoEscolha => ({
  label, opcoes: opcoes.map(([label, valor]) => ({ label, valor })),
})
const simNao = (label: string, peso = 1) => escolha(label, ['Não', 0], ['Sim', peso])
const idade = (min = 18): CampoNumerico => ({ label: 'Idade (anos completos)', inteiro: true, min, max: 130 })
const formato = (valor: number, casas = 2) => valor.toFixed(casas).replace('.', ',')
const fb4 = ([anos, ast, alt, plaq]: number[]) => anos * ast / (plaq * Math.sqrt(alt))
const camposFib4 = [idade(), positivo('AST (U/L)'), positivo('ALT (U/L)'), positivo('Plaquetas (×10⁹/L)')]

const psiTriagem = [
  simNao('Neoplasia', 30), simNao('Doença hepática', 20), simNao('Insuficiência cardíaca', 10),
  simNao('Doença cerebrovascular', 10), simNao('Doença renal', 10), simNao('Alteração do estado mental', 20),
  simNao('FR ≥30 irpm', 20), simNao('PAS <90 mmHg', 20), simNao('Temperatura <35 °C ou ≥40 °C', 15), simNao('FC ≥125 bpm', 10),
]

export const escoresNumericos: EscoreNumerico[] = [
  {
    name: 'Carga tabágica · maços-ano',
    description: 'Um maço corresponde a 20 cigarros. Calcule cada período separadamente se o consumo variou.',
    source: 'National Cancer Institute, definição de pack-year',
    campos: [{ label: 'Cigarros por dia, em média' }, { label: 'Anos de tabagismo no período' }],
    calcular: ([cigarros, anos]) => `${formato(cigarros * anos / 20)} maços-ano no período informado.`,
  },
  {
    name: 'Maddrey · função discriminante modificada',
    description: 'Em suspeita ou diagnóstico de hepatite associada ao álcool. Use o TP controle do laboratório.',
    source: 'Carithers et al., Ann Intern Med 1989. doi:10.7326/0003-4819-110-9-685',
    campos: [positivo('TP do paciente (s)'), positivo('TP controle do laboratório (s)'), positivo('Bilirrubina total (mg/dL)')],
    calcular: ([paciente, controle, bili]) => {
      const valor = 4.6 * (paciente - controle) + bili
      return `Maddrey ${formato(valor)}. ${valor >= 32 ? 'Atinge a faixa ≥32 de gravidade pelo modelo.' : 'Abaixo da faixa ≥32 de gravidade pelo modelo.'}`
    },
  },
  {
    name: 'FIB-4 · MASLD',
    description: 'Estratificação de fibrose na doença hepática metabólica em adultos estáveis. Reavalie se os exames foram colhidos durante doença aguda.',
    source: 'Rinella et al., AASLD Practice Guidance 2023. doi:10.1097/HEP.0000000000000323',
    campos: camposFib4,
    calcular: valores => {
      const valor = fb4(valores)
      const [anos] = valores
      const faixaBaixa = anos > 65 ? 2 : 1.3
      const leitura = anos < 35 ? 'Desempenho limitado abaixo dos 35 anos.' : valor >= 2.67
        ? 'Faixa de maior probabilidade de fibrose avançada.'
        : valor >= faixaBaixa ? 'Faixa intermediária. O instrumento indica avaliação complementar da fibrose.'
        : 'Faixa de menor probabilidade de fibrose avançada.'
      return `FIB-4 ${formato(valor)}. ${leitura}`
    },
  },
  {
    name: 'FIB-4 · hepatite C',
    description: 'Interpretação conforme os cortes da coorte de validação em adultos com hepatite C.',
    source: 'Vallet-Pichard et al., Hepatology 2007. doi:10.1002/hep.21669',
    campos: camposFib4,
    calcular: valores => {
      const valor = fb4(valores)
      return `FIB-4 ${formato(valor)}. ${valor < 1.45 ? 'Abaixo do corte de 1,45, faixa de menor probabilidade de fibrose avançada.'
        : valor > 3.25 ? 'Acima do corte de 3,25, faixa de maior probabilidade de fibrose avançada.' : 'Entre os cortes de 1,45 e 3,25.'}`
    },
  },
  {
    name: 'MELD 3.0 · cirrose',
    description: 'Versão adulta da OPTN. Informe valores coletados no mesmo período de avaliação.',
    source: 'OPTN, política 9.1.D; Kim et al., Gastroenterology 2021. doi:10.1053/j.gastro.2021.08.050',
    campos: [
      escolha('Sexo conforme variável original do modelo', ['Masculino', 0], ['Feminino', 1]),
      positivo('Bilirrubina total (mg/dL)'), positivo('INR'), positivo('Creatinina (mg/dL)'),
      positivo('Sódio (mmol/L)'), positivo('Albumina (g/dL)'),
      simNao('≥2 sessões de diálise ou ≥24 h de hemodiálise venovenosa contínua nos 7 dias anteriores ao exame'),
    ],
    calcular: ([feminino, bili, inr, creat, sodio, albumina, dialise]) => {
      const bilLog = Math.log(Math.max(bili, 1))
      const inrLog = Math.log(Math.max(inr, 1))
      const creatLog = Math.log(dialise ? 3 : faixa(creat, 1, 3))
      const deltaNa = 137 - faixa(sodio, 125, 137)
      const deltaAlbumina = 3.5 - faixa(albumina, 1.5, 3.5)
      const valor = 6 + 1.33 * feminino + 4.56 * bilLog + 0.82 * deltaNa - 0.24 * deltaNa * bilLog
        + 9.09 * inrLog + 11.14 * creatLog + 1.85 * deltaAlbumina - 1.83 * deltaAlbumina * creatLog
      return `MELD 3.0: ${Math.round(faixa(valor, 6, 40))}. Pontuação mais alta indica maior risco de mortalidade na população do modelo.`
    },
  },
  {
    name: 'PSI/PORT · pneumonia adquirida na comunidade',
    description: 'Estratificação de mortalidade em 30 dias em adultos com pneumonia adquirida na comunidade.',
    source: 'Fine et al., N Engl J Med 1997. doi:10.1056/NEJM199701233360402',
    campos: [
      idade(), ...psiTriagem, escolha('Sexo conforme o modelo original', ['Masculino', 0], ['Feminino', -10]),
      simNao('Residente em instituição de longa permanência', 10), simNao('pH arterial <7,35', 30),
      simNao('BUN ≥30 mg/dL (nitrogênio ureico)', 20), simNao('Sódio <130 mmol/L', 20),
      simNao('Glicemia ≥250 mg/dL', 10), simNao('Hematócrito <30%', 10),
      simNao('PaO₂ <60 mmHg ou SpO₂ <90% em ar ambiente', 10), simNao('Derrame pleural', 10),
    ],
    calcular: ([anos, ...valores]) => {
      if (anos <= 50 && valores.slice(0, psiTriagem.length).every(valor => valor === 0)) return 'PSI classe I pela triagem da etapa 1.'
      const total = valores.reduce((soma, pontos) => soma + pontos, anos)
      return `PSI ${total} pontos · classe ${total <= 70 ? 'II' : total <= 90 ? 'III' : total <= 130 ? 'IV' : 'V'}.`
    },
  },
]
