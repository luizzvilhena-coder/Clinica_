import {ALIASES_ANTIBIOTICOS_P6} from './antibioticos-alias-p6'
import type {ANTIBIOTICOS} from './uti'
import {catalogoAntiP6,type NomeAntiP6} from './catalogo-antimicrobianos-p6'
import {esquemasAntiP6} from './doses-antimicrobianos-p6'

export const modalidades = {
  sem: 'Sem diálise',
  hd: 'Hemodiálise intermitente',
  cvvh: 'CVVH · Hemofiltração contínua',
  cvvhd: 'CVVHD · Hemodiálise contínua',
  cvvhdf: 'CVVHDF · Hemodiafiltração contínua',
  dpac: 'DPAC · Peritoneal ambulatorial contínua',
  pirrt: 'PIRRT · Terapia intermitente prolongada',
  sled: 'SLED · Hemodiálise prolongada',
} as const

export type Modalidade = keyof typeof modalidades
export type MedicamentoRenal = typeof ANTIBIOTICOS[number]|NomeAntiP6
type Fonte = { nome: string; url: string }
type Faixa = [limites: string, conduta: string]
export type Orientacao = {
  porPeso?:{mgKg:number;periodo:string;ataque?:number;periodoInicial?:string;faixa?:string;porFaixa?:Record<string,number>}
  complemento?:Fonte
  titulo: string
  inicio?: string
  manutencao?: string
  horario?: string
  suplemento?: string
  infusao?: string
  nota?: string
  faixas?: Faixa[]
  indice?: string
}
type Modos = Partial<Record<Modalidade, Orientacao | Orientacao[]>>
export type Protocolo = { fonte: Fonte; modos: Modos }
type Detalhes = Omit<Orientacao,'titulo'|'faixas'|'manutencao'>

const ilas: Fonte = {nome:'ILAS · Sepse 2024',url:'https://ilas.org.br/wp-content/uploads/2022/02/Guia_ATM_2024.pdf'}
const hec: Fonte = {nome:'HEC-PE · Ajuste renal',url:'https://hecpe.org.br/index.php/portal-da-transparencia/protocolos-assistenciais?download=858%3Aajuste-de-antibioticos-para-funcao-renal&start=20'}
const bula = (nome:string, url:string):Fonte => ({nome:'Bula BR · '+nome,url})
const sirio = (url:string):Fonte => ({nome:'Hospital Sírio-Libanês',url})
const guia = (fonte:Fonte, modos:Modos):Protocolo => ({fonte,modos})
const tabela = (titulo:string,faixas:Faixa[],detalhes:Detalhes={}):Orientacao => ({titulo,faixas,...detalhes})
const dose = (manutencao:string,detalhes:Detalhes={},titulo='IV'):Orientacao => ({titulo,manutencao,...detalhes})
const pos = (manutencao:string,detalhes:Detalhes={},titulo='IV') =>
  dose(manutencao,{horario:'Nos dias de HD, administrar a dose programada após a sessão.',...detalhes},titulo)
const extra = (manutencao:string,suplemento:string,detalhes:Detalhes={}) => dose(manutencao,{suplemento,...detalhes})
function continuas(cvvh:string,cvvhd=cvvh,cvvhdf=cvvhd) {
  return {cvvh:dose(cvvh),cvvhd:dose(cvvhd),cvvhdf:dose(cvvhdf)}
}
const usual = 'Manter o esquema da indicação, sem ajuste renal.'
const indexado = 'ClCr em mL/min/1,73 m²'
const monitorar = 'Conferir peso de dosagem, função renal e níveis séricos antes de repetir.'
const intacta = (esquema=usual,inicio?:string,titulo='IV') => {
  const ref=dose(esquema===usual?usual:esquema+' Sem ajuste renal.',{},titulo)
  return guia(ilas,{sem:{...ref,inicio},hd:ref,cvvh:ref,cvvhd:ref,cvvhdf:ref})
}
function mero(infusao:string,sepse=false) {
  return ['1 g','2 g'].map((base,i)=>{
    const metade=i?'1 g':'500 mg'
    return tabela(i?'IV · Base de 2 g (ex. meningite)':'IV · Base de 1 g',[
      ['>50',base+' a cada 8 h'],['26–50',base+' a cada 12 h'],
      ['10–25',metade+' a cada 12 h'],['<10',metade+' a cada 24 h'],
    ],{inicio:sepse?base:undefined,infusao})
  })
}
const cefepimeContinuo=continuas('1–2 g a cada 12 h','1 g a cada 8 h ou 2 g a cada 12 h')
const ampiContinua=continuas('1–2 g a cada 8–12 h','1–2 g a cada 8 h','1–2 g a cada 6–8 h')
const levo750=dose('500 mg a cada 48 h.',{inicio:'750 mg.'},'IV · Base de 750 mg/dia')
const vancoAlvo='MRSA grave com CIM de 1 mg/L por microdiluição. Alvo AUC₂₄/CIM de 400–600. Individualizar por monitorização farmacocinética.'
const vancoContinua=dose('Inicialmente 7,5–10 mg/kg a cada 12 h.',{
  inicio:'20–25 mg/kg de peso real.',
  nota:'Somente com efluente de 20–25 mL/kg/h. Monitorar nas primeiras 24 h e ajustar pelos níveis. '+vancoAlvo,
},'IV · MRSA grave · Efluente 20–25 mL/kg/h')
const tb:Fonte={nome:'Ministério da Saúde · TB, anexo III',url:'https://www.saude.mg.gov.br/wp-content/uploads/2025/01/Manual-de-recomendacoes-para-o-controle-da-Tuberculose-no-Brasil.pdf'}
const rh='Manter RH diário, com número de comprimidos conforme peso.'
const rhze='Na fase intensiva do esquema básico em dose fixa combinada, RHZE nas segundas, quartas e sextas. RH nos demais dias. Conferir peso e cronograma com a equipe de TB.'
const cefepimeBula = [
  ['2 g a cada 8 h','2 g','2 g','1 g'],
  ['2 g a cada 12 h','2 g','1 g','500 mg'],
  ['1 g a cada 12 h','1 g','500 mg','250 mg'],
  ['500 mg a cada 12 h','500 mg','500 mg','250 mg'],
].map(([base,moderada,grave,terminal],i)=>tabela('IV · Base de '+base,[
  ['>50',base],['30–50',moderada+(i===0?' a cada 12 h':' a cada 24 h')],
  ['11–29',grave+' a cada 24 h'],['≤10',terminal+' a cada 24 h'],
]))
const dapto = ['Pele e partes moles complicadas','Bacteremia por S. aureus'].map((titulo,i)=>({
  titulo:'IV · '+titulo,base:i?'6 mg/kg':'4 mg/kg',
}))
const zerbaxa=[
  {titulo:'IV · ITU complicada ou intra-abdominal complicada',normal:'1,5 g',moderada:'750 mg',grave:'375 mg',ataque:'750 mg',hd:'150 mg'},
  {titulo:'IV · Pneumonia hospitalar ou associada à ventilação',normal:'3 g',moderada:'1,5 g',grave:'750 mg',ataque:'2,25 g',hd:'450 mg'},
]
const indexCipro = {indice:indexado,nota:'Os limites diários são tetos, não doses por administração.'}
const renalCipro = (vo:boolean)=>tabela(vo?'Via oral':'IV',[
  ['>50',vo?'250–750 mg a cada 12 h, conforme indicação.':'200–400 mg, 2 ou 3 vezes ao dia, conforme indicação.'],
  ['30–50',vo?'Máximo de 1.000 mg/dia.':'Máximo de 800 mg/dia.'],
  ['<30',vo?'Máximo de 500 mg/dia.':'Máximo de 400 mg/dia.'],
],indexCipro)
const intervalos = (inicio:string)=>tabela('IV · Intervalo estendido',[
  ['≥60','A cada 24 h'],['40–59','A cada 36 h'],['20–39','A cada 48 h'],['<20','Redosar conforme níveis séricos.'],
],{inicio,nota:'Reavaliar a estratégia se ClCr <40 mL/min. '+monitorar})

