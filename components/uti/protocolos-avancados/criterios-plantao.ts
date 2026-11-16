import { binario, fator, opcoes, pesos, soma, type Regra } from './itens-escala'

export const triagemSono = soma(
  'STOP-Bang · apneia obstrutiva do sono',
  'Rastreio em adultos pelo ponto de corte original.',
  'Chung et al., Anesthesiology 2008. doi:10.1097/ALN.0b013e31816d83e4',
  [
    'Ronco alto', 'Sonolência ou cansaço diurno frequente', 'Pausas respiratórias observadas durante o sono',
    'Hipertensão arterial ou tratamento anti-hipertensivo', 'IMC >35 kg/m²', 'Idade >50 anos',
    'Circunferência cervical >40 cm', 'Sexo masculino',
  ].map(binario),
  pontos => pontos >= 3 ? 'Rastreio positivo pelo corte original de 3 pontos.' : 'Abaixo do corte original de 3 pontos.',
)

export const kawasaki: Regra = {
  name: 'Doença de Kawasaki · comitê japonês, 6ª edição',
  description: 'Avalie manifestações durante todo o episódio. A definição não exige duração mínima da febre.',
  source: 'Kobayashi et al., Pediatr Int 2020. doi:10.1111/ped.14326',
  items: [
    fator('exclusao', 'Outras doenças com quadro semelhante foram excluídas'),
    fator('coronaria', 'Dilatação coronariana (escore Z ≥2,5, ou diâmetro ≥3 mm até 4 anos e ≥4 mm a partir de 5 anos)'),
    fator('apoio', 'Outras manifestações significativas da lista da 6ª edição'),
    ...['Febre', 'Hiperemia conjuntival bilateral', 'Alterações de lábios ou mucosa oral',
      'Exantema ou eritema no local de BCG', 'Alterações típicas de extremidades', 'Linfadenopatia cervical aguda não supurativa'].map(binario),
  ],
  interpretar: ([exclusao, coronaria, apoio, ...sinais]) => {
    const total = sinais.filter(Boolean).length
    if (exclusao && (total >= 5 || (total === 4 && coronaria))) return `${total} de 6 sinais principais. Atende à definição de Kawasaki completo.`
    if (exclusao && ((total === 3 && coronaria) || (total >= 3 && total <= 4 && apoio))) {
      return `${total} de 6 sinais principais. Combinação compatível com Kawasaki incompleto pelos critérios japoneses.`
    }
    return `${total} de 6 sinais principais. A combinação informada requer avaliação complementar para classificação.`
  },
}

