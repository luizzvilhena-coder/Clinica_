'use client'
export function prepararCondutasPorColunas(texto:string){
 const condutas=texto.split(/\r\n?|\n/).map(linha=>linha.replace(/\t/g,' ').trim()).filter(Boolean)
 const escapar=(valor:string)=>valor.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 return {quantidade:condutas.length,texto:condutas.join('\t'),html:'<table><tbody><tr>'+condutas.map(conduta=>'<td>'+escapar(conduta)+'</td>').join('')+'</tr></tbody></table>'}
}
export async function copiarCondutasPorColunas(texto:string){
 const copia=prepararCondutasPorColunas(texto)
 if(!copia.quantidade)return 0
 if(typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
  try{await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([copia.texto],{type:'text/plain'}),'text/html':new Blob([copia.html],{type:'text/html'})})]);return copia.quantidade}catch{}
 }
 if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(copia.texto);return copia.quantidade}catch{}}
 const anterior=document.activeElement as HTMLElement|null,area=document.createElement('textarea')
 area.value=copia.texto;area.readOnly=true;area.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none'
 document.body.appendChild(area);area.focus({preventScroll:true});area.select()
 let copiado=false
 try{copiado=document.execCommand('copy')}finally{area.remove();anterior?.focus({preventScroll:true})}
 if(!copiado)throw Error('Não foi possível copiar. Permita o acesso à área de transferência e tente novamente.')
 return copia.quantidade
}
