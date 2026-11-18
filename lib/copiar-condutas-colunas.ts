'use client'
export function prepararCondutasPorColunas(texto:string){
 const condutas=texto.split(/\r\n?|\n/).map(linha=>linha.replace(/\t/g,' ').trim()).filter(Boolean)
 const escapar=(valor:string)=>valor.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 // O Excel interpreta white-space:normal como Quebrar Texto Automaticamente.
 // Não definir largura, altura, mesclagem ou cores preserva a geometria da planilha.
 const estilo="text-align:center;vertical-align:middle;white-space:normal;font-family:Arial,sans-serif;font-size:11pt;font-weight:700;mso-number-format:'\\@';"
 const tabela='<table><tbody><tr>'+condutas.map(conduta=>'<td align="center" valign="middle" style="'+estilo+'">'+escapar(conduta)+'</td>').join('')+'</tr></tbody></table>'
 const html='<!DOCTYPE html><html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><!--StartFragment-->'+tabela+'<!--EndFragment--></body></html>'
 return {quantidade:condutas.length,texto:condutas.join('\t'),html}
}
export async function copiarCondutasPorColunas(texto:string,informarFormato?:(formatado:boolean)=>void){
 const copia=prepararCondutasPorColunas(texto)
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
