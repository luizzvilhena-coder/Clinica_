'use client'
import {nomeAssinaturaDocumento} from './profissional-cliente'
import {PDFDocument,PDFName,StandardFonts,rgb,type PDFFont} from 'pdf-lib'

export type DadosEvolucaoPdfP6={nome:string;leito:number;data:string;hospital:string;profissional:string;prontuario:string;texto:string;idade?:string|number;sexo?:string;admissaoHospital?:string;setor?:string}
const seguro=(value:string)=>String(value||'').replace(/[\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/₂/g,'2').replace(/³/g,'3').replace(/[^\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')
const dataBr=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('/'):value

function quebrar(texto:string,font:PDFFont,size:number,width:number){
 return texto.split('\n').flatMap(linha=>{
  if(!linha.trim())return ['']
  const linhas:string[]=[];let atual=''
  for(const palavra of linha.trim().split(/\s+/)){
   const candidata=atual?atual+' '+palavra:palavra
   if(font.widthOfTextAtSize(candidata,size)<=width){atual=candidata;continue}
   if(atual){linhas.push(atual);atual=''}
   for(const char of palavra){
    if(atual&&font.widthOfTextAtSize(atual+char,size)>width){linhas.push(atual);atual=''}
    atual+=char
   }
  }
  if(atual)linhas.push(atual)
  return linhas
 })
}

/** Uma ou duas páginas, medidas com a mesma fonte e entrelinha da aparência do PDF. */
export async function criarEvolucaoPdfP6(dados:DadosEvolucaoPdfP6,editavel=true){
 const pdf=await PDFDocument.create()
 const font=await pdf.embedFont(StandardFonts.Helvetica)
 const bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const form=pdf.getForm()
 const width=539,height=700
 const texto=seguro(dados.texto).replace(/\n[ \t]*\n(?:[ \t]*\n)+/g,'\n\n').trim()
 const medir=(size:number)=>{
  const linhas=quebrar(texto,font,size,width-4)
  const lineHeight=font.heightAtSize(size)*1.2
  const capacidade=Math.max(1,Math.floor((height-2)/lineHeight))
  return {size,linhas,capacidade}
 }
 let layout=medir(10.5)
 if(layout.linhas.length>layout.capacidade*2){
  // Seleciona a maior fonte que comporta todo o texto em duas folhas, sem cortar conteúdo.
  let min=0.25,max=10.5
  for(let i=0;i<18;i++){
   const meio=(min+max)/2,teste=medir(meio)
   if(teste.linhas.length<=teste.capacidade*2)min=meio
   else max=meio
  }
  layout=medir(Math.floor(min*100)/100)
 }
 const paginas=Math.max(1,Math.ceil(layout.linhas.length/layout.capacidade))
 if(paginas>2)throw Error('Não foi possível acomodar a evolução em duas páginas.')
 pdf.setTitle('Evolução médica - '+seguro(dados.nome))
 pdf.setAuthor(seguro(nomeAssinaturaDocumento(dados.profissional)))
 pdf.setSubject('Evolução de '+dataBr(dados.data))
 const ajustar=(text:string,maxWidth:number,initial:number)=>{
  let size=initial
  const measured=bold.widthOfTextAtSize(text,size)
  if(measured>maxWidth)size=initial*maxWidth/measured
  return size
 }
 for(let i=0;i<paginas;i++){
  const page=pdf.addPage([595,842])
  const hospital=seguro(dados.hospital||'HOSPITAL').toLocaleUpperCase('pt-BR')
  page.drawText(hospital,{x:28,y:816,size:ajustar(hospital,365,10),font:bold})
  page.drawText('EVOLUÇÃO MÉDICA',{x:418,y:816,size:10,font:bold})
  const paciente=seguro(dados.nome||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR')
  page.drawText(paciente,{x:28,y:800,size:ajustar(paciente,width-68,10.5),font:bold})
  page.drawText('LEITO '+String(dados.leito).padStart(2,'0'),{x:510,y:800,size:8.5,font:bold})
  const identificacao=seguro([dataBr(dados.data),dados.idade!==undefined&&String(dados.idade)?String(dados.idade)+' ANOS':'',dados.prontuario?'PRONTUÁRIO '+dados.prontuario:'',dados.sexo?'SEXO '+dados.sexo:'',dados.admissaoHospital?'DIH '+dataBr(dados.admissaoHospital):'',dados.setor||''].filter(Boolean).join(' | '))
  page.drawText(identificacao,{x:28,y:786,size:ajustar(identificacao,width,8),font})
  page.drawLine({start:{x:28,y:779},end:{x:567,y:779},thickness:0.5,color:rgb(.55,.65,.63)})
  const campo=form.createTextField('evolucao_pagina_'+(i+1))
  campo.enableMultiline()
  campo.setText(layout.linhas.slice(i*layout.capacidade,(i+1)*layout.capacidade).join('\n'))
  campo.addToPage(page,{x:28,y:74,width,height,borderWidth:0,backgroundColor:rgb(1,1,1)})
  campo.setFontSize(layout.size)
  campo.updateAppearances(font)
  const medico=seguro('MÉDICO: '+nomeAssinaturaDocumento(dados.profissional||'NÃO INFORMADO'))
  page.drawText(medico,{x:28,y:57,size:ajustar(medico,width,8),font:bold})
  page.drawLine({start:{x:28,y:35},end:{x:300,y:35},thickness:0.5,color:rgb(.4,.4,.4)})
  page.drawText('ASSINATURA / CARIMBO',{x:28,y:24,size:7,font})
  page.drawText('PÁGINA '+(i+1)+'/'+paginas,{x:512,y:24,size:7,font})
 }
 if(!editavel){form.flatten();for(const page of pdf.getPages())page.node.delete(PDFName.of('Annots'))}
 return pdf.save()
}

/** Abre no visualizador do navegador; não força download nem envia dados para serviços externos. */
export async function downloadEvolucaoEditavelPdf(filename:string,dados:DadosEvolucaoPdfP6,editavel=true){
 const aba=window.open('about:blank','_blank')
 if(aba)aba.opener=null
 try{
  const bytes=await criarEvolucaoPdfP6(dados,editavel)
  const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}))
  if(aba)aba.location.replace(url)
  else{
   const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener'
   document.body.appendChild(link);link.click();link.remove()
  }
  setTimeout(()=>URL.revokeObjectURL(url),600000)
 }catch(error){aba?.close();throw error}
}

