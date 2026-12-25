const hojeLocal=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'}).format(new Date())
function dataPermitida(date:string,hoje:string){
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=hoje&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date
}
export function inicioDatasRecentesLaboratorioP6(hoje:string){return new Date(Date.parse(hoje+'T12:00:00Z')-86400000).toISOString().slice(0,10)}
export function ultimaDataResultadoLaboratorioP6<T extends {date:string}>(blocos:T[],hoje=hojeLocal()){
 return blocos.filter(b=>dataPermitida(b.date,hoje)).map(b=>b.date).sort().at(-1)||''
}
/** Todas as coletas de hoje/ontem; na ausência delas, todas da última data liberada. */
export function resultadosDisponiveisLaboratorioP6<T extends {date:string}>(blocos:T[],hoje=hojeLocal()){
 const validos=blocos.filter(b=>dataPermitida(b.date,hoje))
 const recentes=validos.filter(b=>b.date>=inicioDatasRecentesLaboratorioP6(hoje))
 const ultima=ultimaDataResultadoLaboratorioP6(validos,hoje)
 return (recentes.length?recentes:validos.filter(b=>b.date===ultima)).sort((a,b)=>b.date.localeCompare(a.date))
}
/** Percorre datas antigas até achar uma liberada, incluindo todas as ordens desse dia. */
export function consultarDataLaboratorioP6<T extends {date:string}>(date:string,hoje:string,liberados:T[]){
 if(!dataPermitida(date,hoje))return false
 if(date>=inicioDatasRecentesLaboratorioP6(hoje))return true
 const ultima=ultimaDataResultadoLaboratorioP6(liberados,hoje)
 return !ultima||ultima<inicioDatasRecentesLaboratorioP6(hoje)&&date>=ultima
}
