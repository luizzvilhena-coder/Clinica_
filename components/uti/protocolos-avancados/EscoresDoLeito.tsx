'use client'
import type { LeitoState } from '@/lib/uti'
import { HistoricoInstrumentosProvider, useRegistroInstrumento, SalvarInstrumento, ResumoInstrumentosSalvos } from './historico-instrumentos'
import type { ReactNode } from 'react'

import { useState } from 'react'
import {ppsSalvoCompleto} from '@/lib/pps'
import type {AvaliacaoSalva} from './historico-instrumentos'
import {CalculadoraPps} from './calculadora-pps'
import { NIHSS_ITEMS, SCORE_DEFS, type ScoreDef } from './escores-referencia'

import { ChartNoAxesColumn, Check, ChevronRight, ChevronDown } from 'lucide-react'
import { binario, opcoes, pesos, fator, soma, type Regra } from './itens-escala'
import { criteriosPlantao, triagemSono } from './criterios-plantao'
import { escoresPlantao, regrasPlantao, pram } from './escores-plantao'
import { escoresAvaliacao, pass } from './escores-avaliacao'
import { apache2, saps2, crusade } from './escores-uti'
import { escoresNumericos, type EscoreNumerico } from './escores-numericos'

import { escoresComplementares, framingham } from './escores-complementares'
import { criteriosComplementares, pan } from './criterios-complementares'
import { criteriosUti } from './criterios-uti'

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
const escores: Instrumento[] = [
  ...escoresComplementares, framingham,
  qsofa, bisap, abcd2, nihss, news2, ...escalasAdicionais,
  ...escoresPlantao, ...regrasPlantao, ...escoresNumericos, ...escoresAvaliacao, apache2, saps2, crusade,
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
type Instrumento = ScoreDef | Regra | EscoreNumerico
const criterios = [...criteriosAdicionais, ...regras, hepatiteAutoimune, triagemSono, ...criteriosPlantao, ...criteriosComplementares, pan, ...criteriosUti]
const nomeLight = 'Derrame pleural · critérios de Light'
const normalizar = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const termos = (texto: string) => normalizar(texto).replace(/\bii\b/g, '2').match(/[a-z0-9]+/g) ?? []
const corresponde = (nome: string, busca: string) => {
  const palavras = termos(nome)
  const completo = palavras.join('')
  return termos(busca).every(parte => palavras.some(palavra => palavra.startsWith(parte)) ||
    (/\d/.test(parte) && completo.includes(parte)))
}
const contextos = [
  { termo:/\bfibrilacao atrial\b/, nomes:['CHA₂DS₂-VA'], motivo:'Menção a fibrilação atrial' },
  { termo:/\b(?:avc isquemico|acidente vascular cerebral isquemico)\b/, nomes:['NIHSS'], motivo:'Menção a AVC isquêmico' },
  { termo:/\b(?:hda|hemorragia digestiva alta|hematemese|melena)\b/, nomes:['Glasgow-Blatchford','AIMS65','Rockall · pré-endoscopia'], motivo:'Menção a hemorragia digestiva alta ou manifestação compatível' },
  { termo:/\bpneumonia adquirida na comunidade\b/, nomes:['CURB-65'], motivo:'Menção a pneumonia adquirida na comunidade' },
  { termo:/\b(?:sepse|choque septico)\b/, nomes:['qSOFA'], motivo:'Menção a sepse ou choque séptico' },
  { termo:/\bpancreatite aguda\b/, nomes:['BISAP'], motivo:'Menção a pancreatite aguda' },
  { termo:/\b(?:hsa|hemorragia subaracnoidea)\b/, nomes:['Hunt-Hess'], motivo:'Menção a hemorragia subaracnoidea' },
]

function FonteInstrumento({ fonte }: { fonte: string }) {
  const doi = fonte.match(/\bdoi:\s*(10\.[0-9]+\/[^\s]+)$/i)?.[1]
  const id = fonte.match(/\bPMID\s+(\d+)/i)?.[1]
  const url = doi ? 'https://doi.org/' + doi : id ? 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/' : fonte.match(/https:\/\/[^\s]+/)?.[0] || ''
  return <p className="text-muted-foreground">{url
    ? <a className="underline" href={url} target="_blank" rel="noreferrer">{fonte}</a>
    : fonte}</p>
}

function Calculadora({score}:{score:ScoreDef|Regra}) {
 return score.name==='PPS — faixa funcional'?<CalculadoraPps/>:<CalculadoraPadrao score={score}/>
}

function CalculadoraPadrao({score}:{score:ScoreDef|Regra}) {
  const registro=useRegistroInstrumento(score.name)
  const [respostas,setRespostas]=useState<Record<string,string>>((registro.ultimo?.entradas as Record<string,string>)||{})
  const itens = score.items.map(item=>({
    ...item, escolha: respostas[item.key] ? item.choices[Number(respostas[item.key])-1] : undefined,
  }))
  const selecionados = itens.map(item => item.escolha?.points)
  const parcial = 'parcial' in score ? score.parcial?.(selecionados) : undefined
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
      <select className="block w-full min-w-0 rounded border bg-background p-2" value={respostas[item.key]??''}
        onChange={e=>setRespostas(atuais=>({...atuais,[item.key]:e.target.value}))}>
        <option value="">Não avaliado</option>
        {item.choices.map((opcao,i)=><option key={i} value={i+1}>{opcao.label}{'interpretar' in score ? '' : ' ('+opcao.points+')'}</option>)}
      </select>
    </label>)}</div>
    <div aria-live="polite">{parcial ? <p>{parcial}</p> : faltam.length ? <p>Falta avaliar {faltam.map(item=>item.label).join(', ')}.</p> : newsInconsistente ? <p>Confira se a faixa de SpO₂ corresponde ao uso de oxigênio informado.</p> : <>
      {'interpretar' in score ? <p>{score.interpretar(selecionados.map(pontos => pontos ?? 0))}</p> : <>
        <p>{itens.map(item=>item.escolha?.points).join(' + ')} = {total}</p>
        <p>{score.meaning(total)}</p>
      </>}
    </>}</div>
    <SalvarInstrumento registro={registro} entradas={respostas} valido={!faltam.length&&!newsInconsistente} resultado={parcial||('interpretar' in score?score.interpretar(selecionados.map(p=>p??0)):String(total)+' pontos — '+score.meaning(total))}/>
    <FonteInstrumento fonte={score.source} />
  </div>
}

