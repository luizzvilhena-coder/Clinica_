export function historicoLaboratorioForaPeriodoP6(o:{ordensListadas:number;ordensNoPeriodo:number;falhas:number;pendentes:number;resultados:number}){
 return o.ordensListadas>0&&o.ordensNoPeriodo===0&&o.falhas===0&&o.pendentes===0&&o.resultados===0
}
