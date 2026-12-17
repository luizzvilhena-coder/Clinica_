// Apresentação de estoque, não dose prescrita. A disponibilidade depende do fabricante e da farmácia local.
// Fonte principal (apresentações injetáveis): Secretaria de Saúde do DF, Guia de Injetáveis, 2ª ed., 2025.
// Para itens não cobertos pelo guia, não inferir concentração a partir de uma dose habitual.
export const GUIA_INJETAVEIS = 'https://www.saude.df.gov.br/documents/37101/0/Formatacao_Manual_Injetaveis_FINAL_ABRIL2025-07-05-25.pdf/cfce3f0e-a8c0-88e8-e71f-9ded9e052835?t=1746619798361'
export const RENAME = 'https://bvsms.saude.gov.br/bvs/publicacoes/relacao_nacional_medicamentos_2024_2ed.pdf'
const REME_DF = 'https://www.saude.df.gov.br/documents/37101/0/REME-DF%2B-%2B23-10-2025.pdf/776fbdc0-1bb3-e797-16a7-95255b3f7346?t=1761242704691'
const MANUAL_DF = 'https://www.saude.df.gov.br/documents/37101/87400/Manual%2Bde%2BOrienta%C3%A7%C3%B5es%2Bpara%2Bo%2Bpreparo%2Be%2Badministra%C3%A7%C3%A3o%2Bde%2Bmedicamentos%2Binjet%C3%A1veis-%2Bpacientes%2Badultos%2Be%2Bpedi%C3%A1tricos.pdf/a09be910-4cae-fac8-331f-a10658c53eff?t=1648646251136'
const DOR_CRONICA_DF = 'https://saude.df.gov.br/documents/37101/828489/Protocolo%2BDor%2BCr%C3%B4nica.pdf/984ef93d-4890-97e4-322b-b50de53beb90?t=1650046325567'
const PADRAO_DESCRITIVO='https://bvsms.saude.gov.br/bvs/publicacoes/padrao_descritivo_medicamentos_saude_2ed.pdf'
const MEDICAMENTOS_IOT='https://www.gov.br/saude/pt-br/composicao/sectics/daf/cbaf/acoes-covid-19/intubacao-orotraqueal'

type Apresentacoes = { opcoes: readonly string[]; fonte: string }
const inj = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: GUIA_INJETAVEIS})
const reme = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: REME_DF})
const manual = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: MANUAL_DF})
const padrao = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: PADRAO_DESCRITIVO})

