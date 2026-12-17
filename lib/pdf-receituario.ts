import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib'
import {HOSPITAIS_DOCUMENTOS} from './hospitais-documentos-p6'
import {conferirReceituario,type DadosReceituario} from './receituario'

const textoSeguro=(s:string)=>s.replace(/[–—]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')
function linhasTexto(texto:string,font:PDFFont,size:number,width:number){
 const saida:string[]=[]
 for(const linha of textoSeguro(texto).split('\n')){
  if(!linha.trim()){saida.push('');continue}
  let atual=''
  for(const palavra of linha.trim().split(/\s+/)){
   const tentativa=atual?atual+' '+palavra:palavra
   if(font.widthOfTextAtSize(tentativa,size)<=width){atual=tentativa;continue}
   if(atual){saida.push(atual);atual=''}
   let pedaco=''
   for(const char of palavra){
    if(pedaco&&font.widthOfTextAtSize(pedaco+char,size)>width){saida.push(pedaco);pedaco=''}
    pedaco+=char
   }
   atual=pedaco
  }
  saida.push(atual)
 }
 return saida
}
/** Duas vias em cada A4 horizontal; uma ocupa exatamente cada metade. */
export async function gerarPdfReceituario(dados:DadosReceituario,escalaFonte=1){
 conferirReceituario(dados)
 const pdf=await PDFDocument.create()
 const font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const hospital=HOSPITAIS_DOCUMENTOS.find(h=>h.cnes===dados.hospitalCnes)!
 const data=dados.data.split('-').reverse().join('/')
 const largura=841.89,altura=595.28,metade=largura/2,margem=23
 const area=metade-2*margem,tamanho=10*escalaFonte,alturaLinha=12.2*escalaFonte,porPagina=Math.floor(26/escalaFonte)
 const linhas=linhasTexto(dados.texto,font,tamanho,area)
 function ajustarNome(texto:string,base:number,limite:number){
  let size=Math.min(limite,base*escalaFonte)
  while(linhasTexto(texto,bold,size,area).length>2&&size>3)size-=.25
  const linhas=linhasTexto(texto,bold,size,area)
  if(linhas.length>2)throw Error('O nome excedeu o espaço disponível no receituário.')
  return {size,linhas}
 }
 const paciente=ajustarNome('PACIENTE: '+dados.paciente,9.6,11)
 const medico=ajustarNome(dados.autor.nomeCompleto,8.5,9)
 const paginas=Math.max(1,Math.ceil(linhas.length/porPagina))
 const ink=rgb(.06,.08,.12)
 pdf.setTitle('Receituário - duas vias lado a lado - A4 horizontal')
 pdf.setAuthor(`${dados.autor.nomeCompleto} - CRM ${dados.autor.crmUf} ${dados.autor.crmNumero}`)
 for(let indice=0;indice<paginas;indice++){
  const page=pdf.addPage([largura,altura])
  page.drawLine({start:{x:metade,y:17},end:{x:metade,y:altura-17},thickness:.65,color:rgb(.65,.68,.73),dashArray:[4,4]})
  for(let via=0;via<2;via++){
   const base=via*metade,x=base+margem,centro=base+metade/2
   const centralizar=(texto:string,y:number,size:number,forte=false)=>{
    const valor=textoSeguro(texto),f=forte?bold:font
    const larguraTexto=f.widthOfTextAtSize(valor,size)
    // Cabeçalhos longos precisam permanecer na metade da folha.
    const tamanhoReal=larguraTexto>area?size*area/larguraTexto:size
    page.drawText(valor,{x:centro-f.widthOfTextAtSize(valor,tamanhoReal)/2,y,size:tamanhoReal,font:f,color:ink})
   }
   centralizar('Prefeitura do Município de Belém',561,10.2,true)
   centralizar('Secretaria Municipal de Saúde',545,9)
   centralizar(hospital.nome,527,9,true)
   centralizar('CNES '+hospital.cnes,512,8)
   page.drawLine({start:{x,y:504},end:{x:x+area,y:504},thickness:.7,color:ink})
   centralizar('RECEITUÁRIO',484,13.5,true)
   centralizar(`${via+1}ª VIA${paginas>1?' - PÁGINA '+(indice+1)+'/'+paginas:''}`,468,8.5)
   paciente.linhas.forEach((linha,i)=>page.drawText(linha,{x,y:450-i*12,size:paciente.size,font:bold,color:ink}))
   page.drawText('DATA: '+data,{x,y:414,size:Math.min(12,9.5*escalaFonte),font,color:ink})
   if(dados.prontuario){
    const prontuario=textoSeguro('PRONTUÁRIO: '+dados.prontuario).replace(/\s+/g,' ')
    page.drawText(prontuario,{x:x+140,y:414,size:Math.min(8.5*escalaFonte,(area-140)/Math.max(1,font.widthOfTextAtSize(prontuario,1))),font,color:ink})
   }
   let y=393
   for(const linha of linhas.slice(indice*porPagina,(indice+1)*porPagina)){
    if(linha)page.drawText(linha,{x,y,size:tamanho,font,color:ink})
    y-=alturaLinha
   }
   page.drawLine({start:{x,y:66},end:{x:x+area*.62,y:66},thickness:.6,color:ink})
   medico.linhas.forEach((linha,i)=>page.drawText(linha,{x,y:52-i*10,size:medico.size,font:bold,color:ink}))
   page.drawText(`CRM ${dados.autor.crmUf} ${dados.autor.crmNumero}`,{x,y:23,size:8*escalaFonte,font,color:ink})
   page.drawText('Assinatura / carimbo',{x:x+area*.64,y:23,size:8,font,color:ink})
  }
 }
 return pdf.save()
}
