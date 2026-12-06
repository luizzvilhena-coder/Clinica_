import type {LeitoState} from './uti'

// Referências gerais. Nenhum protocolo local ou cálculo transfusional é habilitado aqui.
export const HEMOCOMPONENTES_P6=[
 {id:'hemacias',nome:'Concentrado de hemácias',indicacao:'Reposição de capacidade de transporte de oxigênio na anemia, conforme avaliação clínica.',dados:'Hb e tendência, sintomas, sangramento e estabilidade hemodinâmica.',excecoes:'Hemorragia aguda, cardiopatias e hemoglobinopatias exigem avaliação específica. Hb isolada não determina dose nem volume.'},
 {id:'plaquetas',nome:'Plaquetas',indicacao:'Prevenção ou tratamento de sangramento relacionado a alterações das plaquetas, em situações selecionadas.',dados:'Contagem e função plaquetária, sangramento, causa e procedimentos.',excecoes:'Consumo imune ou trombótico e refratariedade exigem avaliação especializada.'},
 {id:'plasma',nome:'Plasma fresco congelado',indicacao:'Reposição de múltiplos fatores de coagulação em situações selecionadas.',dados:'Sangramento, coagulograma, causa da coagulopatia e alternativas.',excecoes:'Não usar apenas para expansão volêmica ou correção de exame isolado.'},
 {id:'crio',nome:'Crioprecipitado',indicacao:'Reposição de fibrinogênio em situações selecionadas.',dados:'Fibrinogênio, sangramento, contexto clínico e disponibilidade de tratamento específico.',excecoes:'Avaliar alternativas específicas com a hemoterapia; não generalizar a indicação para qualquer coagulopatia.'},
] as const
export type HemocomponenteP6=typeof HEMOCOMPONENTES_P6[number]
export const FONTE_HEMOCOMPONENTES_P6='https://bvsms.saude.gov.br/bvs/publicacoes/guia_uso_hemocomponentes_2ed.pdf'
export const MANUAL_DISPENSACAO_HEMOPA_P6='https://educapes.capes.gov.br/handle/capes/722029'
export const FONTE_PLAQUETAS_2025_P6='https://doi.org/10.1001/jama.2025.7529'
export const FONTE_HC_UFMG_2026_P6='https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-sudeste/hc-ufmg/saude/protocolos-assistenciais-hc-ufmg-ebserh/PRT_UHO_117_Transfusao_hemocomponentes_V03.pdf'
export const FONTE_AABB_P6='https://doi.org/10.1001/jama.2023.12914'
export const identificarHemocomponenteP6=(nome:string)=>HEMOCOMPONENTES_P6.find(h=>h.nome.toLocaleUpperCase('pt-BR')===nome.trim().toLocaleUpperCase('pt-BR'))
export function volumeHemocomponenteP6(texto:string):string|null{
 const valor=texto.trim()
 if(!/^\d+(?:[.,]\d+)?$/.test(valor))return null
 const n=Number(valor.replace(',','.'))
 return Number.isFinite(n)&&n>0?normalizarDecimalManualP6(valor):null
}
// Somente um volume manual explicitamente confirmado pode entrar no estado persistido e no PDF.
export function confirmarHemocomponenteP6(s:LeitoState,id:string,volume:string,index?:number):LeitoState{
 const produto=HEMOCOMPONENTES_P6.find(h=>h.id===id),ml=volumeHemocomponenteP6(volume)
 if(!produto||ml===null)return s
 const lista=[...s.prescManual]
 if(index!==undefined&&(index<0||index>=lista.length||!identificarHemocomponenteP6(lista[index])))return s
 const vazio=lista.findIndex(v=>!v.trim()),i=index??(vazio<0?lista.length:vazio)
 lista[i]=produto.nome.toLocaleUpperCase('pt-BR')
 if(!lista.some(v=>!v.trim()))lista.push('')
 return {...s,prescManual:lista,prescManualDetalhes:{...s.prescManualDetalhes,[i]:{dose:ml+' mL',via:'EV',camposAdministracaoSeparados:true}},prescManualMarcadores:{...s.prescManualMarcadores,[i]:{sos:false,acm:false}}}
}

// Aritmética decimal exata, sem escolher dose, copiar dados clínicos ou arredondar.
function normalizarDecimalManualP6(texto:string){
 const [inteiro,fracao='']=texto.replace(',','.').split('.')
 const i=inteiro.replace(/^0+(?=\d)/,''),f=fracao.replace(/0+$/,'')
 return i+(f?'.'+f:'')
}
export function multiplicarVolumeManualPfcP6(pesoDigitado:string,doseDigitada:string){
 const peso=volumeHemocomponenteP6(pesoDigitado),dose=volumeHemocomponenteP6(doseDigitada)
 if(peso===null||dose===null)return null
 const partes=(s:string)=>{const [i,f='']=s.split('.');return {n:BigInt(i+f),casas:f.length}}
 const a=partes(peso),b=partes(dose),casas=a.casas+b.casas
 const produto=(a.n*b.n).toString().padStart(casas+1,'0')
 const decimal=casas?produto.slice(0,-casas)+'.'+produto.slice(-casas):produto
 const volume=volumeHemocomponenteP6(decimal)
 if(volume===null)return null
 return {peso,dose,volume,conta:peso+' kg × '+dose+' mL/kg = '+volume+' mL'}
}