export const criteriosPlantao: Regra[] = [
  kawasaki,
  {
    name: 'Artrite reumatoide · ACR/EULAR 2010',
    description: 'Classificação inicial. Na avaliação articular exclua IFD, primeira CMC e primeira MTF.',
    source: 'Aletaha et al., Ann Rheum Dis 2010. doi:10.1136/ard.2010.138461',
    items: [
      fator('entrada', 'Sinovite clínica em pelo menos uma articulação, sem explicação alternativa melhor'),
      pesos('articulacoes', 'Articulações acometidas', [
        ['Uma grande', 0], ['Duas a dez grandes', 1], ['Uma a três pequenas (com ou sem grandes)', 2],
        ['Quatro a dez pequenas (com ou sem grandes)', 3], ['Mais de dez articulações, das quais pelo menos uma é pequena', 5],
      ]),
      pesos('sorologia', 'FR e ACPA (anticorpos antiproteínas citrulinadas)', [
        ['Ambos negativos', 0], ['Pelo menos um acima do LSN e até 3× LSN', 2], ['Pelo menos um acima de 3× LSN', 3],
      ]),
      fator('fase', 'PCR ou VHS acima do limite de referência'),
      fator('tempo', 'Duração dos sintomas ≥6 semanas'),
    ],
    interpretar: ([entrada, articulacoes, sorologia, fase, tempo]) => {
      if (!entrada) return 'O critério de entrada para classificação não foi preenchido.'
      const total = articulacoes + sorologia + fase + tempo
      return `${total}/10. ${total >= 6 ? 'Atinge o limiar de classificação ACR/EULAR.' : 'Abaixo do limiar de classificação de 6 pontos.'}`
    },
  },
  {
    name: 'Endocardite infecciosa · Duke-ISCVID 2023',
    description: 'Confirme os critérios de cada domínio conforme a tabela original. Classificação inclui critérios anatomopatológicos e clínicos.',
    source: 'Fowler et al., Clin Infect Dis 2023. doi:10.1093/cid/ciad271',
    items: [
      fator('patologia', 'Critério anatomopatológico de endocardite conforme definição Duke-ISCVID'),
      fator('micro', 'Critério maior microbiológico'),
      fator('imagem', 'Critério maior de imagem cardíaca'),
      fator('cirurgia', 'Evidência direta em cirurgia cardíaca, na ausência de critério maior de imagem e de confirmação microbiológica ou histológica subsequente'),
      ...['Predisposição definida pela regra', 'Temperatura documentada >38 °C', 'Fenômeno vascular',
        'Fenômeno imunológico', 'Evidência microbiológica abaixo do critério maior',
        'PET/CT dentro de 3 meses após implante com atividade definida como critério menor',
        'Regurgitação valvar nova à ausculta quando ecocardiografia não está disponível'].map(binario),
    ],
    interpretar: ([patologia, micro, imagem, cirurgia, ...outros]) => {
      if (patologia) return 'Classificação definitiva pelo critério anatomopatológico.'
      if (cirurgia && (micro || imagem)) return 'Revise a elegibilidade do critério cirúrgico. As seleções dos critérios maiores são incompatíveis.'
      const maiores = micro + imagem + cirurgia
      const menores = outros.reduce((total, pontos) => total + pontos, 0)
      const classe = maiores >= 2 || (maiores === 1 && menores >= 3) || menores >= 5
        ? 'definitiva' : (maiores === 1 && menores >= 1) || menores >= 3 ? 'possível' : 'abaixo da combinação mínima para possível'
      return `${maiores} maior(es) e ${menores} menor(es). Classificação clínica ${classe}.`
    },
  },
  {
    name: 'Colangite biliar primária · AASLD 2018',
    description: 'Avalie os três domínios após investigação de outras causas de colestase.',
    source: 'Lindor et al., Hepatology 2019. doi:10.1002/hep.30145',
    items: [
      'Colestase bioquímica com fosfatase alcalina elevada',
      'AMA positivo ou autoanticorpo específico da CBP, como anti-sp100 ou anti-gp210',
      'Histologia com colangite destrutiva não supurativa de ductos interlobulares',
    ].map(binario),
    interpretar: pontos => {
      const total = pontos.filter(Boolean).length
      return `${total} de 3 critérios. ${total >= 2 ? 'Atende à combinação AASLD.' : 'Abaixo da combinação AASLD.'}`
    },
  },
  {
    name: 'Síndrome hepatorrenal com lesão renal aguda · ICA/ADQI 2024',
    description: 'Critérios para SHR-LRA em cirrose com ascite.',
    source: 'Nadim et al., J Hepatol 2024. doi:10.1016/j.jhep.2024.03.031',
    items: [
      'Cirrose com ascite',
      'Creatinina aumentou ≥0,3 mg/dL em 48 h ou ≥50% em até 7 dias, ou diurese ≤0,5 mL/kg/h por ≥6 h',
      'Sem melhora de creatinina ou diurese após 24 h de ressuscitação volêmica adequada, quando clinicamente indicada',
      'Sem evidência forte de outra causa primária de lesão renal aguda',
    ].map(binario),
    interpretar: pontos => pontos.every(Boolean) ? 'Atende aos quatro critérios para SHR-LRA.' : 'A combinação informada fica abaixo dos critérios para SHR-LRA.',
  },
  {
    name: 'Síndrome dos ovários policísticos · Rotterdam em adultas',
    description: 'Versão para adultas da diretriz internacional de 2023.',
    source: 'Teede et al., J Clin Endocrinol Metab 2023. doi:10.1210/clinem/dgad463',
    items: [
      'Outras causas que expliquem o quadro foram excluídas', 'Disfunção ovulatória',
      'Hiperandrogenismo clínico ou bioquímico',
      'Morfologia ovariana policística ao ultrassom ou AMH compatível, conforme método e referência aplicáveis',
    ].map(binario),
    interpretar: ([excluidas, ...achados]) => {
      const total = achados.filter(Boolean).length
      return `${total} de 3 características. ${excluidas && total >= 2 ? 'Atende aos critérios de Rotterdam em adultas.' : 'A combinação informada fica abaixo dos critérios.'}`
    },
  },
  {
    name: 'Artrite psoriásica · CASPAR 2006',
    description: 'Critérios de classificação em doença musculoesquelética inflamatória.',
    source: 'Taylor et al., Arthritis Rheum 2006. doi:10.1002/art.21972',
    items: [
      fator('entrada', 'Doença inflamatória articular periférica, axial ou de enteses'),
      opcoes('psoriase', 'Psoríase', ['Sem psoríase atual nem antecedente pessoal ou familiar', 'Antecedente pessoal ou familiar sem psoríase atual', 'Psoríase atual']),
      ...['Distrofia ungueal típica (onicólise, pitting ou hiperqueratose)', 'Fator reumatoide negativo',
        'Dactilite atual ou antecedente documentado por reumatologista',
        'Neoformação óssea justa-articular em mãos ou pés, excluindo osteófitos'].map(binario),
    ],
    interpretar: ([entrada, ...itens]) => {
      const pontos = itens.reduce((total, atual) => total + atual, 0)
      return `${pontos} ponto(s). ${entrada && pontos >= 3 ? 'Atende à classificação CASPAR.' : 'A combinação informada fica abaixo da classificação CASPAR.'}`
    },
  },
  {
    name: 'Mieloma múltiplo · IMWG SLiM-CRAB',
    description: 'Relacione os achados de lesão de órgão-alvo ao distúrbio de plasmócitos.',
    source: 'Rajkumar et al., Lancet Oncol 2014. doi:10.1016/S1470-2045(14)70442-5',
    items: [
      opcoes('entrada', 'Plasmócitos clonais ou plasmocitoma', [
        'Sem ≥10% na medula e sem plasmocitoma comprovado', 'Plasmocitoma comprovado com <10% de plasmócitos clonais na medula',
        '≥10% de plasmócitos clonais na medula',
      ]),
      ...['Cálcio >11 mg/dL ou >1 mg/dL acima do LSN', 'ClCr <40 mL/min ou creatinina >2 mg/dL',
        'Hemoglobina <10 g/dL ou mais de 2 g/dL abaixo do limite inferior',
        '≥60% de plasmócitos clonais na medula',
        'Relação de cadeias leves envolvida/não envolvida ≥100 com cadeia envolvida ≥100 mg/L',
        'Mais de uma lesão focal de pelo menos 5 mm em RM'].map(binario),
      opcoes('osso', 'Lesões osteolíticas em radiografia, TC ou PET/TC', ['Nenhuma', 'Uma', 'Duas ou mais']),
    ],
    interpretar: ([entrada, calcio, rim, anemia, medula, flc, rm, osso]) => {
      if (medula && entrada !== 2) return 'Revise a porcentagem de plasmócitos clonais informada.'
      const evento = calcio || rim || anemia || medula || flc || rm || (entrada === 2 ? osso >= 1 : osso >= 2)
      return entrada && evento ? 'A combinação atende aos critérios IMWG.' : 'A combinação informada fica abaixo dos critérios IMWG.'
    },
  },
  {
    name: 'Policitemia vera · OMS 2016',
    description: 'Critérios da versão de 2016, incluindo a exceção para eritrocitose absoluta sustentada.',
    source: 'Arber et al., Blood 2016. doi:10.1182/blood-2016-03-643544',
    items: [
      opcoes('eritrocitose', 'Eritrocitose', [
        'Sem critério de hemoglobina, hematócrito ou massa eritrocitária',
        'Hb >16,5 g/dL no homem ou >16,0 na mulher; ou Ht >49% no homem ou >48% na mulher; ou massa eritrocitária >25% acima do previsto',
        'Eritrocitose absoluta sustentada (Hb >18,5 g/dL com Ht ≥55,5% no homem, ou Hb >16,5 g/dL com Ht ≥49,5% na mulher)',
      ]),
      ...['Medula com hipercelularidade para idade e panmielose', 'Mutação JAK2 V617F ou exon 12',
        'Eritropoetina sérica abaixo do normal'].map(binario),
    ],
    interpretar: ([eritrocitose, medula, jak, epo]) => {
      if (eritrocitose && medula && (jak || epo)) return 'Atende à combinação de critérios OMS 2016.'
      if (eritrocitose === 2 && jak && epo) return 'Atende à exceção OMS 2016 para eritrocitose absoluta sustentada.'
      return 'A combinação informada fica abaixo dos critérios OMS 2016.'
    },
  },
]
