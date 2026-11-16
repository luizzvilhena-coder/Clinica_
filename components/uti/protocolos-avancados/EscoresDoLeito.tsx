'use client'

import { useState } from 'react'

export type ScoreDef={name:string;description:string;items:{key:string;label:string;choices:{label:string;points:number}[]}[];meaning:(score:number)=>string;source:string};
const pts=(labels:string[],values:number[])=>labels.map((label,i)=>({label,points:values[i]}));
const binary=(key:string,label:string,value=1)=>({key,label,choices:pts(['Não','Sim'],[0,value])});
export const SCORE_DEFS:Record<string,ScoreDef[]>={
 sca:[{name:'HEART',description:'História, ECG, idade, fatores de risco, troponina. Conferir percentil do ensaio.',source:'ACC/AHA ACS 2025',items:[{key:'history',label:'História',choices:pts(['Pouco suspeita','Moderada','Altamente suspeita'],[0,1,2])},{key:'ecg',label:'ECG',choices:pts(['Normal','Repolarização inespecífica','Desvio ST significativo'],[0,1,2])},{key:'age',label:'Idade',choices:pts(['<45 anos','45–64 anos','≥65 anos'],[0,1,2])},{key:'risk',label:'Fatores de risco',choices:pts(['Nenhum','1–2','≥3 ou doença aterosclerótica'],[0,1,2])},{key:'troponin',label:'Troponina / limite do ensaio',choices:pts(['≤ limite','1–3x limite','>3x limite'],[0,1,2])}],meaning:s=>s<=3?'Baixo risco no contexto validado':s<=6?'Risco intermediário':'Alto risco; avaliar abordagem intensiva'},
 {name:'TIMI UA/NSTEMI',description:'Estratificação prognóstica para SCA sem supra; não usar para excluir IAM com supra.',source:'ACC/AHA ACS 2025',items:[binary('age','Idade ≥65'),binary('risks','≥3 fatores clássicos de DAC'),binary('stenosis','Estenose coronariana conhecida ≥50%'),binary('st','Desvio ST ≥0,5 mm'),binary('angina','≥2 episódios anginosos/24h'),binary('asa','Uso de AAS nos últimos 7 dias'),binary('marker','Biomarcador positivo')],meaning:s=>s<=2?'TIMI 0–2':s<=4?'TIMI 3–4':'TIMI 5–7'},
 {name:'Killip-Kimball',description:'Classificação clínica na SCA; escolher após avaliação de congestão e perfusão.',source:'SBC Dor Torácica 2025',items:[{key:'classe',label:'Achado predominante',choices:pts(['I: sem sinais de insuficiência cardíaca','II: crepitações em <50% dos campos, B3 ou ingurgitamento jugular','III: edema agudo de pulmão','IV: choque cardiogênico'],[1,2,3,4])}],meaning:s=>'Killip classe '+s+'/IV'}],
 tep:[{name:'Wells TEP',description:'Modelo de dois níveis: >4 provável, ≤4 improvável. Dados não avaliados impedem total.',source:'ESC/ERS PE 2019',items:[binary('dvt','Sinais de TVP',3),binary('likely','TEP mais provável que diagnóstico alternativo',3),binary('heart','FC >100',1.5),binary('immob','Imobilização ≥3 dias ou cirurgia últimas 4 semanas',1.5),binary('prior','TVP/TEP prévio',1.5),binary('hemo','Hemoptise',1),binary('cancer','Neoplasia ativa',1)],meaning:s=>s>4?'TEP provável: exame de imagem conforme contexto':'TEP improvável: avaliar estratégia PERC/dímero D conforme contexto'},
 {name:'PESI completo',description:'11 variáveis originais, risco em classes I–V; idade em anos constitui o escore de base. A idade precisa ser preenchida.',source:'ESC/ERS 2019; Michigan Medicine VTE 2024',items:[{key:'age',label:'Idade (anos) — selecionar faixa exata',choices:Array.from({length:101},(_,i)=>({label:String(i+18)+' anos',points:i+18}))},{key:'male',label:'Sexo masculino',choices:pts(['Não','Sim'],[0,10])},binary('cancer','Neoplasia ativa',30),binary('chf','Insuficiência cardíaca',10),binary('lung','Doença pulmonar crônica',10),binary('hr','FC ≥110',20),binary('sbp','PAS <100',30),binary('rr','FR ≥30/min',20),binary('temp','Temperatura <36°C',20),binary('spo','SpO₂ <90%',20),binary('mental','Estado mental alterado',60)],meaning:s=>'PESI '+s+' pontos · classe '+(s<=65?'I (muito baixo)':s<=85?'II (baixo)':s<=105?'III (intermediário)':s<=125?'IV (alto)':'V (muito alto)')+'. Considerar estabilidade, VD e condições de alta.'},
 {name:'sPESI',description:'Prognóstico em TEP confirmado (0 vs ≥1).',source:'ESC/ERS PE 2019',items:[binary('age','Idade >80 anos'),binary('cancer','Câncer'),binary('cardio','Doença cardiopulmonar crônica'),binary('hr','FC ≥110 bpm'),binary('sbp','PAS <100 mmHg'),binary('spo','SpO₂ <90%')],meaning:s=>s===0?'sPESI 0: baixo risco no instrumento; outros critérios ainda necessários':'sPESI ≥1: maior risco prognóstico'},
 {name:'PERC',description:'Somente em suspeita de TEP com probabilidade clínica pré-teste baixa; não aplicar em alta probabilidade ou paciente instável.',source:'ESC/ERS PE 2019',items:[binary('idade','Idade ≥50 anos'),binary('fc','FC ≥100/min'),binary('spo','SpO₂ <95%'),binary('edema','Edema unilateral de membro inferior'),binary('hemoptise','Hemoptise'),binary('cirurgia','Cirurgia/trauma recente'),binary('trombo','TEP/TVP prévio'),binary('estrogenio','Uso de estrogênio')],meaning:s=>s===0?'Todos os critérios PERC negativos; somente se probabilidade clínica baixa e instrumento aplicável.':'PERC positivo: não usar para afastar TEP.'}],
 avc:[{name:'ICH Score',description:'Aplicável somente a hemorragia intraparenquimatosa espontânea. Não usar isoladamente para limitar cuidado.',source:'AHA/ASA ICH 2022',items:[{key:'gcs',label:'Glasgow',choices:pts(['13–15','5–12','3–4'],[0,1,2])},binary('age','Idade ≥80 anos'),binary('volume','Volume hematoma ≥30 mL'),binary('ivh','Extensão intraventricular'),binary('infra','Origem infratentorial')],meaning:s=>'ICH Score '+s+'/6. Indicador de gravidade; não determina limitação de tratamento.'},
 {name:'Hunt-Hess',description:'Classificação clínica da HSA aneurismática; considerar sedação, hidrocefalia e comorbidades na avaliação.',source:'AHA/ASA aSAH 2023',items:[{key:'grade',label:'Achado clínico predominante',choices:pts(['I: assintomático/cefaleia leve e rigidez discreta','II: cefaleia moderada/intensa, rigidez nucal, sem déficit maior (exceto paralisia de NC)','III: sonolência/confusão ou déficit focal leve','IV: estupor, hemiparesia moderada/grave, alterações vegetativas','V: coma profundo, rigidez descerebrada, aparência moribunda'],[1,2,3,4,5])}],meaning:s=>'Hunt-Hess grau '+s+'/V; considerar status clínico e imagem.'},
 {name:'WFNS',description:'HSA aneurismática: Glasgow e déficit motor.',source:'AHA/ASA aSAH 2023',items:[{key:'grade',label:'Categoria clínica',choices:pts(['GCS 15, sem déficit','GCS 13–14, sem déficit','GCS 13–14, com déficit','GCS 7–12','GCS 3–6'],[1,2,3,4,5])}],meaning:s=>'WFNS grau '+s+'/V'},
 {name:'Fisher modificado',description:'HSA: distribuição sanguínea na TC e sangue intraventricular.',source:'AHA/ASA aSAH 2023',items:[{key:'grade',label:'Sangue na TC',choices:pts(['Sem HSA ou IVH','HSA fina sem IVH','HSA fina com IVH','HSA espessa sem IVH','HSA espessa com IVH'],[0,1,2,3,4])}],meaning:s=>'Fisher modificado '+s+'/4'}],
 choque:[{name:'SCAI',description:'Choque cardiogênico: classificação clínica por evolução e necessidade de intervenção; não é soma de pontos.',source:'SCAI consensus 2022',items:[{key:'stage',label:'Estágio',choices:pts(['A: em risco','B: início','C: choque clássico','D: deteriorando','E: extremis'],[1,2,3,4,5])}],meaning:s=>['','A — risco','B — início','C — clássico','D — deterioração','E — extremis'][s]}],
 trauma:[{name:'Glasgow (adulto)',description:'Componentes observados; NT não deve virar pontuação zero.',source:'ATLS / GCS',items:[{key:'eye',label:'Abertura ocular',choices:pts(['Nenhuma','À dor','À voz','Espontânea'],[1,2,3,4])},{key:'verbal',label:'Resposta verbal',choices:pts(['Nenhuma','Sons','Palavras','Confuso','Orientado'],[1,2,3,4,5])},{key:'motor',label:'Resposta motora',choices:pts(['Nenhuma','Extensão','Flexão anormal','Retirada','Localiza','Obedece'],[1,2,3,4,5,6])}],meaning:s=>'Glasgow '+s+'/15'}],
 paliativos:[{name:'PPS — faixa funcional',description:'Classificar por perfil conjunto de deambulação, atividade, autocuidado, ingestão e consciência; seleção requer avaliação clínica de todas as dimensões.',source:'Palliative Performance Scale v2',items:[{key:'functional',label:'Descrição funcional compatível (após avaliar cinco dimensões)',choices:pts(['100%: totalmente ativo, ingestão e consciência normais','90%: plenamente ambulante; doença presente','80%: atividade com esforço, autocuidado preservado','70%: reduz trabalho/atividade, autocuidado preservado','60%: deambulação reduzida, ajuda ocasional','50%: principalmente sentado/deitado, assistência considerável','40%: principalmente acamado, assistência importante','30%: totalmente acamado, assistência total','20%: totalmente acamado, ingestão mínima','10%: totalmente acamado, cuidados orais apenas','0%: óbito'],[100,90,80,70,60,50,40,30,20,10,0])}],meaning:s=>'PPS '+s+'%. Não utilizar isoladamente para limitar intervenções.'},
 {name:'ESAS-r — intensidade dos sintomas',description:'Registrar cada sintoma individualmente de 0 a 10, sem inventar escore de decisão terapêutica.',source:'ESAS-r',items:['Dor','Cansaço','Sonolência','Náusea','Apetite reduzido','Dispneia','Depressão','Ansiedade','Mal-estar/bem-estar'].map((label,i)=>({key:'symptom'+i,label,choices:Array.from({length:11},(_,v)=>({label:String(v)+'/10',points:v}))})),meaning:s=>'Soma descritiva '+s+'/90 (a interpretação clínica é por sintoma, não pela soma)'}]
};
export type ScoreItem = {id:string;label:string;options:ReadonlyArray<{label:string;points:number}>};
const NIHSS_ITEMS:ReadonlyArray<ScoreItem>=[
{id:'loc',label:'1a. Consciência',options:[{label:'Alerta',points:0},{label:'Sonolento / desperta a estímulo leve',points:1},{label:'Requer estímulo repetido / doloroso',points:2},{label:'Coma / não responde',points:3}]},
{id:'questions',label:'1b. Perguntas (idade, mês)',options:[{label:'Ambas corretas',points:0},{label:'Uma correta',points:1},{label:'Nenhuma correta',points:2}]},
{id:'commands',label:'1c. Comandos',options:[{label:'Dois corretos',points:0},{label:'Um correto',points:1},{label:'Nenhum correto',points:2}]},
{id:'gaze',label:'2. Melhor olhar',options:[{label:'Normal',points:0},{label:'Paralisia parcial',points:1},{label:'Desvio forçado / paresia total',points:2}]},
{id:'visual',label:'3. Campos visuais',options:[{label:'Sem perda',points:0},{label:'Hemianopsia parcial',points:1},{label:'Hemianopsia completa',points:2},{label:'Hemianopsia bilateral',points:3}]},
{id:'facial',label:'4. Paresia facial',options:[{label:'Normal',points:0},{label:'Leve',points:1},{label:'Parcial',points:2},{label:'Completa',points:3}]},
{id:'armL',label:'5a. Braço esquerdo',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'armR',label:'5b. Braço direito',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'legL',label:'6a. Perna esquerda',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'legR',label:'6b. Perna direita',options:[{label:'Sem queda',points:0},{label:'Queda',points:1},{label:'Algum esforço',points:2},{label:'Sem esforço antigravitacional',points:3},{label:'Sem movimento',points:4}]},
{id:'ataxia',label:'7. Ataxia de membros',options:[{label:'Ausente',points:0},{label:'Em um membro',points:1},{label:'Em dois membros',points:2}]},
{id:'sensory',label:'8. Sensibilidade',options:[{label:'Normal',points:0},{label:'Redução leve/moderada',points:1},{label:'Perda grave/total',points:2}]},
{id:'language',label:'9. Linguagem',options:[{label:'Sem afasia',points:0},{label:'Afasia leve/moderada',points:1},{label:'Afasia grave',points:2},{label:'Mutismo/afasia global',points:3}]},
{id:'dysarthria',label:'10. Disartria',options:[{label:'Normal',points:0},{label:'Leve/moderada',points:1},{label:'Grave/ininteligível',points:2}]},
{id:'neglect',label:'11. Extinção/desatenção',options:[{label:'Ausente',points:0},{label:'Uma modalidade',points:1},{label:'Múltiplas modalidades',points:2}]}
];

