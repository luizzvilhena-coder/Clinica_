// Nomes cadastrais e CNES conferidos no DATASUS em 20/11/2026.
// https://cnes2.datasus.gov.br/cabecalho_reduzido.asp?VCod_Unidade=1501402337339
// https://cnes2.datasus.gov.br/Mod_Conjunto.asp?VCo_Unidade=1501402694778
export const HOSPITAIS_DOCUMENTOS = [
  { nome: 'HOSPITAL PRONTO SOCORRO MUNICIPAL MARIO PINOTTI', cnes: '2337339', endereco: 'Travessa 14 de Março, 500 — Umarizal, Belém/PA', rotulo: 'Mário Pinotti — Belém' },
  { nome: 'HPSM DR HUMBERTO MARADEI PEREIRA', cnes: '2694778', endereco: 'Passagem São Miguel, 100 — Guamá, Belém/PA', rotulo: 'PS do Guamá — Dr. Humberto Maradei Pereira' },
] as const

export function hospitalDocumento(nome: string) {
  const texto = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return HOSPITAIS_DOCUMENTOS.find(hospital => hospital.cnes === nome ||
    (hospital.cnes === '2337339' ? /pinotti|mario/.test(texto) : /guama|humberto|maradei/.test(texto)))
}
