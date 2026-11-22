const n=(s:string)=>s.trim()!==''&&/^\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN
export function calcularRevisaoFluidos(d:Record<string,string>,peso:string){
 const horas=n(d.fluidosHoras||''),p=n(peso),du=n(d.fluidosDiurese||''),entradas=n(d.fluidosEntradas||''),outras=n(d.fluidosOutrasPerdas||''),ins=n(d.fluidosInsensiveis||'')
 const periodo=horas>0&&horas<=168
 const diureseKgHora=periodo&&p>0&&Number.isFinite(du)?du/p/horas:null
 const balanco=periodo&&[entradas,du,outras].every(Number.isFinite)?entradas-du-outras:null
 return {diureseKgHora,balanco,balancoEstimado:balanco!==null&&Number.isFinite(ins)&&!!d.fluidosMetodo?.trim()?balanco-ins:null}
}
