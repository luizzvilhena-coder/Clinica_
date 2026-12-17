// Catálogo de registro por princípio ativo. Uma entrada aqui não habilita uma dose.
// Anvisa, listas A/B de referência + Ministério da Saúde (PCDT, elencos e uso especializado).
export const referenciasCatalogoP6={
 anvisa:'https://www.gov.br/anvisa/pt-br/setorregulado/regularizacao/medicamentos/medicamentos-de-referencia/lista-de-medicamentos-de-referencia',
 bulas:'https://consultas.anvisa.gov.br/#/bulario/',
 hiv:'https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/a/aids-hiv/medicamentos-antirretrovirais',
 hepatiteC:'https://portal.aids.gov.br/hepatite-c',
}
export const apresentacoesAnfoP6=['Anfotericina B lipossomal','Anfotericina B complexo lipídico','Anfotericina B desoxicolato'] as const
export const gruposAntiP6={
 'Antifúngicos sistêmicos':[
  ...apresentacoesAnfoP6,'Anidulafungina','Caspofungina','Fluconazol','Flucitosina','Griseofulvina',
  'Isavuconazol','Itraconazol','Micafungina','Posaconazol','Rezafungina','Terbinafina','Voriconazol'
 ],
 'Antifúngicos locais e outras apresentações':[
  'Amorolfina','Bifonazol','Butoconazol','Cetoconazol','Ciclopirox','Clotrimazol','Econazol',
  'Fenticonazol','Isoconazol','Miconazol','Naftifina','Natamicina','Nistatina','Oxiconazol',
  'Sertaconazol','Tioconazol','Tolnaftato','Tioconazol/Tinidazol','Miconazol/Metronidazol'
 ],
 'Antivirais · herpesvírus e CMV':[
  'Aciclovir','Cidofovir','Fanciclovir','Foscarnet','Ganciclovir','Letermovir','Maribavir','Penciclovir','Valaciclovir','Valganciclovir'
 ],
 'Antivirais · respiratórios e outros':[
  'Nirmatrelvir/Ritonavir','Oseltamivir','Rendesivir','Ribavirina','Zanamivir','Tecovirimat'
 ],
 'Antivirais · hepatites':[
  'Daclatasvir','Elbasvir/Grazoprevir','Entecavir','Glecaprevir/Pibrentasvir','Interferona alfa-2a peguilada','Interferona alfa-2b peguilada',
  'Ledipasvir/Sofosbuvir','Sofosbuvir','Sofosbuvir/Velpatasvir','Sofosbuvir/Velpatasvir/Voxilaprevir',
  'Tenofovir desoproxila (TDF)','Tenofovir alafenamida (TAF)'
 ],
 'Antirretrovirais e associações':[
  'Abacavir','Atazanavir','Cabotegravir','Darunavir','Dolutegravir','Efavirenz','Enfuvirtida','Entricitabina',
  'Etravirina','Fostensavir','Lamivudina','Lopinavir/Ritonavir','Maraviroque','Nevirapina','Raltegravir','Rilpivirina',
  'Ritonavir','Saquinavir','Zidovudina','Abacavir/Lamivudina','Bictegravir/Entricitabina/Tenofovir alafenamida',
  'Dolutegravir/Lamivudina (2 em 1)','Dolutegravir/Abacavir/Lamivudina','Tenofovir/Lamivudina (2 em 1)',
  'Tenofovir/Lamivudina/Efavirenz (3 em 1)','Tenofovir desoproxila/Entricitabina','Zidovudina/Lamivudina'
 ],
} as const
export const catalogoAntiP6=Object.values(gruposAntiP6).flat()
export type NomeAntiP6=typeof catalogoAntiP6[number]
export const sinonimosAntiP6:readonly (readonly [string,NomeAntiP6])[]=[
 ['AmBisome',apresentacoesAnfoP6[0]],['Anfotericina B liposomal',apresentacoesAnfoP6[0]],['Anfo B lipossomal',apresentacoesAnfoP6[0]],
 ['Anfotericina B (lipossomal)',apresentacoesAnfoP6[0]],['Anfotericina B lipossômica',apresentacoesAnfoP6[0]],
 ['Abelcet',apresentacoesAnfoP6[1]],['Complexo lipídico de anfotericina B',apresentacoesAnfoP6[1]],
 ['Anfotericina B (complexo lipídico)',apresentacoesAnfoP6[1]],['Anfo B complexo lipídico',apresentacoesAnfoP6[1]],
 ['Fungizone',apresentacoesAnfoP6[2]],['Anfotericina B convencional',apresentacoesAnfoP6[2]],
 ['Anfotericina B (desoxicolato)',apresentacoesAnfoP6[2]],['Anfotericina B deoxicolato',apresentacoesAnfoP6[2]],
 ['Desoxicolato de anfotericina B',apresentacoesAnfoP6[2]],['Anfo B desoxicolato',apresentacoesAnfoP6[2]],
 ['Diflucan','Fluconazol'],['Vfend','Voriconazol'],['Cresemba','Isavuconazol'],['Isavuconazônio','Isavuconazol'],
 ['Sporanox','Itraconazol'],['Noxafil','Posaconazol'],['5-flucitosina','Flucitosina'],['5-FC','Flucitosina'],
 ['Mycamine','Micafungina'],['Cancidas','Caspofungina'],['Ecalta','Anidulafungina'],['Rezzayo','Rezafungina'],
 ['Valtrex','Valaciclovir'],['Famciclovir','Fanciclovir'],['Foscarnete','Foscarnet'],['Valcyte','Valganciclovir'],
 ['Cymevene','Ganciclovir'],['Privymtra','Letermovir'],['Livtencity','Maribavir'],['Tamiflu','Oseltamivir'],
 ['Veklury','Rendesivir'],['Remdesivir','Rendesivir'],['Paxlovid','Nirmatrelvir/Ritonavir'],
 ['Baraclude','Entecavir'],['Epclusa','Sofosbuvir/Velpatasvir'],['Vosevi','Sofosbuvir/Velpatasvir/Voxilaprevir'],
 ['Maviret','Glecaprevir/Pibrentasvir'],['Biktarvy','Bictegravir/Entricitabina/Tenofovir alafenamida'],
 ['TDF','Tenofovir desoproxila (TDF)'],['TAF','Tenofovir alafenamida (TAF)'],
 ['Velpatasvir/Sofosbuvir','Sofosbuvir/Velpatasvir'],['Sofosbuvir/Ledipasvir','Ledipasvir/Sofosbuvir'],
 ['Zepatier','Elbasvir/Grazoprevir'],['Harvoni','Ledipasvir/Sofosbuvir'],['Voxilaprevir/Velpatasvir/Sofosbuvir','Sofosbuvir/Velpatasvir/Voxilaprevir'],
 ['Tenofovir desoproxila','Tenofovir desoproxila (TDF)'],['Tenofovir alafenamida','Tenofovir alafenamida (TAF)'],
 ['Dolutegravir/Lamivudina','Dolutegravir/Lamivudina (2 em 1)'],['Dovato','Dolutegravir/Lamivudina (2 em 1)'],
 ['Tenofovir/Lamivudina','Tenofovir/Lamivudina (2 em 1)'],['Tenofovir/Lamivudina/Efavirenz','Tenofovir/Lamivudina/Efavirenz (3 em 1)'],
 ['Lamivudina/Zidovudina','Zidovudina/Lamivudina'],['Emtricitabina','Entricitabina'],['Truvada','Tenofovir desoproxila/Entricitabina'],
 ['Tenofovir/Entricitabina','Tenofovir desoproxila/Entricitabina'],['TDF/3TC','Tenofovir/Lamivudina (2 em 1)'],
 ['TDF/3TC/EFV','Tenofovir/Lamivudina/Efavirenz (3 em 1)'],['DTG/3TC','Dolutegravir/Lamivudina (2 em 1)'],
]
