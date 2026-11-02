/** Campos de documentação clínica. Nenhum cálculo substitui a avaliação do profissional. */
export type CampoClinico={id:string;rotulo:string;tipo?:'texto'|'numero'|'datahora'|'selecao'|'longo';opcoes?:string[];unidade?:string;ajuda?:string}
export type BlocoClinico={id:string;titulo:string;orientacao:string;campos:CampoClinico[];atencao?:string;serie?:boolean}
const t=(id:string,rotulo:string,ajuda?:string):CampoClinico=>({id,rotulo,ajuda})
const n=(id:string,rotulo:string,unidade?:string):CampoClinico=>({id,rotulo,tipo:'numero',unidade})
const h=(id:string,rotulo:string):CampoClinico=>({id,rotulo,tipo:'datahora'})
const l=(id:string,rotulo:string):CampoClinico=>({id,rotulo,tipo:'longo'})
const s=(id:string,rotulo:string,opcoes:string[]):CampoClinico=>({id,rotulo,tipo:'selecao',opcoes})
const yn=['Sim','Não','Não avaliado']
const b=(id:string,titulo:string,orientacao:string,campos:CampoClinico[],atencao?:string,serie?:boolean):BlocoClinico=>({id,titulo,orientacao,campos,atencao,serie})
export const DETALHES_PROTOCOLOS:Record<string,BlocoClinico[]>={
 sca:[
  b('apresentacao','Apresentação e diagnósticos alternativos','Caracterize o sintoma e a estabilidade antes de usar escores.',[h('inicio','Início do sintoma'),s('sintoma','Suspeita clínica',['Alta','Intermediária','Baixa','Equivalente anginoso']),l('caracteristica','Dor ou equivalente, irradiação, duração e fatores associados'),n('pas','PAS inicial','mmHg'),n('fc','FC inicial','bpm'),s('instabilidade','Instabilidade hemodinâmica',yn),l('alternativas','Diagnósticos graves alternativos avaliados')]),
  b('ecg','ECG interpretado','Registre cada traçado com o horário e a leitura médica.',[h('quando','Horário do ECG'),s('ritmo','Ritmo',['Sinusal','Fibrilação atrial','Flutter','Taquicardia supraventricular','Ritmo ventricular','Bloqueio/ritmo estimulado','Outro']),n('freq','Frequência','bpm'),s('st','Segmento ST',['Supra ou equivalente','Infra','Sem desvio diagnóstico','Indeterminado']),t('derivacoes','Derivações e território'),l('achados','QRS, bloqueios, ondas T, alterações dinâmicas e interpretação')],undefined,true),
  b('troponinas','Troponinas seriadas','Informe método, unidade e limite de referência; a variação depende do ensaio.',[h('coleta','Hora da coleta'),n('valor','Valor'),t('unidade','Unidade'),t('ensaio','Método/ensaio'),n('limite','Limite de referência'),l('interpretacao','Interpretação e variação em relação à coleta anterior')],undefined,true),
  b('risco','Risco e decisão','HEART apoia dor torácica; TIMI e GRACE são prognósticos no cenário apropriado.',[n('idade','Idade','anos'),n('creatinina','Creatinina inicial','mg/dL'),s('killip','Killip',['I','II','III','IV']),s('parada','Parada na admissão',yn),s('biomarcador','Biomarcador elevado',yn),s('stDesvio','Desvio de ST',yn),s('coronaria','Doença coronariana conhecida ≥50%',yn),s('aas','AAS nos últimos 7 dias',yn),s('eventos','≥2 episódios anginosos em 24 horas',yn),s('fatores','≥3 fatores de risco coronariano',yn),l('decisao','Decisão, especialista, regulação e justificativa')],'Não aguarde biomarcador para encaminhar quadro com supra/equivalente identificado.'),
  b('reavaliacao','Reavaliação e destino','Compare sintomas, ECG e biomarcadores; documente a decisão e seu horário.',[h('quando','Hora da reavaliação'),l('resposta','Sintomas, ECG, biomarcadores e estabilidade'),l('destino','Destino e comunicação')],undefined,true)
 ],
 tep:[
  b('suspeita','Estabilidade e suspeita','A instabilidade muda a sequência diagnóstica.',[h('inicio','Início dos sintomas'),n('pas','PAS','mmHg'),n('fc','FC','bpm'),n('spo2','SpO₂','%'),s('choque','Choque/instabilidade',yn),l('contexto','Sintomas, fatores de risco e diagnósticos alternativos')]),
  b('wells','Probabilidade antes do exame','Preencha os componentes do Wells antes do dímero D.',[s('tvp','Sinais clínicos de TVP',yn),s('alternativa','TEP mais provável que outra hipótese',yn),s('imobilizacao','Imobilização ou cirurgia recente',yn),s('previo','TEP/TVP prévio',yn),s('hemoptise','Hemoptise',yn),s('cancer','Câncer ativo',yn),n('fc','FC para Wells','bpm')],'Dímero D isolado não afasta TEP com alta probabilidade.'),
  b('exames','Confirmação e VD','Registre indicação, exame realizado e laudo.',[h('quando','Hora do exame'),s('tipo','Exame',['Dímero D','Angiotomografia','Cintilografia','Eco/POCUS','Doppler venoso','Outro']),l('resultado','Valor, unidade, limite, laudo e achados de VD'),s('confirmacao','TEP',['Confirmado','Afastado','Em investigação'])],undefined,true),
  b('prognostico','Risco após confirmação','PESI/sPESI são prognósticos; registre biomarcadores e VD.',[n('idade','Idade','anos'),s('cancer','Câncer ativo',yn),s('cardiopulmonar','Doença cardiopulmonar crônica',yn),n('fc','FC','bpm'),n('pas','PAS','mmHg'),n('spo2','SpO₂','%'),s('vd','Disfunção de VD',['Presente','Ausente','Não avaliada']),l('troponina','Troponina/BNP com horários e unidade'),l('sangramento','Risco hemorrágico e contraindicações'),l('destino','Estratégia e destino confirmados')]),
  b('reavaliacao','Reavaliação','Documente perfusão, suporte, sangramento e decisão.',[h('quando','Hora'),l('resposta','Sinais vitais, VD, biomarcadores e resposta'),l('destino','Destino/transferência')],undefined,true)
 ],
 sepse:[
  b('reconhecimento','Reconhecimento','Diferencie choque, sepse provável, possível e causas não infecciosas.',[h('horaZero','Hora do reconhecimento'),t('foco','Foco suspeito'),l('disfuncao','Disfunções orgânicas novas e contexto'),s('probabilidade','Probabilidade',['Choque ou sepse provável','Sepse possível','Baixa probabilidade']),n('pas','PAS','mmHg'),n('pam','PAM','mmHg'),n('tec','Tempo de enchimento capilar','s')]),
  b('pacote','Linha do tempo da primeira avaliação','Culturas não devem atrasar uma intervenção urgente.',[h('lactatoHora','Hora do lactato'),n('lactato','Lactato','mmol/L'),h('culturasHora','Hora das culturas'),l('culturas','Sítios, identificação e resultado'),h('atbHora','Hora de antimicrobiano'),l('atb','Antimicrobiano confirmado, foco e justificativa'),l('fluidos','Volume, tolerância e resposta'),l('vasoativo','Suporte hemodinâmico, concentração e resposta')],'A urgência do antimicrobiano depende da probabilidade clínica e do choque.'),
  b('foco','Controle do foco','Descreva a fonte e a intervenção possível, inclusive limitações de recursos.',[s('necessidade','Necessidade de intervenção',['Sim','Não','Indefinida']),l('intervencao','Procedimento, equipe e horário'),l('resistencias','Infecção prévia, microbiologia e exposição recente')]),
  b('reavaliacao','Perfusão e resposta','Tendências são mais úteis que uma medida isolada.',[h('quando','Hora'),n('pam','PAM','mmHg'),n('lactato','Lactato','mmol/L'),n('diurese','Diurese','mL/h'),n('tec','TEC','s'),l('resposta','Perfusão, foco, suporte, tolerância e destino')],undefined,true)
 ],
 avc:[
  b('ictus','Tempo e exame neurológico','Separe início conhecido, despertar com sintomas e tempo indeterminado.',[h('ultimoBem','Última vez visto bem'),h('reconhecido','Hora de reconhecimento'),s('despertar','AVC ao despertar',yn),n('glicemia','Glicemia','mg/dL'),l('deficit','Déficit, lateralidade, evolução e nível de consciência'),t('mrs','mRS antes do evento, se disponível')]),
  b('nihss','NIHSS por componentes','Pontue cada item examinado; marque não testável quando cabível.',[...['1a Consciência','1b Perguntas','1c Comandos','2 Olhar','3 Campos visuais','4 Face','5a Braço esquerdo','5b Braço direito','6a Perna esquerda','6b Perna direita','7 Ataxia','8 Sensibilidade','9 Linguagem','10 Disartria','11 Negligência'].map((rotulo,i)=>s('n'+i,rotulo,Array.from({length:[3,2,2,2,3,3,4,4,4,4,2,2,3,2,2][i]+1},(_,j)=>String(j)).concat(['NT']))),h('quando','Hora do exame')]),
  b('imagem','Neuroimagem e caminho','A via isquêmica depende da ausência de hemorragia na imagem.',[h('quando','Hora da imagem'),s('tipo','Imagem',['TC sem contraste','Angio-TC','RM','Outra']),s('resultado','Resultado',['Isquêmico','Hemorragia intraparenquimatosa','Hemorragia subaracnóidea','Sem lesão definida','Pendente']),t('aspects','ASPECTS se aplicável'),l('laudo','Território, oclusão, extensão, sangramento e achados'),l('anticoagulacao','Anticoagulantes e hora da última dose')]),
  b('decisao','Elegibilidade e regulação','Documente critérios, contraindicações, recursos e decisão especializada.',[s('via','Via discutida',['Trombólise','Trombectomia','Ambas','Via hemorrágica','Outra/nenhuma']),l('criterios','Janela, exame, critérios e contraindicações'),h('decidido','Hora da decisão'),l('especialista','Neurologia/neurocirurgia, comunicação e destino')]),
  b('reavaliacao','Reavaliação neurológica','Registre nova avaliação, déficit e intercorrências.',[h('quando','Hora'),t('nihss','NIHSS reavaliado'),n('pas','PAS','mmHg'),n('glicemia','Glicemia','mg/dL'),l('evolucao','Déficit, consciência, sangramento e destino')],undefined,true)
 ],
 delirium:[
  b('rastreio','RASS e CAM-ICU','RASS -4/-5 impede a aplicação do CAM-ICU naquele momento.',[h('quando','Horário'),s('rass','RASS',['+4','+3','+2','+1','0','-1','-2','-3','-4','-5']),s('flutua','Início agudo ou flutuação',yn),s('desatencao','Desatenção no teste',yn),s('consciencia','Nível de consciência alterado',yn),s('pensamento','Pensamento desorganizado',yn)]),
  b('causas','Fatores modificáveis','Investigue dor, sono, hipóxia, infecção, metabolismo e medicamentos.',[l('dor','Dor e desconforto'),l('medicamentos','Sedação, anticolinérgicos e outros fármacos'),l('causas','Hipóxia, infecção, retenção, abstinência e alterações metabólicas')]),
  b('plano','Plano multiprofissional','Registre medidas, segurança e resposta sem confundir contenção com tratamento.',[l('medidas','Orientação, sono, mobilidade, família, visão/audição e analgesia'),l('seguranca','Agitação, risco e condutas justificadas')]),
  b('reavaliacao','Rastreio por turno','Comparar RASS e CAM-ICU com a medida anterior.',[h('quando','Hora'),t('rass','RASS'),s('cam','CAM-ICU',['Positivo','Negativo','Não avaliável']),l('mudanca','Causas, resposta e próxima avaliação')],undefined,true)
 ],
 me:[
  b('prerequisitos','Pré-requisitos normativos','Não avance enquanto causa, observação e confundidores estiverem indefinidos.',[l('lesao','Lesão encefálica conhecida e irreversível'),h('observacao','Início da observação'),l('confundidores','Sedativos, bloqueio, hipotermia, distúrbios metabólicos e exclusão'),n('temp','Temperatura','°C'),n('pas','PAS','mmHg'),n('spo2','SpO₂','%')]),
  b('exames','Dois exames clínicos','Registre exames por médicos diferentes e intervalo conforme idade.',[h('primeiro','Data/hora do primeiro'),t('medico1','Médico e habilitação'),l('achados1','Achados e reflexos de tronco'),h('segundo','Data/hora do segundo'),t('medico2','Médico e habilitação'),l('achados2','Achados e reflexos de tronco')]),
  b('apneia','Teste de apneia','Documente condições, parâmetros, interrupção e resultado.',[h('quando','Data/hora'),l('preparo','Pré-requisitos e gasometria antes'),l('resultado','Observação clínica, gasometria e intercorrências'),s('conclusao','Resultado',['Compatível','Inconclusivo/interrompido','Pendente'])]),
  b('complementar','Exame complementar e termo','Conferir laudo, assinatura, comunicação e documentos.',[h('quando','Data/hora'),t('metodo','Método'),l('laudo','Laudo e responsável'),l('termo','Termo, horários, assinaturas e comunicação')],'A tela é apoio documental; determinação requer todos os critérios da norma.'),
 ],
 paliativos:[
  b('contexto','Necessidades e funcionalidade','Registrar doença, trajetória e necessidades antes de discutir objetivos.',[l('doenca','Condição de base e trajetória'),t('pps','PPS ou outra funcionalidade se utilizada'),l('sintomas','Sintomas mais relevantes e sofrimento social/espiritual')]),
  b('sintomas','Intensidade dos sintomas (ESAS)','Cada sintoma é avaliado separadamente de 0 a 10.',[...['Dor','Cansaço','Náusea','Depressão','Ansiedade','Sonolência','Apetite','Bem-estar','Falta de ar'].map((rotulo,i)=>n('esas'+i,rotulo,'0–10')),h('quando','Horário')],undefined,true),
  b('preferencias','Autonomia e conversa','Registrar o entendimento e os participantes sem deduzir preferências.',[s('capacidade','Capacidade de decisão',['Preservada','Comprometida','A avaliar']),l('diretivas','Diretivas, representante e preferências'),h('conversa','Data/hora da conversa'),l('participantes','Paciente, família e equipe'),l('objetivos','Objetivos e decisões compartilhadas')]),
  b('plano','Plano e continuidade','Alívio do sofrimento pode coexistir com tratamento da doença.',[l('medidas','Plano de conforto e suporte multiprofissional'),l('limites','Decisões específicas e fundamento, se houver'),l('continuidade','Próximo local/equipe e reavaliação')]),
  b('reavaliacao','Resposta do paciente','Compare os sintomas e reabra a conversa quando o quadro mudar.',[h('quando','Hora'),l('resposta','Sintomas, preferências e mudança de objetivos')],undefined,true)
 ],
 choque:[
  b('reconhecer','Hipoperfusão e gravidade','Registre perfusão; hipotensão isolada não caracteriza todos os quadros.',[h('inicio','Hora do reconhecimento'),n('pas','PAS','mmHg'),n('pam','PAM','mmHg'),n('fc','FC','bpm'),n('tec','TEC','s'),n('lactato','Lactato','mmol/L'),n('diurese','Diurese','mL/h'),l('sinais','Consciência, pele, pulso e outros sinais de perfusão')]),
  b('fenotipo','Mecanismo provável','Marque mecanismo predominante e registre causas combinadas.',[s('tipo','Tipo provável',['Hipovolêmico/hemorrágico','Distributivo séptico','Distributivo anafilático','Cardiogênico','Obstrutivo','Misto/indefinido']),l('causa','Hemorragia, foco, isquemia, arritmia, TEP, tamponamento, pneumotórax etc.'),l('pocus','ECG, POCUS/eco, imagem e achados quando disponíveis'),l('diferencial','Causas alternativas e evidências a favor/contra')]),
  b('plano','Medidas e cuidados','O tratamento e as precauções dependem da causa; registre o raciocínio.',[l('causa','Tratamento da causa e equipe acionada'),l('volume','Fluidos/hemoderivados, tolerância e resposta'),l('suporte','DVA/inotrópico ou suporte mecânico, se indicado'),l('evitar','Riscos e intervenções a evitar neste paciente'),h('decisao','Hora da decisão')],'Reveja fluidos repetidos diante de sinais de congestão ou choque cardiogênico; considere mecanismos mistos.'),
  b('reavaliar','Resposta e nova classificação','Compare perfusão e suporte após cada intervenção.',[h('quando','Hora'),n('pas','PAS','mmHg'),n('pam','PAM','mmHg'),n('fc','FC','bpm'),n('lactato','Lactato','mmol/L'),n('diurese','Diurese','mL/h'),l('resposta','Perfusão, congestão, suporte, mecanismo atual e destino')],undefined,true)
 ],
 eme:[
  b('crise','Início e tipo de crise','Identifique persistência, recorrência e recuperação entre crises.',[h('inicio','Hora do início'),s('tipo','Fenótipo',['Tônico-clônica','Focal','Suspeita não convulsiva','Indefinida']),n('duracao','Duração','min'),s('recuperou','Recuperou consciência entre crises',yn),n('glicemia','Glicemia','mg/dL'),l('viaAerea','Ventilação e proteção de via aérea')]),
  b('intervencoes','Intervenções e resposta','Registre cada intervenção e a resposta com horário.',[h('quando','Horário'),t('medida','Intervenção e via'),t('dose','Dose efetivamente administrada'),s('resposta','Resposta',['Cessou','Persiste','Recorreu','Indefinida']),l('intercorrencias','Via aérea, circulação e efeitos observados')],undefined,true),
  b('refratario','Escalonamento','Reveja persistência, EEG, equipe e suporte.',[s('refratario','Suspeita de refratariedade',yn),l('eeg','EEG: horário, achados e disponibilidade'),l('equipe','Neurologia, anestesia/UTI e plano')]),
  b('causa','Causa e seguimento','Procure causa precipitante e crises não convulsivas.',[l('investigacao','Eletrólitos, tóxicos, infecção, imagem e outros achados'),h('reavaliacao','Hora da reavaliação'),l('destino','Consciência, recorrência e destino')])
 ],
 cad:[
  b('diagnostico','Critérios e fenótipo','Distinguir CAD, estado hiperosmolar e apresentações mistas/euglicêmicas.',[h('quando','Hora da coleta'),n('glicose','Glicemia','mg/dL'),n('ph','pH'),n('hco3','HCO₃','mEq/L'),n('cetonas','β-hidroxibutirato','mmol/L'),n('na','Sódio','mEq/L'),n('k','Potássio','mEq/L'),n('cl','Cloro','mEq/L'),s('quadro','Fenótipo',['CAD','Estado hiperosmolar','Misto','Indefinido']),l('estado','Consciência e hidratação')]),
  b('tratamento','Plano e segurança','Registre volemia, potássio e função renal antes de avançar.',[l('fluidos','Tipo, volume, tolerância e resposta'),l('potassio','Potássio e plano de reposição/monitorização'),l('insulina','Insulina, início e ajustes confirmados'),l('precipitante','Infecção, omissão, SGLT2, IAM e outras causas')]),
  b('serie','Controles seriados','Compare glicemia, potássio, acidose e cetonas/ânion gap.',[h('quando','Hora da coleta'),n('glicose','Glicemia','mg/dL'),n('ph','pH'),n('hco3','HCO₃','mEq/L'),n('na','Sódio','mEq/L'),n('k','Potássio','mEq/L'),n('cl','Cloro','mEq/L'),n('cetonas','β-hidroxibutirato','mmol/L'),l('resposta','Perfusão, consciência e ajustes')],undefined,true),
  b('resolucao','Resolução e transição','Registre critérios laboratoriais e clínicos antes da transição.',[l('criterios','Critérios atingidos, horário e interpretação'),l('transicao','Plano de transição e destino')])
 ],
 pcr:[
  b('inicio','Reconhecimento da PCR','Linha do tempo desde colapso e início da RCP.',[h('colapso','Hora do colapso'),h('rcp','Início da RCP'),s('testemunhada','Testemunhada',yn),t('local','Local'),l('contexto','Circunstância e estado prévio')]),
  b('ciclos','Ritmos e ciclos','Uma linha por checagem; registre intervenções executadas.',[h('quando','Hora da checagem'),s('ritmo','Ritmo',['FV','TV sem pulso','AESP','Assistolia','Outro/indefinido']),l('intervencoes','Compressões, desfibrilação, via aérea e fármacos com horário'),l('resposta','Pulso, ritmo, ETCO₂ e intercorrências')],undefined,true),
  b('causas','Causas reversíveis','Documente hipóteses e intervenções dirigidas.',[l('hipoteses','Hipóxia, volemia, eletrólitos, temperatura, trombose, tamponamento etc.'),l('tratadas','Causas investigadas e tratadas')]),
  b('desfecho','Retorno e cuidados posteriores','Registre tempo, estado e destino ou desfecho.',[h('quando','Hora do retorno ou encerramento'),s('resultado','Resultado',['Retorno da circulação','PCR em andamento','Óbito']),l('pos','Cuidados pós-parada, exames e comunicação'),l('destino','Destino e equipe')])
 ],
 ira:[
  b('avaliacao','Fenótipo e gravidade','Hipoxemia, hipercapnia, esforço e proteção de via aérea.',[h('inicio','Início'),n('spo2','SpO₂','%'),n('fr','FR','irpm'),n('fio2','FiO₂','fração 0–1'),n('pao2','PaO₂','mmHg'),n('paco2','PaCO₂','mmHg'),n('ph','pH'),s('viaAerea','Protege via aérea',yn),l('esforco','Esforço, consciência e estabilidade')]),
  b('causa','Causa e recursos','Registre suspeita e investigação dirigida.',[l('hipoteses','Pneumonia, edema pulmonar, DPOC, TEP, obstrução etc.'),l('imagem','Imagem, gasometria e achados'),l('contraindicacoes','Contraindicações ao suporte planejado')]),
  b('suporte','Suporte e resposta','Registre parâmetros, início, reavaliação e sinais de falha.',[h('quando','Hora de início'),s('modalidade','Modalidade',['O₂ convencional','Alto fluxo','VNI','Ventilação invasiva','Outra']),l('parametros','Fluxo, FiO₂, ajustes e tolerância'),l('falha','Critérios de falha/escalonamento')]),
  b('reavaliacao','Reavaliação','Compare sinais clínicos e gasometria após suporte.',[h('quando','Hora'),n('spo2','SpO₂','%'),n('fr','FR','irpm'),n('fio2','FiO₂','fração 0–1'),n('pao2','PaO₂','mmHg'),n('paco2','PaCO₂','mmHg'),l('resposta','Esforço, consciência, suporte e destino')],undefined,true)
 ],
 anafilaxia:[
  b('inicio','Reconhecimento','Registre tempo entre exposição e sintomas por sistemas.',[h('exposicao','Exposição'),h('sintomasHora','Início dos sintomas'),t('gatilho','Gatilho suspeito'),l('pele','Pele e mucosas'),l('respiratorio','Respiração e via aérea'),l('circulacao','Circulação e perfusão'),l('gastro','Sintomas gastrointestinais')]),
  b('intervencoes','Atendimento imediato','Não espere exames para documentar as medidas e a resposta.',[h('quando','Horário'),t('medida','Medida realizada'),t('doseVia','Dose, via e local, se medicação'),n('pas','PAS','mmHg'),n('spo2','SpO₂','%'),l('resposta','Evolução respiratória/circulatória')],undefined,true),
  b('observacao','Persistência e recorrência','Documente nova avaliação, inclusive após melhora.',[h('quando','Hora'),s('situacao','Situação',['Resolvida','Sintomas persistentes','Recorrência','Diagnóstico alternativo']),l('exposicao','Gatilho evitado, orientação e comunicação'),l('destino','Observação, encaminhamento e destino')],undefined,true)
 ],
 trauma:[
  b('primaria','Avaliação primária ABCDE','Registre e trate ameaças imediatas antes da avaliação secundária.',[h('chegada','Hora da chegada'),t('mecanismo','Mecanismo e hora do trauma'),l('a','A: via aérea e coluna cervical'),l('b','B: respiração e tórax'),l('c','C: hemorragia, perfusão e pelve'),l('d','D: Glasgow, pupilas, lateralização e glicemia'),l('e','E: exposição, temperatura e lesões')]),
  b('gcs','Glasgow e perfusão','Pontue componentes; registre o modificador T se intubado.',[s('olhos','Abertura ocular',['1','2','3','4']),s('verbal','Resposta verbal',['1','2','3','4','5','NT (T)']),s('motora','Resposta motora',['1','2','3','4','5','6']),n('fc','FC','bpm'),n('pas','PAS','mmHg')]),
  b('intervencoes','Intervenções e exames','Documente controle de danos e investigações conforme estabilidade.',[h('quando','Hora'),l('medidas','Intervenções, hemoderivados, analgesia e resposta'),l('imagem','Imagem/POCUS e achados'),l('especialistas','Cirurgia, neurocirurgia e equipe acionada')],undefined,true),
  b('secundaria','Avaliação secundária e destino','Reexamine após cada intervenção e registre lesões não identificadas antes.',[l('lesoes','Exame da cabeça aos pés e lesões'),l('historia','História AMPLA e fatores modificadores'),h('quando','Hora da reavaliação'),l('destino','Resposta, regulação e destino')])
 ]
}