const binario = (label: string, i: number) => ({
  key: String(i), label, choices: [{label:'Não', points:0}, {label:'Sim', points:1}],
})
const opcoes = (key:string,label:string,labels:string[])=>({
  key,label,choices:labels.map((label,points)=>({label,points})),
})
const pesos = (key:string,label:string,alternativas:[string,number][])=>({
  key,label,choices:alternativas.map(([label,points])=>({label,points})),
})
const fator = (key:string,label:string,pontos:number)=>pesos(key,label,[['Não',0],['Sim',pontos]])
const soma = (name:string,description:string,source:string,items:ScoreDef['items'],meaning:ScoreDef['meaning']):ScoreDef=>
  ({name,description,source,items,meaning})
const rockallClinico = [
  opcoes('idade','Idade',['<60 anos','60–79 anos','≥80 anos']),
  opcoes('choque','Estado hemodinâmico',['PAS ≥100 e FC <100','PAS ≥100 e FC ≥100','PAS <100']),
  pesos('comorbidades','Comorbidades',[['Sem comorbidade maior',0],['IC, cardiopatia isquêmica ou outra comorbidade maior',2],['Insuficiência renal, insuficiência hepática ou câncer disseminado',3]]),
]
const fonteRockall='Rockall et al., Gut 1996. doi:10.1136/gut.38.3.316'
const escalasAdicionais:ScoreDef[] = [
  soma('Glasgow-Blatchford','Avaliação antes da endoscopia na suspeita de hemorragia digestiva alta. Use ureia total em mmol/L.',
    'Blatchford et al., Lancet 2000. doi:10.1016/S0140-6736(00)02816-6',[
    pesos('ureia','Ureia total (mmol/L)',[['<6,5',0],['6,5 a <8',2],['8 a <10',3],['10 a <25',4],['≥25',6]]),
    pesos('hb','Hemoglobina (g/dL)',[['Homem ≥13 ou mulher ≥12',0],['Homem 12 a <13 ou mulher 10 a <12',1],['Homem 10 a <12',3],['<10',6]]),
    opcoes('pas','PAS (mmHg)',['≥110','100–109','90–99','<90']),
    fator('fc','FC ≥100 bpm',1),fator('melena','Melena',1),fator('sincope','Síncope',2),
    fator('figado','Doença hepática',2),fator('ic','Insuficiência cardíaca',2),
  ],p=>p<=1?'Faixa 0–1: risco muito baixo pelo instrumento.':'Acima da faixa de risco muito baixo (0–1).'),
  soma('Alvarado','Estratificação em pacientes com suspeita de apendicite aguda.',
    'Alvarado, Ann Emerg Med 1986 (PMID 3963537)',[
      ...['Dor migrou para fossa ilíaca direita','Anorexia','Náuseas ou vômitos','Descompressão dolorosa',
        'Temperatura elevada (≥37,3 °C)','Desvio à esquerda'].map(binario),
      fator('fid','Dor à palpação em fossa ilíaca direita',2),fator('leuco','Leucocitose >10.000/mm³',2),
    ],p=>p<5?'Abaixo de 5 pontos.':p<7?'Faixa de 5 a 6 pontos.':'Sete ou mais pontos. Maior suspeita clínica pelo instrumento.'),
  soma('Wells · TVP','Probabilidade pré-teste em adultos com suspeita de TVP.','Wells et al., NEJM 2003. doi:10.1056/NEJMoa023153',[
    ...['Câncer ativo (tratamento recente, atual ou paliativo)','Paresia, paralisia ou imobilização gessada recente de membro inferior',
      'Restrito ao leito ≥3 dias ou cirurgia maior nas últimas 12 semanas com anestesia geral ou regional',
      'Dor localizada no trajeto venoso profundo','Edema de toda a perna','Panturrilha ≥3 cm maior que o lado assintomático (10 cm abaixo da tuberosidade tibial)',
      'Edema com cacifo restrito à perna sintomática','Veias superficiais colaterais não varicosas','TVP prévia documentada'].map(binario),
    fator('alternativa','Diagnóstico alternativo pelo menos tão provável quanto TVP',-2),
  ],p=>p>=2?'TVP provável no modelo de dois níveis.':'TVP improvável no modelo de dois níveis.'),
  soma('San Francisco · síncope','Regra de desfecho grave a curto prazo após síncope; utilize a definição original de ECG anormal.',
    'Quinn et al., Ann Emerg Med 2004 (PMID 14747812)',
    ['História de insuficiência cardíaca','Hematócrito <30%','ECG anormal (ritmo não sinusal ou alteração nova)','Dispneia','PAS <90 mmHg na triagem'].map(binario),
    p=>p?'Regra positiva: pelo menos um marcador.':'Nenhum marcador da regra identificado.'),
  soma('ABC · transfusão maciça','Predição no trauma adulto com dados da chegada.',
    'Nunez et al., J Trauma 2009 (PMID 19204506)',
    ['Mecanismo penetrante','FAST positivo','PAS ≤90 mmHg','FC ≥120 bpm'].map(binario),
    p=>p>=2?'Atinge o limiar ≥2 do estudo para maior probabilidade de transfusão maciça.':'Abaixo do limiar ≥2 do estudo.'),
  soma('ECOG','Estado funcional em oncologia.','ECOG–ACRIN / Oken et al., 1982',[
    opcoes('grau','Estado funcional',['Atividade habitual sem restrições','Ambulante, com limitação para esforço intenso',
      'Autocuidado preservado; sem atividade laboral; fora do leito >50% do tempo acordado',
      'Autocuidado limitado; no leito ou cadeira >50% do tempo acordado','Dependência total, restrito ao leito ou cadeira','Óbito']),
  ],p=>'Estado funcional ECOG '+p+'.'),
  soma('Rockall · pré-endoscopia','Estratificação clínica na hemorragia digestiva alta antes da endoscopia.',fonteRockall,rockallClinico,
    p=>'Rockall pré-endoscópico '+p+'/7. Pontuação maior indica maior risco na coorte original.'),
  soma('Rockall · completo','Estratificação na hemorragia digestiva alta incluindo achados endoscópicos.',fonteRockall,[
    ...rockallClinico,
    pesos('diagnostico','Diagnóstico endoscópico',[['Mallory-Weiss ou nenhuma lesão com estigmas ausentes',0],['Outro diagnóstico',1],['Neoplasia do trato digestivo alto',2]]),
    pesos('estigmas','Estigmas endoscópicos',[['Nenhum ou mancha escura isolada',0],['Sangue no trato alto, coágulo aderido, vaso visível ou sangramento ativo',2]]),
  ],p=>'Rockall completo '+p+'/11. Pontuação maior indica maior risco na coorte original.'),
]
const criteriosAdicionais:ScoreDef[] = [
  soma('Arterite de Takayasu · ACR 1990','Critérios de classificação em pacientes avaliados por vasculite.',
    'Arend et al., Arthritis Rheum 1990 (PMID 1975175)',[
      'Início da doença até 40 anos','Claudicação de extremidade','Pulso braquial diminuído',
      'Diferença de PAS entre braços >10 mmHg','Sopro subclávio ou aórtico',
      'Estenose ou oclusão angiográfica típica da aorta, seus ramos principais ou grandes artérias proximais',
    ].map(binario),p=>p>=3?'Atinge 3 de 6 critérios de classificação.':'Abaixo de 3 de 6 critérios de classificação.'),
  soma('Arterite de células gigantes · ACR 1990','Critérios de classificação em pacientes avaliados por vasculite.',
    'Hunder et al., Arthritis Rheum 1990 (PMID 2202311)',[
      'Início aos 50 anos ou mais','Cefaleia localizada de início recente',
      'Artéria temporal dolorosa ou com pulso reduzido sem explicação por aterosclerose cervical',
      'VHS (Westergren) ≥50 mm/h','Biópsia arterial compatível com arterite mononuclear ou granulomatosa',
    ].map(binario),p=>p>=3?'Atinge 3 de 5 critérios de classificação.':'Abaixo de 3 de 5 critérios de classificação.'),
  soma('Granulomatose eosinofílica com poliangiite · ACR 1990','Critérios históricos de classificação de Churg–Strauss em pacientes avaliados por vasculite.',
    'Masi et al., Arthritis Rheum 1990 (PMID 2202307)',[
      'Asma','Eosinófilos >10%','Mono ou polineuropatia','Infiltrados pulmonares não fixos','Anormalidade de seios paranasais','Eosinófilos extravasculares em biópsia com vaso',
    ].map(binario),p=>p>=4?'Atinge 4 de 6 critérios de classificação.':'Abaixo de 4 de 6 critérios de classificação.'),
  soma('Síndrome metabólica · ATP III revisado','Use o ponto de corte de cintura aplicável à população avaliada.',
    'AHA/NHLBI 2005. doi:10.1161/CIRCULATIONAHA.105.169405',[
      'Circunferência abdominal elevada (referência original: ≥102 cm em homens ou ≥88 cm em mulheres)',
      'Triglicerídeos ≥150 mg/dL ou tratamento específico','HDL <40 mg/dL em homens ou <50 mg/dL em mulheres, ou tratamento específico',
      'PAS ≥130 ou PAD ≥85 mmHg, ou tratamento para hipertensão','Glicemia em jejum ≥100 mg/dL ou tratamento para hiperglicemia',
    ].map(binario),p=>p>=3?'Atinge três ou mais dos cinco critérios.':'Abaixo de três dos cinco critérios.'),
]
type Regra = Omit<ScoreDef,'meaning'> & { interpretar:(pontos:number[])=>string }
const regras:Regra[] = [
  {
    name:'SDRA · definição de Berlim 2012',
    description:'A relação PaO₂/FiO₂ usa PaO₂ em mmHg e FiO₂ como fração (por exemplo, 0,50 para 50%).',
    source:'ARDS Definition Task Force, JAMA 2012. doi:10.1001/jama.2012.5669',
    items:[
      binario('Início em até uma semana de agressão conhecida ou sintomas respiratórios novos ou agravados',0),
      binario('Opacidades bilaterais não totalmente explicadas por derrame, colapso pulmonar/lobar ou nódulos',1),
      binario('Insuficiência respiratória não totalmente explicada por insuficiência cardíaca ou sobrecarga hídrica',2),
      opcoes('suporte','Pressão positiva',['Abaixo de 5 cmH₂O ou ausente','CPAP não invasivo ≥5 cmH₂O','PEEP ≥5 cmH₂O em ventilação invasiva']),
      opcoes('pafi','PaO₂/FiO₂ (mmHg)',['>300','>200 a 300','>100 a 200','≤100']),
    ],
    interpretar:([inicio,imagem,origem,suporte,oxigenacao])=>{
      const suporteAdequado=suporte===2 || (suporte===1 && oxigenacao===1)
      const atende=Boolean(inicio&&imagem&&origem&&suporteAdequado&&oxigenacao)
      return atende
        ? 'Tempo, imagem, origem do edema e suporte atendem à definição. Faixa de oxigenação: '+['','SDRA leve','SDRA moderada','SDRA grave'][oxigenacao]+'.'
        : 'A combinação informada não atende à definição de Berlim. Revise tempo, imagem, origem do edema, suporte e oxigenação.'
    },
  },
  {
    name:'Doença de Behçet · ISG 1990',
    description:'Considere os achados na ausência de outra explicação clínica.',
    source:'International Study Group, Lancet 1990',
    items:[
      'Úlceras orais recorrentes ≥3 vezes em 12 meses','Úlceras genitais recorrentes',
      'Lesões oculares compatíveis','Lesões cutâneas compatíveis','Teste de patergia positivo em 24–48 h',
    ].map(binario),
    interpretar:([oral,...outros])=>{
      const n=outros.reduce((a,b)=>a+b,0)
      return `Critério oral ${oral?'presente':'ausente'} e ${n} de 4 critérios associados. ${oral&&n>=2?'Atende':'Não atende'} à regra de classificação ISG.`
    },
  },
  {
    name:'Síndrome do intestino irritável · Roma IV',
    description:'Critérios de sintomas para adultos.',
    source:'Rome Foundation, Roma IV',
    items:[
      'Dor abdominal recorrente em média ≥1 dia/semana nos últimos 3 meses',
      'Sintomas começaram ≥6 meses atrás','Dor relacionada à defecação',
      'Dor associada a mudança na frequência das fezes','Dor associada a mudança na forma das fezes',
    ].map(binario),
    interpretar:([dor,inicio,...associados])=>{
      const n=associados.reduce((a,b)=>a+b,0)
      return `Dor na frequência exigida: ${dor?'sim':'não'}. Início há ≥6 meses: ${inicio?'sim':'não'}. ${n} de 3 associações. ${dor&&inicio&&n>=2?'Atende':'Não atende'} aos critérios de sintomas Roma IV.`
    },
  },
  {
    name:'Lúpus eritematoso sistêmico · EULAR/ACR 2019',
    description:'Selecione o achado de maior peso por domínio. Conte somente achados sem explicação alternativa mais provável.',
    source:'Aringer et al., Ann Rheum Dis 2019. doi:10.1136/annrheumdis-2018-214819',
    items:[
      binario('FAN ≥1:80 em HEp-2 ou teste equivalente positivo em alguma ocasião',0),
      fator('febre','Febre >38,3°C',2),
      pesos('hemato','Hematológico',[['Nenhum',0],['Leucopenia',3],['Trombocitopenia ou hemólise autoimune',4]]),
      pesos('neuro','Neuropsiquiátrico',[['Nenhum',0],['Delirium',2],['Psicose',3],['Convulsão',5]]),
      pesos('pele','Mucocutâneo',[['Nenhum',0],['Alopecia não cicatricial ou úlceras orais',2],['Lúpus cutâneo subagudo ou discoide',4],['Lúpus cutâneo agudo',6]]),
      pesos('serosa','Serosas',[['Nenhum',0],['Derrame pleural ou pericárdico',5],['Pericardite aguda',6]]),
      fator('articular','Envolvimento articular conforme definição EULAR/ACR',6),
      pesos('renal','Renal',[['Nenhum',0],['Proteinúria >0,5 g/24 h',4],['Nefrite lúpica classe II ou V',8],['Nefrite lúpica classe III ou IV',10]]),
      fator('apl','Anticorpos antifosfolipídeos conforme definição EULAR/ACR',2),
      pesos('complemento','Complemento',[['Normal',0],['C3 ou C4 baixo',3],['C3 e C4 baixos',4]]),
      fator('anticorpo','Anti-Sm ou anti-dsDNA em ensaio que atende à especificidade do critério',6),
    ],
    interpretar:([fan,...dominios])=>{
      const pontos=dominios.reduce((a,b)=>a+b,0)
      const clinico=dominios.slice(0,7).some(Boolean)
      return `Domínios: ${dominios.join(' + ')} = ${pontos}. FAN de entrada: ${fan?'sim':'não'}. Pelo menos um critério clínico: ${clinico?'sim':'não'}. ${fan&&clinico&&pontos>=10?'Atende':'Não atende'} à classificação EULAR/ACR 2019.`
    },
  },
]
const news2:Regra = {
  name:'NEWS2', description:'Use as observações da mesma avaliação. Escala 2 de SpO₂ somente quando indicada pelo clínico responsável.',
  source:'Royal College of Physicians, NEWS2, quadros de pontuação e resposta',
  items:[
    pesos('fr','FR (irpm)',[['≤8',3],['9–11',1],['12–20',0],['21–24',2],['≥25',3]]),
    pesos('spo','SpO₂ (%): escolha a escala e a faixa',[
      ['Escala 1 · ≤91',3],['Escala 1 · 92–93',2],['Escala 1 · 94–95',1],['Escala 1 · ≥96',0],
      ['Escala 2 · ≤83',3],['Escala 2 · 84–85',2],['Escala 2 · 86–87',1],['Escala 2 · 88–92',0],['Escala 2 · ≥93 em ar ambiente',0],
      ['Escala 2 · 93–94 em O₂',1],['Escala 2 · 95–96 em O₂',2],['Escala 2 · ≥97 em O₂',3],
    ]),
    fator('oxigenio','O₂ suplementar',2),
    pesos('pas','PAS (mmHg)',[['≤90',3],['91–100',2],['101–110',1],['111–219',0],['≥220',3]]),
    pesos('pulso','Pulso (bpm)',[['≤40',3],['41–50',1],['51–90',0],['91–110',1],['111–130',2],['≥131',3]]),
    fator('consciencia','Confusão nova ou resposta apenas à voz/dor ou sem resposta (CVPU)',3),
    pesos('temp','Temperatura (°C)',[['≤35,0',3],['35,1–36,0',1],['36,1–38,0',0],['38,1–39,0',1],['≥39,1',2]]),
  ],
  interpretar:pontos=>{
    const total=pontos.reduce((a,b)=>a+b,0)
    const faixa=total>=7?'alto':total>=5?'médio':pontos.includes(3)?'baixo, com alerta de 3 em um parâmetro':total===0?'zero':'baixo'
    return `${pontos.join(' + ')} = ${total}. NEWS2: ${faixa}.`
  },
}
const abcd2: ScoreDef = {
  name:'ABCD²', description:'Estratificação após suspeita de AIT. Não usar para definir urgência de encaminhamento.',
  source:'Johnston et al., Lancet 2007',
  items:[
    binario('Idade ≥60 anos',0),binario('PAS ≥140 ou PAD ≥90 mmHg na avaliação inicial',1),
    opcoes('clinica','Quadro clínico',['Outro','Alteração da fala sem fraqueza','Fraqueza unilateral']),
    opcoes('duracao','Duração dos sintomas',['<10 min','10–59 min','≥60 min']),
    binario('Diabetes',2),
  ],
  meaning:pontos=>pontos<4?'Faixa 0–3 na coorte original.':pontos<6?'Faixa 4–5 na coorte original.':'Faixa 6–7 na coorte original.',
}
const hepatiteAutoimune: ScoreDef = {
  name:'Hepatite autoimune · critérios simplificados',
  description:'Use a maior pontuação aplicável para autoanticorpos. O cálculo pressupõe evidência histológica de hepatite.',
  source:'Hennes et al., Hepatology 2008',
  items:[
    opcoes('anticorpos','Autoanticorpos',['Sem critério','ANA ou SMA ≥1:40','ANA ou SMA ≥1:80, LKM ≥1:40 ou SLA positivo']),
    opcoes('igg','IgG em relação ao limite superior',['Até o limite superior','Acima do limite até 1,10×','Acima de 1,10×']),
    opcoes('histologia','Histologia',['Hepatite com padrão não sugestivo','Compatível','Típica']),
    {...binario('Hepatite viral excluída',0),choices:[{label:'Não',points:0},{label:'Sim',points:2}]},
  ],
  meaning:pontos=>pontos>=7?'Atinge a faixa “definida” do instrumento.':pontos===6?'Atinge a faixa “provável” do instrumento.':'Abaixo do limiar dos critérios simplificados.',
}

