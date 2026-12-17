import {layoutMultilineText,TextAlignment,type PDFFont} from 'pdf-lib'

/** Usa as mesmas métricas da aparência do campo editável do PDF. */
export function fonteMultilinhaP6(texto:string,font:PDFFont,w:number,h:number,preferida:number){
 const bounds={x:0,y:0,width:Math.max(1,w-4),height:Math.max(1,h-4)}
 if(!texto.trim())return preferida
 for(let fontSize=preferida;fontSize>=1;fontSize-=.25){
  const {lines,lineHeight}=layoutMultilineText(texto,{font,fontSize,bounds,alignment:TextAlignment.Left})
  if(lines.length*lineHeight<=bounds.height&&lines.every(linha=>linha.width<=bounds.width))return fontSize
 }
 throw Error('Um campo contém texto demais para o espaço disponível. Revise a ficha antes de imprimir.')
}
