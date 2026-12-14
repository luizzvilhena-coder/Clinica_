import { binario, fator, fatores, opcoes, pesos, soma } from './itens-escala'

export const escoresAvaliacao = [
  soma('PHQ-9 · sintomas depressivos', 'Informe a frequência dos sintomas nas últimas duas semanas.',
    'Kroenke et al., J Gen Intern Med 2001. doi:10.1046/j.1525-1497.2001.016009606.x', [
      'Pouco interesse ou prazer pelas atividades', 'Humor deprimido, tristeza ou desesperança', 'Insônia ou sono excessivo',
      'Cansaço ou pouca energia', 'Pouco apetite ou comer demais', 'Sentir-se um fracasso ou ter decepcionado a si ou à família',
      'Dificuldade de concentração', 'Lentificação perceptível ou agitação acima do habitual',
      'Pensamentos de morte ou de ferir a si mesmo',
    ].map((label, index) => opcoes(String(index), label, ['Nenhum dia', 'Vários dias', 'Mais da metade dos dias', 'Quase todos os dias'])),
    pontos => `Intensidade dos sintomas: ${pontos < 5 ? 'mínima' : pontos < 10 ? 'leve' : pontos < 15 ? 'moderada' : pontos < 20 ? 'moderadamente grave' : 'grave'}.`),
  soma('CAGE · consumo de álcool', 'Rastreio de problemas relacionados ao consumo de álcool.',
    'Ewing, JAMA 1984. doi:10.1001/jama.1984.03350140051025', [
      'Já achou que deveria reduzir o consumo?', 'Ficou incomodado com críticas ao seu consumo?',
      'Já se sentiu culpado por beber?', 'Já bebeu de manhã para aliviar mal-estar ou acalmar os nervos?',
    ].map(binario), pontos => pontos >= 2 ? 'Rastreio positivo pelo corte convencional de 2 respostas.' : 'Abaixo do corte convencional de 2 respostas.'),
  soma('Katz · atividades básicas de vida diária', 'Pontue a independência conforme o desempenho observado.',
    'Katz et al., Gerontologist 1970. doi:10.1093/geront/10.1_Part_1.20', [
      'Banho independente ou com ajuda somente em uma região do corpo',
      'Veste-se sem ajuda, podendo receber ajuda para amarrar os sapatos',
      'Vai ao banheiro, ajusta a roupa e faz higiene sem ajuda', 'Transfere-se entre cama e cadeira sem ajuda pessoal',
      'Controla urina e fezes', 'Leva alimentos do prato à boca sem ajuda (a comida pode ser preparada por outra pessoa)',
    ].map(binario), pontos => `${pontos}/6 atividades independentes. ${pontos === 6 ? 'Independência nas seis atividades.' : 'Veja os domínios com dependência.'}`),
  soma('ATRIA · risco de sangramento', 'Modelo original de sangramento maior em fibrilação atrial sob varfarina.',
    'Fang et al., J Am Coll Cardiol 2011. doi:10.1016/j.jacc.2011.03.031', fatores([
      ['Anemia (Hb <13 g/dL no homem ou <12 g/dL na mulher)', 3], ['TFGe <30 mL/min/1,73 m² ou diálise', 3],
      ['Idade ≥75 anos', 2], ['Hemorragia prévia', 1], ['Hipertensão diagnosticada', 1],
    ]), pontos => `Risco ${pontos <= 3 ? 'baixo' : pontos === 4 ? 'intermediário' : 'alto'} na coorte original.`),
  soma('Balthazar · índice tomográfico da pancreatite', 'Selecione o grau pela TC e o percentual de necrose pelo exame contrastado.',
    'Balthazar et al., Radiology 1990. doi:10.1148/radiology.174.2.2296641', [
      opcoes('balthazar', 'Grau tomográfico', ['A · Pâncreas normal', 'B · Aumento pancreático focal ou difuso',
        'C · Inflamação pancreática e da gordura adjacente', 'D · Uma coleção peripancreática',
        'E · Duas ou mais coleções ou gás pancreático/peripancreático']),
      pesos('necrose', 'Necrose do parênquima', [['Ausente', 0], ['<30%', 2], ['30–50%', 4], ['>50%', 6]]),
    ], pontos => `Índice tomográfico de gravidade ${pontos}/10. ${pontos <= 3 ? 'Faixa leve' : pontos <= 6 ? 'Faixa moderada' : 'Faixa grave'} pelo índice.`),
  soma('HEMORR₂HAGES · risco hemorrágico', 'Modelo original de sangramento em pessoas com fibrilação atrial.',
    'Gage et al., Am Heart J 2006. doi:10.1016/j.ahj.2005.04.017', [
      ...['Doença hepática ou renal', 'Abuso de álcool', 'Neoplasia', 'Idade >75 anos',
        'Plaquetopenia ou disfunção plaquetária', 'Hipertensão não controlada', 'Anemia',
        'Fator genético associado a sangramento', 'Risco excessivo de quedas', 'AVC prévio'].map(binario),
      fator('rebleed', 'Sangramento prévio com risco de recorrência', 2),
    ], pontos => `HEMORR₂HAGES ${pontos}/12. Valores mais altos indicam maior risco de sangramento na população estudada.`),
]

export const pass = soma('PASS · asma pediátrica', 'Escore de Gorelick para avaliar gravidade do episódio agudo.',
  'Gorelick et al., Acad Emerg Med 2004. PMID 14709423', [
    opcoes('sibilancia', 'Sibilância', ['Ausente ou discreta', 'Moderada', 'Intensa ou ausente por entrada de ar mínima']),
    opcoes('respiracao', 'Trabalho respiratório', ['Ausente ou discreto', 'Moderado', 'Intenso']),
    opcoes('expiracao', 'Prolongamento expiratório', ['Ausente ou discreto', 'Moderado', 'Intenso']),
  ], pontos => `PASS ${pontos}/6. Valores mais altos representam maior gravidade clínica na avaliação.`)
