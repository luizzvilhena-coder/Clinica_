import {degrees,drawText,rgb,rotateInPlace,TextAlignment,type PDFFont,type PDFTextField} from 'pdf-lib'
import {fonteDataP6,layoutDataP6,lerDataDocumentoP6,type RetanguloDataP6} from './data-documento-p6'

// Uma aparência por widget mantém o valor editável e as vias do mesmo PDF.
// Não desenhar barras onde o impresso original já as contém.
export function alinharDataPdfP6(campo:PDFTextField,font:PDFFont,modelo:string,chave:string,base:number,posicao?:RetanguloDataP6,alturaPagina?:number){
 const {partes,resto}=lerDataDocumentoP6(campo.getText()||'')
 if(resto)return
 if(posicao&&alturaPagina){
  const r=layoutDataP6(modelo,chave,posicao)
  for(const w of campo.acroField.getWidgets())w.setRectangle({x:r.x,y:alturaPagina-r.y-r.h,width:r.w,height:r.h})
 }
 campo.setAlignment(TextAlignment.Center)
 campo.updateAppearances(font,(_,widget)=>{
  const {width,height}=widget.getRectangle()
  const angulo=widget.getOrCreateAppearanceCharacteristics().getRotation()
  const rotation=angulo===90||angulo===180||angulo===270?angulo:0
  const w=rotation%180?height:width,h=rotation%180?width:height
  const layout=layoutDataP6(modelo,chave,{x:0,y:0,w,h})
  const itens=layout.blocos.map((b,i)=>({centro:b.x-layout.x+b.w/2,valor:partes[i],largura:b.w}))
  if(partes.some(Boolean))for(const centro of layout.separadores)itens.push({centro,valor:'/',largura:w*.08})
  const size=Math.min(fonteDataP6(layout.blocos,base),...itens.map(t=>t.largura/Math.max(.01,font.widthOfTextAtSize(t.valor,1))))
  const zero=degrees(0)
  return [...rotateInPlace({rotation,width,height}),...itens.filter(t=>t.valor).flatMap(t=>drawText(font.encodeText(t.valor),{
   font:font.name,size,x:t.centro-font.widthOfTextAtSize(t.valor,size)/2,y:(h-size*.7)/2,
   color:rgb(0,0,0),rotate:zero,xSkew:zero,ySkew:zero
  }))]
 })
}
