import {aplicarAliasesLaboratorioP6,type AliasClinicoP6} from './dicionario-clinico-p6'
import {separarLabGasoP6,temResultadosLabGasoP6} from './laboratorio-gasometria-p6'

export function pareceLaudoLaboratorialLocalP6(texto:string){
 if(/^\s*(?:#\s*)?(?:HDA|EVOLU[CÇ][AÃ]O|ADMISS[AÃ]O|CONDUTAS?)\s*:/im.test(texto))return false
 return /\b(?:coleta|libera[cç][aã]o|valores? de refer[êe]ncia)\b/i.test(texto)&&/\b(?:hemograma|hemoglobina|creatinina|gasometria|leuc[oó]citos|ureia|resultado)\b/i.test(texto)
  ||/^[ \t]*[A-ZÀ-Ý][^:\n]{1,99}\n(?:[ \t]*\n)*[ \t]*resultado[ \t.:=]+/im.test(texto)
}

/** Leitura no próprio app: sem chave, cobrança ou envio do laudo a serviços de IA. */
export function lerLaboratorioLocalP6(original:string,aliases:readonly AliasClinicoP6[]=[],ano?:number){
 if(!original.trim())throw Error('Cole o laudo antes de ler os exames.')
 if(original.length>100000)throw Error('O laudo excede 100.000 caracteres. Divida-o em partes.')
 const texto=aplicarAliasesLaboratorioP6(original,aliases)
 const coletas=separarLabGasoP6(texto,ano??Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Belem'}).format(new Date())))
 const pendencias=[...new Set(coletas.flatMap(b=>b.pendencias||[]))]
 const blocos=coletas.filter(temResultadosLabGasoP6)
 if(!blocos.length)throw Error('Nenhum resultado do paciente foi reconhecido. O texto original foi preservado; confira os nomes e resultados antes de tentar novamente.')
 return {blocos,pendencias}
}
