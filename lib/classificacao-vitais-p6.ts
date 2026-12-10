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
  'Picos hipotensivos','Picos hipertensivos','PA oscilante',
 ]
}
export const TENDENCIAS_PRESSAO_HEMODINAMICA_P6=['Tendendo à hipertensão','Tendendo à hipotensão'] as const
