// Apresentação de estoque, não dose prescrita. A disponibilidade depende do fabricante e da farmácia local.
// Fonte principal (apresentações injetáveis): Secretaria de Saúde do DF, Guia de Injetáveis, 2ª ed., 2025.
// Para itens não cobertos pelo guia, não inferir concentração a partir de uma dose habitual.
export const GUIA_INJETAVEIS = 'https://www.saude.df.gov.br/documents/37101/0/Formatacao_Manual_Injetaveis_FINAL_ABRIL2025-07-05-25.pdf/cfce3f0e-a8c0-88e8-e71f-9ded9e052835?t=1746619798361'
export const RENAME = 'https://bvsms.saude.gov.br/bvs/publicacoes/relacao_nacional_medicamentos_2024_2ed.pdf'
const PADRAO_DESCRITIVO='https://bvsms.saude.gov.br/bvs/publicacoes/padrao_descritivo_medicamentos_saude_2ed.pdf'
const MEDICAMENTOS_IOT='https://www.gov.br/saude/pt-br/composicao/sectics/daf/cbaf/acoes-covid-19/intubacao-orotraqueal'

type Apresentacoes = { opcoes: readonly string[]; fonte: string }
const inj = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: GUIA_INJETAVEIS})
const padrao = (opcoes: string[]): Apresentacoes => ({opcoes, fonte: PADRAO_DESCRITIVO})

