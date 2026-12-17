import {alinharDataPdfP6} from './data-documento-pdf-p6'
import {PDFDocument,StandardFonts,rgb,degrees,layoutMultilineText,TextAlignment,type PDFFont} from 'pdf-lib'
import type {DadosLaudoMedicoP6} from './pdf-laudo-medico'
import {REFERENCIA_W as W,REFERENCIA_H as H,CAIXAS_REFERENCIA_BELEM,TEXTOS_REFERENCIA_BELEM,CAMPOS_REFERENCIA_BELEM,MARCAS_REFERENCIA_BELEM,LINHAS_REFERENCIA_BELEM,formatarDataReferencia,FONTE_REFERENCIA_BELEM} from './referencia-belem-modelo-p6'
import type {CamposReferenciaP6} from './referencia-contrarreferencia-p6'
const seguro=(s:string)=>s.replace(/[–—]/g,'-').replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')
function cabe(text:string,font:PDFFont,w:number,h:number,multi=false,escalaFonte=1){
 if(text.length>12000)throw Error('Texto excede o espaço da ficha.')
 for(let size=9*escalaFonte;size>=5;size-=.25){
  if(!multi){if(font.widthOfTextAtSize(text.replace(/\s/g,' '),size)<=w-4&&font.heightAtSize(size)*1.2<=h-4)return size;continue}
  const layout=layoutMultilineText(text,{font,fontSize:size,alignment:TextAlignment.Left,bounds:{x:0,y:0,width:w-4,height:h-4}})
  if(layout.lines.every(line=>line.width<=w-4)&&layout.lines.length*layout.lineHeight<=h-4)return size
 }
 throw Error('Há texto que não cabe na ficha. Reduza o conteúdo do campo e confira a visualização.')
}
export async function gerarPdfReferenciaBelemP6(c:CamposReferenciaP6,assinatura:Pick<DadosLaudoMedicoP6,'medico'|'crmNumero'|'crmUf'>,escalaFonte=1){
 if(!c.paciente.trim())throw Error('Informe o nome do paciente.')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(c.data)||!Number.isFinite(Date.parse(c.data+'T12:00:00Z'))||new Date(c.data+'T12:00:00Z').toISOString().slice(0,10)!==c.data)throw Error('Confira a data do documento.')
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold),form=pdf.getForm()
 pdf.setTitle('Ficha de referência e contrarreferência - A4');pdf.setSubject('Modelo de duas faces indicado pelo usuário: '+FONTE_REFERENCIA_BELEM);if(assinatura.medico)pdf.setAuthor(seguro(assinatura.medico))
 const valores={...c},profissional=[assinatura.medico,assinatura.crmNumero?'CRM '+(assinatura.crmUf||'')+' '+assinatura.crmNumero:''].filter(Boolean).join(' · ')
 if(!valores.preenchidoPor)valores.preenchidoPor=profissional
 if(!valores.reconhecimento)valores.reconhecimento=profissional
 if(!valores.assinaturaPreenchimento)valores.assinaturaPreenchimento=profissional
 for(let p=0;p<2;p++){
  const page=pdf.addPage([W,H])
  for(const r of CAIXAS_REFERENCIA_BELEM[p])page.drawRectangle({x:r.x,y:H-r.y-r.h,width:r.w,height:r.h,borderColor:rgb(0,0,0),borderWidth:.8,...(r.dashed?{borderDashArray:[5,3]}:{})})
  for(const t of TEXTOS_REFERENCIA_BELEM[p]){
   const f=t.bold?bold:font,txt=seguro(t.text),size=Math.min(t.size,t.w/Math.max(.01,f.widthOfTextAtSize(txt,1))),width=f.widthOfTextAtSize(txt,size),x=t.center?t.x+(t.w-width)/2:t.x
   if(!t.vertical)page.drawRectangle({x:x-2,y:H-t.y-2,width:width+4,height:size+3,color:rgb(1,1,1)})
   page.drawText(txt,{x,y:H-t.y,size,font:f,color:rgb(0,0,0),...(t.vertical?{rotate:degrees(90)}:{})})
  }
  for(const l of LINHAS_REFERENCIA_BELEM.filter(l=>l.page===p))page.drawLine({start:{x:l.x,y:H-l.y},end:{x:l.x+l.w,y:H-l.y},thickness:.6})
 }
 for(const f of CAMPOS_REFERENCIA_BELEM){
  const value=seguro(f.data?formatarDataReferencia(valores[f.key]||''):valores[f.key]||''),field=form.createTextField(f.key)
  if(f.multi)field.enableMultiline();field.setText(value)
  field.addToPage(pdf.getPage(f.page),{x:f.x,y:H-f.y-f.h,width:f.w,height:f.h,borderWidth:0,backgroundColor:undefined,borderColor:undefined,font,textColor:rgb(0,0,0)})
  try{field.setFontSize(cabe(value,font,f.w,f.h,f.multi,escalaFonte));field.updateAppearances(font);if(f.data)alinharDataPdfP6(field,font,'referencia',f.key,Math.min(9,f.h*.72)*escalaFonte)}catch{throw Error('O campo “'+f.label+'” excedeu o espaço da ficha. Reduza o texto antes de gerar o PDF.')}
 }
 const radios=new Map<string,ReturnType<typeof form.createRadioGroup>>()
 for(const m of MARCAS_REFERENCIA_BELEM){const opts={x:m.x+1,y:H-m.y-m.h+1,width:m.w-2,height:m.h-2,borderWidth:0,backgroundColor:undefined,borderColor:undefined,textColor:rgb(0,0,0)}
  if(m.key.startsWith('contagio')){const field=form.createCheckBox(m.key);field.addToPage(pdf.getPage(m.page),opts);if(valores[m.key]===m.value)field.check()}
  else{let field=radios.get(m.key);if(!field){field=form.createRadioGroup(m.key);radios.set(m.key,field)}field.addOptionToPage(m.value,pdf.getPage(m.page),opts)}
 }
 for(const [key,field] of radios)if(MARCAS_REFERENCIA_BELEM.some(m=>m.key===key&&m.value===valores[key]))field.select(valores[key])
 return pdf.save()
}