// Cada entrada é independente. A tabela de manutenção em diálise não herda
// ataque, intervalo ou suplementação da tabela sem diálise ou de outra fonte.
export const protocolos:Record<typeof ANTIBIOTICOS[number],Protocolo[]>&Partial<Record<NomeAntiP6,Protocolo[]>>={
  ...esquemasAntiP6,
  Meropenem:[
    guia(ilas,{
      sem:mero('Estendida em 3 h.',true),
      hd:pos('500 mg a cada 24 h.',{nota:'Esquema geral da tabela 3. Não extrapolar para meningite.'}),
      ...continuas('500 mg a cada 8 h ou 1 g a cada 8–12 h','500 mg a cada 6–8 h ou 1 g a cada 8–12 h'),
    }),
    guia(bula('Meronem · Pfizer','https://www.pfizer.com.br/files/Meronem_Profissional_de_Saude_18.pdf'),{
      sem:mero('15–30 minutos.'),
      hd:pos('Restabelecer a dose adequada ao foco e à gravidade ao fim da sessão.',{nota:'A bula não fixa um suplemento único.'}),
    }),
  ],
  'Piperacilina/Tazobactam':[
    guia(bula('Tazocin · Pfizer','https://www.pfizer.com.br/files/Tazocin_Profissional_de_Saude_TZCPOI_40.pdf'),{
      sem:tabela('IV · Dose total da associação',[
        ['>40','Sem redução. Seguir a indicação.'],['20–40','4,5 g a cada 8 h'],['<20','4,5 g a cada 12 h'],
      ]),
      hd:extra('Limite diário de manutenção de 9 g (8 g + 1 g).','2,25 g (2 g + 250 mg) após cada sessão.',{nota:'A bula informa um teto diário e uma reposição à parte. Conferir o fracionamento com a farmácia.'}),
    }),
    guia(ilas,{
      sem:tabela('IV · Dose total da associação',[
        ['>40','4,5 g a cada 6–8 h'],['>20–<40','4,5 g a cada 8 h ou 3,375 g a cada 6 h'],['<20','4,5 g a cada 12 h ou 2,25 g a cada 6 h'],
      ],{infusao:'Estendida em 4 h.',nota:'A tabela não resolve os limites exatos de 20 e 40 mL/min.'}),
      hd:{titulo:'IV',nota:'Há inconsistência na unidade da manutenção na tabela 3. Esquema e reposição retidos até conferência. Consulte a bula como protocolo separado.'},
      ...continuas('2,25–3,375 g a cada 6–8 h','2,25–3,375 g a cada 6 h','3,375 g a cada 6 h'),
    }),
    guia(hec,{hd:dose('2,25 g a cada 8 h.',{horario:'Preferir uma das doses após a HD.',infusao:'60 minutos.'})}),
  ],
  Cefepime:[
    guia(bula('Cefepima · ABL','https://www.ablbrasil.com.br/wp-content/uploads/2022/06/Cefepima_Profissional_IB170321.pdf'),{
      sem:cefepimeBula,
      hd:[
        pos('500 mg a cada 24 h a partir do segundo dia.',{inicio:'1 g no primeiro dia.'},'IV · Exceto neutropenia febril'),
        pos('1 g a cada 24 h.',{},'IV · Neutropenia febril'),
      ],
      dpac:dose('500 mg, 1 g ou 2 g conforme a indicação, com intervalo de 48 h.'),
    }),
    guia(ilas,{
      sem:tabela('IV · Base de 2 g a cada 8 h',[
        ['>60','2 g a cada 8 h'],['30–60','2 g a cada 12 h'],['11–29','1 g a cada 12 h'],['<10','1 g a cada 24 h'],
      ],{inicio:'2 g.',infusao:'Estendida em 4 h.',nota:'A tabela não classifica exatamente 10 mL/min.'}),
      hd:extra('500–1.000 mg a cada 24 h.','1 g após a HD.',{nota:'O esquema da bula ABL é diferente. Não combinar.'}),
      ...cefepimeContinuo,
    }),
  ],
  Ceftazidima:[guia(ilas,{
    sem:tabela('IV · Base de 2 g a cada 8 h',[
      ['>50','2 g a cada 8 h'],['31–50','1 g a cada 12 h'],['16–30','1 g a cada 24 h'],['6–15','500 mg a cada 24 h'],['<5','500 mg a cada 48 h'],
    ],{inicio:'2 g.',nota:'A tabela não classifica exatamente 5 mL/min.'}),
    hd:extra('2 g a cada 24 h.','1 g após a HD.'),...cefepimeContinuo,
  })],
  'Ceftazidima/Avibactam':[
    guia(bula('Torgena · Pfizer','https://www.pfizer.com.br/files/Torgena_Profissional_de_Saude_ZVTSOI_40.pdf'),{
      sem:tabela('IV · Dose total da associação',[
        ['>50','2,5 g a cada 8 h'],['31–50','1,25 g a cada 8 h'],['16–30','937,5 mg a cada 12 h'],['6–15','937,5 mg a cada 24 h'],
      ],{infusao:'2 h.',nota:'Na doença renal em estágio final a bula indica 937,5 mg a cada 48 h.'}),
      hd:pos('937,5 mg (750 mg + 187,5 mg) a cada 48 h.',{infusao:'2 h.'}),
    }),
    guia(ilas,{hd:pos('0,94 g a cada 48 h.',{nota:'Valor arredondado no guia. Conferir a apresentação antes do preparo.'})}),
  ],
  'Ceftolozano/Tazobactam':[
    guia(bula('Zerbaxa · MSD','https://www.msd.com.br/wp-content/uploads/sites/86/2024/10/zerbaxa_pro.pdf'),{
      sem:zerbaxa.map(z=>tabela(z.titulo,[['>50',z.normal+' a cada 8 h'],['30–50',z.moderada+' a cada 8 h'],['15–29',z.grave+' a cada 8 h']],{infusao:'1 h.',nota:'Sem esquema aqui para ClCr <15 mL/min fora de HD.'})),
      hd:zerbaxa.map(z=>pos(z.hd+' a cada 8 h.',{inicio:z.ataque+'.',infusao:'1 h.',horario:'Nos dias de HD, administrar assim que possível após a sessão.'},z.titulo)),
    }),
  ],
  Ceftriaxona:[intacta(),guia(hec,{sem:dose(usual),hd:dose(usual)})],
  Ampicilina:[guia(ilas,{
    sem:tabela('IV · Esquema de 1–2 g',[['>50','1–2 g a cada 4–6 h'],['10–50','1–2 g a cada 6–12 h'],['<10','1–2 g a cada 12–24 h']],{inicio:'2 g.'}),
    hd:pos('1–2 g a cada 12–24 h.'),...ampiContinua,
  })],
  'Ampicilina/Sulbactam':[guia({nome:'SES-DF · Ampicilina/sulbactam',url:'https://www.saude.df.gov.br/documents/37101/530373/Ampicilina-sulbactam.pdf/388fe142-3dfb-8238-6602-2ac575c59747?t=1648991271002'},{
    sem:tabela('IV · Dose total da associação',[['>30','1,5–3 g a cada 6 h'],['15–29','1,5–3 g a cada 12 h'],['5–14','1,5–3 g a cada 24 h']],{nota:'Confirmar se ClCr igual a 30 ou abaixo de 5 mL/min. A fonte não especifica essas faixas.'}),
    hd:pos('1,5–3 g a cada 12–24 h.',{},'IV · HD três vezes por semana'),
    dpac:dose('1,5 g a cada 12 h ou 3 g a cada 24 h.',{nota:'Via sistêmica. A fonte descreve diálise peritoneal.'}),
  })],
  'Amoxicilina/Clavulanato':[guia(bula('Clavulin IV · GSK','https://br.gsk.com/media/dzcfmqq3/l1319_clavulin_inj_gds-31_ipi12.pdf'),{
    sem:tabela('IV · Base de 1,2 g',[['>30',usual],['10–30','1,2 g inicialmente e depois 600 mg a cada 12 h'],['<10','1,2 g inicialmente e depois 600 mg a cada 24 h']]),
    hd:extra('600 mg a cada 24 h se ClCr <10 mL/min.','A bula prevê possível reposição de 600 mg durante e ao fim da diálise. Confirmar necessidade e horário antes de administrar.',{inicio:'1,2 g IV.'}),
  })],
  Cefazolina:[guia(bula('Cefazolina · ABL','https://www.ablbrasil.com.br/wp-content/uploads/2026/03/cefazolina-Bula-Profissional_IB040326.pdf'),{
    sem:tabela('IV · Após a dose inicial conforme a gravidade',[['≥55',usual],['35–54','Dose usual a cada 8 ou 12 h'],['11–34','Metade da dose a cada 12 h'],['≤10','Metade da dose a cada 18 ou 24 h']]),
  }),guia(sirio('https://guiafarmaceutico.hsl.org.br/cefazolina'),{
    hd:[pos('500 mg–1 g a cada 24 h ou 1–2 g a cada 48–72 h.',{},'IV · Intervalos regulares'),
        pos('15–20 mg/kg (máximo 2 g) após a HD, sem doses regulares entre sessões.',{},'IV · Exclusivamente pós-HD')],
  })],
  Cefuroxima:[guia(bula('Zinacef · GSK','https://br.gsk.com/media/qfblkhkl/l1708_zinacef_po_lio_sol_inj_gds33_ipi09.pdf'),{
    sem:tabela('Injetável · Limites',[['>20',usual],['10–20','Máximo de 750 mg a cada 12 h'],['<10','Máximo de 750 mg a cada 24 h']]),
    hd:extra('Individualizar o esquema de base pela função residual.','750 mg ao final de cada sessão.'),
    cvvh:dose('750 mg a cada 12 h apenas na hemofiltração de alto fluxo.',{},'IV · Alto fluxo'),
  })],
  Cefotaxima:[guia(ilas,{
    sem:tabela('IV · Base de 2 g',[['>50','2 g a cada 6–8 h'],['10–50','2 g a cada 6–12 h'],['<10','2 g a cada 24 h']]),
    hd:extra('1–2 g a cada 24 h.','1 g após a HD.'),...ampiContinua,
  })],
  Oxacilina:[intacta('1–2 g a cada 4–6 h.')],
  Ertapenem:[guia(bula('Invanz · MSD','https://www.msd.com.br/wp-content/uploads/sites/86/2026/04/invanz_pro.pdf'),{
    sem:tabela('IV · Adulto',[['>30','1 g a cada 24 h'],['≤30','500 mg a cada 24 h']],{indice:indexado}),
    hd:extra('500 mg a cada 24 h.','150 mg após a sessão somente se os 500 mg foram administrados menos de 6 h antes do início da HD. Com 6 h ou mais de antecedência, não suplementar.'),
  })],
  'Imipenem/Cilastatina':[guia(ilas,{
    sem:['8','6'].map((horas,i)=>tabela('IV · Base de 1 g a cada '+horas+' h',[
      ['≥90','1 g a cada '+horas+' h'],['60–<90',i?'750 mg a cada 8 h':'500 mg a cada 6 h'],
      ['30–<60',i?'500 mg a cada 6 h':'500 mg a cada 8 h'],['20–<30','500 mg a cada 12 h'],['<15','Uso não recomendado.'],
    ],{nota:'Doses de imipenem. O guia não define a faixa de 15 a <20 mL/min.'})),
    hd:pos('250–500 mg a cada 12 h.'),
    ...continuas('250 mg a cada 6 h ou 500 mg a cada 8 h','250 mg a cada 6 h ou 500 mg a cada 6–8 h','250 mg ou 500 mg a cada 6 h'),
  })],
  Ciprofloxacino:[
    guia(sirio('https://guiafarmaceutico.hsl.org.br/Paginas/CIPROFLOXACINO.aspx'),{
      sem:[
        tabela('IV',[['≥30',usual],['5–29','200–400 mg a cada 18–24 h']]),
        tabela('Via oral',[['>50',usual],['30–50','250–500 mg a cada 12 h'],['5–29','250–500 mg a cada 18 h']]),
      ],
      ...continuas('200–400 mg IV a cada 12–24 h.'),
    }),
    guia({nome:'Hospital São Camilo',url:'https://guiafarmaceutico.hospitalsaocamilosp.org.br/blog/2022/11/15/ciprofloxacino/'},{
      sem:[renalCipro(false),renalCipro(true)],
      hd:[pos('Máximo de 400 mg/dia IV se ClCr <30 mL/min/1,73 m².'),pos('Máximo de 500 mg/dia por via oral se ClCr <30 mL/min/1,73 m².',{},'Via oral')],
    }),
    guia(bula('Cipro · Bayer','https://uploads.consultaremedios.com.br/drug_leaflet/pro/Bula-Cipro-Profissional-Consulta-Remedios.pdf'),{
      sem:tabela('Via oral',[['>60',usual],['30–60','Máximo de 1.000 mg/dia'],['<30','Máximo de 500 mg/dia']],indexCipro),
      hd:pos('Máximo de 500 mg/dia se ClCr <30 mL/min/1,73 m².',{},'Via oral'),
      dpac:dose('Máximo de 500 mg/dia.',{},'Via oral'),
    }),
  ],
  Levofloxacino:[
    guia(ilas,{
      sem:[
        tabela('IV · Base de 750 mg/dia',[['≥50','750 mg a cada 24 h'],['20–49','750 mg a cada 48 h'],['10–19','750 mg inicialmente e depois 500 mg a cada 48 h']],{infusao:'750 mg em 90 minutos.'}),
        tabela('IV · Base de 500 mg/dia',[['≥50','500 mg a cada 24 h'],['20–49','500 mg inicialmente e depois 250 mg a cada 24 h'],['10–19','500 mg inicialmente e depois 250 mg a cada 48 h']],{infusao:'500 mg em 60 minutos.'}),
      ],
      hd:pos('500 mg a cada 48 h.'),...continuas('250 mg a cada 24 h','250–500 mg a cada 24 h','250–750 mg a cada 24 h'),
    }),
    guia(bula('Levofloxacino · Eurofarma','https://cdn.eurofarma.com.br/wp-content/uploads/2019/04/levofloxacino-bula-profissional-saude-eurofarma.pdf'),{
      sem:tabela(levo750.titulo,[['≥50','750 mg a cada 24 h'],['20–49','750 mg a cada 48 h'],['10–19','750 mg inicialmente e depois 500 mg a cada 48 h']]),
      hd:levo750,dpac:levo750,
    }),
  ],
  Moxifloxacino:[intacta('400 mg a cada 24 h.')],
  Azitromicina:[guia(hec,{sem:dose(usual,{},'Via oral'),hd:dose(usual,{},'Via oral')})],
  Claritromicina:[guia(ilas,{
    sem:tabela('IV · Base de 500 mg a cada 12 h',[['≥30','500 mg a cada 12 h'],['<30','Reduzir a dose em 50%.']]),
    hd:pos('500 mg a cada 24 h.'),...continuas('500 mg a cada 12–24 h'),
  })],
  Clindamicina:[intacta(),guia(hec,{sem:dose('600 mg a cada 8 h, sem ajuste renal.'),hd:dose('600 mg a cada 8 h, sem ajuste renal.')})],
  Metronidazol:[
    guia(ilas,{
      sem:tabela('IV',[['≥10','500 mg a cada 6–8 h'],['<10','Considerar metade da dose a cada 12 h.']]),
      hd:dose(usual),...continuas(usual),
    }),
    guia({nome:'Einstein · Manual farmacêutico',url:'https://aplicacoes.einstein.br/manualfarmaceutico/Paginas/RelacaoMedicamentos.aspx?busca=&filtro=&itemID=METRONIDAZOL&tipo=classe_terap%C3%AAutica%2FIndica%C3%A7%C3%A3o'},{
      sem:dose(usual,{nota:'Monitorar efeitos adversos e acúmulo de metabólitos.'}),
      hd:extra(usual,'Considerar reposição após HD. A fonte não quantifica a dose extra.'),
    }),
  ],
  Amicacina:[
    guia({nome:'Einstein · Manual farmacêutico',url:'https://aplicacoes.einstein.br/manualfarmaceutico/paginas/RelacaoMedicamentos.aspx?busca=&filtro=c&itemID=AMICACINA&tipo='},{
      sem:[
        tabela('IV · Intervalo estendido',[
          ['≥60','A cada 24 h'],['40–<60','A cada 36 h'],['20–<40','A cada 48 h'],['<20','Redosar conforme níveis séricos.'],
        ],{inicio:'15–20 mg/kg.',nota:'Cautela abaixo de 40 mL/min. '+monitorar}),
        tabela('IV · Convencional de 7,5 mg/kg',[['>50','A cada 12 h'],['10–50','A cada 12–18 h'],['<10','A cada 24–48 h']],{nota:monitorar}),
      ],
      hd:pos('2,5–3,74 mg/kg após a sessão, sob monitorização.',{nota:monitorar},'IV · Convencional'),
    }),
    guia(ilas,{
      hd:extra('5–7,5 mg/kg a cada 48–72 h.','3,25 mg/kg após HD segundo a tabela 3. Confirmar a necessidade pelos níveis e com a farmácia clínica.'),
      ...continuas('7,5 mg/kg a cada 24–48 h, conforme níveis séricos.'),
    }),
  ],
  Gentamicina:[guia(ilas,{
    sem:intervalos('5–7 mg/kg.'),
    hd:extra('1–2 mg/kg a cada 48–72 h.','0,85–1 mg/kg após HD, com controle dos níveis.'),
    ...continuas('1,5–2,5 mg/kg a cada 24–48 h, conforme níveis séricos.'),
  })],
  Tobramicina:[guia(sirio('https://guiafarmaceutico.hsl.org.br/tobramicina'),{
    sem:tabela('IV · Convencional para infecções gerais',[
      ['≥60','1 mg/kg a cada 8 h'],['40–59','A cada 12 h'],['20–39','A cada 24 h'],['<20','Ataque e novas doses conforme níveis séricos.'],
    ],{nota:monitorar}),
    hd:dose('Intervalo de 48 h, individualizar a dose com níveis séricos.'),
  })],
  Vancomicina:[
    guia(ilas,{
      sem:tabela('IV · Intermitente',[
        ['≥50','15–20 mg/kg a cada 8 ou 12 h'],['20–49','15–20 mg/kg a cada 24 h'],['<20','Espaçar e individualizar por níveis séricos.'],
      ],{inicio:'25–30 mg/kg.',nota:'Confirmar exposição e limites de dose. Não determinar redose só pelo ClCr.'}),
      hd:pos('500 mg–1 g ou 5–10 mg/kg após a sessão, conforme níveis.'),
      ...continuas('10–15 mg/kg a cada 24–48 h','10–15 mg/kg a cada 24 h','7,5–10 mg/kg a cada 12 h'),
    }),
    guia({nome:'ASHP/IDSA · MRSA 2020',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7358040/'},{
      sem:dose('Ajustar pela AUC e pelos níveis séricos.',{inicio:'Em críticos, considerar 20–35 mg/kg de peso real (máximo de 3 g). Na obesidade, 20–25 mg/kg, máximo de 3 g.',nota:vancoAlvo},'IV · MRSA grave · Intermitente'),
      hd:dose('Guiar a redose pela concentração pré-HD de 15–20 mg/L.',{nota:vancoAlvo+' Considerar membrana e horário da infusão.'},'IV · MRSA grave'),
      sled:dose('15 mg/kg após a sessão ou nos 60–90 minutos finais. Redosar pelos níveis.',{inicio:'20–25 mg/kg de peso real, sem esperar o fim da sessão.',nota:vancoAlvo},'IV · MRSA grave'),
      cvvh:vancoContinua,cvvhd:vancoContinua,cvvhdf:vancoContinua,
    }),
  ],
  Teicoplanina:[guia(ilas,{
    sem:tabela('Manutenção após o 4º dia',[
      ['>60','Manter a dose a cada 24 h'],['40–60','50% a cada 24 h ou dose integral a cada 48 h'],['<40','Um terço a cada 24 h ou dose integral a cada 72 h'],
    ],{inicio:'Esquema padrão de 400 mg IV a cada 12 h por 3 doses e depois 400 mg/dia. Acima de 85 kg, conferir 6 mg/kg no guia.'}),
    hd:pos('12 mg/kg a cada 72 h.'),...continuas('12 mg/kg a cada 48 h'),
  })],
  Linezolida:[intacta('600 mg a cada 12 h.'),guia(hec,{sem:dose('600 mg a cada 12 h.'),hd:pos('600 mg a cada 12 h.')})],
  Daptomicina:[guia(bula('Daptomicina · Accord','https://uploads.consultaremedios.com.br/drug_leaflet/pro/Bula-Daptomicina-Accord-Farma-Profissional-Consulta-Remedios.pdf'),{
    sem:dapto.map(d=>tabela(d.titulo,[['≥30',d.base+' a cada 24 h'],['<30',d.base+' a cada 48 h']])),
    hd:dapto.map(d=>pos(d.base+' a cada 48 h.',{},d.titulo)),
    dpac:dapto.map(d=>dose(d.base+' a cada 48 h.',{},d.titulo)),
  })],
  'Polimixina B':[
    intacta('15.000 UI/kg a cada 12 h.','30.000 UI/kg.'),
    guia({nome:'Einstein · Manual farmacêutico',url:'https://aplicacoes.einstein.br/manualfarmaceutico/paginas/RelacaoMedicamentos.aspx?busca=&filtro=b%2Cncomid%3D737&itemID=POLIMIXINA+B&tipo='},{sem:dose(usual)}),
    guia({nome:'SBI · Gram-negativos multirresistentes',url:'https://infectologia.org.br/wp-content/uploads/2024/08/BGN.pdf'},{
      sem:dose('1,25–1,5 mg/kg a cada 12 h.',{inicio:'Infecção grave, 2 mg/kg.',nota:'Referência de dose para função renal normal. Sem tabela de insuficiência renal nesta opção.'},'IV · Somente função renal normal'),
    }),
  ],
  Colistina:[
    guia({nome:'Consenso internacional · Polimixinas 2019',url:'https://accpjournals.onlinelibrary.wiley.com/doi/10.1002/phar.2209'},{
      sem:tabela('IV · Colistimetato · Alvo médio de 2 mg/L',[
        ['0','130 mg CBA/dia'],['5–<10','145 mg CBA/dia'],['10–<20','160 mg CBA/dia'],['20–<30','175 mg CBA/dia'],
        ['30–<40','195 mg CBA/dia'],['40–<50','220 mg CBA/dia'],['50–<60','245 mg CBA/dia'],['60–<70','275 mg CBA/dia'],
        ['70–<80','300 mg CBA/dia'],['80–<90','340 mg CBA/dia'],['≥90','360 mg CBA/dia'],
      ],{inicio:'300 mg CBA em 30–60 min. Iniciar manutenção 12–24 h depois.',indice:'ClCr com peso ajustado (mL/min)',nota:'Dividir o total diário em duas doses a cada 12 h. A tabela não especifica ClCr entre 0 e 5.'}),
      hd:extra('Base diária de 130 mg CBA. Alvo médio de 2 mg/L.','HD de 3 h, acrescentar 40 mg CBA. HD de 4 h, acrescentar 50 mg CBA. Preferir junto à próxima dose regular após a sessão.'),
      sled:dose('Acrescentar 10% da dose diária basal por hora de SLED efetivamente realizada. Alvo médio de 2 mg/L. Validar a dose basal com a farmácia.'),
      ...continuas('220 mg CBA a cada 12 h (440 mg CBA/dia). Alvo médio de 2 mg/L.'),
    }),
    guia(sirio('https://guiafarmaceutico.hsl.org.br/colistina'),{hd:pos('45.000 UI/kg a cada 24–48 h.')}),
  ],
  'Sulfametoxazol/Trimetoprim':[
    guia(sirio('https://guiafarmaceutico.hsl.org.br/Paginas/SULFAMETOXAZOL-A-TRIMETOPRIMA-B-.aspx'),{
      sem:tabela('Doses pelo componente trimetoprima',[['>30',usual],['15–30','50% da dose habitual'],['<15','Uso não recomendado.']]),
      hd:[
        pos('2,5–10 mg/kg de TMP a cada 24 h ou 5–20 mg/kg de TMP três vezes por semana.',{nota:'Faixas amplas. Definir pelo foco, indicação e tolerância.'},'Tratamento · Dose de TMP'),
        pos('80 mg de TMP por via oral após cada sessão.',{},'Profilaxia de pneumocistose'),
      ],
    }),
    guia({nome:'Hospital Erasto Gaertner',url:'https://guiafarmaco.erastogaertner.com.br/farmacoterapeutico/medicamentos/322'},{sem:tabela('IV',[['>30',usual],['15–30','Metade da dose usual'],['<15','Uso não recomendado.']])}),
  ],
  Doxiciclina:[guia(sirio('https://guiafarmaceutico.hsl.org.br/Paginas/DOXICICLINA.aspx'),{
    sem:dose(usual,{},'Via oral'),hd:dose(usual,{suplemento:'Sem reposição pós-HD.'},'Via oral'),
  }),guia(bula('Vibramicina · Pfizer','https://www.pfizer.com.br/files/Vibramicina_Comprimidos_Soluveis_Profissional_de_Saude_20.pdf'),{sem:dose(usual,{},'Via oral')})],
  Tigeciclina:[guia(bula('Tygacil · Pfizer','https://www.pfizer.com.br/files/Tygacil_Profissional_de_Saude_25.pdf'),{sem:dose(usual),hd:dose(usual)})],
  Fluconazol:[guia({nome:'HC-UFMG · Candidemia + ajuste ILAS 2024',url:'https://www.gov.br/ebserh-/pt-br/hospitais-universitarios/regiao-sudeste/hc-ufmg/saude/protocolos-assistenciais-hc-ufmg-ebserh/PR_191_Manejo_infeccoes_fungicas_invasivas_CCIH_V01.pdf'},{
    sem:tabela('IV ou VO · Candidemia · Adulto não neutropênico estável, sem azol prévio',[['>50','400 mg a cada 24 h'],['≤50','200 mg a cada 24 h (50% da manutenção)']],{
      inicio:'800 mg no primeiro dia.',complemento:ilas,
      nota:'Conferir sensibilidade e elegibilidade. Esquema fixo do HC-UFMG com redução da manutenção pelo ILAS. Não extrapolar para diálise ou outros focos.'
    }),
  }),guia({nome:'MS · HIV em adultos, módulo 2, quadro 27',url:'https://www.gov.br/aids/pt-br/central-de-conteudo/pcdts/copy_of_PCDT_HIV_Modulo_2_2024_eletrnicoISBN.pdf/%40%40display-file/file#page=102'},{
    sem:tabela('VO · HIV · Candidíase orofaríngea leve a moderada · 7 a 14 dias',[['>50','100 mg ao dia'],['≤50','50 mg ao dia (50% da manutenção)']],{
      complemento:ilas,nota:'Ajuste da manutenção conforme ILAS. Não extrapolar para doença esofágica, invasiva ou diálise.'
    }),
  }),guia(ilas,{
    sem:tabela('IV · Múltiplas doses',[['>50','100–400 mg a cada 24 h conforme o foco'],['≤50','Reduzir a manutenção em 50%.']],{inicio:'400–800 mg conforme a indicação.'}),
    hd:pos('200–400 mg a cada 48–72 h ou 100–200 mg a cada 24 h, conforme o foco.'),
    ...continuas('200–400 mg a cada 24 h','400–800 mg a cada 24 h','800 mg a cada 24 h'),
  })],
  'Anfotericina B':[guia(ilas,{
    sem:{titulo:'Escolher apresentação',nota:'Identificar a formulação antes de calcular.'},
    hd:{titulo:'Escolher apresentação',nota:'Identificar a formulação antes de calcular.'}
  })],
  'Anfotericina B lipossomal':[...esquemasAntiP6['Anfotericina B lipossomal']!,intacta('3 a 6 mg/kg por dia conforme indicação.',undefined,'IV · Exclusivamente lipossomal')],
  Micafungina:[intacta('100 mg a cada 24 h.')],
  Anidulafungina:[intacta('100 mg a cada 24 h.','200 mg no primeiro dia.')],
  Caspofungina:[intacta('50 mg a cada 24 h.','70 mg no primeiro dia.')],
  Aciclovir:[guia(bula('Zovirax injetável · GSK','https://br.gsk.com/media/6237/zovirax-injet%C3%A1vel.pdf'),{
    sem:[5,10].map(mgKg=>tabela(mgKg===5?'IV · HSV sem encefalite ou zóster em imunocompetente':'IV · Meningoencefalite herpética ou zóster em imunocomprometido',[
      ['>50',mgKg+' mg/kg a cada 8 h'],['>25–50',mgKg+' mg/kg a cada 12 h'],['>10–<25',mgKg+' mg/kg a cada 24 h'],
    ],{infusao:'1 h.',porPeso:{mgKg,periodo:'por dose, no intervalo destacado'},nota:'Na obesidade, utilizar peso ideal. Em 25 ou ≤10 mL/min, confirmar o esquema com a farmácia devido aos limites da tabela.'})),
    hd:dose('A bula descreve fracionamento a cada 24 h e após a diálise.',{nota:'Confirmar fração e necessidade de reposição antes de administrar.'}),
    dpac:dose('A bula descreve fracionar a dose da indicação com intervalo de 24 h.',{nota:'Conferir fração com a farmácia.'}),
  })],
  Ganciclovir:[guia(bula('Ganciclovir · Eurofarma','https://eurofarma.com.br/produtos/bulas/healthcare/pt/bula-ganciclovir-sodico.pdf'),{
    sem:['Indução','Manutenção'].map((fase,i)=>tabela('IV · '+fase,[
      ['≥70',i?'5 mg/kg/dia':'5 mg/kg a cada 12 h'],['50–69',i?'2,5 mg/kg/dia':'2,5 mg/kg a cada 12 h'],
      ['>24–49',i?'1,25 mg/kg/dia':'2,5 mg/kg/dia'],['10–<24',i?'0,625 mg/kg/dia':'1,25 mg/kg/dia'],
    ],{porPeso:{mgKg:5,periodo:'por dose, no intervalo destacado',porFaixa:{'≥70':5,'50–69':2.5,'>24–49':i?1.25:2.5,'10–<24':i?0.625:1.25}},nota:'Existe sobreposição em 24 mL/min na bula. Confirmar o limite. Monitorar hemograma.'})),
    hd:[pos('1,25 mg/kg três vezes por semana.',{porPeso:{mgKg:1.25,periodo:'por dose pós-HD, três vezes por semana'}},'IV · Indução · ClCr <10 mL/min'),pos('0,625 mg/kg três vezes por semana.',{porPeso:{mgKg:0.625,periodo:'por dose pós-HD, três vezes por semana'}},'IV · Manutenção · ClCr <10 mL/min')],
  })],
  Oseltamivir:[guia({nome:'Ministério da Saúde · Influenza, quadro 12',url:'https://www.gov.br/saude/pt-br/centrais-de-conteudo/publicacoes/guias-e-manuais/2024/guia-vigilancia-integrada-da-covid-19-influenza-e-outros-virus-respiratorios-de-importancia-em-saude-publica'},{
    sem:[
      tabela('VO · Tratamento por 5 dias',[['>60','75 mg a cada 12 h'],['>30–60','30 mg a cada 12 h'],['>10–30','30 mg a cada 24 h']]),
      tabela('VO · Profilaxia por 10 dias',[['>60','75 mg a cada 24 h'],['>30–60','30 mg a cada 24 h'],['>10–30','30 mg em dias alternados']]),
    ],
    hd:[
      pos('30 mg uma hora após cada HD no período de 5 dias. O quadro prevê três sessões.',{},'VO · Tratamento · ClCr ≤10 mL/min'),
      pos('30 mg após sessões alternadas durante 10 dias.',{},'VO · Profilaxia · ClCr ≤10 mL/min'),
    ],
    dpac:[dose('30 mg uma única vez, logo após a troca.',{},'VO · Tratamento · ClCr ≤10 mL/min'),dose('30 mg por semana logo após a troca, duas doses em 10 dias.',{},'VO · Profilaxia · ClCr ≤10 mL/min')],
  })],
  RHZE:[guia(tb,{
    sem:tabela('VO · TB sensível · Esquema básico',[['≥30','Manter esquema básico conforme peso.'],['<30',rhze]]),
    hd:pos(rhze,{nota:'Alinhar o cronograma aos dias de diálise com o programa de TB.'},'VO · TB sensível · Esquema básico'),
  })],
  'Rifampicina/Isoniazida (RH manutenção)':[guia(tb,{
    sem:dose(rh,{},'VO · TB sensível · Manutenção'),hd:pos(rh,{},'VO · TB sensível · Manutenção'),
  })],
}

