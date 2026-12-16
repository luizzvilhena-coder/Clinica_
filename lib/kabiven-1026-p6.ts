// Bula profissional brasileira da Fresenius Kabi, pp. 2–3 e 12.
// As quantidades são da bolsa inteira após mistura, não de um litro.
export const KABIVEN_1026 = {
  id: 'kabiven-1026',
  nome: 'Kabiven 1026 mL · 900 kcal',
  volume: 1026, kcal: 900, kcalNaoProteicas: 800, proteina: 34, nitrogenio: 5.4, glicose: 100, lipidos: 40,
  camarasMl: {glicose: 526, aminoacidos: 300, lipidos: 200},
  eletrolitosMmol: {Sódio: 32, Potássio: 24, Magnésio: 4, Cálcio: 2, Fosfato: 10, Sulfato: 4, Cloreto: 46, Acetato: 39},
  aminoacidosG: {
    Alanina: 4.8, Arginina: 3.4, 'Ácido aspártico': 1, 'Ácido glutâmico': 1.7,
    Glicina: 2.4, Histidina: 2, Isoleucina: 1.7, Leucina: 2.4, Lisina: 2.7,
    Metionina: 1.7, Fenilalanina: 2.4, Prolina: 2, Serina: 1.4, Treonina: 1.7,
    Triptofana: 0.57, Tirosina: 0.07, Levovalina: 2.2,
  },
  maxMlKgH: 2.6, maxMlKgDia: 40,
  fonte: 'https://www.fresenius-kabi.com/content/dam/fresenius-kabi/br/documents/bulas/medicamentos/Kabiven%C2%AE%20Kabiven%C2%AE%20Peripheral%20%28glicose%20e%20poliamino%C3%A1cidos%20e%20emuls%C3%A3o%20lip%C3%ADdica%29%20-%20Bula%20Profissional%20de%20Sa%C3%BAde%20%28361%20KB%29.pdf.coredownload.inline.pdf#page=2',
} as const

const b = KABIVEN_1026
export const ROTULO_KABIVEN = b.nome+' · via central'
export const RESUMO_KABIVEN = ROTULO_KABIVEN+' · por bolsa '+b.proteina+' g de aminoácidos, '+b.glicose+' g de glicose e '+b.lipidos+' g de lipídios'

// Áreas livres das fichas. No Humberto o nome da bolsa já fica em referenciaPadrao.
export function linhasFichaKabivenP6(pinotti:boolean){
  const sais = Object.entries(b.eletrolitosMmol).map(([nome,n])=>nome+' '+n).join(' · ')
  return [
    ...(pinotti ? [{x:31,y:81,w:790,tamanho:11,texto:RESUMO_KABIVEN}] : []),
    {x:pinotti?31:54,y:pinotti?95:718,w:pinotti?790:477,tamanho:9,texto:'Eletrólitos por bolsa (mmol) · '+sais},
  ]
}

const campoMistura = /^(?:np-|npt-kcal-|volumeTotal-|componente-|obs-|outrosDescricao$|padrao21$|padrao31$|diabete$|nefro$)/
export function campoFixoKabivenP6(nome:string){
  return campoMistura.test(nome)||['viaCentral','viaPeriferica','volumeFinal','referenciaPadrao','calorias','proteinas'].includes(nome)
}

export function fichaKabivenP6(valores:Record<string,string>,pinotti:boolean):Record<string,string>{
  if(valores.viaPeriferica)throw new Error('Kabiven 1026 mL requer via central. Confira a via de infusão.')
  const v={...valores}
  for(const nome of Object.keys(v))if(campoMistura.test(nome))v[nome]=''
  if(v.padraoParenteral!==b.id){
    v.gotejamento=''
    v.bolsasDia=''
  }
  v.padraoParenteral=b.id
  v.viaCentral='Yes'
  v.viaPeriferica=''
  if(!pinotti){
    v.volumeFinal=String(b.volume)
    v.referenciaPadrao=RESUMO_KABIVEN
  }
  return v
}

export function sairDaKabivenP6(valores:Record<string,string>):Record<string,string>{
  if(valores.padraoParenteral!==b.id)return valores
  return {...valores,padraoParenteral:'',referenciaPadrao:'',volumeFinal:'',bolsasDia:'',gotejamento:'',calorias:'',proteinas:'',viaCentral:''}
}
