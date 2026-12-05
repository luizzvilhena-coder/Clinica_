import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import type {SolicitacaoMedicaP6} from './solicitacoes-medicas-p6'
const texto=(s:string)=>s.replace(/[–—]/g,'-').replace(/₂/g,'2').replace(/₄/g,'4').replace(/β/g,'beta').replace(/[^\x20-\x7e\xa0-\xff\n]/g,' ')
export async function criarPdfSolicitacaoP6(r:SolicitacaoMedicaP6){
 const doc=await PDFDocument.create(),regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold)
 const azul=rgb(.08,.2,.35),cinza=rgb(.3,.35,.4)
 let page=doc.addPage([595.28,841.89]),y=800
 const escrever=(s:string,size=10,negrito=false)=>{
  const fonte=negrito?bold:regular,linhas:string[]=[]
  for(const original of texto(s).split('\n')){let linha='';for(const palavra of original.split(/\s+/)){const teste=(linha+' '+palavra).trim();if(fonte.widthOfTextAtSize(teste,size)>507&&linha){linhas.push(linha);linha=palavra}else linha=teste}linhas.push(linha)}
  for(const linha of linhas){if(y<85){rodape();page=doc.addPage([595.28,841.89]);y=800;cabecalho()}page.drawText(linha,{x:44,y,size,font:fonte,color:negrito?azul:cinza});y-=size+5}
 }
 const cabecalho=()=>{
  escrever(r.paciente.hospital||'SOLICITAÇÃO MÉDICA',12,true);escrever('SOLICITAÇÃO DE EXAMES',15,true)
  escrever('Paciente: '+r.paciente.nome,11,true)
  escrever('Prontuário: '+(r.paciente.prontuario||'Não informado')+'   |   Leito: '+r.paciente.leito+'   |   Setor: '+r.paciente.setor)
  escrever('Data: '+r.data.split('-').reverse().join('/')+'   |   Local de coleta / realização: '+r.localColeta)
  page.drawLine({start:{x:44,y:y-2},end:{x:551,y:y-2},thickness:.7,color:rgb(.7,.76,.82)});y-=20
 }
 const rodape=()=>{
  page.drawText(texto(r.profissional||'Médico solicitante'),{x:44,y:49,size:10,font:bold,color:azul})
  page.drawText('Assinatura / carimbo: ____________________________________',{x:44,y:32,size:9,font:regular,color:cinza})
 }
 cabecalho()
 if(r.indicacao.trim()){escrever('Indicação clínica',10,true);escrever(r.indicacao);y-=8}
 for(const [i,e] of r.exames.entries()){
  if(y<132){rodape();page=doc.addPage([595.28,841.89]);y=800;cabecalho()}
  escrever((i+1)+'. '+e.nome,11,true)
  if(e.complemento)escrever(e.complemento)
  escrever('Chave: '+e.chave,9)
  y-=10
 }
 rodape()
 const paginas=doc.getPages();paginas.forEach((p,i)=>p.drawText(`${i+1} / ${paginas.length}`,{x:520,y:32,size:9,font:regular,color:cinza}))
 doc.setTitle('Solicitação de exames - '+r.paciente.nome);doc.setAuthor(r.profissional)
 return doc.save()
}
export async function abrirPdfSolicitacaoP6(r:SolicitacaoMedicaP6,aba:Window|null){
 try{
  const bytes=await criarPdfSolicitacaoP6(r),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}))
  if(aba&&!aba.closed)aba.location.href=url
  else{const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.click()}
  setTimeout(()=>URL.revokeObjectURL(url),300000)
 }catch(e){aba?.close();throw e}
}