const qsofa: ScoreDef = {
  name:'qSOFA', description:'Em adultos com suspeita de infecção. Não confirma nem exclui sepse.',
  source:'Sepsis-3, JAMA 2016',
  items:['FR ≥22 irpm','PAS ≤100 mmHg','Alteração do estado mental'].map(binario),
  meaning: pontos => pontos>=2 ? 'Pelo menos dois critérios. Maior risco de desfecho desfavorável na população estudada.' : 'Abaixo de dois critérios. Sepse continua possível.',
}
const bisap: ScoreDef = {
  name:'BISAP', description:'Prognóstico na pancreatite aguda, com dados das primeiras 24 horas.',
  source:'Wu et al., Gut 2008',
  items:['BUN >25 mg/dL (nitrogênio ureico)','Alteração do estado mental','SIRS presente','Idade >60 anos','Derrame pleural'].map(binario),
  meaning: pontos => pontos===0 ? 'Nenhum dos cinco fatores de risco do BISAP.' : 'Maior pontuação está associada a maior mortalidade hospitalar na população estudada.',
}
const nihss: ScoreDef = {
  name:'NIHSS', description:'Gravidade do déficit neurológico. Use as instruções oficiais de aplicação; deixe sem resposta um item não testável.',
  source:'National Institute of Neurological Disorders and Stroke (NINDS)',
  items:NIHSS_ITEMS.map(item=>({key:item.id,label:item.label,choices:[...item.options]})),
  meaning:pontos=>pontos===0?'Nenhum déficit pontuado pela escala.':'Pontuação maior indica maior déficit medido pela escala.',
}
function escoreFa(variante:'CHA₂DS₂-VA'|'CHA₂DS₂-VASc'|'CHADS₂'):ScoreDef {
  const chads=variante==='CHADS₂'
  const fator=(key:string,label:string,pontos=1)=>({key,label,choices:[{label:'Não',points:0},{label:'Sim',points:pontos}]})
  return {
    name:variante,
    description:'Estratificação de risco tromboembólico na fibrilação atrial.',
    source:'ESC, diretriz de fibrilação atrial 2024, tabela 10 e material suplementar',
    items:[
      fator('ic','Insuficiência cardíaca'),fator('has','Hipertensão'),
      chads ? fator('idade','Idade ≥75 anos') : opcoes('idade','Idade',['<65 anos','65–74 anos','≥75 anos']),
      fator('dm','Diabetes'),
      fator('avc',chads?'AVC ou AIT prévio':'AVC, AIT ou tromboembolismo arterial prévio',2),
      ...(!chads?[fator('vascular','Doença vascular')]:[]),
      ...(variante==='CHA₂DS₂-VASc'?[fator('sexo','Sexo feminino')]:[]),
    ],
    meaning:pontos=>variante==='CHA₂DS₂-VA'
      ? (pontos===0?'Nenhum fator pontuado.':pontos===1?'Um ponto no CHA₂DS₂-VA.':'Dois ou mais pontos no CHA₂DS₂-VA.')
      : 'Pontuação mais alta indica maior risco tromboembólico na população do modelo.',
  }
}
const escores = [
  qsofa, bisap, abcd2, nihss, news2, ...escalasAdicionais,
  escoreFa('CHA₂DS₂-VA'), escoreFa('CHA₂DS₂-VASc'), escoreFa('CHADS₂'),
  {
    name:'CURB-65', description:'Estratificação na avaliação inicial de pneumonia adquirida na comunidade em adultos.',
    source:'Lim et al., Thorax 2003 (PMID 12728155)',
    items:['Confusão','Ureia >7 mmol/L (ureia total, não BUN)','FR ≥30 irpm','PAS <90 ou PAD ≤60 mmHg','Idade ≥65 anos'].map(binario),
    meaning:(pontos:number)=>pontos<=1?'Faixa 0–1: menor risco no instrumento.':pontos===2?'Faixa 2: risco intermediário no instrumento.':'Faixa 3–5: maior risco no instrumento.',
  },
  {
    name:'AIMS65', description:'Estratificação prognóstica na avaliação inicial da hemorragia digestiva alta.',
    source:'Saltzman et al., Gastrointest Endosc 2011 (PMID 21907980)',
    items:['Albumina <3 g/dL','INR >1,5','Alteração do estado mental','PAS ≤90 mmHg','Idade >65 anos'].map(binario),
    meaning:(pontos:number)=>pontos===0?'Nenhum fator do AIMS65 presente.':'Pontuações mais altas se associam a maior mortalidade hospitalar na população estudada.',
  },
  ...['sca','tep','avc','paliativos'].flatMap(grupo=>SCORE_DEFS[grupo]).filter(score=>
    ['HEART','TIMI UA/NSTEMI','Wells TEP','PESI completo','sPESI','PERC','Hunt-Hess','PPS — faixa funcional'].includes(score.name)),
]
const normalizar = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const contextos = [
  { termo:/\bfibrilacao atrial\b/, nomes:['CHA₂DS₂-VA'], motivo:'Menção a fibrilação atrial' },
  { termo:/\b(?:avc isquemico|acidente vascular cerebral isquemico)\b/, nomes:['NIHSS'], motivo:'Menção a AVC isquêmico' },
  { termo:/\b(?:hda|hemorragia digestiva alta|hematemese|melena)\b/, nomes:['Glasgow-Blatchford','AIMS65','Rockall · pré-endoscopia'], motivo:'Menção a hemorragia digestiva alta ou manifestação compatível' },
  { termo:/\bpneumonia adquirida na comunidade\b/, nomes:['CURB-65'], motivo:'Menção a pneumonia adquirida na comunidade' },
  { termo:/\b(?:sepse|choque septico)\b/, nomes:['qSOFA'], motivo:'Menção a sepse ou choque séptico' },
  { termo:/\bpancreatite aguda\b/, nomes:['BISAP'], motivo:'Menção a pancreatite aguda' },
  { termo:/\b(?:hsa|hemorragia subaracnoidea)\b/, nomes:['Hunt-Hess'], motivo:'Menção a hemorragia subaracnoidea' },
]