function CriteriosDeLight() {
  const registro=useRegistroInstrumento(nomeLight)
  const [valores,setValores]=useState<string[]>((registro.ultimo?.entradas as string[])||['','','','',''])
  const medidas=valores.map(valor=>{
    const texto=valor.trim().replace(',','.')
    return /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(texto) ? Number(texto) : NaN
  })
  const valido=valores.every((valor,i)=>valor.trim()&&Number.isFinite(medidas[i])&&medidas[i]>=0)
    && medidas[1]>0 && medidas[3]>0 && medidas[4]>0
  const [prot,protS,ldh,ldhS,limite]=medidas
  const exsudato=prot/protS>0.5 || ldh/ldhS>0.6 || ldh>limite*2/3
  return <div className="space-y-2 px-3 pb-3">
    <div className="grid gap-2 sm:grid-cols-2">
      {['Proteína pleural (g/dL)','Proteína sérica (g/dL)','LDH pleural (U/L)','LDH sérica (U/L)','Limite superior de LDH sérica do laboratório (U/L)'].map((label,i)=>
        <label key={label}>{label}<input inputMode="decimal" className="block w-full min-w-0 rounded border bg-background p-2"
          value={valores[i]} onChange={e=>setValores(atuais=>atuais.map((valor,j)=>i===j?e.target.value:valor))}/></label>)}
    </div>
    <div aria-live="polite">{valido?<ul className="space-y-1 p-2">
      <li>Proteína pleural ÷ sérica = {(prot/protS).toFixed(3)} (critério: &gt;0,5)</li>
      <li>LDH pleural ÷ sérica = {(ldh/ldhS).toFixed(3)} (critério: &gt;0,6)</li>
      <li>LDH pleural = {ldh} U/L (critério: &gt;{(limite*2/3).toFixed(2)} U/L)</li>
      <li>{exsudato?'Pelo menos um critério presente: exsudato pelos critérios de Light.':'Nenhum critério presente: transudato pelos critérios de Light.'}</li>
    </ul>:<p>Preencha os cinco valores, com denominadores maiores que zero.</p>}</div>
    <SalvarInstrumento registro={registro} entradas={valores} valido={valido} resultado={valido?`Proteína pleural/sérica ${(prot/protS).toFixed(3)}; LDH pleural/sérica ${(ldh/ldhS).toFixed(3)}; LDH pleural ${ldh} U/L. ${exsudato?'Exsudato':'Transudato'} pelos critérios de Light.`:''}/>
    <a className="underline" href="https://thorax.bmj.com/content/78/Suppl_3/s1" target="_blank" rel="noreferrer">British Thoracic Society, 2023</a>
  </div>
}

