import type {LeitoState} from './uti'
import {textosComparativosP6,dataRegistroComparativoP6} from './texto-comparativo-p6'

/** Registros salvos: rascunhos recentes e admissões não são versões do histórico. */
export function historicoEvolucoesP6(s:LeitoState){
 return textosComparativosP6(s).filter(e=>e.tipo==='evolucao'&&/^evolucao-(salva|legada|colada):/.test(e.id))
}
export function historicoEvolucoesDaDataP6(s:LeitoState,data:string){
 return historicoEvolucoesP6(s).filter(e=>dataRegistroComparativoP6(e)===data)
}
