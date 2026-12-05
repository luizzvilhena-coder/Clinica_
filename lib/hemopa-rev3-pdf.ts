import {tamanhoCampoHemopaP6} from './hemopa-fonte-p6'
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {HEMOPA_W,HEMOPA_H,HEMOPA_LOGO,HEMOPA_TEXTOS,HEMOPA_RETANGULOS,HEMOPA_CAMPOS,HEMOPA_MARCAS,dataCampoHemopa,formatarDataHemopa} from './hemopa-rev3'
import {dadosAutomaticosPhm,chavePacientePhm} from './phm-pdf'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'
import {currentLab} from './lab-history'
import type {LeitoState} from './uti'
export const chaveHemopa=chavePacientePhm
export function dadosAutomaticosHemopa(s:LeitoState,numero:number,hoje:string,profissional:string){
 const base=dadosAutomaticosPhm(s,numero,hoje,profissional),ultimo=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0],lab=ultimo?.values||currentLab(s)
 return {nome:base.nome||'',mae:base.mae||'',nascimento:base.nascimento||'',sexo:s.sexo||'',peso:base.peso||'',raca:'',hospital:'',prontuario:base.pep||'',setor:'',leito:String(numero),cns:base.cns||'',ht:lab.ht||'',hb:lab.hb||'',plaquetas:lab.plaquetas||'',tp:lab.tp||'',ttpa:lab.ttpa||'',diagnostico:s.diag||'',medico:profissional,dataPedido:base.data||''} as Record<string,string>
}
export function hospitalHemopa(cnes:string){return HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)?.nome||''}
const pdfText=(s:string)=>s.replace(/⁶/g,'^6').replace(/[−–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[^\u0020-\u007E\u00A0-\u00FF]/g,'?')
export async function gerarHemopaPdf(campos:Record<string,string>){
 const pdf=await PDFDocument.create(),regular=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 // Decode the original header in the browser and embed a real PNG; never pass JPEG bytes to pdf-lib.
 const imagem=new Image()
 await new Promise<void>((resolve,reject)=>{imagem.onload=()=>resolve();imagem.onerror=()=>reject(new Error('Não foi possível decodificar o cabeçalho HEMOPA.'));imagem.src=HEMOPA_LOGO})
 const canvas=document.createElement('canvas');canvas.width=imagem.naturalWidth;canvas.height=imagem.naturalHeight
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível renderizar o cabeçalho HEMOPA.')
 ctx.drawImage(imagem,0,0)
 const logo=await pdf.embedPng(canvas.toDataURL('image/png'))
 for(let p=0;p<2;p++){
  const page=pdf.addPage([HEMOPA_W,HEMOPA_H])
  page.drawImage(logo,{x:113.9,y:HEMOPA_H-74.5,width:321.7,height:62.25})
  for(const r of HEMOPA_RETANGULOS[p])page.drawRectangle({x:r.x,y:HEMOPA_H-r.y-r.h,width:r.w,height:r.h,...(r.fill===undefined?{borderColor:rgb(0,0,0),borderWidth:.65}:{color:rgb(r.fill,r.fill,r.fill)})})
  for(const t of HEMOPA_TEXTOS[p]){
   const f=t.bold?bold:regular,txt=pdfText(t.text),sz=Math.min(t.size,t.width/Math.max(.01,f.widthOfTextAtSize(txt,1)))
   page.drawText(txt,{x:t.x,y:HEMOPA_H-t.y,font:f,size:sz,color:rgb(0,0,0)})
  }
 }
 const form=pdf.getForm()
 for(const f of HEMOPA_CAMPOS){
  const campo=form.createTextField(f.key),texto=pdfText(dataCampoHemopa(f.key)?formatarDataHemopa(campos[f.key]||''):campos[f.key]||'')
  campo.setText(texto)
  campo.addToPage(pdf.getPage(f.page),{x:f.x,y:HEMOPA_H-f.y-f.h,width:f.w,height:f.h,borderWidth:0,borderColor:undefined,backgroundColor:undefined,font:regular,textColor:rgb(0,0,0)})
  if(dataCampoHemopa(f.key))campo.setAlignment(1)
  campo.setFontSize(tamanhoCampoHemopaP6(f,texto,t=>regular.widthOfTextAtSize(t,1)))
  campo.updateAppearances(regular)
 }
 // Native radio groups enforce mutual exclusion even when the PDF is edited.
 const exclusivos=new Map<string,ReturnType<typeof form.createRadioGroup>>()
 for(const m of HEMOPA_MARCAS){
  const opts={x:m.x,y:HEMOPA_H-m.y-7,width:7,height:7,borderWidth:0,borderColor:undefined,backgroundColor:undefined,textColor:rgb(0,0,0)}
  if(m.exclusivo){
   let g=exclusivos.get(m.exclusivo);if(!g){g=form.createRadioGroup(m.exclusivo);exclusivos.set(m.exclusivo,g)}
   g.addOptionToPage(m.key,pdf.getPage(m.page),opts)
  }else{const f=form.createCheckBox(m.key);f.addToPage(pdf.getPage(m.page),opts);if(campos[m.key]==='sim')f.check()}
 }
 for(const [k,g] of exclusivos){const m=HEMOPA_MARCAS.find(x=>x.exclusivo===k&&campos[x.key]==='sim');if(m)g.select(m.key)}
 pdf.setTitle('Solicitação de Procedimentos e Produtos Hemoterápicos — DITEC-RGT-003 rev. 3')
 pdf.setSubject('Modelo A4 retrato reconstruído a partir da ficha fornecida')
 return pdf.save()
}

