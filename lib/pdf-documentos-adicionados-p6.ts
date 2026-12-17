import {alinharDataPdfP6} from './data-documento-pdf-p6'
import {dataAdicionalP6} from './data-documento-p6'
import {fonteFichaP6} from './fonte-ficha-p6'
import {fonteMultilinhaP6} from './fonte-campo-pdf-p6'
import {PDFDocument,StandardFonts,TextAlignment} from 'pdf-lib'
import modelos from './documentos-adicionados-p6.json'
import {KABIVEN_1026,campoFixoKabivenP6,fichaKabivenP6} from './kabiven-1026-p6'
import {resumoFichaNptP6} from './resumo-ficha-npt-p6'
export async function preencherDocumentoAdicionadoP6(bytes:Uint8Array,id:keyof typeof modelos,valores:Record<string,string>,escalaFonte=1){
 const kabiven=id!=='pep'&&valores.padraoParenteral===KABIVEN_1026.id
 if(kabiven)valores=fichaKabivenP6(valores,id==='parenteralPinotti')
 const ficha=id==='pep'?null:resumoFichaNptP6(valores,id==='parenteralPinotti')
 if(ficha?.aporte.volumeDivergente)throw Error(ficha.aporte.aviso)
 if(ficha)valores={...valores,...ficha.automaticos}
 if(id==='parenteralPinotti'&&valores.gotejamento?.trim()&&/^\d+([,.]\d+)?$/.test(valores.gotejamento.trim()))valores={...valores,gotejamento:valores.gotejamento.trim()+' mL/h'}
 const pdf=await PDFDocument.load(bytes),form=pdf.getForm(),font=await pdf.embedFont(StandardFonts.Helvetica)
 if(ficha){
  const pagina=pdf.getPage(0)
  for(const {texto,x,y,w,tamanho} of ficha.linhas){
   const size=Math.min(tamanho*escalaFonte,11,w/font.widthOfTextAtSize(texto,1))
   pagina.drawText(texto,{x,y:pagina.getHeight()-y-size,font,size})
  }
 }
 for(const f of modelos[id].fields){
  const field=form.getField(f.name),v=valores[f.name]||''
  if(f.kind==='text'){
   const text=field as import('pdf-lib').PDFTextField
   text.setText(v)
   if(/^data(Dia|Mes|Ano)$/.test(f.name))text.setAlignment(TextAlignment.Center)
   if(f.h>=24)text.enableMultiline()
   const base=fonteFichaP6(f.h,escalaFonte,kabiven&&f.name==='referenciaPadrao'?8.5:10)
   const size=f.h>=24?fonteMultilinhaP6(v,font,f.w,f.h,base):Math.min(base,f.h*(/^[0-9.,]+$/.test(v)?1.2:1),(f.w-3)/Math.max(.1,font.widthOfTextAtSize(v||' ',1)))
   text.setFontSize(Math.max(1,size))
  }
  else if(f.kind==='select'){
   const dropdown=field as import('pdf-lib').PDFDropdown
   if(v)dropdown.select(v)
   else dropdown.clear()
   if(escalaFonte!==1){
    // Alguns seletores da PEP herdam a aparência do formulário.
    if(!dropdown.acroField.getDefaultAppearance())dropdown.updateAppearances(font)
    const largura=font.widthOfTextAtSize(v||' ',1)
    dropdown.setFontSize(Math.max(1,Math.min(fonteFichaP6(f.h,escalaFonte),f.h,(f.w-3)/Math.max(.1,largura))))
   }
  }
  else if(f.kind==='radio'){const radio=field as import('pdf-lib').PDFRadioGroup;if(v)radio.select(v);else radio.clear()}
  else {const box=field as import('pdf-lib').PDFCheckBox;if(v)box.check();else box.uncheck();if(id==='parenteralPinotti'||kabiven)box.defaultUpdateAppearances()}
  if(kabiven&&campoFixoKabivenP6(f.name))field.enableReadOnly()
 }
 form.updateFieldAppearances(font)
 for(const f of modelos[id].fields)if(dataAdicionalP6(f.name)){
  alinharDataPdfP6(form.getTextField(f.name),font,id,f.name,fonteFichaP6(f.h,escalaFonte),f,pdf.getPage(f.page).getHeight())
 }
 return pdf.save()
}
