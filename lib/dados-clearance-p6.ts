import type {LeitoState} from './uti'

export type DadosClearanceP6=Pick<LeitoState,'peso'|'idade'|'sexo'>
export type EdicaoClearanceP6=Partial<Record<keyof DadosClearanceP6,string>>

// Salvar o dado disponível não exige que o clearance já possa ser calculado.
// Somente os campos enviados pelo editor podem modificar a identificação.
export function validarEdicaoClearanceP6(entrada:EdicaoClearanceP6){
 const campos:Partial<DadosClearanceP6>={}
 if(entrada.peso!==undefined){
  const valor=/^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(String(entrada.peso).trim())?.[1]
  const kg=Number(valor?.replace(',','.'))
  if(!Number.isFinite(kg)||kg<=0||/[eE]/.test(String(kg)))return {erro:'Informe o peso em kg, por exemplo 72,5.'} as const
  // O leitor de números clínicos interpreta um ponto antes de três algarismos como separador de milhar.
  campos.peso=String(kg).replace(/\.(\d{3})$/,',$1')
 }
 if(entrada.idade!==undefined){
  const idade=String(entrada.idade).trim()
  if(!/^\d+$/.test(idade)||Number(idade)<18||Number(idade)>=140)return {erro:'Confira a idade em anos completos.'} as const
  campos.idade=String(Number(idade))
 }
 if(entrada.sexo!==undefined){
  if(entrada.sexo!=='Masculino'&&entrada.sexo!=='Feminino')return {erro:'Confira o sexo informado.'} as const
  campos.sexo=entrada.sexo
 }
 if(!Object.keys(campos).length)return {erro:'Informe os dados que deseja salvar.'} as const
 return {campos} as const
}