function Calculadora({score}:{score:ScoreDef|Regra}) {
  const [respostas,setRespostas]=useState<Record<string,string>>({})
  const itens = score.items.map(item=>({
    ...item, escolha: respostas[item.key] ? item.choices[Number(respostas[item.key])-1] : undefined,
  }))
  const faltam=itens.filter(item=>!item.escolha)
  const saturacao=itens.find(item=>item.key==='spo')?.escolha?.label??''
  const oxigenio=itens.find(item=>item.key==='oxigenio')?.escolha?.points
  const newsInconsistente=score.name==='NEWS2'&&(
    (saturacao.endsWith('em O₂')&&oxigenio===0)||
    (saturacao.endsWith('em ar ambiente')&&oxigenio===2)
  )
  const total=itens.reduce((soma,item)=>soma+(item.escolha?.points??0),0)
  return <div className="space-y-2 px-3 pb-3">
    <p>{score.description}</p>
    <div className="grid gap-2 sm:grid-cols-2">{itens.map(item=><label key={item.key}>
      {item.label}
      <select className="block w-full rounded border bg-background p-2" value={respostas[item.key]??''}
        onChange={e=>setRespostas({...respostas,[item.key]:e.target.value})}>
        <option value="">Não avaliado</option>
        {item.choices.map((opcao,i)=><option key={i} value={i+1}>{opcao.label} ({opcao.points})</option>)}
      </select>
    </label>)}</div>
    <div aria-live="polite">{faltam.length ? <p>Falta avaliar {faltam.map(item=>item.label).join(', ')}.</p> : newsInconsistente ? <p>Confira se a faixa de SpO₂ corresponde ao uso de oxigênio informado.</p> : <>
      {'interpretar' in score ? <p>{score.interpretar(itens.map(item=>item.escolha?.points??0))}</p> : <>
        <p>{itens.map(item=>item.escolha?.points).join(' + ')} = {total}</p>
        <p>{score.meaning(total)}</p>
      </>}
    </>}</div>
    <p className="text-muted-foreground">{score.source}</p>
  </div>
}

