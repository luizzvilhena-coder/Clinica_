import {lerAdmissaoRapida} from './admissao-rapida'
import {lerPrescricaoTexto,type LeituraPrescricaoTexto} from './importar-prescricao-texto'
import {lerCelulasPlanilha} from './celulas-planilha'

/** The prescription screen accepts the same worksheet used by admission,
 * selecting only prescription/diet cells and preserving complete orders. */
export function lerPrescricaoImportada(texto:string):LeituraPrescricaoTexto{
 const grade=lerCelulasPlanilha(texto)
 if(!grade)return lerPrescricaoTexto(texto)
 const campos=lerAdmissaoRapida(texto)
 if(campos.some(c=>c.origem==='planilha'&&c.destino==='nomeCompleto')){
  const ordens=campos.filter(c=>c.destino==='prescManualP6'||c.destino==='dietaVia').map(c=>c.destino==='dietaVia'?'DIETA '+c.valor:c.valor)
  const leitura=lerPrescricaoTexto(ordens.join('\n'))
  for(const campo of ['nomeCompleto','prontuario','dataNascimento'] as const){
   const valor=campos.find(c=>c.destino===campo)?.valor
   if(valor)leitura.identificacao[campo]=valor
  }
  return leitura
 }
 if(campos.some(c=>c.origem==='planilha'))return {itens:[],naoClassificados:[texto],identificacao:{}}
 return lerPrescricaoTexto(grade.flat().map(c=>c.valor).filter(Boolean).join('\n'))
}
