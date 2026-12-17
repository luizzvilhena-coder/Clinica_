import type {LeitoState} from './uti'
import {atualizarEvolucaoIncrementalP6,acrescentarDispositivosAusentesP6,sincronizarBlocoBundleP6} from './atualizacao-evolucao-p6'
import {linhasDispositivosEvolucaoP6} from './controles-dispositivos-p6'
import {narrativaEvolucaoP6} from './narrativa-evolucao-p6'
import {substituirNarrativaEvolucaoP6} from './texto-comparativo-p6'
import {mesmoPacienteRegistrosP6} from './preservar-registros-medicos-p6'

/** Atualiza só o documento atual do autor. Versões assinadas e outros autores não mudam. */
export function atualizarEvolucaoConfirmadaP6(antes:LeitoState,atual:LeitoState,autor:string,data:string,gerar:(s:LeitoState)=>string):LeitoState{
 if(!mesmoPacienteRegistrosP6(antes,atual))return atual
 const r=atual.evolucoesRecentesP6?.[autor]
 if(!r||r.data!==data)return atual
 // Uma edição do Bundle pode entrar na mesma gravação depois do envio do texto.
 // Não reconstruir a narrativa nem os demais tópicos enviados pelo editor.
 const anterior=antes.evolucoesRecentesP6?.[autor]
 const doEditor=(anterior?.texto!==r.texto||anterior?.salvoEm!==r.salvoEm)&&narrativaEvolucaoP6(r.texto)===atual.evolucaoRascunhoP6
 if(doEditor){
  if(!r.texto.trim())return atual
  const base=r.baseGerada??gerar(antes)
  const resultado=sincronizarBlocoBundleP6(r.texto,base,gerar(atual))
  if(resultado.texto===r.texto&&resultado.base===base)return atual
  return {...atual,evolucoesRecentesP6:{...atual.evolucoesRecentesP6,[autor]:{...r,texto:resultado.texto,baseGerada:resultado.base}}}
 }
 const novo=gerar(atual),base=r.baseGerada??gerar(antes)
 const resultado=atualizarEvolucaoIncrementalP6(r.texto,base,novo)
 if(antes.evolucaoRascunhoP6!==atual.evolucaoRascunhoP6&&typeof atual.evolucaoRascunhoP6==='string')resultado.texto=substituirNarrativaEvolucaoP6(resultado.texto,atual.evolucaoRascunhoP6)
 resultado.texto=acrescentarDispositivosAusentesP6(resultado.texto,linhasDispositivosEvolucaoP6(atual))
 if(resultado.texto===r.texto&&resultado.base===r.baseGerada)return atual
 return {...atual,evolucoesRecentesP6:{...atual.evolucoesRecentesP6,[autor]:{...r,texto:resultado.texto,baseGerada:resultado.base}}}
}