function CalculadoraNumerica({ score }: { score: EscoreNumerico }) {
  const registro=useRegistroInstrumento(score.name)
  const [respostas, setRespostas] = useState<Record<number, string>>((registro.ultimo?.entradas as Record<number,string>)||{})
  const valores = score.campos.map((campo, index) => {
    const texto = (respostas[index] ?? '').trim().replace(',', '.')
    if (!/^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(texto)) return undefined
    const valor = Number(texto)
    if ('opcoes' in campo) return campo.opcoes.some(opcao => opcao.valor === valor) ? valor : undefined
    if (!Number.isFinite(valor) || valor < (campo.min ?? 0) || valor > (campo.max ?? Infinity) ||
        (campo.inteiro && !Number.isInteger(valor))) return undefined
    return valor
  })

  return <div className="space-y-2 px-3 pb-3">
    <p>{score.description}</p>
    <div className="grid gap-2 sm:grid-cols-2">{score.campos.map((campo, index) => {
      const props = {
        className: 'block w-full min-w-0 rounded border bg-background p-2',
        value: respostas[index] ?? '',
        onChange: (evento: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
          setRespostas(atuais => ({ ...atuais, [index]: evento.target.value })),
      }
      return <label key={campo.label}>{campo.label}
        {'opcoes' in campo
          ? <select {...props}><option value="">Não avaliado</option>{campo.opcoes.map(opcao =>
            <option key={opcao.valor} value={opcao.valor}>{opcao.label}</option>)}</select>
          : <input {...props} inputMode={campo.inteiro ? 'numeric' : 'decimal'} />}
      </label>
    })}</div>
    <p aria-live="polite">{valores.every(valor => valor !== undefined)
      ? score.calcular(valores)
      : 'Preencha todos os campos com valores válidos.'}</p>
    <SalvarInstrumento registro={registro} entradas={respostas} valido={valores.every(v=>v!==undefined)} resultado={valores.every(v=>v!==undefined)?score.calcular(valores):''}/>
    <FonteInstrumento fonte={score.source} />
  </div>
}

function TopicoInstrumentos({ numero, tipo, contexto, pediatria, hrefSaps, posicao, sapsPendente, ppsPendente, fichaSaps, onAbrirGrupo }: {
  numero: number
  tipo: 'escores' | 'criterios'
  contexto: string
  pediatria: boolean
  hrefSaps: boolean
  posicao: number
  onAbrirGrupo?:()=>void
  sapsPendente?: boolean
  ppsPendente?: boolean
  fichaSaps?: ReactNode
}) {
  const [aberto, setAberto] = useState(false)
  const [selecionado, setSelecionado] = useState('')
  const [busca, setBusca] = useState('')
  const [listaAberta, setListaAberta] = useState(false)
  const grupoEscores = tipo === 'escores'
  const titulo = grupoEscores ? 'Escores clínicos' : 'Critérios diagnósticos'
  const buscando = busca.trim().length > 0
  const mostrarLista = buscando || listaAberta
  const Icone = grupoEscores ? ChartNoAxesColumn : Check
  const catalogo: { nome: string; score?: Instrumento }[] = (grupoEscores
    ? (pediatria ? [pram, pass] : escores)
    : pediatria ? criterios.filter(criterio => criterio.name.startsWith('Doença de Kawasaki') || criterio.name.startsWith('Febre reumática')) : criterios)
    .map(score => ({ nome: score.name, score }))
  if (!grupoEscores && !pediatria) catalogo.push({ nome: nomeLight })
  if (grupoEscores && hrefSaps) catalogo.push({ nome: 'SAPS 3' })
  const encontrados = catalogo
    .filter(item => corresponde(item.nome, busca))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const sugeridos = grupoEscores && !pediatria ? contextos.filter(item => item.termo.test(normalizar(contexto))) : []

  return <details data-topico-leito="true" data-posicao-topico="escore" data-mobile-grupo="ferramentas" style={{order:posicao+(tipo==='escores'?0:1)}} id={`leito-${numero}-topico-${tipo}`}
    className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background"
    onToggle={evento => {
      if (evento.target !== evento.currentTarget) return
      const aberto = evento.currentTarget.open
      setAberto(aberto)
      if(aberto)onAbrirGrupo?.()
      if (!aberto) {
        setListaAberta(false)
        setBusca('')
        setSelecionado('')
      }
    }}>
    <summary className="cursor-pointer px-3 py-3 text-base font-semibold">
      <span className="p6-topic-topline">
        <span className="mr-2 inline-flex min-w-7 items-center justify-center rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary" aria-hidden="true">
          {String(numero).padStart(2, '0')}
        </span>
        <Icone aria-hidden="true" size={18} color="#0891b2" className="mr-2 inline-block shrink-0 align-text-bottom" />
        <span className="p6-topic-label">{titulo}</span>
        {grupoEscores&&hrefSaps&&sapsPendente&&<span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">Preencher o SAPS 3</span>}
        {grupoEscores&&ppsPendente&&<span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">Preencher o PPS</span>}
      </span><ChevronDown size={16} aria-hidden="true" className="p6-ferramenta-seta shrink-0"/>
    </summary>
    {grupoEscores && !pediatria && <div className={fichaSaps ? 'grid grid-cols-2 items-start gap-2 px-3 pb-2' : 'px-3 pb-2'}>
      {fichaSaps}
      <details data-topico-leito="true" id={`leito-${numero}-topico-pps`} className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-background">
        <summary className="cursor-pointer px-3 py-3 text-base font-semibold">
          <span className="p6-topic-topline">
            <ChartNoAxesColumn aria-hidden="true" size={18} className="mr-2 inline-block shrink-0 align-text-bottom text-primary" />
            <span className="p6-topic-label">PPS</span>
          </span>
        </summary>
        <div className="min-w-0 px-3 pb-3"><CalculadoraPps /></div>
      </details>
    </div>}
    {aberto && <div className="p6-lista-escores space-y-2 px-3 pb-3">

      <ResumoInstrumentosSalvos nomes={catalogo.map(item=>item.nome)} onAbrir={nome=>{setBusca(nome);setSelecionado(nome)}}/>
      <label className="block">{grupoEscores ? 'Buscar escore' : 'Buscar critério'}
        <input className="block w-full min-w-0 rounded border bg-background p-2" value={busca}
          onChange={evento => {
            setBusca(evento.target.value)
            setListaAberta(false)
            setSelecionado('')
          }} />
      </label>
      <button type="button" aria-expanded={listaAberta}
        className="p6-catalogo-todos w-full rounded border bg-background px-2 py-2 text-left font-semibold"
        onClick={evento => {
          const botao=evento.currentTarget
          if(!listaAberta)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(botao.isConnected)botao.scrollIntoView({block:'start',behavior:'smooth'})}))
          setBusca('')
          setListaAberta(atual => !atual)
          setSelecionado('')
        }}>
        <ChevronRight aria-hidden="true" className={listaAberta ? 'p6-catalogo-seta rotate-90' : 'p6-catalogo-seta'} />
        {grupoEscores ? 'Todos os escores' : 'Todos os critérios'}
      </button>
      {mostrarLista && <div className="p6-instrumentos-catalogo space-y-2">
        {!buscando && sugeridos.map(item => <div key={item.motivo} className="rounded border p-2">
          <p>{item.motivo}. Confirme se o instrumento se aplica.</p>
          {item.nomes.map(nome => <button key={nome} type="button" className="mr-1 rounded border px-2 py-1"
            onClick={() => { setBusca(''); setSelecionado(nome) }}>Avaliar {nome}</button>)}
        </div>)}
        {buscando && encontrados.length === 0 && <p role="status">Nenhum resultado para a busca.</p>}
        {encontrados.map(({ nome, score }) => {
          const selecionada = selecionado === nome
          return <details key={nome} open={selecionada} className="p6-instrumento-item rounded border">
            <summary className="p6-item-escore cursor-pointer p-2" onClick={evento => {
              evento.preventDefault()
              setSelecionado(atual => atual === nome ? '' : nome)
            }}><Icone aria-hidden="true" className="p6-subtopico-icone"/>{nome}</summary>
            {selecionada && (score
              ? 'campos' in score ? <CalculadoraNumerica score={score} /> : <Calculadora score={score} />
              : nome === nomeLight ? <CriteriosDeLight /> : <button type="button" className="m-2 rounded border p-2"
                onClick={() => { const ficha=document.getElementById(`leito-${numero}-topico-saps3`) as HTMLDetailsElement|null; if(ficha){ficha.open=true;ficha.scrollIntoView({block:'nearest'})} }}>
                Abrir calculadora SAPS 3 do leito
              </button>)}
          </details>
        })}
      </div>}
    </div>}
    {aberto && <button type="button" className="p6-card-retrair mt-2 rounded border px-3 py-2 text-xs" onClick={evento => { const card = evento.currentTarget.closest<HTMLDetailsElement>("details"); if(card) card.open=false }}>↑ Retrair tópico</button>}
  </details>
}