export const alertas:Partial<Record<MedicamentoRenal,string>>={
  Cefepime:'Risco de neurotoxicidade, sobretudo com acúmulo. Reavaliar se houver alteração da consciência, mioclonias ou convulsões.',
  Vancomicina:'Uso IV. Guiar a manutenção por níveis e exposição. Conferir peso, horário das doses e da coleta.',
  Amicacina:monitorar, Gentamicina:monitorar,Tobramicina:monitorar,
  'Anfotericina B lipossomal':'Exclusivamente lipossomal. Não intercambiar com desoxicolato ou complexo lipídico.',
  Colistina:'Uso IV. CBA indica atividade de colistina base. Conferir a equivalência em UI da apresentação. Não confundir mg de CBA com mg de colistimetato ou com polimixina B.',
  'Polimixina B':'Não intercambiar com colistimetato de sódio. Monitorar nefrotoxicidade.',
  'Sulfametoxazol/Trimetoprim':'Usar o componente trimetoprima (TMP) para doses por peso. Monitorar potássio.',
  'Ceftolozano/Tazobactam':'Conferir indicação e a dose total dos dois componentes. Os esquemas de pneumonia e ITU são diferentes.',
  Daptomicina:'Não usar para pneumonia. Monitorar CPK.',
}

// Os limites impressos na referência são preservados. Não arredondar para
// preencher lacunas da tabela ou escolher um lado em limites sobrepostos.
function contem(intervalo:string,valor:number){
  return intervalo.split('–').every((parte,i,partes)=>{
    const n=Number(parte.replace(/^[<>≤≥]/,''))
    if(parte.startsWith('>'))return valor>n
    if(parte.startsWith('<'))return valor<n
    if(parte.startsWith('≥'))return valor>=n
    if(parte.startsWith('≤'))return valor<=n
    return partes.length===1?valor===n:i===0?valor>=n:valor<=n
  })
}
export function faixaClcr(guia:Orientacao,valor:number|null){
  if(!guia.faixas||guia.indice||valor===null||!Number.isFinite(valor)||valor<=0)return null
  const encontradas=guia.faixas.filter(([limite])=>contem(limite,valor))
  return encontradas.length===1?encontradas[0]:null
}