function CriteriosDeLight() {
  const [valores,setValores]=useState<string[]>(['','','','',''])
  const medidas=valores.map(valor=>Number(valor.trim().replace(',','.')))
  const valido=valores.every((valor,i)=>valor.trim()&&Number.isFinite(medidas[i])&&medidas[i]>=0)
    && medidas[1]>0 && medidas[3]>0 && medidas[4]>0
  const [prot,protS,ldh,ldhS,limite]=medidas
  const exsudato=prot/protS>0.5 || ldh/ldhS>0.6 || ldh>limite*2/3
  return <details className="rounded border p-2">
    <summary className="cursor-pointer p-2 font-semibold">Derrame pleural · critérios de Light</summary>
    <div className="grid gap-2 sm:grid-cols-2">
      {['Proteína pleural (g/dL)','Proteína sérica (g/dL)','LDH pleural (U/L)','LDH sérica (U/L)','Limite superior de LDH sérica do laboratório (U/L)'].map((label,i)=>
        <label key={label}>{label}<input inputMode="decimal" className="block w-full rounded border bg-background p-2"
          value={valores[i]} onChange={e=>setValores(atuais=>atuais.map((valor,j)=>i===j?e.target.value:valor))}/></label>)}
    </div>
    <div aria-live="polite">{valido?<ul className="space-y-1 p-2">
      <li>Proteína pleural ÷ sérica = {(prot/protS).toFixed(3)} (critério: &gt;0,5)</li>
      <li>LDH pleural ÷ sérica = {(ldh/ldhS).toFixed(3)} (critério: &gt;0,6)</li>
      <li>LDH pleural = {ldh} U/L (critério: &gt;{(limite*2/3).toFixed(2)} U/L)</li>
      <li>{exsudato?'Pelo menos um critério presente: exsudato pelos critérios de Light.':'Nenhum critério presente: transudato pelos critérios de Light.'}</li>
    </ul>:<p>Preencha os cinco valores, com denominadores maiores que zero.</p>}</div>
    <a className="underline" href="https://thorax.bmj.com/content/78/Suppl_3/s1" target="_blank" rel="noreferrer">British Thoracic Society, 2023</a>
  </details>
}

