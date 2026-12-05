/** Usa a fonte do modelo e limita pela largura e pela altura útil do campo. */
export function tamanhoCampoHemopaP6(campo:{w:number;h:number},texto:string,medir:(texto:string)=>number){
 const altura=Math.max(1,(campo.h-1)/1.05),largura=Math.max(1,campo.w-2),unidades=medir(texto.toLocaleUpperCase('pt-BR'))
 return Math.max(.5,Math.min(10,altura,unidades>0?largura/unidades:10))
}