// O peso de dosagem é confirmado separadamente e não altera o peso do cadastro.
// Não arredondar o ClCr nem interpolar coeficientes entre linhas.
export function calcularDosePesoP6(guia:Orientacao,peso:string,clcr:number|null){
 const p=guia.porPeso
 if(!p||!/^\d{1,3}(?:[.,]\d{1,3})?$/.test(peso.trim()))return null
 const kg=Number(peso.trim().replace(',','.'))
 if(!(kg>0&&kg<=500))return null
 const linha=faixaClcr(guia,clcr)
 if(guia.faixas&&(!linha||p.faixa&&p.faixa!==linha[0]))return null
 const fator=p.porFaixa?p.porFaixa[linha?.[0]||'']:p.mgKg
 if(!(fator>0))return null
 const miligramas=(n:number)=>Number((n*kg).toFixed(6))
 return {kg,fator,mg:miligramas(fator),periodo:p.periodo,ataque:p.ataque?miligramas(p.ataque):null,periodoInicial:p.periodoInicial}
}

// Dados de suporte para terapia prolongada, separados dos esquemas
// brasileiros. Os parâmetros se referem à sessão estudada na tabela 2.
const nebraska:Fonte={nome:'Nebraska Medicine · EUA 2023',url:'https://www.unmc.edu/intmed/_documents/id/asp/final_crrt_pirrt_abxrecommendations_2023.pdf'}
const fimPirrt='Programar uma das doses após a sessão diária.'
const fluxoPirrt='Sessões de 8–10 h com fluxo de 4–5 L/h.'
const fluxoCvvhd='Tabela para dialisato de 1, 2 ou 3–4 L/h. Evidência limitada acima de 2 L/h.'
const opiniao='Baseado em opinião de especialistas.'
const estendida='Infusão estendida de 3–4 h.'
const semAjustePirrt={pirrt:dose(usual),...continuas(usual)}
const nebraskaPorAtb:Partial<Record<MedicamentoRenal,Modos>>={
  Azitromicina:semAjustePirrt,Ceftriaxona:semAjustePirrt,Clindamicina:semAjustePirrt,
  Doxiciclina:{pirrt:dose(usual,{},'Uso sistêmico'),cvvh:dose(usual,{},'Uso sistêmico'),cvvhd:dose(usual,{},'Uso sistêmico'),cvvhdf:dose(usual,{},'Uso sistêmico')},
  Linezolida:semAjustePirrt,Metronidazol:semAjustePirrt,Micafungina:semAjustePirrt,
  Oxacilina:semAjustePirrt,Tigeciclina:semAjustePirrt,
  Meropenem:{
    pirrt:dose('1 g a cada 12 h.',{infusao:estendida,horario:fimPirrt,nota:fluxoPirrt},'IV · Padrão, exceto meningite e fibrose cística'),
    cvvhd:dose('500 mg a cada 6 h.',{inicio:'1 g.',nota:fluxoCvvhd},'IV · Padrão, exceto meningite e fibrose cística'),
  },
  'Piperacilina/Tazobactam':{
    pirrt:dose('4,5 g a cada 8 h.',{infusao:estendida,horario:fimPirrt,nota:'Sessões de 6 h com fluxo de 6 L/h.'}),
    cvvhd:dose('4,5 g a cada 8 h.',{infusao:estendida,nota:fluxoCvvhd+' Atenção ao acúmulo de tazobactam.'}),
  },
  Cefepime:{pirrt:dose('1 g a cada 6 h ou 2 g a cada 12 h.',{nota:fluxoPirrt},'IV · Padrão')},
  Ceftazidima:{pirrt:dose('2 g a cada 12 h.',{nota:fluxoPirrt})},
  'Ceftazidima/Avibactam':{
    pirrt:dose('1,25 g a cada 12 h.',{horario:fimPirrt,nota:opiniao+' Reavaliar se a sessão ultrapassar 12 h.'}),
    cvvhd:[dose('1,25 g a cada 8 h.',{nota:fluxoCvvhd},'IV · Padrão'),dose('2,5 g a cada 8 h.',{nota:fluxoCvvhd},'IV · CIM >4 ou infecção profunda')],
  },
  'Ceftolozano/Tazobactam':{
    pirrt:dose('750 mg a cada 8 h.',{horario:'Uma dose no início e outra após a sessão diária.',nota:'Sessões de 7,5 h com fluxo de 200 mL/min. Não extrapolar para pneumonia.'}),
    cvvhd:[dose('750 mg a cada 8 h.',{inicio:'1,5 g.',nota:fluxoCvvhd},zerbaxa[0].titulo),dose('1,5 g a cada 8 h.',{inicio:'1,5 g.',nota:fluxoCvvhd},'IV · Sistêmica, Pseudomonas MDR ou pneumonia hospitalar')],
  },
  Cefazolina:{pirrt:dose('1 g a cada 8 h ou 2 g a cada 12 h.',{nota:opiniao})},
  Ampicilina:{pirrt:dose('1–2 g a cada 8 h.',{nota:'Estimativa do protocolo a partir da associação com sulbactam.'})},
  'Ampicilina/Sulbactam':{
    pirrt:dose('3 g a cada 8 h.',{nota:'Sessões de 8 h.'}),
    cvvhd:['1,5 g','3 g'].map((base,i)=>dose('Dialisato de 1 ou 2 L/h, '+base+' a cada 8 h. Com 3–4 L/h, '+base+' a cada 6 h.',{inicio:'3 g.',nota:fluxoCvvhd},i?'IV · Infecção sistêmica':'IV · Cistite')),
  },
  Ertapenem:{
    pirrt:dose('500 mg após a sessão diária.',{inicio:'500 mg.',nota:fluxoPirrt}),
    cvvhd:dose('1 g a cada 24 h.',{nota:fluxoCvvhd}),
  },
  'Imipenem/Cilastatina':{pirrt:dose('500 mg a cada 6 h ou 1 g a cada 8 h.',{nota:fluxoPirrt+' Maior risco de neurotoxicidade. Avaliar alternativa.'},'IV · Empírico, CIM <2')},
  Daptomicina:{
    pirrt:dose('6 mg/kg a cada 24 h.',{horario:fimPirrt,nota:'Sessões de 8 h com fluxo de 160 mL/min.'}),
    cvvhd:dose('6–8 mg/kg a cada 24 h.',{nota:fluxoCvvhd}),
  },
  Amicacina:{pirrt:dose('Redose conforme níveis séricos.',{inicio:'15–25 mg/kg, 30–60 minutos antes da sessão.',nota:opiniao})},
  Gentamicina:{pirrt:dose('Reavaliar pelos níveis séricos.',{inicio:'6 mg/kg, 30–60 minutos antes da sessão.',nota:'Sessões de 10 h com fluxo de aproximadamente 2 L/h.'})},
  Vancomicina:{pirrt:dose('15 mg/kg após cada sessão, com monitorização.',{inicio:'20–25 mg/kg.',nota:'Sessões de 8 h, fluxo de sangue e de dialisato de 160 mL/min.'})},
  Fluconazol:{pirrt:dose('400 mg a cada 24 h.',{nota:fluxoPirrt})},
  Ganciclovir:{pirrt:[dose('2,5 mg/kg a cada 24 h.',{nota:opiniao,horario:fimPirrt},'IV · Indução'),dose('1,25 mg/kg a cada 24 h.',{nota:opiniao,horario:fimPirrt},'IV · Manutenção') ]},
  Oseltamivir:{pirrt:dose('75 mg a cada 24 h.',{nota:opiniao,horario:fimPirrt},'VO · Tratamento da influenza')},
  'Sulfametoxazol/Trimetoprim':{
    pirrt:dose('10–15 mg/kg/dia de TMP divididos a cada 8 h.',{nota:'Sessões de 6–8 h, fluxos de sangue e dialisato de 170 mL/min.'},'Stenotrophomonas ou pneumocistose'),
    cvvhd:[dose('80–160 mg de TMP a cada 24 h.',{nota:fluxoCvvhd},'Profilaxia'),dose('10–15 mg/kg/dia de TMP divididos a cada 8–12 h.',{nota:fluxoCvvhd},'Stenotrophomonas'),dose('15 mg/kg/dia de TMP divididos a cada 8 h.',{nota:fluxoCvvhd},'Pneumocistose')],
  },
}


