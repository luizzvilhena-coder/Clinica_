import {PDFDocument,StandardFonts} from 'pdf-lib'
import modelos from './documentos-adicionados-p6.json'
export async function preencherDocumentoAdicionadoP6(bytes:Uint8Array,id:keyof typeof modelos,valores:Record<string,string>){
 if(id==='parenteralPinotti'&&valores.gotejamento?.trim()&&/^\d+([,.]\d+)?$/.test(valores.gotejamento.trim()))valores={...valores,gotejamento:valores.gotejamento.trim()+' mL/h'}
 const pdf=await PDFDocument.load(bytes),form=pdf.getForm(),font=await pdf.embedFont(StandardFonts.Helvetica)
 for(const f of modelos[id].fields){
  const field=form.getField(f.name),v=valores[f.name]||''
  if(f.kind==='text'){const text=field as import('pdf-lib').PDFTextField;text.setText(v);if(f.h>=24)text.enableMultiline();text.setFontSize(Math.max(1,Math.min(10,(f.h-2)/1.2,f.h>=24?10:(f.w-3)/Math.max(.1,font.widthOfTextAtSize(v||' ',1)))))}
  else if(f.kind==='select'){const dropdown=field as import('pdf-lib').PDFDropdown;if(v)dropdown.select(v);else dropdown.clear()}
  else if(f.kind==='radio'){const radio=field as import('pdf-lib').PDFRadioGroup;if(v)radio.select(v);else radio.clear()}
  else {const box=field as import('pdf-lib').PDFCheckBox;if(v)box.check();else box.uncheck();if(id==='parenteralPinotti')box.defaultUpdateAppearances()}
 }
 form.updateFieldAppearances(font)
 return pdf.save()
}
