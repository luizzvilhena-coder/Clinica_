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

// O seletor de plantão não deve atribuir a outra unidade um formulário pré-impresso.
export const CNES_MACEDO_P6='4635612'
export const LOCAIS_PLANTAO_P6=[
 {...HOSPITAIS_DOCUMENTOS[0],local:'Mário Pinotti'},
 {...HOSPITAIS_DOCUMENTOS[1],local:'Humberto Maradei Pereira (Guamá)'},
 {cnes:CNES_MACEDO_P6,nome:'HPS Roberto Macedo',local:'HPS Roberto Macedo',rotulo:'HPS Roberto Macedo'}
] as const
export function localPlantaoP6(nome:string){
 return nome===CNES_MACEDO_P6||/\b(?:roberto\s+macedo|hpsrm|psrm)\b/i.test(nome)?LOCAIS_PLANTAO_P6[2]:hospitalDocumento(nome)
}