export function opcoesRenais(nome:MedicamentoRenal,modo:Modalidade){
  const extra=nebraskaPorAtb[nome]
  const base=protocolos[nome]||[]
  const lista=extra?[...base,guia(nebraska,extra)]:base
  return lista.flatMap(({fonte,modos})=>{
    const item=modos[modo]
    if(!item)return []
    const url=fonte===ilas?fonte.url+(modo==='sem'?'#page=41':'#page=48'):fonte.url
    return [{fonte:{...fonte,url},regimes:Array.isArray(item)?item:[item]}]
  })
}

const normalizar=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
  .replace(/\d+(?:[.,]\d+)?\s*(?:G|MG|MCG|UI)\b/g,' ')
  .replace(/[^A-Z0-9]+/g,' ').trim()

const nomes=new Map<string,MedicamentoRenal>()
const ambiguos=new Set(['CEF','CF','CFT','MET','POLIMIXINA','AMPI','LINE','TAZO','LEVO','OXA'])
for(const nome of [...Object.keys(protocolos),...catalogoAntiP6] as MedicamentoRenal[])nomes.set(normalizar(nome),nome)
for(const [termo,nome] of ALIASES_ANTIBIOTICOS_P6){
  const chave=normalizar(termo)
  if(!ambiguos.has(chave)&&nomes.has(normalizar(nome)))nomes.set(chave,nome as MedicamentoRenal)
}
const sinonimos:Partial<Record<MedicamentoRenal,string[]>>={
  Cefepime:['Cefepima'],
  'Ceftazidima/Avibactam':['Torgena','Ceftazidima sódica avibactam','Ceftazidima avi'],
  'Ceftolozano/Tazobactam':['Ceftolozana tazobactam','Ceftolozane tazobactam','Ceftolozana tazo','Ceftolozano tazo'],
  'Piperacilina/Tazobactam':['Piperacilina sódica tazobactam','Piperacilina tazo','Pipera tazo'],
  'Ampicilina/Sulbactam':['Ampicilina sódica sulbactam','Ampicilina sulb','Sulbactam ampicilina'],
  'Amoxicilina/Clavulanato':['Amoxicilina ácido clavulânico','Amoxicilina tri hidratada clavulanato'],
  'Imipenem/Cilastatina':['Imipenem'],
  'Sulfametoxazol/Trimetoprim':['Sulfametoxazol trimetoprima','Trimetoprima sulfametoxazol','Cotrimoxazol'],
  'Rifampicina/Isoniazida (RH manutenção)':['Rifampicina isoniazida'],
  Colistina:['Polimixina E','Colistimetato','Colistimetato de sódio'],
  Amicacina:['Amikacina'],Ciprofloxacino:['Ciprofloxacina'],Levofloxacino:['Levofloxacina'],
  Cefazolina:['Kefazol'],Doxiciclina:['Vibramicina'],
}
for(const [nome,lista] of Object.entries(sinonimos)){
  for(const termo of lista)nomes.set(normalizar(termo),nome as MedicamentoRenal)
}
// Apenas palavras e espaços normalizados entram na expressão. O nome mais
// longo tem prioridade sobre o componente isolado de uma associação.
const padrao=new RegExp('\\b(?:'+[...nomes.keys()].sort((a,b)=>b.length-a.length).join('|')+')\\b','g')
export function identificarAtbRenal(texto:string):MedicamentoRenal|null {
  const s=normalizar(texto)
  // Uma associação desconhecida não pode herdar a dose de um dos componentes.
  if(/[+/]\s*[a-zá-ú]/i.test(texto)){
    const outros=s.replace(padrao,' ')
    if(/\b(?:VELPATASVIR|VOXILAPREVIR|COBICISTATE?|ELVITEGRAVIR|BICTEGRAVIR|RILPIVIRINA|DORAVIRINA|EMTRICITABINA|ENTRICITABINA|TENOFOVIR|LAMIVUDINA|GRAZOPREVIR)\b/i.test(outros))return null
    if(texto.split(/\s*\+\s*/).some(p=>/^[A-Za-zÀ-ú]/.test(p)&&!normalizar(p).match(padrao))&&!s.match(padrao)?.some(t=>t.includes(' ')))return null
  }
  if(/\b(VABORBACTAM|RELEBACTAM|DURLOBACTAM|ENMETAZOBACTAM|COLIRIO|OFTALMIC[AO]|OTIC[AO]|POMADA|CREME|GEL|TOPIC[AO]|INALATORI[AO]|NEBULIZACAO|VAGINAL|OFTALMICO|UNGUEAL)\b/.test(s))return null
  if(/\b(VANCOMICINA|VANCO|VANCOCINA)\b/.test(s)&&/\b(VO|ORAL|SNE|SNG|GTT)\b/.test(s))return null
  const termos=s.match(padrao)
  if(!termos?.length)return null
  const unicos=new Set(termos.map(t=>nomes.get(t)))
  if(unicos.size!==1)return null
  const nome=nomes.get(termos[0])
  if(!nome)return null
  if(['Aciclovir','Voriconazol','Ganciclovir'].includes(nome)&&/\b(VO|ORAL|SNE|SNG|COMPRIMIDOS?|CAPSULAS?|SUSPENSAO)\b/.test(s))return null
  if(nome==='Posaconazol'&&/\b(COMPRIMIDOS?|IV|EV|INTRAVENOS[AO])\b/.test(s))return null
  if(nome==='Valganciclovir'&&/\b(SOLUCAO|SUSPENSAO|IV|EV)\b/.test(s))return null
  if(['Letermovir','Nistatina','Valaciclovir','Fanciclovir','Itraconazol','Oseltamivir'].includes(nome)&&/\b(IV|EV|INTRAVENOS[AO])\b/.test(s))return null
  if(nome==='Rendesivir'&&/\b(VO|ORAL|COMPRIMIDOS?)\b/.test(s))return null
  if(nome.startsWith('Anfotericina B')){
    const formas=[/\b(LIPOSS?OMAL|LIPOSSOMICA|AMBISOME)\b/,/\b(COMPLEXO LIPIDICO|ABELCET)\b/,/\b(DE[SO]OXICOLATO|DEOXICOLATO|CONVENCIONAL|FUNGIZONE)\b/]
    if(formas.filter(re=>re.test(s)).length>1)return null
    if(nome==='Anfotericina B'&&formas.some(re=>re.test(s)))return null
  }
  if(/\b(AVIBACTAM|SULBACTAM|TAZOBACTAM|CLAVULANATO|TAZO|SULB)\b/.test(s.replace(padrao,' ')))return null
  if(nome==='Rifampicina/Isoniazida (RH manutenção)'&&/\b(PIRAZINAMIDA|ETAMBUTOL)\b/.test(s))return null
  return nome
}