export const CAMPOS_ESCORE:Record<string,{titulo:string;fonte:string;campos:CampoClinico[]}[]>={
 sca:[
  {titulo:'HEART · dor torácica',fonte:'SBC Dor Torácica 2025',campos:[...['História','ECG','Idade','Fatores de risco','Troponina'].map((x,i)=>s(['heartH','heartE','heartA','heartR','heartT'][i],x,['0','1','2']))]},
  {titulo:'TIMI · angina instável/IAM sem supra',fonte:'SBC SCA sem supra; 7 componentes',campos:[s('timiAge','Idade ≥65',yn),s('timiRisco','≥3 fatores de risco',yn),s('timiCoronaria','Estenose conhecida ≥50%',yn),s('timiST','Desvio ST ≥0,5 mm',yn),s('timiEventos','≥2 episódios em 24 h',yn),s('timiAAS','AAS nos 7 dias anteriores',yn),s('timiMarcador','Biomarcador elevado',yn)]},
  {titulo:'GRACE hospitalar original · 8 variáveis',fonte:'SBC 2021/nomograma AHA-ACC; mortalidade intra-hospitalar, não GRACE 2.0',campos:[n('graceIdade','Idade','anos'),n('graceFc','FC inicial','bpm'),n('gracePas','PAS inicial','mmHg'),n('graceCr','Creatinina inicial','mg/dL'),s('graceKillip','Killip',['I','II','III','IV']),s('graceParada','PCR na admissão',['Sim','Não']),s('graceST','Desvio de ST',['Sim','Não']),s('graceMarcador','Marcador elevado',['Sim','Não'])]}
 ],
 tep:[
  {titulo:'Wells · probabilidade pré-teste',fonte:'Pontuação convencional de 7 componentes',campos:[s('wellsTvp','Sinais clínicos de TVP',['Sim','Não']),s('wellsAlternativa','TEP mais provável',['Sim','Não']),s('wellsFc','FC >100 bpm',['Sim','Não']),s('wellsImobilizacao','Imobilização/cirurgia recente',['Sim','Não']),s('wellsPrevio','TEP/TVP prévio',['Sim','Não']),s('wellsHemoptise','Hemoptise',['Sim','Não']),s('wellsCancer','Câncer ativo',['Sim','Não'])]},
  {titulo:'sPESI · TEP confirmado',fonte:'Prognóstico após diagnóstico',campos:[s('spAge','Idade >80',['Sim','Não']),s('spCancer','Câncer',['Sim','Não']),s('spCardio','Doença cardiopulmonar crônica',['Sim','Não']),s('spFc','FC ≥110',['Sim','Não']),s('spPas','PAS <100',['Sim','Não']),s('spSpo2','SpO₂ <90%',['Sim','Não'])]}
 ],
 avc:[{titulo:'NIHSS · 15 componentes',fonte:'NINDS NIH Stroke Scale; usar o formulário de exame neurológico acima',campos:[]}],
 cad:[{titulo:'Cálculos metabólicos',fonte:'Ânion gap e osmolalidade efetiva estimada; usar os dados do diagnóstico',campos:[]}],
 choque:[{titulo:'Índice de choque',fonte:'FC/PAS, dado auxiliar; usar a primeira avaliação',campos:[]}],
 trauma:[{titulo:'Glasgow e índice de choque',fonte:'Usar exame e sinais vitais da avaliação',campos:[]}],
 ira:[{titulo:'PaO₂/FiO₂',fonte:'Usar gasometria e FiO₂ em fração',campos:[]}]
}