// Concentração da solução original e volume da ampola, quando documentados. Pó liofilizado
// é identificado pelo conteúdo do frasco; sua concentração após reconstituição depende do preparo.
export const APRESENTACOES_INJETAVEIS: Record<string, Apresentacoes> = {
  'Aciclovir': inj(['Frasco-ampola 250 mg, pó liofilizado', 'Frasco-ampola 500 mg, pó liofilizado']),
  'Ácido tranexâmico': inj(['Ampola 250 mg/5 mL (50 mg/mL)']),
  'Adenosina': inj(['Ampola 6 mg/2 mL (3 mg/mL)']),
  'Atropina': inj(['Ampola 0,25 mg/1 mL (0,25 mg/mL)']),
  'Anfotericina B desoxicolato': padrao(['Frasco-ampola 50 mg, desoxicolato (convencional)']),
  'Anfotericina B lipossomal': padrao(['Frasco-ampola 50 mg, lipossomal']),
  'Amicacina': inj(['Ampola 100 mg/2 mL (50 mg/mL)', 'Ampola 500 mg/2 mL (250 mg/mL)']),
  'Amiodarona': inj(['Ampola 150 mg/3 mL (50 mg/mL)']),
  'Ampicilina': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó']),
  'Ampicilina/Sulbactam': inj(['Frasco-ampola 1 g/0,5 g, pó', 'Frasco-ampola 2 g/1 g, pó']),
  'Anidulafungina': inj(['Frasco-ampola 100 mg, pó']),
  'Alteplase': reme(['Frasco-ampola 10 mg, pó', 'Frasco-ampola 20 mg, pó', 'Frasco-ampola 50 mg, pó']),
  'Aztreonam': reme(['Frasco-ampola 1 g, pó']),
  'Azitromicina': inj(['Frasco-ampola 500 mg, pó']),
  'Cefazolina': inj(['Frasco-ampola 1 g, pó']),
  'Cefepime': inj(['Frasco-ampola 1 g, pó', 'Frasco-ampola 2 g, pó']),
  'Cefotaxima': inj(['Frasco-ampola 1 g, pó']),
  'Ceftazidima': inj(['Frasco-ampola 1 g, pó', 'Frasco-ampola 2 g, pó']),
  'Ceftazidima/Avibactam': padrao(['Frasco-ampola 2 g/0,5 g, pó']),
  'Ceftolozano/Tazobactam': padrao(['Frasco-ampola 1 g/0,5 g, pó']),
  'Ceftriaxona': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó', 'Frasco-ampola 2 g, pó']),
  'Cefuroxima': inj(['Frasco-ampola 750 mg, pó', 'Frasco-ampola 1,5 g, pó']),
  'Ciprofloxacino': inj(['Bolsa 200 mg/100 mL (2 mg/mL)', 'Bolsa 400 mg/200 mL (2 mg/mL)']),
  'Clindamicina': inj(['Ampola 300 mg/2 mL (150 mg/mL)', 'Ampola 600 mg/4 mL (150 mg/mL)']),
  'Daptomicina': inj(['Frasco-ampola 350 mg, pó', 'Frasco-ampola 500 mg, pó']),
  'Caspofungina': reme(['Frasco-ampola 70 mg, pó']),
  'Doxiciclina': inj(['Frasco-ampola 100 mg, pó']),
  'Ertapenem': inj(['Frasco-ampola 1 g, pó']),
  'Fluconazol': inj(['Bolsa 200 mg/100 mL (2 mg/mL)', 'Bolsa 400 mg/200 mL (2 mg/mL)']),
  'Ganciclovir': inj(['Frasco-ampola 500 mg, pó']),
  'Gentamicina': inj(['Ampola 20 mg/2 mL (10 mg/mL)', 'Ampola 80 mg/2 mL (40 mg/mL)']),
  'Imipenem/Cilastatina': inj(['Frasco-ampola 500 mg/500 mg, pó']),
  'Levofloxacino': inj(['Bolsa 500 mg/100 mL (5 mg/mL)', 'Bolsa 750 mg/150 mL (5 mg/mL)']),
  'Linezolida': inj(['Bolsa 600 mg/300 mL (2 mg/mL)']),
  'Meropenem': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó']),
  'Metronidazol': inj(['Bolsa 500 mg/100 mL (5 mg/mL)']),
  'Micafungina': inj(['Frasco-ampola 50 mg, pó', 'Frasco-ampola 100 mg, pó']),
  'Moxifloxacino': inj(['Bolsa 400 mg/250 mL (1,6 mg/mL)']),
  'Oxacilina': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó']),
  'Piperacilina/Tazobactam': inj(['Frasco-ampola 2 g/0,25 g, pó', 'Frasco-ampola 4 g/0,5 g, pó']),
  'Polimixina B': padrao(['Frasco-ampola 500.000 UI, pó']),
  'Colistina': padrao(['Frasco-ampola 1.000.000 UI de colistimetato, pó', 'Frasco-ampola 2.000.000 UI de colistimetato, pó']),
  'Sulfametoxazol/Trimetoprim': inj(['Ampola 400 mg/80 mg em 5 mL (80/16 mg/mL)']),
  'Teicoplanina': inj(['Frasco-ampola 200 mg, pó', 'Frasco-ampola 400 mg, pó']),
  'Tigeciclina': inj(['Frasco-ampola 50 mg, pó']),
  'Tobramicina': inj(['Ampola 80 mg/2 mL (40 mg/mL)']),
  'Vancomicina': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó']),
  'Diazepam': inj(['Ampola 10 mg/2 mL (5 mg/mL)']),
  'Atracúrio': reme(['Ampola 25 mg/2,5 mL (10 mg/mL)']),
  'Biperideno': reme(['Ampola 5 mg/1 mL (5 mg/mL)']),
  'Diclofenaco': inj(['Ampola 75 mg/3 mL (25 mg/mL)']),
  'Desmopressina': inj(['Ampola 4 mcg/1 mL (4 mcg/mL)']),
  'Fenitoína': inj(['Ampola 250 mg/5 mL (50 mg/mL)']),
  'Flumazenil': inj(['Ampola 0,5 mg/5 mL (0,1 mg/mL)']),
  'Fenobarbital': inj(['Ampola 200 mg/2 mL (100 mg/mL)']),
  'Lacosamida': inj(['Frasco-ampola 200 mg/20 mL (10 mg/mL)']),
  'Levetiracetam': inj(['Frasco-ampola 500 mg/5 mL (100 mg/mL)']),
  'Ácido valproico': inj(['Ampola 400 mg/4 mL (100 mg/mL)']),
  'Etomidato': inj(['Ampola 20 mg/10 mL (2 mg/mL)']),
  'Remifentanil': inj(['Frasco-ampola 1 mg, pó', 'Frasco-ampola 2 mg, pó', 'Frasco-ampola 5 mg, pó']),
  'Sufentanila': reme(['Ampola 10 mcg/2 mL (5 mcg/mL)']),
  'Suxametônio': reme(['Frasco-ampola 100 mg, pó']),
  'Sugamadex': reme(['Frasco-ampola 200 mg/2 mL (100 mg/mL)']),
  'Neostigmina': reme(['Ampola 0,5 mg/1 mL (0,5 mg/mL)']),
  'Dantroleno': reme(['Frasco-ampola 20 mg, pó']),
  'Rocurônio': {opcoes:['Ampola 50 mg/5 mL (10 mg/mL)'],fonte:MEDICAMENTOS_IOT},
  'Cisatracúrio': {opcoes:['Ampola 10 mg/5 mL (2 mg/mL)', 'Ampola 20 mg/10 mL (2 mg/mL)'],fonte:MEDICAMENTOS_IOT},
  'Pancurônio': inj(['Ampola 2 mg/mL']),
  'Fentanil': inj(['Ampola 100 mcg/2 mL (50 mcg/mL)', 'Frasco-ampola 500 mcg/10 mL (50 mcg/mL)']),
  'Midazolam': inj(['Ampola 5 mg/5 mL (1 mg/mL)', 'Ampola 15 mg/3 mL (5 mg/mL)', 'Ampola 50 mg/10 mL (5 mg/mL)']),
  'Milrinona': inj(['Ampola 10 mg/10 mL (1 mg/mL)']),
  'Morfina': inj(['Ampola 2 mg/2 mL (1 mg/mL)', 'Ampola 10 mg/1 mL (10 mg/mL)']),
  'N-acetilcisteína': inj(['Ampola 300 mg/3 mL (100 mg/mL)']),
  'Naloxona': inj(['Ampola 0,4 mg/1 mL (0,4 mg/mL)']),
  'Propofol': inj(['Ampola 200 mg/20 mL (10 mg/mL)', 'Frasco-ampola 500 mg/50 mL (10 mg/mL)', 'Frasco-ampola 1 g/50 mL (20 mg/mL)']),
  'Cetamina': manual(['Escetamina/dextrocetamina: ampola 100 mg/2 mL (50 mg/mL)', 'Escetamina/dextrocetamina: frasco-ampola 500 mg/10 mL (50 mg/mL)']),
  'Dexmedetomidina': inj(['Ampola 200 mcg/2 mL (100 mcg/mL)']),
  'Noradrenalina': inj(['Ampola 4 mg/4 mL (1 mg/mL de base; 2 mg/mL de hemitartarato)']),
  'Adrenalina': inj(['Ampola 1 mg/1 mL (1 mg/mL)']),
  'Dobutamina': inj(['Ampola 250 mg/20 mL (12,5 mg/mL)']),
  'Efedrina': reme(['Ampola 50 mg/1 mL (50 mg/mL)']),
  'Metaraminol': reme(['Ampola 10 mg/1 mL (10 mg/mL)']),
  'Dopamina': inj(['Ampola 50 mg/10 mL (5 mg/mL)', 'Ampola 200 mg/5 mL (40 mg/mL)']),
  'Vasopressina': inj(['Ampola 20 UI/1 mL (20 UI/mL)']),
  'Nitroprussiato de sódio': manual(['Ampola 50 mg/2 mL (25 mg/mL), solução', 'Frasco-ampola 50 mg, pó + diluente 2 mL']),
  'Nitroglicerina': inj(['Ampola 25 mg/5 mL (5 mg/mL)', 'Ampola 50 mg/10 mL (5 mg/mL)']),
  'Hidralazina': inj(['Ampola 20 mg/1 mL (20 mg/mL)']),
  'Labetalol': inj(['Ampola 5 mg/mL']),
  'Verapamil': inj(['Ampola 5 mg/2 mL (2,5 mg/mL)']),
  'Diltiazem': inj(['Frasco-ampola 25 mg, pó']),
  'Furosemida': inj(['Ampola 20 mg/2 mL (10 mg/mL)']),
  'Metoprolol': inj(['Ampola 5 mg/5 mL (1 mg/mL)']),
  'Insulina regular': inj(['Frasco 100 UI/mL, solução injetável']),
  'Insulina NPH': inj(['Frasco 100 UI/mL, suspensão injetável']),
  'Manitol': reme(['Bolsa ou frasco 50 g/250 mL (200 mg/mL; 20%)']),
  'Glucagon': reme(['Frasco-ampola 1 mg, pó + seringa com diluente']),
  'Lidocaína sem vasoconstritor': reme(['Frasco-ampola 400 mg/20 mL (20 mg/mL; 2%)']),
  'Bupivacaína': reme(['Ampola 20 mg/4 mL (5 mg/mL), isobárica', 'Frasco-ampola 100 mg/20 mL (5 mg/mL)', 'Ampola 4 mL (5 mg/mL de bupivacaína + 80 mg/mL de glicose), hiperbárica']),
  'Glicose 50%': inj(['Ampola 10 mL (500 mg/mL)', 'Ampola 20 mL (500 mg/mL)']),
  'Bicarbonato de sódio': inj(['Ampola 8,4% (1 mEq/mL)']),
  'Cloreto de potássio': inj(['Ampola 10% 10 mL (100 mg/mL; aprox. 1,34 mEq/mL)', 'Ampola 19,1% 10 mL (191 mg/mL; aprox. 2,56 mEq/mL)']),
  'Sulfato de magnésio': inj(['Ampola 10% 10 mL (100 mg/mL)', 'Ampola 50% 10 mL (500 mg/mL)', 'Solução 20% (200 mg/mL), apresentação personalizada: informar volume da embalagem']),
  'Gluconato de cálcio': inj(['Ampola 10% — 1 g/10 mL (100 mg/mL)']),
  'Omeprazol': inj(['Frasco-ampola 40 mg, pó']),
  'Aminofilina': reme(['Ampola 240 mg/10 mL (24 mg/mL)']),
  'Salbutamol': reme(['Ampola 0,5 mg/1 mL (0,5 mg/mL)']),
  'Octreotida': reme(['Ampola 0,1 mg/1 mL (0,1 mg/mL)']),
  'Ocitocina': reme(['Ampola 5 UI/1 mL (5 UI/mL)']),
  'Metilergometrina': reme(['Ampola 0,2 mg/1 mL (0,2 mg/mL)']),
  'Tiopental': reme(['Frasco-ampola 500 mg, pó']),
  'Pantoprazol': inj(['Frasco-ampola 40 mg, pó']),
  'Metoclopramida': inj(['Ampola 10 mg/2 mL (5 mg/mL)']),
  'Ondansetrona': inj(['Ampola 4 mg/2 mL (2 mg/mL)', 'Ampola 8 mg/4 mL (2 mg/mL)']),
  'Enoxaparina': inj(['Seringa 20 mg/0,2 mL (100 mg/mL)', 'Seringa 40 mg/0,4 mL (100 mg/mL)', 'Seringa 60 mg/0,6 mL (100 mg/mL)', 'Seringa 80 mg/0,8 mL (100 mg/mL)']),
  'Heparina não fracionada': inj(['Ampola 5.000 UI/0,25 mL (20.000 UI/mL), uso SC', 'Frasco-ampola 25.000 UI/5 mL (5.000 UI/mL)']),
  'Hidrocortisona': inj(['Frasco-ampola 100 mg, pó', 'Frasco-ampola 500 mg, pó']),
  'Metilprednisolona (succinato)': inj(['Frasco-ampola 500 mg, pó liofilizado + diluente']),
  'Dexametasona': inj(['Ampola 4 mg/mL', 'Ampola 10 mg/2,5 mL (4 mg/mL)']),
  'Haloperidol': inj(['Ampola 5 mg/1 mL (5 mg/mL)']),
  'Clorpromazina': reme(['Ampola 25 mg/5 mL (5 mg/mL)']),
  'Prometazina': reme(['Ampola 50 mg/2 mL (25 mg/mL)']),
  'Bromoprida': reme(['Ampola 10 mg/2 mL (5 mg/mL)']),
  'Butilbrometo de escopolamina': reme(['Ampola 20 mg/1 mL (20 mg/mL)']),
  'Dimenidrinato + piridoxina + glicose + frutose': reme(['Ampola 10 mL (30 mg + 50 mg + 1000 mg + 1000 mg/10 mL)']),
  'Nalbufina': reme(['Ampola 10 mg/1 mL (10 mg/mL)']),
  'Metadona': {opcoes:['Ampola 10 mg/1 mL (10 mg/mL)'],fonte:DOR_CRONICA_DF},
  'Codeína': {opcoes:['Ampola 60 mg/2 mL (30 mg/mL)'],fonte:DOR_CRONICA_DF},
  'Dipirona': inj(['Ampola 1 g/2 mL (500 mg/mL)', 'Ampola 2,5 g/5 mL (500 mg/mL)']),
  'Parecoxibe': reme(['Frasco-ampola 40 mg, pó']),
  'Tenoxicam': reme(['Frasco-ampola 20 mg, pó']),
  'Ácido ascórbico': reme(['Ampola 500 mg/5 mL (100 mg/mL)']),
  'Fitomenadiona': reme(['Ampola 10 mg/1 mL (10 mg/mL), formulação intramuscular']),
  'Protamina': reme(['Ampola 50 mg/5 mL (10 mg/mL)']),
  'Mesna': reme(['Ampola 400 mg/4 mL (100 mg/mL)']),
  'Cimetidina': reme(['Ampola 300 mg/2 mL (150 mg/mL)']),
  'Tramadol': inj(['Ampola 50 mg/1 mL (50 mg/mL)', 'Ampola 100 mg/2 mL (50 mg/mL)']),
  'Paracetamol': inj(['Bolsa 1 g/100 mL (10 mg/mL)']),
  'Soro fisiológico 0,9%': {opcoes:['Ampola 10 mL','Ampola 20 mL','Bolsa 100 mL','Frasco 250 mL','Bolsa 500 mL','Frasco 500 mL','Bolsa 1000 mL'],fonte:'https://www.cristalia.com.br/produtos?L=s'},
  'Soro glicosado 5%': {opcoes:['Bolsa 50 mL','Bolsa 100 mL','Bolsa 250 mL','Frasco 250 mL','Bolsa 500 mL','Frasco 500 mL','Bolsa 1000 mL','Frasco 1000 mL'],fonte:'https://www.cristalia.com.br/produtos?L=s'},
  'Soro glicosado 10%': {opcoes:['Bolsa 250 mL','Frasco 250 mL','Bolsa 500 mL','Frasco 500 mL','Bolsa 1000 mL','Frasco 1000 mL'],fonte:'https://www.cristalia.com.br/produtos?L=s'},
  'Glicose 25%': {opcoes:['Ampola 10 mL (250 mg/mL)'],fonte:'https://halexistar.com.br/produto/solucao-de-glicose-25-e-50/'},
  'Ringer lactato': {opcoes:['Bolsa 250 mL','Bolsa 500 mL','Bolsa 1000 mL'],fonte:'https://halexistar.com.br/produto/ringer-com-lactato/'},
  'Ringer simples': {opcoes:['Bolsa 500 mL','Bolsa 1000 mL'],fonte:'https://halexistar.com.br/bulas/'},
  'Soro glicofisiológico': {opcoes:['Frasco 250 mL','Frasco 500 mL','Frasco 1000 mL'],fonte:'https://www.cristalia.com.br/novo_ajax/busca_produtos.php'},
  'Cloreto de sódio': {opcoes:['Ampola 0,9% 10 mL (9 mg/mL)','Ampola 0,9% 20 mL (9 mg/mL)','Ampola 10% 10 mL (100 mg/mL)','Ampola 20% 10 mL (200 mg/mL)','Ampola 20% 20 mL (200 mg/mL)'],fonte:'https://halexistar.com.br/produto/solucao-de-cloreto-de-sodio-09-10-e-20/'},
  'Albumina humana 20%': {opcoes:['Frasco-ampola 10 mL (2 g)','Frasco-ampola 50 mL (10 g)','Frasco-ampola 100 mL (20 g)'],fonte:'https://www.blau.com/produtos/todos-os-produtos/hemoderivados/'},
  'Albumina humana 5%': {opcoes:['Frasco-ampola 50 mL (2,5 g)','Frasco-ampola 250 mL (12,5 g)','Frasco-ampola 500 mL (25 g)'],fonte:'https://www.grifols.com/en/albutein'},
  'Albumina humana 25%': {opcoes:['Frasco-ampola 50 mL (12,5 g)','Frasco-ampola 100 mL (25 g)'],fonte:'https://www.grifols.com/en/albutein'},
}

