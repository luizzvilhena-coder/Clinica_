export type EscalaNeurologica='rass'|'glasgow'
export function escalaNeurologica(s:{escalaNeuroP6?:EscalaNeurologica;sedoSim:boolean}):EscalaNeurologica{
 return s.escalaNeuroP6??(s.sedoSim?'rass':'glasgow')
}
