export const TODOS_LEITOS_P6=Array.from({length:10},(_,i)=>i+1)
export const chavePreferenciaLeitosP6=(setor:string)=>'p6_leitos_visiveis_'+setor
export function validarLeitosVisiveisP6(v:unknown):number[]|null{
 if(!Array.isArray(v)||!v.length||v.length>10||v.some(x=>!Number.isInteger(x)||x<1||x>10))return null
 return [...new Set<number>(v)].sort((a,b)=>a-b)
}
export const lerLeitosVisiveisP6=(v:unknown)=>validarLeitosVisiveisP6(v)??[...TODOS_LEITOS_P6]
