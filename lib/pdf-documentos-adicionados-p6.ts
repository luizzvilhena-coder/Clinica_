import {PDFDocument,StandardFonts} from 'pdf-lib'
import modelos from './documentos-adicionados-p6.json'
import {KABIVEN_1026,campoFixoKabivenP6,fichaKabivenP6,linhasFichaKabivenP6} from './kabiven-1026-p6'
export async function preencherDocumentoAdicionadoP6(bytes:Uint8Array,id:keyof typeof modelos,valores:Record<string,string>){
 const kabiven=id!=='pep'&&valores.padraoParenteral===KABIVEN_1026.id
 if(kabiven)valores=fichaKabivenP6(valores,id==='parenteralPinotti')
 if(id==='parenteralPinotti'&&valores.gotejamento?.trim()&&/^\d+([,.]\d+)?$/.test(valores.gotejamento.trim()))valores={...valores,gotejamento:valores.gotejamento.trim()+' mL/h'}
 const pdf=await PDFDocument.load(bytes),form=pdf.getForm(),font=await pdf.embedFont(StandardFonts.Helvetica)
 if(kabiven){
  const pagina=pdf.getPage(0)
  for(const {texto,x,y,w,tamanho} of linhasFichaKabivenP6(id==='parenteralPinotti')){
   const size=Math.min(tamanho,w/font.widthOfTextAtSize(texto,1))
   pagina.drawText(texto,{x,y:pagina.getHeight()-y-size,font,size})
  }
 }
 for(const f of modelos[id].fields){
  const field=form.getField(f.name),v=valores[f.name]||''
  if(f.kind==='text'){const text=field as import('pdf-lib').PDFTextField;text.setText(v);if(f.h>=24)text.enableMultiline();text.setFontSize(Math.max(1,Math.min(10,(f.h-2)/1.2,f.h>=24?10:(f.w-3)/Math.max(.1,font.widthOfTextAtSize(v||' ',1)))))}
  else if(f.kind==='select'){const dropdown=field as import('pdf-lib').PDFDropdown;if(v)dropdown.select(v);else dropdown.clear()}
  else if(f.kind==='radio'){const radio=field as import('pdf-lib').PDFRadioGroup;if(v)radio.select(v);else radio.clear()}
  else {const box=field as import('pdf-lib').PDFCheckBox;if(v)box.check();else box.uncheck();if(id==='parenteralPinotti'||kabiven)box.defaultUpdateAppearances()}
  if(kabiven&&campoFixoKabivenP6(f.name))field.enableReadOnly()
 }
 form.updateFieldAppearances(font)
 return pdf.save()
}
