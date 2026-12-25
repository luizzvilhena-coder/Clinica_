export function historicoLaboratorioForaPeriodoP6(o:{ordensListadas:number;ordensNoPeriodo:number;falhas:number;pendentes:number;resultados:number}){
 return o.ordensListadas>0&&o.ordensNoPeriodo===0&&o.falhas===0&&o.pendentes===0&&o.resultados===0
}
export function estadoFinalLaboratorioP6(o:{identificacao:boolean;parcial:boolean;resultados:number;pendentes:number;estado:string}){
 if(o.identificacao)return 'identificacao'
 if(o.parcial)return 'parcial'
 if(o.resultados)return 'atualizado'
 if(o.pendentes||o.estado==='pendente')return 'pendente'
 if(o.estado==='liberado'||o.estado==='sem-exames')return 'sem-exames'
 return 'parcial'
}
export function gradeProcedimentosLaboratorioP6(titulos:string[]){
 return titulos.some(t=>/procedimento|exame/i.test(t))&&titulos.some(t=>/entrega|status|situaç/i.test(t))
}
export function cabecalhoProcedimentosLaboratorioP6(campos:string[]){
 return campos.some(t=>/^\s*(?:Procedimentos?|Exames?)\s*$/i.test(t))&&campos.some(t=>/^\s*(?:Status|Situação|Data\s*\/\s*hora\s+entrega)\s*$/i.test(t))
}