const num=(v:unknown)=>{const x=Number(String(v??'').replace(',','.'));return String(v??'').trim()!==''&&Number.isFinite(x)?x:null}
const todos=(d:Record<string,string>,ids:string[])=>ids.every(id=>d[id]!==undefined&&d[id]!=='')
const sim=(v:string|undefined)=>v==='Sim'
/** Calculadoras explícitas, somente quando todos os componentes foram informados. */
export function calcularApoio(tipo:string,entrada:Record<string,string>){
 const d={...entrada};for(const bloco of DETALHES_PROTOCOLOS[tipo]||[])for(const campo of bloco.campos){const v=entrada[bloco.id+'.'+campo.id];if(d[campo.id]===undefined&&v!==undefined)d[campo.id]=v}
 const resultados:{titulo:string;valor:string;explicacao:string}[]=[]
 if(tipo==='sca'){
  const heart=['heartH','heartE','heartA','heartR','heartT'];if(todos(d,heart))resultados.push({titulo:'HEART',valor:String(heart.reduce((a,k)=>a+Number(d[k]),0))+'/10',explicacao:'Dor torácica, componentes 0–2; confirmar critérios e troponina seriada.'})
  const timi=['timiAge','timiRisco','timiCoronaria','timiST','timiEventos','timiAAS','timiMarcador'];if(todos(d,timi))resultados.push({titulo:'TIMI AI/IAMSSST',valor:String(timi.filter(k=>sim(d[k])).length)+'/7',explicacao:'Somente na população e no desfecho correspondentes; não é diagnóstico.'})
  const age=num(d.graceIdade),fc=num(d.graceFc),pas=num(d.gracePas),cr=num(d.graceCr)
  if(age!==null&&fc!==null&&pas!==null&&cr!==null&&todos(d,['graceKillip','graceParada','graceST','graceMarcador'])&&age>=18&&fc>=0&&pas>0&&cr>=0){
   const pts=(x:number,lim:number[],val:number[])=>val[lim.findIndex(z=>x<z)===-1?val.length-1:lim.findIndex(z=>x<z)]
   const total=pts(age,[30,40,50,60,70,80,90],[0,8,25,41,58,75,91,100])+pts(fc,[50,70,90,110,150,200],[0,3,9,15,24,38,46])+pts(pas,[80,100,120,140,160,200],[58,53,43,34,24,10,0])+pts(cr,[0.4,0.8,1.2,1.6,2,4],[1,4,7,10,13,21,28])+({I:0,II:20,III:39,IV:59}[d.graceKillip]??0)+(sim(d.graceParada)?39:0)+(sim(d.graceST)?28:0)+(sim(d.graceMarcador)?14:0)
   resultados.push({titulo:'GRACE hospitalar original',valor:String(total)+' pontos',explicacao:(total<=108?'Baixo':total<=140?'Intermediário':'Alto')+' risco de mortalidade intra-hospitalar. Nomograma original por pontos, não GRACE 2.0; conferir os dados da admissão.'})
  }
 }
 if(tipo==='tep'){
  const wells=['wellsTvp','wellsAlternativa','wellsFc','wellsImobilizacao','wellsPrevio','wellsHemoptise','wellsCancer'];if(todos(d,wells)){const pesos=[3,3,1.5,1.5,1.5,1,1];const total=wells.reduce((v,k,i)=>v+(sim(d[k])?pesos[i]:0),0);resultados.push({titulo:'Wells TEP',valor:String(total).replace('.',',')+' pontos',explicacao:'Probabilidade pré-teste; interpretar conforme a estratégia de 2 ou 3 níveis adotada.'})}
  const sp=['spAge','spCancer','spCardio','spFc','spPas','spSpo2'];if(todos(d,sp))resultados.push({titulo:'sPESI',valor:String(sp.filter(k=>sim(d[k])).length)+'/6',explicacao:'Prognóstico após TEP confirmado; não estima probabilidade diagnóstica.'})
 }
 if(tipo==='avc'){const ids=Array.from({length:15},(_,i)=>'nihss.n'+i);if(todos(d,ids)&&ids.every(k=>d[k]!=='NT'))resultados.push({titulo:'NIHSS',valor:String(ids.reduce((v,k)=>v+Number(d[k]),0))+' pontos',explicacao:'15 componentes examinados; escore não determina elegibilidade sozinho.'})}
 if(tipo==='cad'){const na=num(d.na),cl=num(d.cl),bic=num(d.hco3),glic=num(d.glicose);if(na!==null&&cl!==null&&bic!==null)resultados.push({titulo:'Ânion gap',valor:(na-cl-bic).toFixed(1)+' mEq/L',explicacao:'Na − (Cl + HCO₃); interpretar com albumina e contexto clínico.'});if(na!==null&&glic!==null)resultados.push({titulo:'Osmolalidade efetiva estimada',valor:(2*na+glic/18).toFixed(1)+' mOsm/kg',explicacao:'2 × Na + glicose/18; glicose em mg/dL.'})}
 if(tipo==='choque'||tipo==='trauma'){const fc=num(d.fc),pas=num(d.pas);if(fc!==null&&pas!==null&&pas>0)resultados.push({titulo:'Índice de choque',valor:(fc/pas).toFixed(2),explicacao:'FC/PAS; dado auxiliar, não define tipo ou conduta isoladamente.'})}
 if(tipo==='trauma'&&todos(d,['olhos','verbal','motora'])&&d.verbal!=='NT (T)')resultados.push({titulo:'Glasgow',valor:String(Number(d.olhos)+Number(d.verbal)+Number(d.motora))+'/15',explicacao:'Ocular + verbal + motora; se intubado, documentar componente não testável.'})
 if(tipo==='ira'){const pa=num(d.pao2),fi=num(d.fio2);if(pa!==null&&fi!==null&&fi>0&&fi<=1)resultados.push({titulo:'PaO₂/FiO₂',valor:(pa/fi).toFixed(0),explicacao:'FiO₂ em fração; interpretar com suporte e contexto.'})}
 return resultados
}
