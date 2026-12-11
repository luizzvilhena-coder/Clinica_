export function opcoesFrequenciaCardiacaP6(feminino:boolean){
 return [
  feminino?'Normocárdica':'Normocárdico',
  feminino?'Taquicárdica':'Taquicárdico',
  feminino?'Bradicárdica':'Bradicárdico',
  'Picos taquicárdicos','Picos bradicárdicos',
  'Tendendo à taquicardia','Tendendo à bradicardia',
 ]
}

export function opcoesPressaoArterialP6(feminino:boolean){
 return [
  feminino?'Normotensa':'Normotenso',
  feminino?'Hipotensa':'Hipotenso',
  feminino?'Hipertensa':'Hipertenso',
  'Picos hipotensivos','Picos hipertensivos','Pressão oscilante',
  ...TENDENCIAS_PRESSAO_HEMODINAMICA_P6,
 ]
}
export const TENDENCIAS_PRESSAO_HEMODINAMICA_P6=['Tendendo à hipertensão','Tendendo à hipotensão'] as const

export function rotuloPressaoArterialP6(valor:string|undefined){
 const texto=(valor||'').trim()
 return /^(?:(?:PA|Pressão)\s+)?oscilante$/i.test(texto)?'Pressão oscilante':texto
}
