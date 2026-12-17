import {alinharDataPdfP6} from './data-documento-pdf-p6'
import {layoutCampoHemopaP6} from './hemopa-fonte-p6'
import {PDFDocument,StandardFonts,rgb,drawText,drawLine,degrees,PDFName,PDFDict} from 'pdf-lib'
import {HEMOPA_MODELO,HEMOPA_CAMPOS,HEMOPA_MARCAS,dataCampoHemopa,formatarDataHemopa,subcamposHemopaP6} from './hemopa-rev3'
import {dadosAutomaticosPhm,chavePacientePhm} from './phm-pdf'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'
import {ultimosExamesDocumentoP6} from './exames-documentos-p6'
import type {LeitoState} from './uti'
export const chaveHemopa=chavePacientePhm
export function dadosAutomaticosHemopa(s:LeitoState,numero:number,hoje:string,profissional:string,hospital='',setor=''){
 const base=dadosAutomaticosPhm(s,numero,hoje,profissional),lab=ultimosExamesDocumentoP6(s).valores
 // O prontuário não distingue sexo confirmado do valor inicial. Na HEMOPA, só vale a edição explícita da ficha.
 return {nome:s.nomeCompleto?.trim()||'',mae:base.mae||'',nascimento:base.nascimento||'',sexo:'',peso:base.peso||'',raca:'',religiao:'',hospital,prontuario:base.pep||'',setor,leito:String(numero),cns:base.cns||'',ht:lab.ht||'',hb:lab.hb||'',plaquetas:lab.plaquetas||'',tp:lab.tp||'',ttpa:lab.ttpa||'',diagnostico:s.diag||'',medico:profissional,dataPedido:base.data||''} as Record<string,string>
}
export function hospitalHemopa(cnes:string){return HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===cnes)?.nome||''}
export function camposHemopaP6(s:LeitoState,numero:number,hoje:string,profissional:string,hospital:string,setor:string,manual:Record<string,string>){
 const campos={...dadosAutomaticosHemopa(s,numero,hoje,profissional,hospital,setor),...manual}
 if(manual.hospital===undefined&&manual.hospitalCnes)campos.hospital=hospitalHemopa(manual.hospitalCnes)||hospital
 for(const f of HEMOPA_CAMPOS)if(dataCampoHemopa(f.key))campos[f.key]=formatarDataHemopa(campos[f.key]||'')
 return campos
}
export function identificacaoPendenteHemopaP6(campos:Record<string,string>){
 return [!campos.nome?.trim()?'Nome completo':'',!campos.sexo?.trim()?'Sexo':''].filter(Boolean)
}
export function avisosCamposHemopaP6(campos:Record<string,string>,medir:(t:string)=>number,escalaFonte=1){
 const avisos:string[]=[]
 for(const f of HEMOPA_CAMPOS){
  const valor=campos[f.key]||''
  if(!valor)continue
  if(f.partes&&!/^(\d{0,2})(?:\/(\d{0,2}))?(?:\/(\d{0,4}))?$/.test(formatarDataHemopa(valor))){avisos.push(f.label+': confira a data (DD/MM/AAAA).');continue}
  for(const sub of subcamposHemopaP6(f,valor)){
   let caracteres=true;const seguro=(t:string)=>{try{return medir(t)}catch{caracteres=false;return Infinity}}
   const layout=layoutCampoHemopaP6(sub,sub.valor,seguro,escalaFonte)
   if(!caracteres){avisos.push(f.label+': contém um caractere não suportado pela fonte do impresso.');break}
   if(layout.excede){avisos.push(f.label+': o texto não cabe de forma legível. Revise ou abrevie antes de gerar.');break}
  }
 }
 return avisos
}
let fonteMedida:Promise<(texto:string)=>number>|undefined
export function carregarMedidorHemopaP6(){
 return fonteMedida??=(async()=>{const p=await PDFDocument.create(),f=await p.embedFont(StandardFonts.Helvetica);return (t:string)=>f.widthOfTextAtSize(t,1)})()
}
export async function gerarHemopaPdf(campos:Record<string,string>,modelo?:Uint8Array,escalaFonte=1){
 const base=modelo||await (async()=>{const r=await fetch(HEMOPA_MODELO);if(!r.ok)throw Error('Não foi possível carregar o impresso anexado. Tente novamente.');return new Uint8Array(await r.arrayBuffer())})()
 const pdf=await PDFDocument.load(base),regular=await pdf.embedFont(StandardFonts.Helvetica),medir=(t:string)=>regular.widthOfTextAtSize(t,1)
 const avisos=avisosCamposHemopaP6(campos,medir,escalaFonte)
 if(avisos.length)throw Error(avisos.join('\n'))
 // Substitui os widgets vazios do anexo por campos com nomes estáveis e coordenadas conferidas.
 const outrasAnotacoes=pdf.getPages().map(p=>(p.node.Annots()?.asArray()||[]).filter(ref=>{
  const anotacao=pdf.context.lookup(ref)
  return anotacao instanceof PDFDict&&anotacao.get(PDFName.of('Subtype'))!==PDFName.of('Widget')
 }))
 const form=pdf.getForm();for(const f of form.getFields())form.removeField(f)
 // O anexo também contém widgets órfãos, fora da árvore /AcroForm.
 // Remover suas referências evita anotações duplicadas ou referências quebradas.
 pdf.getPages().forEach((p,i)=>p.node.set(PDFName.of('Annots'),pdf.context.obj(outrasAnotacoes[i])))
 for(const f of HEMOPA_CAMPOS)for(const sub of subcamposHemopaP6(f,campos[f.key]||'')){
  const campo=form.createTextField(sub.key),layout=layoutCampoHemopaP6(sub,sub.valor,medir,escalaFonte),page=pdf.getPage(f.page)
  campo.setText(sub.valor);if(sub.multi)campo.enableMultiline()
  campo.addToPage(page,{x:sub.x,y:page.getHeight()-sub.y-sub.h,width:sub.w,height:sub.h,borderWidth:0,borderColor:undefined,backgroundColor:undefined,font:regular,textColor:rgb(0,0,0)})
  campo.setFontSize(layout.size)
  campo.updateAppearances(regular,()=>layout.linhas.flatMap((linha,i)=>drawText(regular.encodeText(linha),{x:f.partes?(sub.w-regular.widthOfTextAtSize(linha,layout.size))/2:1,y:sub.h-layout.baseline-i*layout.entrelinhas,font:regular.name,size:layout.size,color:rgb(0,0,0),rotate:degrees(0),xSkew:degrees(0),ySkew:degrees(0)})))
  if(!f.partes&&dataCampoHemopa(f.key))alinharDataPdfP6(campo,regular,'hemopa',f.key,Math.min(10,f.h*.8)*escalaFonte)
 }
 const exclusivos=new Map<string,ReturnType<typeof form.createRadioGroup>>()
 const aparenciaMarca=()=>({normal:{on:[...drawLine({start:{x:.5,y:.5},end:{x:3.5,y:4.5},thickness:.6,color:rgb(0,0,0)}),...drawLine({start:{x:.5,y:4.5},end:{x:3.5,y:.5},thickness:.6,color:rgb(0,0,0)})],off:[]}})
 for(const m of HEMOPA_MARCAS){
  const opts={x:m.x,y:pdf.getPage(m.page).getHeight()-m.y-5,width:4,height:5,borderWidth:0,borderColor:undefined,backgroundColor:undefined,textColor:rgb(0,0,0)}
  if(m.exclusivo){let g=exclusivos.get(m.exclusivo);if(!g){g=form.createRadioGroup(m.exclusivo);exclusivos.set(m.exclusivo,g)};g.addOptionToPage(m.key,pdf.getPage(m.page),opts)}
  else {const f=form.createCheckBox(m.key);f.addToPage(pdf.getPage(m.page),opts);if(campos[m.key]==='sim')f.check();else f.uncheck();f.updateAppearances(aparenciaMarca)}
 }
 for(const [key,g] of exclusivos){const m=HEMOPA_MARCAS.find(m=>m.exclusivo===key&&campos[m.key]==='sim');if(m)g.select(m.key);g.updateAppearances(aparenciaMarca)}
 pdf.setTitle('Formulário de requisição de sangue — FORM AT 10')
 pdf.setSubject('Impresso anexado; identificação automática e demais campos manuais.')
 pdf.setAuthor('')
 return pdf.save({updateFieldAppearances:false})
}
