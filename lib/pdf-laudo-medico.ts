import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib'

export type DadosLaudoMedicoP6={
 titulo?:string
 paciente:string
 data:string
 texto:string
 hospital?:string
 medico?:string
 crmNumero?:string
 crmUf?:string
}
const seguro=(s:string)=>s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')

function quebrar(texto:string,font:PDFFont,size:number,maxWidth:number){
 const linhas:string[]=[]
 for(const paragrafo of seguro(texto).split('\n')){
  if(!paragrafo.trim()){linhas.push('');continue}
  let atual=''
  for(const palavra of paragrafo.trim().split(/\s+/)){
   const junta=atual?atual+' '+palavra:palavra
   if(font.widthOfTextAtSize(junta,size)<=maxWidth){atual=junta;continue}
   if(atual){linhas.push(atual);atual=''}
   let pedaco=''
   for(const char of palavra){
    if(pedaco&&font.widthOfTextAtSize(pedaco+char,size)>maxWidth){linhas.push(pedaco);pedaco=''}
    pedaco+=char
   }
   atual=pedaco
  }
  linhas.push(atual)
 }
 return linhas
}
/** Base de documentos simples em A4 vertical; mantém laudo médico como padrão. */
export async function gerarPdfLaudoMedico(d:DadosLaudoMedicoP6,escalaFonte=1){
 if(!d.paciente.trim())throw Error('Informe o nome do paciente.')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.data)||!Number.isFinite(Date.parse(d.data+'T12:00:00Z'))||new Date(d.data+'T12:00:00Z').toISOString().slice(0,10)!==d.data)throw Error(d.titulo?'Confira a data do documento.':'Confira a data do laudo.')
 if(!d.texto.trim()||d.texto.length>12000)throw Error(d.titulo?'Preencha o documento (até 12.000 caracteres).':'Preencha o laudo médico (até 12.000 caracteres).')
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const largura=595.28,altura=841.89,margem=51,limite=largura-2*margem
 const tamanho=11*escalaFonte,alturaLinha=17.5*escalaFonte,linhas=quebrar(d.texto,font,tamanho,limite)
 const capacidade=Math.floor(27/escalaFonte),total=Math.max(1,Math.ceil(linhas.length/capacidade))
 const ink=rgb(.06,.08,.12),cinza=rgb(.35,.4,.47)
 pdf.setTitle((d.titulo||'Laudo médico')+' - A4')
 if(d.medico)pdf.setAuthor(seguro(d.medico))
 const data=d.data.split('-').reverse().join('/')
 for(let i=0;i<total;i++){
  const page=pdf.addPage([largura,altura])
  const tituloHospital=seguro(d.hospital?.trim()||'')
  if(tituloHospital){
   const size=Math.min(12,12*limite/Math.max(1,bold.widthOfTextAtSize(tituloHospital,12)))
   page.drawText(tituloHospital,{x:(largura-bold.widthOfTextAtSize(tituloHospital,size))/2,y:787,font:bold,size,color:ink})
  }
  const titulo=seguro(d.titulo||'LAUDO MÉDICO').toLocaleUpperCase('pt-BR')
  const tamanhoTitulo=Math.min(16,limite/Math.max(1,bold.widthOfTextAtSize(titulo,1)))
  page.drawText(titulo,{x:(largura-bold.widthOfTextAtSize(titulo,tamanhoTitulo))/2,y:746,font:bold,size:tamanhoTitulo,color:ink})
  page.drawLine({start:{x:margem,y:731},end:{x:largura-margem,y:731},thickness:.8,color:cinza})
  let fonteNome=Math.min(12.5,10.4*escalaFonte)
  const nome=()=>quebrar('PACIENTE: '+d.paciente,bold,fonteNome,limite)
  while(nome().length>2&&fonteNome>4)fonteNome-=.25
  const linhasNome=nome()
  if(linhasNome.length>2)throw Error('O nome do paciente excedeu a área de identificação.')
  linhasNome.forEach((line,index)=>page.drawText(line,{x:margem,y:703-index*15,size:fonteNome,font:bold,color:ink}))
  page.drawText('DATA: '+data,{x:margem,y:665,size:10*escalaFonte,font,color:ink})
  let y=625
  for(const linha of linhas.slice(i*capacidade,(i+1)*capacidade)){
   if(linha)page.drawText(linha,{x:margem,y,size:tamanho,font,color:ink})
   y-=alturaLinha
  }
  page.drawLine({start:{x:145,y:99},end:{x:largura-145,y:99},thickness:.65,color:ink})
  if(d.medico?.trim()){
   const medico=seguro(d.medico).replace(/\s+/g,' '),size=Math.min(11,9.5*escalaFonte,limite/Math.max(1,bold.widthOfTextAtSize(medico,1)))
   page.drawText(medico,{x:(largura-bold.widthOfTextAtSize(medico,size))/2,y:83,size,font:bold,color:ink})
  }
  if(d.crmNumero?.trim()){
   const crm=seguro('CRM '+(d.crmUf||'')+' '+d.crmNumero)
   const size=Math.min(11,9*escalaFonte)
   page.drawText(crm,{x:(largura-font.widthOfTextAtSize(crm,size))/2,y:68,size,font,color:ink})
  }else page.drawText('Assinatura e carimbo do médico',{x:196,y:78,size:9,font,color:ink})
  if(total>1)page.drawText('Página '+(i+1)+' de '+total,{x:largura-margem-65,y:35,size:8,font,color:cinza})
 }
 return pdf.save()
}
