import type {AliasClinicoP6} from './dicionario-clinico-p6'
import {lerLaboratorioLocalP6} from './importacao-laboratorio-local-p6'
// Mantém a assinatura para clientes existentes, sem fazer nenhuma chamada de rede.
export async function lerLaboratorioComIAP6(texto:string,signal?:AbortSignal,aliases:readonly AliasClinicoP6[]=[]){
 signal?.throwIfAborted()
 return lerLaboratorioLocalP6(texto,aliases)
}
