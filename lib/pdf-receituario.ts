import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'
import {conferirReceituario,type DadosReceituario} from './receituario'
const textoSeguro=(s:string)=>s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')
function linhasTexto(texto:string,font:PDFFont,size:number,width:number){return textoSeguro(texto).split('\n').flatMap(linha=>{if(!linha.trim())return [''];const saida:string[]=[];let atual='';for(const palavra of linha.trim().split(/\s+/)){if(font.widthOfTextAtSize((atual?' '+atual:'').trim()+(atual?' ':'')+palavra,size)>width){if(atual){saida.push(atual);atual=''}let pedaco='';for(const c of palavra){if(pedaco&&font.widthOfTextAtSize(pedaco+c,size)>width){saida.push(pedaco);pedaco=c}else pedaco+=c}atual=pedaco}else atual+=(atual?' ':'')+palavra}if(atual)saida.push(atual);return saida})}
export async function gerarPdfReceituario(dados:DadosReceituario){
 conferirReceituario(dados)
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const hospital=HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===dados.hospitalCnes)!,data=dados.data.split('-').reverse().join('/'),size=12,lineHeight=18,porPagina=29
 const linhas=linhasTexto(dados.texto,font,size,511),paginas=Math.max(1,Math.ceil(linhas.length/porPagina))
 pdf.setTitle('Receituário em duas vias');pdf.setAuthor(`${dados.autor.nomeCompleto} - CRM ${dados.autor.crmUf} ${dados.autor.crmNumero}`)
 for(let via=1;via<=2;via++)for(let indice=0;indice<paginas;indice++){
  const page=pdf.addPage([595.28,841.89]),ink=rgb(.06,.08,.12)
  const centro=(texto:string,y:number,tamanho:number,negrito=false)=>{const f=negrito?bold:font,s=textoSeguro(texto);page.drawText(s,{x:(595.28-f.widthOfTextAtSize(s,tamanho))/2,y,size:tamanho,font:f,color:ink})}
  centro('Prefeitura do Município de Belém',790,14,true);centro('Secretaria Municipal de Saúde',771,11)
  centro(hospital.nome,750,9.3,true);centro('CNES '+hospital.cnes,735,8)
  page.drawLine({start:{x:42,y:722},end:{x:553,y:722},thickness:.8,color:ink})
  centro('RECEITUÁRIO',696,16,true)
  page.drawText(`${via}ª via${paginas>1?' - página '+(indice+1)+'/'+paginas:''}`,{x:452,y:699,size:9,font,color:ink})
  const nomes=linhasTexto('Paciente: '+dados.paciente,bold,11,511)
  nomes.slice(0,2).forEach((t,i)=>page.drawText(t,{x:42,y:666-i*15,size:11,font:bold,color:ink}))
  page.drawText('Data: '+data,{x:42,y:627,size:10,font,color:ink})
  if(dados.prontuario)page.drawText(textoSeguro('Prontuário: '+dados.prontuario).slice(0,65),{x:264,y:627,size:9,font,color:ink})
  let y=596;for(const linha of linhas.slice(indice*porPagina,(indice+1)*porPagina)){if(linha)page.drawText(linha,{x:42,y,size,font,color:ink});y-=lineHeight}
  page.drawLine({start:{x:42,y:61},end:{x:324,y:61},thickness:.6,color:ink})
  const medico=linhasTexto(dados.autor.nomeCompleto,bold,10,282)
  medico.slice(0,2).forEach((t,i)=>page.drawText(t,{x:42,y:46-i*12,size:10,font:bold,color:ink}))
  page.drawText(`CRM ${dados.autor.crmUf} ${dados.autor.crmNumero}`,{x:42,y:18,size:9,font,color:ink})
  page.drawRectangle({x:350,y:17,width:203,height:65,borderWidth:.6,borderColor:rgb(.5,.5,.5)})
  page.drawText('Assinatura e carimbo',{x:403,y:23,size:8,font,color:ink})
 }
 return pdf.save()
}
