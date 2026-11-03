'use client'
import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'

type Dados={nome:string;leito:number;data:string;hospital:string;setor:string;dataNascimento?:string;profissional:string;prontuario:string;texto:string}
const seguro=(value:string)=>String(value||'').replace(/[\u2013\u2014]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[^\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,' ').replace(/\r\n?/g,'\n')
const quebrar=(texto:string,limite=86)=>texto.split('\n').flatMap(linha=>{if(!linha.trim())return [''];const out:string[]=[];let atual='';for(const palavra of linha.split(/\s+/)){if((atual+' '+palavra).trim().length>limite){if(atual)out.push(atual);atual=palavra}else atual=(atual+' '+palavra).trim()}if(atual)out.push(atual);return out})
export async function downloadEvolucaoEditavelPdf(filename:string,dados:Dados){
 const pdf=await PDFDocument.create()
 const font=await pdf.embedFont(StandardFonts.Helvetica)
 const bold=await pdf.embedFont(StandardFonts.HelveticaBold)
 const form=pdf.getForm()
 const linhas=quebrar(seguro(dados.texto))
 const porPagina=43
 const paginas=Math.max(1,Math.ceil(linhas.length/porPagina))
 const data=dados.data.split('-').reverse().join('/')
 for(let i=0;i<paginas;i++){
  const page=pdf.addPage([595,842])
  const local=seguro(dados.hospital||'LOCAL NAO INFORMADO').slice(0,54)
  const setor=seguro(dados.setor||'UTI').toLocaleUpperCase('pt-BR')
  page.drawText(local,{x:36,y:800,size:12,font:bold,color:rgb(0.02,0.34,0.38)})
  page.drawText(setor,{x:440,y:800,size:12,font:bold,color:rgb(0.02,0.34,0.38),maxWidth:119})
  page.drawText('EVOLUCAO MEDICA',{x:36,y:785,size:9,font:bold,color:rgb(0.02,0.34,0.38)})
  page.drawText(seguro('PACIENTE: '+dados.nome+' | LEITO '+String(dados.leito).padStart(2,'0')).slice(0,95),{x:36,y:768,size:9,font:bold})
  page.drawText(seguro('DATA: '+data+' | NASCIMENTO: '+(dados.dataNascimento?dados.dataNascimento.split('-').reverse().join('/'):'-')+' | PRONTUARIO: '+(dados.prontuario||'-')+' | PAGINA '+(i+1)+'/'+paginas).slice(0,100),{x:36,y:753,size:9,font})
  const campo=form.createTextField('evolucao_pagina_'+(i+1))
  campo.enableMultiline()
  campo.setText(linhas.slice(i*porPagina,(i+1)*porPagina).join('\n'))
  campo.addToPage(page,{x:36,y:103,width:523,height:642,borderWidth:0.8,borderColor:rgb(0.4,0.6,0.6),backgroundColor:rgb(1,1,1)})
  campo.setFontSize(9)
  campo.updateAppearances(font)
  page.drawText(seguro('MEDICO: '+(dados.profissional||'NAO INFORMADO')).slice(0,90),{x:36,y:76,size:9,font:bold})
  page.drawLine({start:{x:36,y:52},end:{x:290,y:52},thickness:0.7,color:rgb(0.3,0.3,0.3)})
  page.drawText('ASSINATURA / CARIMBO',{x:36,y:39,size:8,font})
 }
 const bytes=await pdf.save()
 const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'})
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
