const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const formato=new RegExp('^UTI privada:('+uuid+'):('+uuid+'):([^:]{1,720})$')
export function painelPrivado(setor:unknown){
 if(typeof setor!=='string')return null
 const m=formato.exec(setor);if(!m)return null
 try{const nome=decodeURIComponent(m[3]);if(!nome.trim()||nome.length>80||/[\x00-\x1f\x7f]/.test(nome))return null;return {dono:m[1],id:m[2],nome}}catch{return null}
}
export const painelDoAutor=(setor:string,id:string|undefined)=>painelPrivado(setor)?.dono===id&&!!id
