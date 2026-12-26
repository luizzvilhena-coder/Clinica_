import { adicional, alerta, fonte, passo } from './modelo'

const esquema = 'Esquema IV de três infusões (adulto, peso de cálculo limitado a 100 kg). Administrar 150 mg/kg em 1 h, depois 50 mg/kg em 4 h e 100 mg/kg em 16 h, sem intervalo. Conferir preparo e restrição hídrica.'
const controle = 'Antes do fim da infusão, dosar paracetamol, AST/TGO, ALT/TGP, INR e creatinina. Se grave, acompanhar também glicose, pH, lactato e fósforo em série.'
const risco = 'Se ≥30 g, nível na linha de alto risco ou acima, acidose, lactato alto ou alteração de consciência, consultar CIATox e UTI imediatamente. Pode ser necessário intensificar a NAC.'

export const paracetamol = adicional({id:'intoxicacao-paracetamol',passos:[
  passo('Estabilizar e datar a exposição',[
    'ABCDE, glicemia e acesso venoso. Identificar formulação, dose total, peso, primeira e última ingestões e coingestões. Contatar CIATox.',
    'Ingestão aguda potencialmente tóxica até 4 h e via aérea segura → considerar carvão ativado. Discutir janela maior se absorção prolongada. Não induzir vômito.',
    'Iniciar N-acetilcisteína (NAC) sem aguardar se houver suspeita de lesão hepática ou forte suspeita de overdose (ex. >200 mg/kg ou >10 g) e o resultado atrasar o início além de 8 h.',
    risco,
  ],'Como ocorreu a exposição oral?',['Aguda, hora confiável, até 24 h',2],['Hora incerta, dados conflitantes ou apresentação após 24 h',3],['Doses repetidas por mais de 24 h',4],['Instabilidade ou alto risco',9]),
  passo('Dosar na janela correta',[
    'Antes de 4 h → programar dosagem para 4 h após o início. Um nível precoce não exclui toxicidade. Entre 4 e 24 h → dosar agora.',
    'Cruzar hora e concentração no nomograma revisado de Rumack–Matthew. A linha de tratamento começa em 150 µg/mL na 4ª hora e cai com o tempo. Não usar 150 como corte fixo.',
    'Liberação prolongada com nível >10 µg/mL abaixo da linha entre 4 e 12 h, ou opioide/anticolinérgico com efeito clínico e nível >10 abaixo da linha entre 4 e 24 h → repetir em 4–6 h. Rever se o novo horário ultrapassar a janela.',
  ],'Qual foi o achado?',['Na linha ou acima, ou indício de hepatotoxicidade',5],['Abaixo, mas há absorção tardia ou resultado pendente',6],['Abaixo em todas as medidas válidas, sem fator de atraso nem lesão',7],['História deixou de ser confiável',3]),
  passo('Sem nomograma confiável',[
    'Colher paracetamol e transaminases agora. Se horário desconhecido e possível overdose, iniciar NAC enquanto esclarece. Incluir INR se suspeita de lesão.',
    'Nível >10 µg/mL, AST/ALT anormais sem outra explicação ou quadro compatível com toxicidade tardia → tratar. Uma concentração baixa tardia não afasta lesão.',
  ],'Há indicação ou dúvida relevante?',['Sim ou exames pendentes com risco',5],['Não, após avaliação toxicológica e janela adequada',7]),
  passo('Exposição repetida por mais de 24 h',[
    'Não aplicar o nomograma. Dosar paracetamol, AST, ALT e creatinina agora. Procurar náuseas, dor em hipocôndrio direito, alteração mental e coagulopatia.',
    'Nível >20 µg/mL ou enzimas elevadas em relação ao basal → indicar NAC. Se exatamente 20 ou houver dúvida, tratar enquanto esclarece com CIATox.',
  ],'Há critério de tratamento?',['Sim ou dúvida relevante',5],['Não, avaliação confiável e sem lesão',7]),
  passo('Começar ou manter a NAC',[esquema,'O benefício é maior até 8 h. Tratar também apresentações tardias quando indicado. Não reiniciar a dose de ataque se o esquema já está em curso.',risco],
    'O que aconteceu durante o tratamento?',['Sem intercorrência, avaliar término',8],['Reação à infusão',10],['Acidose, coma, disfunção hepática ou alto risco',9]),
  passo('Aguardar com segurança','Repetir a dosagem no período indicado. Se a espera ultrapassar 8 h com forte suspeita de overdose, iniciar NAC já. Nível em ascensão ou sintomas discordantes exigem revisão com CIATox.',
    'Como ficou a reavaliação?',['Indicação, incerteza ou demora relevante',5],['Abaixo da linha, absorção concluída e sem lesão',7]),
  passo('Rever o risco antes de encerrar','Confirmar cronologia, formulação, coingestões, sintomas, função hepática e janela com CIATox. Se já recebeu NAC, revisar a indicação de suspensão com toxicologia. Em exposição intencional, garantir segurança e avaliação psicossocial.'),
  passo('Reavaliar antes de suspender',[controle,'Exigir TODOS os critérios. Paciente clinicamente bem, paracetamol <10 µg/mL, INR <2, AST e ALT basais ou em queda de pelo menos 25–50% do pico e marcadores prognósticos em melhora, quando alterados.'],
    'Todos os critérios estão preenchidos?',['Sim, após esquema indicado',11],['Não ou faltam resultados',12],['Piora clínica ou laboratorial grave',9]),
  alerta('Alto risco ou deterioração',[
    'NAC imediata e suporte intensivo. Investigar também outras causas da acidose. Discutir intensificação com CIATox. Acionar centro transplantador cedo se lesão progressiva com coagulopatia, encefalopatia ou falência multiorgânica.',
    'Exposição maciça com acidose láctica e alteração mental → nefrologia imediata. EXTRIP recomenda hemodiálise se esse quadro e nível >900 mg/L apesar da NAC. Sem NAC, >700 mg/L com esse quadro ou >1.000 mg/L isolado. Não aguardar esses limites para iniciar NAC.',
    'Manter NAC durante diálise, com ajuste especializado da infusão IV (consenso EUA/Canadá, pelo menos 12,5 mg/kg/h durante hemodiálise).',
  ],'Após estabilização e plano com toxicologia',['Rever critérios de término',8],['Persistem sinais de gravidade',13]),
  alerta('Reação à NAC',[
    'Checar via aérea, respiração e circulação. Rubor isolado pode ser transitório. Se urticária, avaliar pausa e anti-histamínico com monitorização.',
    'Broncoespasmo, comprometimento de via aérea ou hipotensão → interromper infusão, acionar equipe e tratar anafilaxia imediatamente com adrenalina IM e suporte. Anti-histamínico isolado é insuficiente.',
  ],'Após tratar a reação',['Resolvida e retomada autorizada pelo CIATox',14],['Persistente ou recorrente',13]),
  passo('Encerrar após conferência','Confirmar os critérios com toxicologia e documentar horários, dose administrada e tendência dos exames. Planejar seguimento hepático, revisão de medicamentos e avaliação de risco psicossocial.'),
  alerta('Prolongar e reavaliar','Manter a NAC IV em pelo menos 6,25 mg/kg/h no esquema padrão com especialista. Repetir paracetamol, AST/ALT e INR em 12–24 h, mais cedo se instável. Reaplicar todos os critérios. Se piorar, envolver UTI e centro transplantador imediatamente.'),
  alerta('Suporte especializado imediato','Manter suporte de órgãos. Se reação grave ou recorrente, não reiniciar a mesma infusão automaticamente. Pactuar alternativa com CIATox. Na falência hepática, transferir precocemente para referência em transplante.'),
  passo('Retomar sob vigilância','Após resolução completa e revisão do risco, considerar reinício cauteloso em velocidade ajustada. Conferir quanto já foi infundido e completar o esquema indicado sob supervisão.',
    'Como evoluiu?',['Tolerou',8],['Nova reação',13]),
]},'Intoxicação por paracetamol','Intoxicações',['acetaminofeno','acetaminophen','APAP','NAC','Tylenol','Rumack Matthew'],
'Exposição oral aguda ou repetida em adultos. A ausência de sintomas iniciais não exclui hepatotoxicidade.',
['Paracetamol sérico na janela do ramo escolhido, AST/ALT, creatinina, eletrólitos e glicose. Se tardia, sintomática ou com suspeita de lesão, incluir TP/INR. Se grave, gasometria, lactato e fósforo.'],
['1 µg/mL equivale a 1 mg/L. Conferir unidade e tempo desde a ingestão. Usar nomograma validado e o protocolo do CIATox local.','Não usar este algoritmo para erro de administração IV. O horário de 21 h, sozinho, não autoriza suspender NAC.'],
[fonte('Dart e colaboradores · consenso de toxicologia dos EUA e Canadá, figuras 1–4','https://doi.org/10.1001/jamanetworkopen.2023.27739','2023'),
fonte('ACMT · critérios para duração da acetilcisteína IV','https://www.acmt.net/news/acmt-practice-statement-duration-of-intravenous-acetylcysteine-therapy-following-acetaminophen-overdose-2026-update/','2026'),
fonte('DailyMed · ACETADOTE, diluição e reação de hipersensibilidade','https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=472f158a-5ab9-4308-8e49-1116e6ea3d39','bula'),
fonte('EXTRIP · paracetamol e diálise','https://www.extrip-workgroup.org/acetaminophen','2014')],
[{nome:'N-acetilcisteína · três infusões',dose:'150, 50 e 100 mg/kg, nessa ordem. Peso máximo de cálculo de 100 kg.',via:'IV por bomba',intervalo:'1 h, 4 h e 16 h consecutivas. Reavaliar antes de parar.',diluicao:'Referência ACETADOTE 200 mg/mL, peso ≥41 kg sem restrição hídrica. Usar, respectivamente, 200, 500 e 1.000 mL de diluente compatível, como SG 5%. Para menor peso, restrição ou outra formulação, ajustar com farmácia.',observacoes:'Conferir a apresentação IV disponível e o volume final. Não administrar concentrado sem diluição. Discutir alto risco e diálise com CIATox.'}])
