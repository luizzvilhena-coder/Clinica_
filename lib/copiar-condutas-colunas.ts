'use client'
/** A quebra pertence somente à cópia; o texto clínico salvo não é modificado. */
export function quebrarCondutaNaCopia(texto:string,limite=16){
 const largura=Math.max(8,Math.min(40,Math.floor(limite)||16)),linhas:string[]=[]
 let atual=''
 for(const palavra of texto.trim().split(/\s+/)){
  if(Array.from((atual?atual+' ':'')+palavra).length<=largura){atual=(atual?atual+' ':'')+palavra;continue}
  if(atual){linhas.push(atual);atual=''}
  const letras=Array.from(palavra)
  while(letras.length>largura)linhas.push(letras.splice(0,largura).join(''))
  atual=letras.join('')
 }
 if(atual)linhas.push(atual)
 return linhas.join('\n')
}
export const semHifensExportacaoP6=(texto:string)=>texto.replace(/^[ \t]*[-–—][ \t]+/gm,'')
export function prepararCondutasPorColunas(texto:string){
 const condutas=semHifensExportacaoP6(texto).split(/\r\n?|\n/).map(linha=>linha.replace(/\t/g,' ').trim()).filter(Boolean)
 const celulas=condutas.map(conduta=>quebrarCondutaNaCopia(conduta))
 const escapar=(valor:string)=>valor.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 // Quebras explícitas permanecem dentro da célula, mesmo se o destino ignorar CSS.
 // Não definir largura, altura, mesclagem ou cores preserva a geometria da planilha.
 const estilo="text-align:center;vertical-align:middle;white-space:normal;font-family:Arial,sans-serif;font-size:11pt;font-weight:700;mso-number-format:'\\@';"
 const tabela='<table><tbody><tr>'+celulas.map(conduta=>'<td align="center" valign="middle" style="'+estilo+'">'+escapar(conduta).replace(/\n/g,'<br style="mso-data-placement:same-cell;">')+'</td>').join('')+'</tr></tbody></table>'
 const html='<!DOCTYPE html><html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><!--StartFragment-->'+tabela+'<!--EndFragment--></body></html>'
 const tsv=celulas.map(celula=>/[\n\r\t"]/.test(celula)?'"'+celula.replace(/"/g,'""')+'"':celula).join('\t')
 return {quantidade:condutas.length,texto:tsv,html,celulas}
}
export async function copiarCondutasPorColunas(texto:string,informarFormato?:(formatado:boolean)=>void){
 const copia=prepararCondutasPorColunas(texto.toLocaleUpperCase('pt-BR'))
 if(!copia.quantidade)return 0
 if(typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
  try{
   await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([copia.texto],{type:'text/plain'}),'text/html':new Blob([copia.html],{type:'text/html'})})])
   informarFormato?.(true);return copia.quantidade
  }catch{}
 }
 // Navegadores sem ClipboardItem ainda podem copiar HTML pelo evento nativo.
 if(typeof document!=='undefined'&&typeof document.execCommand==='function'){
  const anterior=document.activeElement as HTMLElement|null,area=document.createElement('textarea')
  area.value=copia.texto;area.readOnly=true;area.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none'
  let formatado=false,copiado=false
  const evento=(event:ClipboardEvent)=>{
   if(!event.clipboardData)return
   event.clipboardData.setData('text/plain',copia.texto);event.clipboardData.setData('text/html',copia.html)
   event.preventDefault();formatado=true
  }
  document.body.appendChild(area);area.focus({preventScroll:true});area.select();document.addEventListener('copy',evento)
  try{copiado=document.execCommand('copy')}catch{}finally{document.removeEventListener('copy',evento);area.remove();anterior?.focus({preventScroll:true})}
  if(copiado){informarFormato?.(formatado);return copia.quantidade}
 }
 if(navigator.clipboard?.writeText){
  try{await navigator.clipboard.writeText(copia.texto);informarFormato?.(false);return copia.quantidade}catch{}
 }
 throw Error('Não foi possível copiar. Permita o acesso à área de transferência e tente novamente.')
}
