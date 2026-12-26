import { adicional, alerta, fonte, passo, type Roteiro } from './modelo'
const ssc=fonte('Surviving Sepsis Campaign · adultos','https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026','2026')
const ada=fonte('Consenso internacional · emergências hiperglicêmicas','https://doi.org/10.2337/dci24-0032','2024')
const pressor='Noradrenalina titulada à perfusão e PAM inicial em torno de 65 mmHg, individualizada. Se necessário iniciar em veia periférica proximal segura sob protocolo e vigilância enquanto organiza acesso. Não aguardar acesso central.'
const foco='Se precisar drenar, desbridar, operar ou retirar dispositivo infectado, acionar a equipe agora. Buscar controle de foco em até 6 h, se viável.'
const resolucao='β-hidroxibutirato <0,6 mmol/L E (pH venoso ≥7,3 OU bicarbonato ≥18 mmol/L). Não usar glicemia isolada, cetonúria ou gap como único critério.'
export const prioridades:Roteiro[]=[
 {id:'infeccao-sepse',fontesFluxo:[ssc],passos:[
  passo('Reconhecer e procurar o foco',['Disfunção orgânica nova e suspeita de infecção → avaliar perfusão, PA, consciência, oxigenação e diurese. Lactato e culturas antes do antibiótico se não causarem atraso relevante.',foco],
   'Qual cenário se aplica?',['Choque ou sepse provável/definida',2],['Possível sepse sem choque',3],['Infecção improvável e sem choque',7]),
  alerta('Antimicrobiano agora','Administrar imediatamente, idealmente até 1 h do reconhecimento. Escolher por foco, colonização, alergias, resistência local e exposição prévia. Colher material pertinente sem atrasar tratamento. '+foco,
   'Hipoperfusão ou choque?',['Sim',4],['Não',6]),
  passo('Investigar rapidamente','Procurar foco e causas alternativas com exame dirigido, culturas e imagem. Reavaliar em até 3 h da suspeita inicial. Se infecção continuar possível, iniciar antimicrobiano dentro dessa janela. Se piorar, não aguardar.',
   'Como evoluiu?',['Choque ou alta probabilidade',2],['Suspeita persiste, sem choque',6],['Baixa probabilidade, estável',7]),
  alerta('Restaurar perfusão',['Cristaloide, preferencialmente balanceado. A SSC sugere pelo menos 30 mL/kg nas primeiras 3 h quando há hipoperfusão séptica ou choque. Fracionar e individualizar pela resposta e risco de sobrecarga.','Se instável, iniciar vasopressor em paralelo. '+pressor,'Reavaliar enchimento capilar, perfusão, lactato se elevado, diurese e resposta dinâmica. Não perseguir lactato com volume indefinido.'],
   'Há hipotensão ou hipoperfusão persistente?',['Sim',5],['Não',6]),
  alerta('Choque persistente',['Se necessidade crescente de noradrenalina, associar vasopressina. Se PAM inadequada com ambas, considerar adrenalina. Avaliar corticoide IV em choque com necessidade persistente de vasopressor.','Eco à beira do leito, rever resposta a volume, acesso, dose, foco e causas obstrutivas, hemorrágicas ou cardíacas.'],
   'Persiste baixo débito ou disfunção orgânica apesar de pressão e volume adequados?',['Sim',8],['Não',6]),
  passo('Revisão contínua','Manter vigilância do foco, perfusão, diurese e lactato. Rever microbiologia, dose e possibilidade de descalonar diariamente. Se deteriorar, reabrir avaliação hemodinâmica e controle de foco imediatamente.'),
  passo('Vigilância ativa','Buscar diagnóstico alternativo, monitorizar disfunção orgânica e reavaliar necessidade de antibiótico se surgirem novos dados. Deterioração exige reclassificação imediata.'),
  alerta('Refratariedade com disfunção cardíaca','Intensivista e eco seriado. Se disfunção cardíaca com hipoperfusão apesar de pressão e volemia adequadas, considerar dobutamina associada à noradrenalina ou adrenalina conforme fenótipo. Reavaliar foco e suporte de órgãos.')
 ]},
 {id:'cetoacidose-diabetica',fontesFluxo:[ada],passos:[
  passo('Confirmar três componentes',['Diabetes conhecido ou glicose ≥200 mg/dL, mais β-hidroxibutirato ≥3 mmol/L ou cetonúria ≥2+, mais pH <7,3 ou bicarbonato <18 mmol/L. Considerar CAD euglicêmica, sobretudo com SGLT2.','Cristaloide conforme perfusão, com alíquotas menores se cardiopatia ou disfunção renal. Dosar K antes da insulina. Procurar precipitante.'],
   'Com CAD confirmada, como está o K?',['Abaixo de 3,5 mmol/L',2],['≥3,5 mmol/L, sem déficit grave',3],['K desconhecido ou diagnóstico incerto',4]),
  alerta('Priorizar potássio','Adiar insulina. Repor K em bomba conforme acesso, função renal e protocolo monitorizado. ECG e controles frequentes. Não iniciar até K >3,5 mmol/L após correção da hipocalemia.',
   'K já ultrapassou 3,5 mmol/L?',['Sim',3],['Não',7]),
  passo('Insulina, fluidos e eletrólitos','Em CAD com indicação IV, insulina regular 0,1 UI/kg/h. Monitorar e repor K conforme nível e diurese. Se glicemia já <250 mg/dL, associar glicose desde o início e ajustar a taxa. Glicemia a cada 1–2 h, K em 2 h e depois a cada 4 h ou antes se instável.',
   'O que mudou?',['Glicose <250 mg/dL ou CAD euglicêmica',5],['Glicose ≥250 e evolução favorável',6],['Hipocalemia importante, piora ou sem resposta',7]),
  passo('Esclarecer antes da insulina','Checar K, β-hidroxibutirato, pH venoso, bicarbonato e osmolalidade se hiperglicemia acentuada. Rever cetose alcoólica, jejum, acidose láctica e estado hiperosmolar. Tratar instabilidade simultaneamente.',
   'Após os dados, há CAD?',['Sim, K <3,5',2],['Sim, K ≥3,5',3],['Não confirmada',9]),
  passo('Permitir resolução da cetose','Glicose 5–10% e, no esquema IV convencional, reduzir insulina a 0,05 UI/kg/h. Ajustar à glicemia e manter até resolução metabólica se K seguro. '+resolucao,
   'Critérios de resolução presentes?',['Sim',8],['Não, mas melhora',6],['Piora ou sem resposta',7]),
  passo('Seguir até resolução','Rever eletrólitos, creatinina, cetonemia e pH venoso a cada 4 h até resolver. Adicionar glicose e ajustar insulina ao cair abaixo de 250 mg/dL. '+resolucao,
   'Na nova avaliação?',['Resolveu',8],['Glicose abaixo de 250, ainda em cetose',5],['Piora ou sem resposta',7],['Segue melhorando, glicose ainda ≥250',10]),
  alerta('Intercorrência ou resposta insuficiente','Rever bomba, acesso, volume, infecção, IAM e cetonas. Se K <3,5, interromper insulina temporariamente e corrigir K sob monitorização antes de retomar. Tratar hipoglicemia imediatamente. Diferenciar acidose hiperclorêmica de cetose persistente.'),
  passo('Transição segura','Com resolução confirmada, planejar basal e esquema subcutâneo com sobreposição de 1–2 h antes de retirar insulina IV. Ajustar pela ingestão e função renal. Tratar o precipitante.'),
  passo('Reavaliar o diagnóstico','Separar estado hiperosmolar, CAD mista e outras acidoses. Não aplicar automaticamente a taxa de insulina de CAD a um estado hiperosmolar isolado.'),
  passo('Próximo controle','Continuar o esquema de CAD com checagens seriadas. Se glicemia cair abaixo de 250 mg/dL, ajustar insulina e adicionar glicose. Não encerrar insulina pela glicemia isolada.', 'Na próxima decisão',['Glicose abaixo de 250',5],['Piora ou sem resposta',7],['Resolução confirmada',8])
 ]},
 {id:'estado-mal-epileptico',fontesFluxo:[fonte('NICE NG217 · estado de mal','https://www.nice.org.uk/guidance/ng217/chapter/treating-status-epilepticus-repeated-or-cluster-seizures-and-prolonged-seizures','2025')],passos:[
  passo('Cronometrar e estabilizar','ABCDE, glicemia imediata, acesso e monitorização. Tratar causas reversíveis em paralelo, incluindo hipoglicemia e eclâmpsia quando pertinente. Contar doses pré-hospitalares.',
    'Crise convulsiva ≥5 min ou repetição sem recuperação?',['Sim, sem benzodiazepínico adequado',2],['Já recebeu duas doses e persiste',3],['Cessou',4]),
  alerta('Primeira linha','Benzodiazepínico em dose adequada à via. Se persistir 5–10 min depois, completar até duas doses no total sob suporte ventilatório. Preparar segunda linha desde já.',
    'Crise continua após duas doses adequadas?',['Sim',3],['Não',4]),
  alerta('Segunda linha','Carga IV de um agente apropriado, como levetiracetam, fenitoína ou valproato. Considerar gestação, função hepática, ECG e interações. Mobilizar neurologia e UTI.',
    'Persiste apesar do benzodiazepínico e da carga adequada?',['Sim',5],['Não',4]),
  passo('Confirmar cessação','Reavaliar consciência, pupilas e sinais focais. Se não despertar como esperado, solicitar EEG urgente para descartar estado não convulsivo. Investigar precipitante e definir manutenção.'),
  alerta('Estado de mal refratário','Neurologia e UTI imediatas. Organizar intubação, anestésico contínuo sob protocolo e EEG contínuo. Manter antiepiléptico de ação prolongada e buscar causa estrutural, infecciosa, tóxica ou autoimune.')
 ]},
]
