import {alinharDataPdfP6} from './data-documento-pdf-p6'
import {dataHospitalarP6} from './data-documento-p6'
import {fonteMultilinhaP6} from './fonte-campo-pdf-p6'
import {PDFDocument,StandardFonts,rgb,TextAlignment} from 'pdf-lib'
import {celulasCampoSinanP6,valorCampoSinanP6,type ModeloSinanP6,type CampoSinanP6} from './sinan-p6'
const seguro=(v:string)=>v.replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\u0020-\u007e\u00a0-\u00ff\n]/g,'?')
export async function preencherSinanPdfP6(bytes:Uint8Array,modelo:ModeloSinanP6,valores:Record<string,string>,extras:CampoSinanP6[]=[],escalaFonte=1){
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes)))).map(v=>v.toString(16).padStart(2,'0')).join('')
 if(hash!==modelo.sha256)throw Error('O modelo foi atualizado. Atualize a página antes de preencher para manter o alinhamento.')
 const doc=await PDFDocument.load(bytes),font=await doc.embedFont(StandardFonts.Helvetica),form=doc.getForm()
 for(const f of [...modelo.fields,...extras]){
  if(f.page<0||f.page>=doc.getPageCount())continue
  const page=doc.getPage(f.page),texto=seguro(valorCampoSinanP6(f,valores[f.key]||''))
  if(f.x<0||f.y<0||f.w<=0||f.h<=0||f.x+f.w>page.getWidth()||f.y+f.h>page.getHeight())throw Error('Campo fora da página: '+f.label)
  if(f.mark){
   const campo=form.createCheckBox('p6_'+f.id)
   campo.addToPage(page,{x:f.x,y:page.getHeight()-f.y-f.h,width:f.w,height:f.h,borderWidth:0,backgroundColor:undefined,borderColor:undefined,textColor:rgb(0,0,0)})
   if(texto==='X')campo.check()
   campo.defaultUpdateAppearances()
   continue
  }
  const celulas=celulasCampoSinanP6(f)
  if(celulas.length){
   if(texto.length>celulas.length)throw Error('Confira '+f.label+': o campo tem '+celulas.length+' quadrinhos.')
   for(const [i,c] of celulas.entries()){
    if(c.x<0||c.y<0||c.w<=0||c.h<=0||c.x+c.w>page.getWidth()||c.y+c.h>page.getHeight())throw Error('Quadrinho fora da página: '+f.label)
    const digito=form.createTextField('p6_'+f.id+'_digito_'+(i+1));digito.setText(texto[i]==='_'?'':texto[i]||'');digito.setMaxLength(1);digito.setAlignment(TextAlignment.Center)
    digito.addToPage(page,{x:c.x,y:page.getHeight()-c.y-c.h,width:c.w,height:c.h,font,borderWidth:0,backgroundColor:undefined,borderColor:undefined,textColor:rgb(0,0,0)})
    digito.setFontSize(Math.max(2,Math.min(Math.min(10,c.h*.8,c.w*.85)*escalaFonte,c.h*1.1,c.w*1.2)));digito.updateAppearances(font)
   }
   continue
  }
  const campo=form.createTextField('p6_'+f.id)
  campo.setText(texto)
  if(f.square)campo.setAlignment(TextAlignment.Center)
  if(f.maxLength)campo.setMaxLength(f.maxLength)
  if(f.comb&&f.comb>1){campo.setMaxLength(f.comb);campo.enableCombing()}
  else if(f.h>=24)campo.enableMultiline()
  const w=font.widthOfTextAtSize(texto.replace(/\n/g,' '),1)
  campo.addToPage(page,{x:f.x,y:page.getHeight()-f.y-f.h,width:f.w,height:f.h,font,borderWidth:0,backgroundColor:undefined,borderColor:undefined,textColor:rgb(0,0,0)})
  campo.setFontSize(Math.max(.5,Math.min(Math.min(10,f.h*.8)*escalaFonte,f.h*(/^\d+$/.test(texto)?1.1:1),f.comb?9*escalaFonte:f.h>=24?fonteMultilinhaP6(texto,font,f.w,f.h,9*escalaFonte):(f.w-3)/Math.max(.01,w))))
  campo.updateAppearances(font)
  if(dataHospitalarP6(f.key))alinharDataPdfP6(campo,font,modelo.pdf.includes('APAC')?'APAC':'AIH',f.key,Math.min(10,f.h*.8)*escalaFonte)
 }
 doc.setTitle(modelo.titulo||'Ficha de notificação / investigação — SINAN')
 return doc.save()
}