// Concentração da solução original e volume da ampola, quando documentados. Pó liofilizado
// é identificado pelo conteúdo do frasco; sua concentração após reconstituição depende do preparo.
export const APRESENTACOES_INJETAVEIS: Record<string, Apresentacoes> = {
  'Aciclovir': inj(['Frasco-ampola 250 mg, pó liofilizado', 'Frasco-ampola 500 mg, pó liofilizado']),
  'Anfotericina B': padrao(['Frasco-ampola 50 mg, desoxicolato (convencional)', 'Frasco-ampola 50 mg, lipossomal — formulação diferente']),
  'Amicacina': inj(['Ampola 100 mg/2 mL (50 mg/mL)', 'Ampola 500 mg/2 mL (250 mg/mL)']),
  'Amiodarona': inj(['Ampola 150 mg/3 mL (50 mg/mL)']),
  'Ampicilina': inj(['Frasco-ampola 500 mg, pó', 'Frasco-ampola 1 g, pó']),
  'Ampicilina/Sulbactam': inj(['Frasco-ampola 1 g/0,5 g, pó', 'Frasco-ampola 2 g/1 g, pó']),
  'Anidulafungina': inj(['Frasco-ampola 100 mg, pó']),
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
  'Desmopressina': inj(['Ampola 4 mcg/1 mL (4 mcg/mL)']),
  'Fenitoína': inj(['Ampola 250 mg/5 mL (50 mg/mL)']),
  'Fenobarbital': inj(['Ampola 200 mg/2 mL (100 mg/mL)']),
  'Lacosamida': inj(['Frasco-ampola 200 mg/20 mL (10 mg/mL)']),
  'Levetiracetam': inj(['Frasco-ampola 500 mg/5 mL (100 mg/mL)']),
  'Ácido valproico': inj(['Ampola 400 mg/4 mL (100 mg/mL)']),
  'Etomidato': inj(['Ampola 20 mg/10 mL (2 mg/mL)']),
  'Remifentanil': inj(['Frasco-ampola 1 mg, pó', 'Frasco-ampola 2 mg, pó', 'Frasco-ampola 5 mg, pó']),
  'Rocurônio': {opcoes:['Ampola 50 mg/5 mL (10 mg/mL)'],fonte:MEDICAMENTOS_IOT},
  'Cisatracúrio': {opcoes:['Ampola 10 mg/5 mL (2 mg/mL)', 'Ampola 20 mg/10 mL (2 mg/mL)'],fonte:MEDICAMENTOS_IOT},
  'Pancurônio': inj(['Ampola 2 mg/mL']),
  'Fentanil': inj(['Ampola 100 mcg/2 mL (50 mcg/mL)', 'Frasco-ampola 500 mcg/10 mL (50 mcg/mL)']),
  'Midazolam': inj(['Ampola 5 mg/5 mL (1 mg/mL)', 'Ampola 15 mg/3 mL (5 mg/mL)', 'Ampola 50 mg/10 mL (5 mg/mL)']),
  'Morfina': inj(['Ampola 2 mg/2 mL (1 mg/mL)', 'Ampola 10 mg/1 mL (10 mg/mL)']),
  'Propofol': inj(['Ampola 200 mg/20 mL (10 mg/mL)', 'Frasco-ampola 500 mg/50 mL (10 mg/mL)', 'Frasco-ampola 1 g/50 mL (20 mg/mL)']),
  'Cetamina': inj(['Ampola 50 mg/mL', 'Ampola 10 mg/mL']),
  'Dexmedetomidina': inj(['Ampola 200 mcg/2 mL (100 mcg/mL)']),
  'Noradrenalina': inj(['Ampola 4 mg/4 mL (1 mg/mL de base; 2 mg/mL de hemitartarato)']),
  'Adrenalina': inj(['Ampola 1 mg/1 mL (1 mg/mL)']),
  'Dobutamina': inj(['Ampola 250 mg/20 mL (12,5 mg/mL)']),
  'Dopamina': inj(['Ampola 200 mg/5 mL (40 mg/mL)']),
  'Vasopressina': inj(['Ampola 20 UI/1 mL (20 UI/mL)']),
  'Nitroprussiato de sódio': inj(['Frasco-ampola 50 mg, pó']),
  'Nitroglicerina': inj(['Ampola 25 mg/5 mL (5 mg/mL)', 'Ampola 50 mg/10 mL (5 mg/mL)']),
  'Hidralazina': inj(['Ampola 20 mg/1 mL (20 mg/mL)']),
  'Labetalol': inj(['Ampola 5 mg/mL']),
  'Verapamil': inj(['Ampola 5 mg/2 mL (2,5 mg/mL)']),
  'Diltiazem': inj(['Frasco-ampola 25 mg, pó']),
  'Furosemida': inj(['Ampola 20 mg/2 mL (10 mg/mL)']),
  'Metoprolol': inj(['Ampola 5 mg/5 mL (1 mg/mL)']),
  'Insulina regular': inj(['Frasco 100 UI/mL, solução injetável']),
  'Insulina NPH': inj(['Frasco 100 UI/mL, suspensão injetável']),
  'Glicose 50%': inj(['Ampola 10 mL (500 mg/mL)', 'Ampola 20 mL (500 mg/mL)']),
  'Bicarbonato de sódio': inj(['Ampola 8,4% (1 mEq/mL)']),
  'Cloreto de potássio': inj(['Ampola 10% (aprox. 1,34 mEq/mL)', 'Ampola 19,1% (aprox. 2,56 mEq/mL)']),
  'Sulfato de magnésio': inj(['Ampola 10% (100 mg/mL)', 'Ampola 50% (500 mg/mL)']),
  'Gluconato de cálcio': inj(['Ampola 10% — 1 g/10 mL (100 mg/mL)']),
  'Omeprazol': inj(['Frasco-ampola 40 mg, pó']),
  'Pantoprazol': inj(['Frasco-ampola 40 mg, pó']),
  'Metoclopramida': inj(['Ampola 10 mg/2 mL (5 mg/mL)']),
  'Ondansetrona': inj(['Ampola 4 mg/2 mL (2 mg/mL)', 'Ampola 8 mg/4 mL (2 mg/mL)']),
  'Enoxaparina': inj(['Seringa 20 mg/0,2 mL (100 mg/mL)', 'Seringa 40 mg/0,4 mL (100 mg/mL)', 'Seringa 60 mg/0,6 mL (100 mg/mL)', 'Seringa 80 mg/0,8 mL (100 mg/mL)']),
  'Heparina não fracionada': inj(['Frasco-ampola 25.000 UI/5 mL (5.000 UI/mL)']),
  'Hidrocortisona': inj(['Frasco-ampola 100 mg, pó', 'Frasco-ampola 500 mg, pó']),
  'Dexametasona': inj(['Ampola 4 mg/mL', 'Ampola 10 mg/2,5 mL (4 mg/mL)']),
  'Haloperidol': inj(['Ampola 5 mg/1 mL (5 mg/mL)']),
  'Dipirona': inj(['Ampola 1 g/2 mL (500 mg/mL)', 'Ampola 2,5 g/5 mL (500 mg/mL)']),
  'Tramadol': inj(['Ampola 50 mg/1 mL (50 mg/mL)', 'Ampola 100 mg/2 mL (50 mg/mL)']),
  'Paracetamol': inj(['Bolsa 1 g/100 mL (10 mg/mL)']),
}

const normalizar = (s:string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/[^A-Z0-9]+/g,' ').trim()
const nomes = Object.keys(APRESENTACOES_INJETAVEIS).sort((a,b)=>b.length-a.length)
export function apresentacoesParaMedicamento(texto:string): Apresentacoes | undefined {
 // O texto de uma prescrição oral não deve receber sugestões de ampolas do mesmo fármaco.
 if(/\b(?:VO|ORAL|SNE|SNG|GOTAS|COMPRIMIDOS?|C[ÁA]PSULAS?)\b/i.test(texto)&&!/\b(?:EV|IV|IM|SC)\b/i.test(texto))return undefined
 const valor=normalizar(texto.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,''))
 const nome=nomes.find(n=>valor===normalizar(n)||valor.startsWith(normalizar(n)+' '))
 return nome ? APRESENTACOES_INJETAVEIS[nome] : undefined
}
export function opcoesApresentacoes(texto:string, atual:string): string[] {
 const disponiveis=apresentacoesParaMedicamento(texto)?.opcoes||[]
 return atual&&!disponiveis.includes(atual)?[...disponiveis,atual]:[...disponiveis]
}
