import type { LeitoState } from './uti'
import { mesmoPacienteRegistrosP6 } from './preservar-registros-medicos-p6'
import { chaveAutorEvolucaoP6 } from './evolucao-por-autor-p6'

type Versoes = NonNullable<LeitoState['versoesEvolucaoP6']>

/** Antes do PUT, guardar somente versões já recebidas do banco.
 * A lista não faz parte das evoluções finalizadas e nunca preenche o editor. */
export function comVersoesAnterioresP6(banco:LeitoState,edicao:LeitoState):LeitoState {
  if(!banco.evolucoesRecentesP6&&!banco.versoesEvolucaoP6&&!edicao.versoesEvolucaoP6)return edicao
  if(!mesmoPacienteRegistrosP6(banco,edicao)){
    if(!edicao.versoesEvolucaoP6)return edicao
    const copia={...edicao}
    delete copia.versoesEvolucaoP6
    return copia
  }
  let versoes=banco.versoesEvolucaoP6
  for(const [autor,anterior] of Object.entries(banco.evolucoesRecentesP6||{})){
    const atual=edicao.evolucoesRecentesP6?.[autor]
    if(!atual||!anterior?.texto?.trim()||!anterior.profissional||autor===chaveAutorEvolucaoP6(''))continue
    if(chaveAutorEvolucaoP6(anterior.profissional)!==autor||chaveAutorEvolucaoP6(atual.profissional)!==autor)continue
    if(anterior.texto===atual.texto&&anterior.data===atual.data)continue
    const {texto,data,salvoEm}=anterior
    const anteriores=versoes?.[autor]
    const lista:Versoes[string]=[{texto,data,salvoEm}]
    if(Array.isArray(anteriores))for(const item of anteriores){
      if(lista.length>=5)break
      if(item.data===atual.data&&item.texto===atual.texto)continue
      if(!lista.some(v=>v.data===item.data&&v.texto===item.texto))lista.push(item)
    }
    versoes={...versoes,[autor]:lista}
  }
  return versoes===edicao.versoesEvolucaoP6?edicao:{...edicao,versoesEvolucaoP6:versoes}
}
