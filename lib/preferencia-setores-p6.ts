import {setores} from './setores-p6'
export const CHAVE_SETORES_VISIVEIS_P6='p6_setores_visiveis'
export function setoresDisponiveisP6(administrador:boolean,permitidos:string[]|null|undefined):string[]{
 return setores.filter(s=>administrador||permitidos==null||permitidos.includes(s))
}
export function validarSetoresVisiveisP6(v:unknown,disponiveis:string[]):string[]|null{
 if(!Array.isArray(v)||!v.length||v.some(x=>typeof x!=='string'||!disponiveis.includes(x)))return null
 return disponiveis.filter(s=>v.includes(s))
}
export function lerSetoresVisiveisP6(v:unknown,disponiveis:string[]):string[]{
 if(!Array.isArray(v))return disponiveis
 const lista=disponiveis.filter(s=>v.includes(s))
 return lista.length?lista:disponiveis
}
