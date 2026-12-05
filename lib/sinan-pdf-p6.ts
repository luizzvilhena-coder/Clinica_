import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {valorCampoSinanP6,type ModeloSinanP6,type CampoSinanP6} from './sinan-p6'
const seguro=(v:string)=>v.replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\u0020-\u007e\u00a0-\u00ff\n]/g,'?')
export async function preencherSinanPdfP6(bytes:Uint8Array,modelo:ModeloSinanP6,valores:Record<string,string>,extras:CampoSinanP6[]=[]){
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes)))).map(v=>v.toString(16).padStart(2,'0')).join('')
 if(hash!==modelo.sha256)throw Error('O modelo foi atualizado. Atualize a página antes de preencher para manter o alinhamento.')
 const doc=await PDFDocument.load(bytes),font=await doc.embedFont(StandardFonts.Helvetica),form=doc.getForm()
 for(const f of [...modelo.fields,...extras]){
  if(f.page<0||f.page>=doc.getPageCount())continue
  const page=doc.getPage(f.page),texto=seguro(valorCampoSinanP6(f,valores[f.key]||''))
  if(f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>page.getWidth()||f.y+f.h>page.getHeight())throw Error('Campo fora da página: '+f.label)
  const campo=form.createTextField('p6_'+f.id)
  campo.setText(texto)
  if(f.comb&&f.comb>1){campo.setMaxLength(f.comb);campo.enableCombing()}
  else if(f.h>=24)campo.enableMultiline()
  const w=font.widthOfTextAtSize(texto.replace(/\n/g,' '),1)
  campo.addToPage(page,{x:f.x,y:page.getHeight()-f.y-f.h,width:f.w,height:f.h,font,borderWidth:0,backgroundColor:undefined,borderColor:undefined,textColor:rgb(0,0,0)})
  campo.setFontSize(Math.max(.5,Math.min(10,f.h/1.3,f.comb?9:f.h>=24?9:(f.w-3)/Math.max(.01,w))))
  campo.updateAppearances(font)
 }
 doc.setTitle('Ficha de notificação / investigação — SINAN')
 return doc.save()
}