const normalizar = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/[^A-Z0-9]+/g,' ').trim()
const nomes = Object.keys(APRESENTACOES_INJETAVEIS).sort((a,b)=>b.length-a.length)
const aliases: Record<string,string> = {
 NIPRIDE:'Nitroprussiato de sódio', TRIDIL:'Nitroglicerina', NORA:'Noradrenalina', NOREPINEFRINA:'Noradrenalina',
 EPINEFRINA:'Adrenalina', FENTANILA:'Fentanil', PRECEDEX:'Dexmedetomidina', DORMONID:'Midazolam',
 KETAMINA:'Cetamina', ESCETAMINA:'Cetamina', DEXTROCETAMINA:'Cetamina', BUSCOPAN:'Butilbrometo de escopolamina',
 DRAMIN:'Dimenidrinato + piridoxina + glicose + frutose', PLASIL:'Metoclopramida', NOVALGINA:'Dipirona',
 PHENERGAN:'Prometazina',
 HNF:'Heparina não fracionada', HEPARINA:'Heparina não fracionada', ENOXA:'Enoxaparina', CLEXANE:'Enoxaparina',
 SF:'Soro fisiológico 0,9%', 'SF 0 9':'Soro fisiológico 0,9%', 'SORO FISIOLOGICO':'Soro fisiológico 0,9%',
 'SG 5':'Soro glicosado 5%', 'SG5':'Soro glicosado 5%', 'SG 10':'Soro glicosado 10%', 'SG10':'Soro glicosado 10%',
 NACL:'Cloreto de sódio', KCL:'Cloreto de potássio', 'MGSO4':'Sulfato de magnésio', ALBUMINA:'Albumina humana 20%',
 'RL':'Ringer lactato', 'RINGER COM LACTATO':'Ringer lactato',
}
export function apresentacoesParaMedicamento(texto:string): Apresentacoes | undefined {
 // O texto de uma prescrição oral não deve receber sugestões de ampolas do mesmo fármaco.
 if(/\b(?:VO|ORAL|SNE|SNG|GOTAS|COMPRIMIDOS?|C[ÁA]PSULAS?)\b/i.test(texto)&&!/\b(?:EV|IV|IM|SC)\b/i.test(texto))return undefined
 const valor=normalizar(texto.replace(/^(?:ANTIBI[ÓO]TICO|ANTIMICROBIANO)\s*:\s*/i,''))
 const apelido=Object.keys(aliases).sort((a,b)=>b.length-a.length).find(a=>valor===a||valor.startsWith(a+' '))
 if(/^HEPARINA\s+(?:FRACIONADA|(?:DE\s+)?BAIXO\s+PESO)\b/.test(valor))return undefined
 if(/^ALBUMINA\b/.test(valor)){const percentual=valor.match(/\b(5|20|25)(?:\s|$)/)?.[1];if(percentual)return APRESENTACOES_INJETAVEIS['Albumina humana '+percentual+'%']}
 if(apelido)return APRESENTACOES_INJETAVEIS[aliases[apelido]]
 const nome=nomes.find(n=>valor===normalizar(n)||valor.startsWith(normalizar(n)+' '))
 return nome ? APRESENTACOES_INJETAVEIS[nome] : undefined
}
export function opcoesApresentacoes(texto:string, atual:string): string[] {
 const disponiveis=apresentacoesParaMedicamento(texto)?.opcoes||[]
 return atual&&!disponiveis.includes(atual)?[...disponiveis,atual]:[...disponiveis]
}

