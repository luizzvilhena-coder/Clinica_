const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
const indices=new WeakMap<readonly string[],{itens:{texto:string;busca:string}[];exatos:Set<string>}>()
function indice(opcoes:readonly string[]){
 let valor=indices.get(opcoes)
 if(!valor){const itens=opcoes.map(texto=>({texto,busca:normalizar(texto)}));valor={itens,exatos:new Set(itens.map(i=>i.busca))};indices.set(opcoes,valor)}
 return valor
}
export function sugestaoExataP6(opcoes:readonly string[],texto:string){return indice(opcoes).exatos.has(normalizar(texto.trim()))}
export function buscarSugestoesP6(opcoes:readonly string[],texto:string,limite=8){
 const busca=normalizar(texto.trim()),encontrados:string[]=[]
 if(!busca||limite<=0)return encontrados
 for(const item of indice(opcoes).itens)if(item.busca.includes(busca)){encontrados.push(item.texto);if(encontrados.length>=limite)break}
 return encontrados
}