export function EscoresDoLeito({ contexto, numero, setor, posicao=900, sapsPendente, fichaSaps, dados, update, confirmarSalvamento, somenteLeitura, onAbrirGrupo }: { onAbrirGrupo?:()=>void;dados:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;confirmarSalvamento?:(confere:(s:LeitoState)=>boolean)=>Promise<boolean>;somenteLeitura?:boolean;contexto: string; numero: number; setor: string; posicao?: number; sapsPendente?: boolean; fichaSaps?: ReactNode }) {
  const pediatria = setor === 'Pediatria'
  const ocupado=Boolean(dados.nomeCompleto?.trim()||dados.iniciais?.trim()||dados.prontuario?.trim()||dados.diag?.trim()||dados.admissaoHospital?.trim())
  const registros=(dados as LeitoState&{avaliacoesInstrumentosP6?:AvaliacaoSalva[]}).avaliacoesInstrumentosP6||[]
  const ppsPendente=!pediatria&&ocupado&&!registros.some(ppsSalvoCompleto)
  const props = { contexto, numero, pediatria, posicao, onAbrirGrupo, hrefSaps: !pediatria && setor !== 'Enfermaria' }
  return <HistoricoInstrumentosProvider dados={dados} numero={numero} setor={setor} update={update} confirmarSalvamento={confirmarSalvamento} somenteLeitura={somenteLeitura}>
    <TopicoInstrumentos {...props} tipo="escores" ppsPendente={ppsPendente} sapsPendente={sapsPendente} fichaSaps={fichaSaps} />
    <TopicoInstrumentos {...props} tipo="criterios" />
  </HistoricoInstrumentosProvider>
}


