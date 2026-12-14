'use client'
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import type {DocumentoEvolucoesEditaveis} from './abrir-evolucoes-editaveis'

const seguro=(texto:string)=>String(texto||'').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\r\n?/g,'\n').replace(/[^\x0A\x20-\x7E\u00A0-\u00FF]/g,' ')

/** Campos AcroForm preservam a edição do texto no arquivo PDF baixado. */
export async function gerarEvolucoesPorLeitoPdf(doc:DocumentoEvolucoesEditaveis){
 const pdf=await PDFDocument.create()
 const fonte=await pdf.embedFont(StandardFonts.Helvetica)
 const negrito=await pdf.embedFont(StandardFonts.HelveticaBold)
 const formulario=pdf.getForm()
 const quebrar=(texto:string,largura:number,tamanho:number)=>seguro(texto).split('\n').flatMap(paragrafo=>{
  if(!paragrafo.trim())return ['']
  const linhas:string[]=[];let atual=''
  for(const palavra of paragrafo.trim().split(/\s+/)){
   const proxima=atual?atual+' '+palavra:palavra
   if(fonte.widthOfTextAtSize(proxima,tamanho)<=largura){atual=proxima;continue}
   if(atual){linhas.push(atual);atual=''}
   for(const letra of palavra){if(atual&&fonte.widthOfTextAtSize(atual+letra,tamanho)>largura){linhas.push(atual);atual=''}atual+=letra}
  }
  if(atual)linhas.push(atual)
  return linhas
 })
 const porPagina=43
 for(let indice=0;indice<doc.secoes.length;indice++){
  const secao=doc.secoes[indice],linhas=quebrar(secao.texto,505,10)
  const paginas=Math.max(1,Math.ceil(linhas.length/porPagina))
  for(let pagina=0;pagina<paginas;pagina++){
   const folha=pdf.addPage([595,842])
   // Título e identificação também ficam em campos editáveis.
   for(const [nome,valor,y,altura,tamanho] of [
    ['titulo',doc.titulo,783,34,12],['leito',secao.titulo,744,32,10]
   ] as const){
    const campo=formulario.createTextField(`${nome}_${indice+1}_${pagina+1}`)
    campo.enableMultiline();campo.setText(quebrar(valor,505,tamanho).join('\n'))
    campo.addToPage(folha,{x:36,y,width:523,height:altura,borderWidth:0})
    campo.setFontSize(tamanho);campo.updateAppearances(negrito)
   }
   const campo=formulario.createTextField(`evolucao_${indice+1}_pagina_${pagina+1}`)
   campo.enableMultiline();campo.setText(linhas.slice(pagina*porPagina,(pagina+1)*porPagina).join('\n'))
   campo.addToPage(folha,{x:36,y:80,width:523,height:650,borderWidth:.6,borderColor:rgb(.5,.6,.7),backgroundColor:rgb(1,1,1)})
   campo.setFontSize(10);campo.updateAppearances(fonte)
   folha.drawText(`EVOLUCAO ${indice+1} - PAGINA ${pagina+1}/${paginas}`,{x:36,y:53,size:8,font:fonte})
  }
 }
 if(!doc.secoes.length)throw Error('Nenhuma evolução para gerar.')
 pdf.setTitle(seguro(doc.titulo))
 return pdf.save()
}

export async function baixarEvolucoesPorLeitoPdf(doc:DocumentoEvolucoesEditaveis){
 const bytes=await gerarEvolucoesPorLeitoPdf(doc)
 const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}))
 const link=document.createElement('a');link.href=url;link.download=doc.arquivo;document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
