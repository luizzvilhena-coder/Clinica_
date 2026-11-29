import type {FormulaNutricional} from './formulas-nutricionais'
export const CARACTERISTICAS_DIETA=[
 {id:'glicemico',nome:'Controle glicêmico'},
 {id:'imunomoduladora',nome:'Imunomoduladora'},
 {id:'concentrada',nome:'Energia ≥1,5 kcal/mL'},
 {id:'proteina',nome:'Proteína ≥75 g/L'},
] as const
export function digestaoFormula(f:FormulaNutricional){return f.via==='enteral'?(f.tipo==='Oligomérica'?'oligomerica':'polimerica'):''}
export function caracteristicasFormula(f:FormulaNutricional){return CARACTERISTICAS_DIETA.filter(c=>c.id==='glicemico'?f.tipo==='Controle glicêmico':c.id==='imunomoduladora'?f.tipo==='Imunomoduladora':c.id==='concentrada'?f.kcalMl>=1.5:f.proteinaGL>=75).map(c=>c.id)}
export function filtrarEnteral(f:FormulaNutricional,digestao='',caracteristicas:string[]=[]){return f.via==='enteral'&&(!digestao||digestaoFormula(f)===digestao)&&caracteristicas.every(c=>caracteristicasFormula(f).some(k=>k===c))}
