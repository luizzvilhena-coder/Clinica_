/** Limpa a colagem mantendo o vínculo de cada caractere com o original. */
export function normalizarColagemClinica(original:string){
 let texto=original,inicios=Array.from({length:original.length},(_,i)=>i),fins=inicios.map(i=>i+1)
 const trocar=(regex:RegExp,valor:string|((m:RegExpExecArray)=>string))=>{
  let novo='',a:number[]=[],b:number[]=[],pos=0
  for(const m of texto.matchAll(regex)){
   const i=m.index!,fim=i+m[0].length,v=typeof valor==='string'?valor:valor(m)
   novo+=texto.slice(pos,i)+v;a.push(...inicios.slice(pos,i));b.push(...fins.slice(pos,i))
   for(let j=0;j<v.length;j++){a.push(inicios[i]);b.push(fins[fim-1])}pos=fim
  }
  novo+=texto.slice(pos);a.push(...inicios.slice(pos));b.push(...fins.slice(pos));texto=novo;inicios=a;fins=b
 }
 trocar(/\\?&#(x[\da-f]+|\d+);/gi,m=>{const n=m[1][0].toLowerCase()==='x'?parseInt(m[1].slice(1),16):Number(m[1]);return n>0&&n<=0x10ffff?String.fromCodePoint(n):m[0]})
 trocar(/&(?:nbsp|amp|lt|gt|quot);/g,m=>({'&nbsp;':' ','&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"'}[m[0]]||m[0]))
 trocar(/\*\*|__/g,'');trocar(/\\([-*])/g,m=>m[1])
 trocar(/^[\t ]*\|[\t :|\-]*\|[\t ]*$/gm,'')
 trocar(/^[\t ]*\d+[.)][\t ]*$/gm,'')
 trocar(/[\t \u00a0]+/g,' ')
 return {texto,origem:(inicio:number,fim:number)=>({inicio:inicios[inicio]??0,fim:fins[Math.max(inicio,fim-1)]??original.length})}
}
