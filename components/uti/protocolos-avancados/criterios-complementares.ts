import { binario, fator, opcoes, pesos, soma, type Regra } from './itens-escala'

export const pan = soma('PAN · poliarterite nodosa ACR 1990', 'Classificação em pacientes avaliados por vasculite.',
  'Lightfoot et al., Arthritis Rheum 1990. doi:10.1002/art.1780330805', [
    'Perda involuntária de ≥4 kg desde o início da doença', 'Livedo reticular', 'Dor ou sensibilidade testicular sem outra causa',
    'Mialgia difusa fora das cinturas, fraqueza muscular ou dor à palpação das pernas', 'Mononeuropatia ou polineuropatia',
    'PAD >90 mmHg', 'BUN >40 mg/dL ou creatinina >1,5 mg/dL sem desidratação ou obstrução',
    'Antígeno de superfície ou anticorpo sérico para hepatite B conforme a definição original',
    'Aneurisma ou oclusão de artéria visceral na arteriografia sem causa não inflamatória',
    'Granulócitos em parede de artéria pequena ou média na biópsia',
  ].map(binario), p => p >= 3 ? 'Atinge 3 de 10 critérios de classificação.' : 'Abaixo de 3 de 10 critérios de classificação.')

export const criteriosComplementares: Regra[] = [
  {
    name: 'Colangite aguda · critérios de Tokyo TG18',
    description: 'Combine os três domínios diagnósticos. A gravidade é calculada se todos os seus itens forem avaliados.',
    source: 'Kiriyama et al., J Hepatobiliary Pancreat Sci 2018. doi:10.1002/jhbp.512',
    items: [
      fator('a', 'A · Febre >38 °C ou calafrios, leucócitos <4.000 ou >10.000/mm³, ou PCR ≥1 mg/dL'),
      fator('b', 'B · Bilirrubina total ≥2 mg/dL ou pelo menos uma entre FA, GGT, AST e ALT >1,5× o limite superior'),
      fator('c', 'C · Dilatação biliar ou causa identificada na imagem (cálculo, estenose ou stent)'),
      fator('grave', 'Pelo menos uma disfunção: noradrenalina ou dopamina ≥5 µg/kg/min por hipotensão, alteração da consciência, PaO₂/FiO₂ <300, oligúria ou Cr >2 mg/dL, INR >1,5, ou plaquetas <100.000/mm³'),
      ...['Leucócitos <4.000 ou >12.000/mm³', 'Temperatura ≥39 °C', 'Idade ≥75 anos',
        'Bilirrubina total ≥5 mg/dL', 'Albumina <0,7× o limite inferior da normalidade'].map(binario),
    ],
    parcial: ([a, b, c, grave, ...moderados]) => {
      if (a === undefined || b === undefined || c === undefined) return
      const dx = a && b && c ? 'Diagnóstico definido pelo TG18.' : a && (b || c) ? 'Suspeita diagnóstica pelo TG18.' : 'A combinação fica abaixo da suspeita pelo TG18.'
      if (!a || !(b || c)) return dx
      const grau = grave ? 'Grau III (grave).' : grave === 0 && moderados.every(p => p !== undefined)
        ? moderados.filter(Boolean).length >= 2 ? 'Grau II (moderada).' : 'Grau I (leve).'
        : 'Complete os itens de gravidade.'
      return dx + ' ' + grau
    },
    interpretar: () => 'Complete os domínios de Tokyo.',
  },
  {
    name: 'Febre reumática · critérios de Jones AHA 2015',
    description: 'Separe população de baixo risco de risco moderado/alto. Em coreia isolada ou cardite indolente, avalie a exceção prevista na diretriz.',
    source: 'Gewitz et al., Circulation 2015. doi:10.1161/CIR.0000000000000205',
    items: [
      fator('risco', 'População de risco moderado/alto (baixo risco: incidência ≤2/100.000 escolares/ano ou prevalência de cardiopatia reumática ≤1/1.000/ano)'),
      fator('recorrencia', 'Recorrência em paciente com febre reumática ou cardiopatia reumática prévia'),
      fator('gas', 'Evidência de infecção estreptocócica do grupo A precedente'),
      fator('cardite', 'Cardite clínica ou subclínica ao ecocardiograma'),
      opcoes('articular', 'Manifestação articular de maior relevância', ['Ausente', 'Monoartralgia', 'Poliartralgia', 'Monoartrite', 'Poliartrite']),
      fator('coreia', 'Coreia de Sydenham'), fator('eritema', 'Eritema marginado'), fator('nodulos', 'Nódulos subcutâneos'),
      opcoes('temp', 'Temperatura', ['<38 °C', '38 a <38,5 °C', '≥38,5 °C']),
      opcoes('pcr', 'Reagentes de fase aguda', ['PCR <3 mg/dL e VHS <30 mm/h', 'PCR <3 mg/dL e VHS 30 a <60 mm/h', 'PCR ≥3 mg/dL ou VHS ≥60 mm/h']),
      fator('pr', 'PR prolongado para idade'),
    ],
    interpretar: ([risco, recorrencia, gas, cardite, articular, coreia, eritema, nodulos, temp, pcr, pr]) => {
      const maiorArticular = articular === 4 || (risco === 1 && (articular === 2 || articular === 3))
      const menorArticular = risco ? articular === 1 : articular === 2
      const maiores = cardite + Number(maiorArticular) + coreia + eritema + nodulos
      const menores = Number(menorArticular) + Number(temp >= (risco ? 1 : 2)) + Number(pcr >= (risco ? 1 : 2)) + Number(!cardite && pr === 1)
      const atende = gas && (maiores >= 2 || (maiores >= 1 && menores >= 2) || (recorrencia && menores >= 3))
      return `${maiores} maior(es) e ${menores} menor(es). ${atende ? 'Atende à combinação de Jones.' : 'Abaixo da combinação padrão de Jones.'}`
    },
  },
  {
    name: 'Gota · classificação ACR/EULAR 2015',
    description: 'Conte o maior achado de cada domínio. Use a maior uricemia disponível, idealmente fora da crise e sem redutor de urato.',
    source: 'Neogi et al., Ann Rheum Dis 2015. doi:10.1136/annrheumdis-2015-208237',
    items: [
      fator('entrada', 'Já houve dor, edema ou sensibilidade em articulação periférica ou bursa'),
      pesos('cristais', 'Cristais de urato monossódico em articulação/bursa sintomática ou tofo', [['Não pesquisados', 0], ['Ausentes no líquido sinovial examinado', -2], ['Presentes', 1]]),
      opcoes('padrao', 'Padrão mono/oligoarticular', ['Outro', 'Tornozelo ou mediopé sem primeira MTF', 'Primeira metatarsofalângica']),
      opcoes('achados', 'Quantos achados na crise: eritema, intolerância a toque/pressão e grande dificuldade de marcha ou uso?', ['Nenhum', 'Um', 'Dois', 'Três']),
      opcoes('tempo', 'Episódio típico (≥2 entre pico em <24 h, resolução em ≤14 dias e retorno completo ao basal)', ['Nenhum', 'Um', 'Recorrentes']),
      fator('tofo', 'Tofo clínico típico', 4),
      pesos('urato', 'Urato sérico (mg/dL)', [['<4', -4], ['4 a <6', 0], ['6 a <8', 2], ['8 a <10', 3], ['≥10', 4]]),
      fator('imagem', 'Duplo contorno ao US ou depósito de urato na TC de dupla energia', 4),
      fator('erosao', 'Erosão típica de gota na radiografia de mãos/pés', 4),
    ],
    parcial: ([entrada, cristais]) => entrada === 0 ? 'Critério de entrada ausente.' : entrada === 1 && cristais === 1 ? 'Cristais presentes: atende ao critério suficiente de classificação.' : undefined,
    interpretar: (pontos) => {
      const total = pontos.slice(1).reduce((a, b) => a + b, 0)
      return `${total}/23. ${total >= 8 ? 'Atinge' : 'Abaixo de'} 8 pontos para classificação ACR/EULAR.`
    },
  },
]
