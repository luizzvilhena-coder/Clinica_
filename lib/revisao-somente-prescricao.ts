import type {TrechoRapido} from './admissao-rapida'
import {camposIdentificacaoProntuario,normalizarCampoIdentidade,type IdentidadeProntuario} from './identidade-prontuario'
import {divergenciasIdentidadeImportacao} from './revisao-identidade-importacao'
export const destinosSomentePrescricao=new Set(['semDestino','prescManualP6','hidratacaoPrescritaP6','atbAtualP6','atbPrevioP6','tevTxt','lamgTxt','sedativoP6','vasoativoP6','dietaVia','dietaTipo','dietaVazao','hidroVia','hidroSol','condutasP6','pendenciasP6'])
export function separarRevisaoPrescricao(trechos:TrechoRapido[]){
 const identidade=trechos.filter(t=>camposIdentificacaoProntuario.some(c=>c===t.destino))
 const multipla=camposIdentificacaoProntuario.some(c=>new Set(identidade.filter(t=>t.destino===c).map(t=>normalizarCampoIdentidade(c,t.valor)).filter(Boolean)).size>1)
 // Do not present the document header, ended care, or non-medication fields
 // as selectable orders. The identity is retained separately for safety.
 const itens=trechos.filter(t=>['prescManualP6','hidratacaoPrescritaP6'].includes(t.destino))
 return {identidade,multipla,itens}
}
export function divergenciasDaPrescricao(atual:IdentidadeProntuario,identidade:TrechoRapido[]){
 const dif=divergenciasIdentidadeImportacao(atual,identidade)
 const coincide=(c:'prontuario'|'dataNascimento')=>{
  const v=normalizarCampoIdentidade(c,atual[c])
  return !!v&&identidade.some(t=>t.destino===c&&normalizarCampoIdentidade(c,t.valor)===v)
 }
 // Name variation is not a blocking discrepancy when BOTH independent
 // identifiers agree. A real mismatch remains an explicit confirmation.
 return coincide('prontuario')&&coincide('dataNascimento')?dif.filter(d=>d.campo!=='nomeCompleto'):dif
}