export function EscoresDoLeito({contexto}:{contexto:string}) {
  const [aberto,setAberto]=useState(false)
  const [selecionado,setSelecionado]=useState('')
  const [busca,setBusca]=useState('')
  return <div className="min-w-0 space-y-2">
    {contextos.filter(item=>item.termo.test(normalizar(contexto))).map(item=><div key={item.motivo} className="rounded border p-2">
      <p>{item.motivo}. Confirme se o instrumento se aplica.</p>
      {item.nomes.map(nome=><button key={nome} type="button" className="rounded border px-2 py-1" onClick={()=>{
        setBusca('');setAberto(true);setSelecionado(nome)
      }}>Avaliar {nome}</button>)}
    </div>)}
    <details open={aberto} onToggle={e=>setAberto(e.currentTarget.open)} className="rounded-lg border p-2">
      <summary className="cursor-pointer p-2 font-semibold">Escores clínicos</summary>
      <label className="block p-2">Buscar escore
        <input className="block w-full rounded border bg-background p-2" value={busca} onChange={e=>setBusca(e.target.value)}/>
      </label>
      {escores.filter(score=>normalizar(score.name).includes(normalizar(busca))).map(score=><details key={score.name}
        open={selecionado===score.name} className="my-1 rounded border">
        <summary className="cursor-pointer p-2 font-semibold" onClick={e=>{
          e.preventDefault();setSelecionado(anterior=>anterior===score.name?'':score.name)
        }}>{score.name}</summary>
        {selecionado===score.name&&<Calculadora score={score}/>}
      </details>)}
    </details>
    <details className="rounded-lg border p-2">
      <summary className="cursor-pointer p-2 font-semibold">Critérios diagnósticos</summary>
      <CriteriosDeLight/>
      {criteriosAdicionais.map(criterio=><details key={criterio.name} className="mt-2 rounded border p-2">
        <summary className="cursor-pointer p-2 font-semibold">{criterio.name}</summary>
        <Calculadora score={criterio}/>
      </details>)}
      {regras.map(criterio=><details key={criterio.name} className="mt-2 rounded border p-2">
        <summary className="cursor-pointer p-2 font-semibold">{criterio.name}</summary>
        <Calculadora score={criterio}/>
      </details>)}
      <details className="mt-2 rounded border p-2">
        <summary className="cursor-pointer p-2 font-semibold">{hepatiteAutoimune.name}</summary>
        <Calculadora score={hepatiteAutoimune}/>
      </details>
    </details>
  </div>
}
