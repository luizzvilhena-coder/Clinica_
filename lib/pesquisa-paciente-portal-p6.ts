/** A variação muda só a pesquisa; a identificação continua sendo conferida no portal. */
export function nomesPesquisaPacienteP6(nome:string){
 const original=nome.trim().replace(/\s+/g,' ')
 const semAcentos=original.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 return original.toUpperCase()===semAcentos?[original]:[semAcentos,original]
}
export async function pesquisarNomesPacienteP6(nome:string,pesquisar:(nome:string)=>Promise<'encontrado'|'vazio'|'inconclusivo'>){
 let resultado:'encontrado'|'vazio'|'inconclusivo'='inconclusivo'
 for(const variante of nomesPesquisaPacienteP6(nome)){
  resultado=await pesquisar(variante)
  if(resultado!=='vazio')break
 }
 return resultado
}
