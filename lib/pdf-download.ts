'use client'
import {nomeAssinaturaDocumento} from './profissional-cliente'

const latin=(s:string)=>String(s||'').replace(/[–—]/g,'-').replace(/[•·]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,' ').replace(/\s{2,}/g,' ').trim()
const abrirPdfNovaAba=(url:string)=>{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';document.body.appendChild(link);link.click();link.remove()}
const formatPdfDate=(raw:unknown)=>String(raw??'').trim().replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,(match,year,month,day)=>`${day.padStart(2,'0')}/${month.padStart(2,'0')}/${year}`)
const cleanDoctorName=(raw:unknown)=>nomeAssinaturaDocumento(String(raw??'').replace(/\s*(?:[|,–—-]\s*)?CRM(?:\s*[-/]?\s*[A-Z]{2})?\s*[:.]?\s*\d+(?:[-/]\d+)?/gi,'').replace(/[|,–—-]+\s*$/,'').replace(/\s{2,}/g,' ').trim())
const esc=(s:string)=>latin(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
const wrap=(text:string,max=84)=>{const words=latin(text).split(/\s+/);const out:string[]=[];let line='';for(const w of words){if((line+' '+w).trim().length>max){if(line)out.push(line);line=w}else line=(line+' '+w).trim()}if(line)out.push(line);return out}

export function downloadTextPdf(filename:string,title:string,sections:{heading:string;lines:string[]}[]){
 const objects:string[]=[];const add=(s:string)=>{objects.push(s);return objects.length}
 const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
 const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
 const pageIds:number[]=[];let cmds:string[]=[];let y=800
 const start=()=>{cmds=['BT','/F2 15 Tf',`45 800 Td (${esc(title)}) Tj`,'ET'];y=772}
 const finish=()=>{const stream=cmds.join('\n');const content=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);pageIds.push(add(`<< /Type /Page /Parent PAGESREF /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${bold} 0 R >> >> /Contents ${content} 0 R >>`))}
 const ensure=(need=30)=>{if(y<55+need){finish();start()}}
 start()
 for(const s of sections){ensure(38);cmds.push('BT','/F2 12 Tf',`45 ${y} Td (${esc(s.heading)}) Tj`,'ET');y-=20;for(const raw of (s.lines.length?s.lines:['-'])){for(const line of wrap(raw)){ensure(17);cmds.push('BT','/F1 10 Tf',`55 ${y} Td (${esc(line)}) Tj`,'ET');y-=15}y-=2}y-=9}
 finish()
 const pagesId=objects.length+1;objects.push(`<< /Type /Pages /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] /Count ${pageIds.length} >>`);for(const id of pageIds)objects[id-1]=objects[id-1].replace('PAGESREF',pagesId+' 0 R');const catalog=add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`)
 let out='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});const xref=out.length;out+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;for(let i=1;i<=objects.length;i++)out+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';out+=`trailer\n<< /Size ${objects.length+1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`
 const blob=new Blob([out],{type:'application/pdf'});const url=URL.createObjectURL(blob);abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)
}



/** Real downloadable PDF: rasterized text preserves Unicode glyphs and accents. */
export function downloadPlantaoColumnsPdf(filename:string,title:string,beds:{title:string;perfil?:{categoria:'instavel'|'observacao'|'estavel';numero?:number;rotulo:string};columns:{title:string;entries:{label:string;text:string}[]}[]}[]){
 const W=1191,H=842,margin=24,gap=10,cw=(W-48-40)/5
 // 50% maior que o laboratório anterior (9 px). Usado nas passagens
 // normal e editável, pois ambas chamam este mesmo gerador de PDF.
 const LAB_FONT_SIZE=13.5
 const LAB_LINE_HEIGHT=18
 const REGULAR_LINE_HEIGHT=12
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
 ctx.scale(2,2)
 const font=(bold:boolean,size:number)=> (bold?'bold ':'')+size+'px Arial, sans-serif'
 const wrap=(str:string,width:number,bold=false,size=11)=>{
  ctx.font=font(bold,size);const lines:string[]=[];let line=''
  for(const word of String(str||'—').split(/\s+/)){
   const next=line?line+' '+word:word
   if(ctx.measureText(next).width<=width){line=next;continue}
   if(line){lines.push(line);line=''}
   let part=''
   for(const char of word){if(part&&ctx.measureText(part+char).width>width){lines.push(part);part=char}else part+=char}
   line=part
  }
  if(line)lines.push(line)
  return lines.length?lines:['—']
 }
 type L={t:string;b:boolean;lab?:boolean;accent?:boolean;underline?:string;grid?:'head1'|'head2'|'empty'}
 const prepared=beds.map(b=>({title:b.title.toLocaleUpperCase('pt-BR'),perfil:b.perfil,cols:b.columns.map(c=>{
  const lines:L[]=[]
  let inLab=false
  let inAccent=false
  let secao=''
  for(const e of c.entries){
   if(e.label){secao=e.label.toLocaleLowerCase('pt-BR');inLab=secao==='laboratório';inAccent=secao==='prescrição'}
   if(e.label&&lines.length&&c.title.toLocaleUpperCase('pt-BR')!=='IDENTIFICAÇÃO')lines.push({t:'',b:false})
   if(e.label)wrap(e.label.toUpperCase(),cw-14,true,10).forEach(t=>lines.push({t,b:true,accent:inAccent}))
   if(secao==='sinais vitais'){
    lines.push({t:'',b:false,grid:'head1'})
    lines.push({t:'',b:false,grid:'empty'})
    lines.push({t:'',b:false,grid:'empty'})
    lines.push({t:'',b:false,grid:'head2'})
    lines.push({t:'',b:false,grid:'empty'})
    lines.push({t:'',b:false,grid:'empty'})
    continue
   }
   const itemLines=wrap('- '+e.text.toLocaleUpperCase('pt-BR'),cw-(inLab?20:14),false,inLab?LAB_FONT_SIZE:11)
   const destacar=secao==='especialidades'||secao==='exames de imagem'
   const nome=destacar?e.text.toLocaleUpperCase('pt-BR').split(/\s+[—–-]\s+/)[0].trim():''
   itemLines.forEach((t,i)=>lines.push({t,b:false,lab:inLab,accent:inAccent,...(destacar&&i===0?{underline:nome}:{})}))
  }
  return {title:c.title.toLocaleUpperCase('pt-BR'),lines}
 })}))
 const pages:{title:string;perfil?:{categoria:'instavel'|'observacao'|'estavel';numero?:number;rotulo:string};cols:{title:string;lines:L[]}[];top:number;height:number;lineScale:number}[][]=[]
 const headerH=24,blockHeader=43,bottom=18
 const alturaLinha=(linha:L)=>linha.lab?LAB_LINE_HEIGHT:REGULAR_LINE_HEIGHT
 // Laboratório agora tem sua própria altura de linha; caso contrário,
 // as letras e setas de 13,5 px se sobreporiam nas duas passagens.
 const alturaConteudo=(bed:typeof prepared[number])=>Math.max(1,...bed.cols.map(col=>col.lines.reduce((s,l)=>s+alturaLinha(l),0)))
 let current:typeof pages[number]=[],used=headerH
 for(const bed of prepared){
  const conteudo=alturaConteudo(bed)
  const fullHeight=blockHeader+conteudo+6
  // Quando uma fonte maior não cabe em dois leitos, começa nova página.
  if(current.length && (current.length>=2 || used+fullHeight>H-bottom)){
   pages.push(current);current=[];used=headerH
  }
  const available=H-bottom-used-blockHeader-6
  const lineScale=Math.min(1,available/conteudo)
  const height=blockHeader+conteudo*lineScale+6
  current.push({title:bed.title,perfil:bed.perfil,cols:bed.cols,top:used,height,lineScale})
  used+=height+6
  if(lineScale<1){pages.push(current);current=[];used=headerH}
 }
 if(current.length)pages.push(current)
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let len=0
 const add=(v:string|Uint8Array)=>{const bytes=typeof v==='string'?enc.encode(v):v;chunks.push(bytes);len+=bytes.length}
 const offsets=[0];let n=0
 const begin=()=>{offsets.push(len);n++;add(n+' 0 obj\n');return n}
 const end=()=>add('endobj\n')
 add('%PDF-1.4\n')
 const imgs:number[]=[]
 for(const page of pages){
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#10243b';ctx.font=font(true,15)
  const header=wrap(title.toLocaleUpperCase('pt-BR'),W-margin*2,true,15)
  ctx.fillText(header[0]||'',margin,16)
  if(header[1]){ctx.font=font(true,11);ctx.fillText(header[1],margin,25)}
  for(const block of page){
   const top=block.top
   ctx.fillStyle='#e6f0fb';ctx.fillRect(margin,top,W-margin*2,24)
   ctx.fillStyle='#10243b';ctx.font=font(true,14)
   const nomePerfil=block.perfil?block.perfil.rotulo.toLocaleUpperCase('pt-BR')+(block.perfil.numero?' '+block.perfil.numero:' · ORDEM PENDENTE'):''
   const marcador=nomePerfil?' — '+nomePerfil:''
   const indice=marcador?block.title.indexOf(marcador):-1
   if(block.perfil&&indice>=0){
    const prefixo=block.title.slice(0,indice)
    const restante=block.title.slice(indice+marcador.length).replace(/^\s+[—–-]\s*/, '')
    const inicioX=margin+8
    ctx.fillStyle='#10243b';ctx.fillText(prefixo,inicioX,top+17)
    const badgeText=nomePerfil
    const larguraBadge=ctx.measureText(badgeText).width+16
    const badgeX=inicioX+ctx.measureText(prefixo).width+12
    const cores=block.perfil.categoria==='instavel'?{f:'#b91c1c',t:'#ffffff'}:block.perfil.categoria==='observacao'?{f:'#facc15',t:'#111827'}:{f:'#15803d',t:'#ffffff'}
    ctx.fillStyle=cores.f;ctx.fillRect(badgeX,top+3,larguraBadge,18)
    ctx.fillStyle=cores.t;ctx.font=font(true,12);ctx.fillText(badgeText,badgeX+8,top+16)
    ctx.fillStyle='#10243b';ctx.font=font(true,14)
    if(restante)ctx.fillText(restante,badgeX+larguraBadge+12,top+17,W-margin*2-(badgeX+larguraBadge+12-margin))
   }else ctx.fillText(block.title,margin+8,top+17)
   block.cols.forEach((col,i)=>{
    const x=margin+i*(cw+gap)
    ctx.fillStyle='#e6f0fb';ctx.fillRect(x,top+27,cw,16)
    ctx.fillStyle='#12283e';ctx.font=font(true,10)
    ctx.fillText(wrap(col.title.toUpperCase(),cw-12,true,10)[0],x+5,top+39)
    let y=top+56
    for(const l of col.lines){
     const lineH=alturaLinha(l)*block.lineScale
     if(l.grid){
      const xx=x+3,ww=cw-6,cell=ww/4
      const labels=l.grid==='head1'?['PA/PAM','FC','FR','SpO2']:l.grid==='head2'?['TAX','GC','DU','BH']:null
      ctx.strokeStyle='#64748b';ctx.lineWidth=.55
      for(let k=0;k<4;k++){
       ctx.strokeRect(xx+k*cell,y-lineH+2,cell,lineH)
       if(labels){ctx.fillStyle='#334155';ctx.font=font(true,8);ctx.fillText(labels[k],xx+k*cell+3,y-1)}
      }
     }else if(l.t){
      if(l.accent){ctx.fillStyle='#eaf5f2';ctx.fillRect(x+1,y-11,cw-2,lineH+2)}
      ctx.fillStyle='#171717'
      if(l.lab&&!l.b){
       // Setas do laboratório: mesmo aumento de tamanho e traço reforçado,
       // sem alterar o texto clínico nem suas referências.
       let pos=x+5
       for(const fragmento of l.t.split(/([↑↓])/g).filter(Boolean)){
        const seta=fragmento==='↑'||fragmento==='↓'
        ctx.font=font(seta,seta?LAB_FONT_SIZE:LAB_FONT_SIZE)
        if(seta){ctx.strokeStyle='#171717';ctx.lineWidth=.7;ctx.strokeText(fragmento,pos,y)}
        ctx.fillText(fragmento,pos,y)
        pos+=ctx.measureText(fragmento).width
       }
      }else{
       ctx.font=font(l.b,l.b?10:11)
       ctx.fillText(l.t,x+5,y)
      }
      if(l.underline){
       ctx.strokeStyle='#475569';ctx.lineWidth=.7
       const offset=ctx.measureText('- ').width
       const width=Math.min(ctx.measureText(l.underline).width,cw-18-offset)
       if(width>0){ctx.beginPath();ctx.moveTo(x+5+offset,y+1.5);ctx.lineTo(x+5+offset+width,y+1.5);ctx.stroke()}
      }
     }
     y+=lineH
    }
   })
  }
  const binary=atob(canvas.toDataURL('image/jpeg',0.92).split(',')[1])
  const bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  imgs.push(begin());add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');add(bytes);add('\nendstream\n');end()
 }
 const pageIds:number[]=[]
 const pagesId=imgs.length*3+1
 for(let i=0;i<imgs.length;i++){
  const stream='q\n842 0 0 595 0 0 cm\n/Im'+i+' Do\nQ\n'
  const cid=begin();add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream\n');end()
  const pid=begin();pageIds.push(pid)
  add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im'+i+' '+imgs[i]+' 0 R >> >> /Contents '+cid+' 0 R >>\n');end()
 }
 const actualPages=begin();if(actualPages!==pagesId)throw Error('PDF page references')
 add('<< /Type /Pages /Kids ['+pageIds.map(x=>x+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>\n');end()
 const root=begin();add('<< /Type /Catalog /Pages '+actualPages+' 0 R >>\n');end()
 const xref=len;add('xref\n0 '+(n+1)+'\n0000000000 65535 f \n')
 for(let i=1;i<=n;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
 add('trailer\n<< /Size '+(n+1)+' /Root '+root+' 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}))
 abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)
}



function downloadCanvasPagesPdf(filename:string,canvases:HTMLCanvasElement[],pageWidth:number,pageHeight:number){
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0]
 const add=(value:string|Uint8Array)=>{const bytes=typeof value==='string'?enc.encode(value):value;chunks.push(bytes);length+=bytes.length}
 const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\n');return obj}
 const end=()=>add('endobj\n')
 add('%PDF-1.4\n')
 const images=canvases.map(canvas=>{
  const binary=atob(canvas.toDataURL('image/jpeg',.98).split(',')[1])
  const bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  const id=begin();add(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);add(bytes);add('\nendstream\n');end()
  return id
 })
 const pagesId=images.length*3+1,pageIds:number[]=[]
 images.forEach((imageId,index)=>{
  const stream=`q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im${index} Do\nQ\n`
  const contentId=begin();add(`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream\n`);end()
  const pageId=begin();pageIds.push(pageId)
  add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im${index} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\n`);end()
 })
 const actualPages=begin();if(actualPages!==pagesId)throw Error('Referência das páginas do PDF')
 add(`<< /Type /Pages /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] /Count ${pageIds.length} >>\n`);end()
 const root=begin();add(`<< /Type /Catalog /Pages ${actualPages} 0 R >>\n`);end()
 const xref=length;add(`xref\n0 ${obj+1}\n0000000000 65535 f \n`)
 for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
 add(`trailer\n<< /Size ${obj+1} /Root ${root} 0 R >>\nstartxref\n${xref}\n%%EOF`)
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}))
 abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)
}

/** Evolução em páginas A4 com fonte legível e texto salvo preservado. */
export function downloadEvolucaoModeloPdf(filename:string, patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;sexo?:string;peso?:number|string;admissaoHospital?:string;admissaoSetor?:string;diag?:string;hospital?:string;profissional?:string}, numero:number, data:string, setor:string, sections:{heading:string;lines:string[]}[]){
 const W=595,H=842,scale=3,margin=38,contentBottom=744
 const canvases:HTMLCanvasElement[]=[]
 let canvas:HTMLCanvasElement,ctx!:CanvasRenderingContext2D,y=156
 const font=(bold:boolean,size:number)=>(bold?'700 ':'400 ')+size+'px Arial, sans-serif'
 const wrap=(value:string,width:number,size:number,bold=false)=>{
  ctx.font=font(bold,size)
  const lines:string[]=[];let line=''
  for(const word of value.split(/\s+/).filter(Boolean)){
   if(ctx.measureText(word).width>width){
    if(line){lines.push(line);line=''}
    let part=''
    for(const char of word){
     if(part&&ctx.measureText(part+char).width>width){lines.push(part);part=char}else part+=char
    }
    line=part
   }else{
    const next=line?line+' '+word:word
    if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}else line=next
   }
  }
  if(line)lines.push(line)
  return lines
 }
 const fit=(value:string,width:number,initial:number)=>{
  let size=initial
  while(size>9&&ctx.measureText(value).width>width){size-=.3;ctx.font=font(true,size)}
  return size
 }
 const startPage=()=>{
  canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale
  const context=canvas.getContext('2d');if(!context)throw Error('Canvas indisponível')
  ctx=context;ctx.scale(scale,scale)
  ctx.fillStyle='#faf9f5';ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#08645d';ctx.fillRect(margin,25,W-margin*2,55)
  const hospital=(String(patient.hospital||'HOSPITAL').trim()||'HOSPITAL').toLocaleUpperCase('pt-BR')
  ctx.fillStyle='#fff';ctx.font=font(true,11);const size=fit(hospital,285,11);ctx.font=font(true,size);ctx.fillText(hospital,margin+12,48)
  ctx.textAlign='right';ctx.font=font(true,13);ctx.fillText('EVOLUÇÃO MÉDICA',W-margin-12,47)
  ctx.font=font(false,8);ctx.fillText(formatPdfDate(data)+'  |  '+(setor||'UTI').toLocaleUpperCase('pt-BR'),W-margin-12,64);ctx.textAlign='left'
  ctx.fillStyle='#17312e';ctx.font=font(true,13)
  const nome=(String(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO')).toLocaleUpperCase('pt-BR')
  ctx.font=font(true,fit(nome,W-margin*2-110,13));ctx.fillText(nome,margin,103)
  ctx.textAlign='right';ctx.font=font(true,10);ctx.fillText('LEITO '+String(numero).padStart(2,'0'),W-margin,103);ctx.textAlign='left'
  const identificacao=[patient.idade?String(patient.idade)+' ANOS':'',patient.prontuario?'PRONTUÁRIO '+patient.prontuario:'',patient.sexo?'SEXO '+patient.sexo:'',patient.admissaoHospital?'DIH '+formatPdfDate(patient.admissaoHospital):''].filter(Boolean).join('   |   ')
  ctx.fillStyle='#526965';ctx.font=font(false,8.6);ctx.fillText(identificacao,margin,121)
  ctx.strokeStyle='#91aaa5';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(margin,136);ctx.lineTo(W-margin,136);ctx.stroke()
  y=157
 }
 const finishPage=()=>{
  ctx.strokeStyle='#91aaa5';ctx.beginPath();ctx.moveTo(margin,760);ctx.lineTo(W-margin,760);ctx.stroke()
  const medico=cleanDoctorName(patient.profissional)
  ctx.fillStyle='#17312e';ctx.font=font(true,8.5);ctx.fillText('CARIMBO / ASSINATURA MÉDICA',margin,779)
  ctx.font=font(true,10.5);ctx.fillText(medico||'MÉDICO RESPONSÁVEL',margin,801,W-margin*2-190)
  ctx.strokeStyle='#738d88';ctx.strokeRect(W-220,773,181,37)
  ctx.fillStyle='#526965';ctx.font=font(false,7.5);ctx.fillText('ÁREA PARA CARIMBO',W-213,825)
  ctx.textAlign='right';ctx.fillText('PÁGINA '+String(canvases.length+1),W-margin,825);ctx.textAlign='left'
  canvases.push(canvas)
 }
 const ensure=(height:number)=>{if(y+height>contentBottom){finishPage();startPage()}}
 startPage()
 for(const section of sections){
  const heading=String(section.heading||'').trim()
  if(heading){
   ensure(30);ctx.fillStyle='#08645d';ctx.font=font(true,10.5)
   ctx.fillText(heading.toLocaleUpperCase('pt-BR'),margin,y);y+=21
  }
  for(const raw of section.lines){
   const value=String(raw||'').trim()
   if(!value){ensure(8);y+=8;continue}
   const isHeading=value.length<=64&&!/^[-•]/.test(value)&&value===value.toLocaleUpperCase('pt-BR')&&/^[\p{L}0-9\s:/—-]+$/u.test(value)&&!/[.;]$/.test(value)
   const size=isHeading?10.2:9.7,lineHeight=isHeading?16:13.7
   const lines=wrap(value,W-margin*2-(isHeading?0:7),size,isHeading)
   if(isHeading)ensure(28)
   for(const line of lines){
    ensure(lineHeight);ctx.fillStyle=isHeading?'#173c38':'#223330';ctx.font=font(isHeading,size)
    ctx.fillText(line,margin+(isHeading?0:7),y);y+=lineHeight
   }
   if(isHeading)y+=2
  }
 }
 finishPage()
 downloadCanvasPagesPdf(filename,canvases,W,H)
}

/** Gera o receituário preenchido no modelo visual do P6 (A4 paisagem). */
export function downloadPrescricaoModeloPdf(filename:string, patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;setor?:string;data?:string;hospital?:string;profissional?:string}, items:string[]){
 const W=1191,H=842,scale=3,margin=42,cols=[42,87,825.5,1025.5,1149]
 const canvases:HTMLCanvasElement[]=[]
 let canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D,y=117,rowsOnPage=0
 const bodySize=11.5,lineHeight=13,contentBottom=775,maxItems=20
 const font=(bold:boolean,size:number)=>(bold?'700 ':'400 ')+size+'px Arial, sans-serif'
 const wrap=(value:string,width:number,size:number)=>{
  ctx.font=font(false,size);const lines:string[]=[];let line=''
  for(const word of String(value||'—').split(/\s+/)){
   const next=line?line+' '+word:word
   if(ctx.measureText(next).width<=width){line=next;continue}
   if(line){lines.push(line);line=''}
   if(ctx.measureText(word).width<=width){line=word;continue}
   let part=''
   for(const char of word){if(part&&ctx.measureText(part+char).width>width){lines.push(part);part=char}else part+=char}
   line=part
  }
  if(line)lines.push(line)
  return lines.length?lines:['—']
 }
 const startPage=()=>{
  canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale
  const context=canvas.getContext('2d');if(!context)throw Error('Canvas indisponível')
  ctx=context;ctx.scale(scale,scale)
  ctx.fillStyle='#faf9f5';ctx.fillRect(0,0,W,H)
  const hospital=(patient.hospital||'').trim().toLocaleUpperCase('pt-BR')
  let size=20;ctx.font=font(true,size)
  while(size>12&&ctx.measureText(hospital).width>W*.53){size--;ctx.font=font(true,size)}
  ctx.fillStyle='#000';if(hospital)ctx.fillText(hospital,margin,28)
  ctx.textAlign='right';ctx.font=font(true,17);const titleWidth=ctx.measureText('PRESCRIÇÃO MÉDICA').width;ctx.fillText('PRESCRIÇÃO MÉDICA',W-margin,52);ctx.textAlign='left'
  ctx.fillStyle='#17312e'
  const nome=(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR')
  size=15;ctx.font=font(true,size)
  while(size>12&&ctx.measureText(nome).width>W-margin*2-titleWidth-28){size--;ctx.font=font(true,size)}
  ctx.fillText(nome,margin,52)
  ctx.font=font(false,11)
  ctx.fillText([patient.idade?String(patient.idade)+' ANOS':'',patient.prontuario?'PRONTUÁRIO '+patient.prontuario:'',patient.setor||'UTI',formatPdfDate(patient.data)].filter(Boolean).join('  |  '),margin,70)
  ctx.fillStyle='#eef2f5';ctx.fillRect(margin,83,W-margin*2,30)
  ctx.fillStyle='#000';ctx.font=font(true,12)
  ;[['Nº',cols[0]+12],['PRESCRIÇÃO / MEDICAÇÃO',cols[1]+10],['APRAZAMENTO',cols[2]+10]].forEach(([label,x])=>ctx.fillText(String(label),Number(x),101))
  ctx.font=font(true,12);ctx.fillText('CHECAGEM',cols[3]+8,101)
  y=117;rowsOnPage=0
 }
 const finishPage=()=>{
  ctx.strokeStyle='#91aaa5';ctx.beginPath();ctx.moveTo(margin,788);ctx.lineTo(W-margin,788);ctx.stroke()
  ctx.fillStyle='#17312e';ctx.font=font(true,14)
  const medico=cleanDoctorName(patient.profissional);if(medico)ctx.fillText(medico,margin,809,W-margin*2-155)
  ctx.textAlign='right';ctx.fillStyle='#000';ctx.font=font(true,17);ctx.fillText(formatPdfDate(patient.data),W-margin,809);ctx.textAlign='left'
  canvases.push(canvas)
 }
 startPage()
 const rows=items.map(item=>item.trim()).filter(Boolean)
 if(!rows.length)rows.push('Nenhum item informado.')
 rows.forEach((item,index)=>{
  const lines=wrap(item,cols[2]-cols[1]-20,bodySize)
  let offset=0
  while(offset<lines.length){
   if(rowsOnPage>=maxItems||contentBottom-y<29){finishPage();startPage()}
   const continuation=offset>0
   const capacity=Math.floor((contentBottom-y-6)/lineHeight)-(continuation?1:0)
   if(capacity<1){finishPage();startPage();continue}
   const chunk=lines.slice(offset,offset+capacity)
   const visible=continuation?['CONTINUAÇÃO DO ITEM '+String(index+1).padStart(2,'0'),...chunk]:chunk
   const rowH=Math.max(29,visible.length*lineHeight+6)
   const itemSOS=/\b(?:SOS|SN|S\s*\/\s*N|SE NECESS[ÁA]RIO)\b/i.test(item)
   ctx.fillStyle=itemSOS?'#e3eae8':index%2?'#e6f0ed':'#fff';ctx.fillRect(margin,y,W-margin*2,rowH)
   ctx.strokeStyle=itemSOS?'#a8b9b5':'#b8cbc8';ctx.lineWidth=1;ctx.strokeRect(margin,y,W-margin*2,rowH)
   cols.slice(1,-1).forEach(x=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+rowH);ctx.stroke()})
   ctx.fillStyle='#17312e';ctx.font=font(false,13);ctx.fillText(String(index+1).padStart(2,'0'),cols[0]+12,y+19)
   ctx.font=font(false,bodySize);visible.forEach((line,j)=>ctx.fillText(line,cols[1]+10,y+16+j*lineHeight))
   ctx.font=font(false,13);let check='________________________';while(ctx.measureText(check).width>cols[4]-cols[3]-20)check=check.slice(0,-1);ctx.fillText(check,cols[3]+10,y+19)
   y+=rowH;rowsOnPage++;offset+=chunk.length
   if(offset<lines.length){finishPage();startPage()}
  }
 })
 finishPage()
 downloadCanvasPagesPdf(filename,canvases,842,595)
}

/** Modelo compacto de AIH/APAC preenchido com os dados do leito. */
export function downloadFormularioProntuarioPdf(filename:string,type:'AIH'|'APAC',patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;dataNascimento?:string;admissaoHospital?:string;admissaoSetor?:string;diag?:string;diagSecundaria?:string;cid?:string;procedimento?:string;hospital?:string;profissional?:string},numero:number,hoje:string){
 const W=595,H=842,margin=34
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
 ctx.scale(2,2)
 const font=(bold:boolean,size:number)=> (bold?'bold ':'')+size+'px Arial, sans-serif'
 const wrap=(value:string,width:number,bold=false,size=10)=>{ctx.font=font(bold,size);const out:string[]=[];let line='';for(const word of String(value||'—').split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width<=width){line=next;continue}if(line)out.push(line);line=word}if(line)out.push(line);return out.length?out:['—']}
 const text=(value:string,x:number,y:number,size=10,bold=false,color='#1f2937')=>{ctx.fillStyle=color;ctx.font=font(bold,size);ctx.fillText(value,x,y)}
 ctx.fillStyle='#f7f4ec';ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,24,W-margin*2,70)
 text(String(patient.hospital||'').trim().toLocaleUpperCase('pt-BR'),margin+14,52,13,true,'#fff')
 ctx.textAlign='right';text(type==='AIH'?'AIH · AUTORIZAÇÃO DE INTERNAÇÃO HOSPITALAR':'APAC · PROCEDIMENTO AMBULATORIAL',W-margin-14,52,13,true,'#fff');ctx.textAlign='left'
 text(String(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR'),margin,126,14,true)
 text(['LEITO '+String(numero).padStart(2,'0'),patient.prontuario?'PEP '+patient.prontuario:'',patient.idade?String(patient.idade)+' ANOS':'',formatPdfDate(hoje)].filter(Boolean).join('  |  '),margin,145,9,false)
 const box=(title:string,top:number,rows:string[])=>{const h=30+Math.max(1,rows.length)*24;ctx.strokeStyle='#94a3b8';ctx.lineWidth=1;ctx.strokeRect(margin,top,W-margin*2,h);ctx.fillStyle='#d8ece8';ctx.fillRect(margin,top,W-margin*2,24);text(title,margin+8,top+17,10,true,'#0f514b');let y=top+42;for(const row of rows){const line=wrap(row,W-margin*2-18,false,9);line.slice(0,2).forEach(v=>{text(v,margin+9,y,9,false);y+=13});y+=5}return top+h}
 let y=168
 y=box('IDENTIFICAÇÃO DO PACIENTE',y,['Nome: '+(patient.nomeCompleto||'NÃO INFORMADO'),'Nascimento: '+(patient.dataNascimento||'NÃO INFORMADA')+'   |   Idade: '+(patient.idade||'NÃO INFORMADA'),'Prontuário/PEP: '+(patient.prontuario||'NÃO INFORMADO')+'   |   Leito: '+String(numero).padStart(2,'0'),'Admissão hospitalar: '+(patient.admissaoHospital||'NÃO INFORMADA')+'   |   Setor: '+(patient.admissaoSetor||'UTI')])+14
 y=box('DIAGNÓSTICO E PROCEDIMENTO',y,['Hipótese diagnóstica: '+(patient.diag||'NÃO INFORMADA'),'Diagnóstico secundário: '+(patient.diagSecundaria||'NÃO INFORMADO'),'CID-10: '+(patient.cid||'PREENCHER')+'   |   Código/procedimento: '+(patient.procedimento||'PREENCHER')])+14
 y=box(type==='AIH'?'DADOS DA AIH':'DADOS DA APAC',y,['Caráter/justificativa: PREENCHER CONFORME DOCUMENTAÇÃO','Solicitação e critérios: PREENCHER E CONFERIR','Observações: ________________________________________________'])+14
 ctx.strokeStyle='#94a3b8';ctx.beginPath();ctx.moveTo(margin,H-84);ctx.lineTo(W-margin,H-84);ctx.stroke();text(cleanDoctorName(patient.profissional),margin,H-44,10,true)
 const b64=canvas.toDataURL('image/jpeg',0.95).split(',')[1],binary=atob(b64),imageBytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)imageBytes[i]=binary.charCodeAt(i)
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0];const add=(v:string|Uint8Array)=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length};const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\n');return obj};const end=()=>add('endobj\n');add('%PDF-1.4\n')
 const imageId=begin();add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+imageBytes.length+' >>\nstream\n');add(imageBytes);add('\nendstream\n');end()
 const stream='q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n';const contentId=begin();add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream\n');end()
 const pageId=begin();add('<< /Type /Page /Parent 4 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>\n');end()
 const pagesId=begin();if(pagesId!==4)throw Error('PDF page reference');add('<< /Type /Pages /Kids ['+pageId+' 0 R] /Count 1 >>\n');end()
 const rootId=begin();add('<< /Type /Catalog /Pages '+pagesId+' 0 R >>\n');end()
 const xref=length;add('xref\n0 '+(obj+1)+'\n0000000000 65535 f \n');for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+(obj+1)+' /Root '+rootId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)
}


/** Gera AIH/APAC sobre o formulário oficial original usado pelo NextPep. */
export async function downloadModeloOficialPdf(
  filename:string,
  type:'AIH'|'APAC',
  patient:Record<string, string|number|undefined>,
  numero:number,
  hoje:string,
){
  const src=type==='AIH'?'/documentos/aih-original.svg':'/documentos/apac-original.svg'
  const image=new Image()
  image.src=src
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Modelo oficial indisponível'))})
  const W=image.naturalWidth||1653,H=image.naturalHeight||2339
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
  ctx.drawImage(image,0,0,W,H)
  const clean=(value:unknown)=>String(value??'').trim()
  const date=formatPdfDate(clean(patient.emissao)||clean(hoje))
  const draw=(value:unknown,p:{x:number;y:number;w:number;h?:number},opts:{bold?:boolean;align?:CanvasTextAlign}={})=>{
    const text=clean(value);if(!text)return
    const x=p.x*W,y=p.y*H,w=p.w*W,h=(p.h??0.016)*H
    let size=Math.max(13,Math.min(31,h*0.82))
    ctx.textAlign=opts.align||'left';ctx.textBaseline='middle';ctx.fillStyle='#111827'
    while(size>9){ctx.font=(opts.bold?'700 ':'500 ')+size+'px Arial, sans-serif';if(ctx.measureText(text).width<=w)break;size-=1}
    const tx=opts.align==='right'?x+w:opts.align==='center'?x+w/2:x
    ctx.fillText(text,tx,y+h/2)
  }
  const tick=(value:string|undefined,p:{x:number;y:number;w:number;h?:number})=>{
    if(clean(value))draw('X',p,{bold:true})
  }
  const common={
    hospital:patient.hospital||'',
    cnes:patient.cnes||'',
    paciente:patient.nomeCompleto||'',
    prontuario:patient.prontuario||'',
    nascimento:patient.dataNascimento||'',
    sexo:patient.sexo||'',
    raca:patient.raca||'',
    mae:patient.mae||'',
    telefone:patient.telefone||'',
    responsavel:patient.responsavel||'',
    telefoneResponsavel:patient.telefoneResponsavel||'',
    endereco:patient.endereco||'',
    municipio:patient.municipio||'',
    ibge:patient.ibge||'',
    uf:patient.uf||'',
    cep:patient.cep||'',
    diagnostico:patient.diag||'',
    cidPrincipal:patient.cid||'',
    procedimento:patient.procedimento||'',
    prescritor:cleanDoctorName(patient.prescritor||patient.profissional),
  }
  if(type==='AIH'){
    draw(common.hospital,{x:.057,y:.104,w:.71})
    draw(common.cnes,{x:.793,y:.104,w:.168})
    draw(common.paciente,{x:.057,y:.183,w:.7},{bold:true})
    draw(common.prontuario,{x:.784,y:.183,w:.177})
    draw(patient.cns,{x:.057,y:.211,w:.45})
    draw(common.nascimento,{x:.531,y:.211,w:.12})
    tick(common.sexo==='Masculino'?'X':'',{x:.704,y:.211,w:.012,h:.012});tick(common.sexo==='Feminino'?'X':'',{x:.79,y:.211,w:.012,h:.012})
    draw(common.raca,{x:.852,y:.211,w:.108})
    draw(common.mae,{x:.057,y:.239,w:.623});draw(common.telefone,{x:.701,y:.239,w:.259})
    draw(common.responsavel,{x:.057,y:.266,w:.623});draw(common.telefoneResponsavel,{x:.701,y:.266,w:.259})
    draw(common.endereco,{x:.057,y:.29,w:.903});draw(common.municipio,{x:.057,y:.319,w:.548});draw(common.ibge,{x:.613,y:.319,w:.144});draw(common.uf,{x:.765,y:.319,w:.037});draw(common.cep,{x:.81,y:.319,w:.148})
    draw(patient.sintomas,{x:.058,y:.36,w:.902,h:.109});draw(patient.justificativa,{x:.058,y:.488,w:.902,h:.047});draw(patient.exames,{x:.058,y:.554,w:.902,h:.044})
    draw(common.diagnostico,{x:.058,y:.613,w:.39});draw(common.cidPrincipal,{x:.459,y:.613,w:.15});draw(patient.cidSecundario,{x:.623,y:.613,w:.15});draw(patient.cidAssociado,{x:.787,y:.613,w:.171})
    draw(common.procedimento,{x:.058,y:.663,w:.576});draw(patient.codigoProcedimento||common.procedimento,{x:.651,y:.663,w:.307})
    draw(patient.setor||'UTI',{x:.058,y:.691,w:.158});draw(patient.carater||'',{x:.23,y:.691,w:.17});tick(patient.documentoProfissional==='CNS'?'X':'',{x:.445,y:.691,w:.012,h:.012});tick(patient.documentoProfissional==='CPF'?'X':'',{x:.516,y:.691,w:.012,h:.012});draw(patient.numeroDocProfissional,{x:.56,y:.691,w:.398})
    draw(common.prescritor,{x:.058,y:.718,w:.429},{bold:true});draw(date,{x:.498,y:.718,w:.137})
  }else{
    draw(common.hospital,{x:.058,y:.109,w:.7});draw(common.cnes,{x:.774,y:.11,w:.168})
    draw(common.paciente,{x:.058,y:.159,w:.73},{bold:true});draw(common.prontuario,{x:.804,y:.159,w:.137});draw(patient.cns,{x:.058,y:.187,w:.44});draw(common.nascimento,{x:.511,y:.187,w:.14})
    tick(common.sexo==='Masculino'?'X':'',{x:.694,y:.187,w:.012,h:.012});tick(common.sexo==='Feminino'?'X':'',{x:.745,y:.187,w:.012,h:.012});draw(common.raca,{x:.771,y:.187,w:.069});draw(patient.etnia,{x:.849,y:.187,w:.092})
    draw(common.mae,{x:.058,y:.215,w:.61});draw(common.telefone,{x:.683,y:.219,w:.258,h:.01});draw(common.responsavel,{x:.058,y:.245,w:.61});draw(common.telefoneResponsavel,{x:.683,y:.248,w:.258,h:.01});draw(common.endereco,{x:.058,y:.274,w:.883});draw(common.municipio,{x:.058,y:.299,w:.533});draw(common.ibge,{x:.6,y:.299,w:.128});draw(common.uf,{x:.737,y:.299,w:.044});draw(common.cep,{x:.793,y:.3,w:.148,h:.013})
    draw(patient.codigoProcedimento||common.procedimento,{x:.058,y:.348,w:.278});draw(patient.servico,{x:.347,y:.348,w:.072});draw(patient.classe,{x:.43,y:.348,w:.068});draw(common.procedimento,{x:.513,y:.348,w:.335});draw(patient.quantidade||'1',{x:.866,y:.348,w:.074})
    draw(common.diagnostico,{x:.058,y:.581,w:.502,h:.019});draw(common.cidPrincipal,{x:.572,y:.581,w:.09});draw(patient.cidSecundario,{x:.674,y:.581,w:.097});draw(patient.cidAssociado,{x:.785,y:.581,w:.155});draw(patient.observacoes,{x:.058,y:.618,w:.883,h:.074})
    draw(common.prescritor,{x:.058,y:.735,w:.438},{bold:true});draw(date,{x:.517,y:.735,w:.128});draw(patient.cnsProfissional,{x:.058,y:.763,w:.586});draw(patient.executante||'UTI ADULTO',{x:.058,y:.947,w:.648});draw(patient.cnesExecutante,{x:.744,y:.947,w:.18,h:.013})
  }
  ctx.textAlign='left';ctx.textBaseline='alphabetic'
  const base64=canvas.toDataURL('image/jpeg',.95).split(',')[1],binary=atob(base64),bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
  const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0]
  const add=(v:string|Uint8Array)=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length}
  const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\n');return obj};const end=()=>add('endobj\n')
  add('%PDF-1.4\n')
  const imageId=begin();add('<< /Type /XObject /Subtype /Image /Width '+W+' /Height '+H+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');add(bytes);add('\nendstream\n');end()
  const stream='q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n';const contentId=begin();add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream\n');end()
  const pageId=begin();add('<< /Type /Page /Parent 4 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>\n');end()
  const pagesId=begin();if(pagesId!==4)throw Error('PDF page reference');add('<< /Type /Pages /Kids ['+pageId+' 0 R] /Count 1 >>\n');end()
  const rootId=begin();add('<< /Type /Catalog /Pages '+pagesId+' 0 R >>\n');end()
  const xref=length;add('xref\n0 '+(obj+1)+'\n0000000000 65535 f \n');for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+(obj+1)+' /Root '+rootId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF')
  const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)
}


/** Exporta também uma prévia PNG do formulário oficial preenchido. */
export async function downloadModeloOficialPng(
  filename:string,
  type:'AIH'|'APAC',
  patient:Record<string, string|number|undefined>,
  numero:number,
  hoje:string,
){
  const src=type==='AIH'?'/documentos/aih-original.svg':'/documentos/apac-original.svg'
  const image=new Image()
  image.src=src
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Modelo oficial indisponível'))})
  const W=image.naturalWidth||1653,H=image.naturalHeight||2339
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
  ctx.drawImage(image,0,0,W,H)
  const clean=(value:unknown)=>String(value??'').trim()
  const draw=(value:unknown,x:number,y:number,w:number,size=22,bold=false)=>{
    const text=clean(value);if(!text)return
    ctx.fillStyle='#111827';ctx.textBaseline='middle';ctx.font=(bold?'700 ':'500 ')+size+'px Arial, sans-serif'
    let current=size
    while(current>10 && ctx.measureText(text).width>w){current-=1;ctx.font=(bold?'700 ':'500 ')+current+'px Arial, sans-serif'}
    ctx.fillText(text,x,y)
  }
  const date=formatPdfDate(clean(patient.emissao)||clean(hoje))
  const common={
    hospital:patient.hospital||'',paciente:patient.nomeCompleto||'',prontuario:patient.prontuario||'',nascimento:patient.dataNascimento||'',
    idade:patient.idade||'',sexo:patient.sexo||'',mae:patient.mae||'',telefone:patient.telefone||'',
    diagnostico:patient.diag||'',cid:patient.cid||'',procedimento:patient.procedimento||'',
    prescritor:cleanDoctorName(patient.prescritor||patient.profissional)
  }
  if(type==='AIH'){
    draw(common.hospital,W*.057,H*.104,W*.71,22,true)
    draw(common.paciente,W*.057,H*.183,W*.70,27,true);draw(common.prontuario,W*.784,H*.183,W*.177)
    draw(common.nascimento,W*.531,H*.211,W*.12);draw(common.sexo,W*.704,H*.211,W*.20)
    draw(common.mae,W*.057,H*.239,W*.62);draw(common.telefone,W*.701,H*.239,W*.26)
    draw(common.diagnostico,W*.058,H*.613,W*.39);draw(common.cid,W*.459,H*.613,W*.15)
    draw(common.procedimento,W*.058,H*.663,W*.58);draw(date,W*.498,H*.718,W*.14)
    draw(common.prescritor,W*.058,H*.718,W*.43,20,true)
  }else{
    draw(common.hospital,W*.058,H*.109,W*.70,22,true)
    draw(common.paciente,W*.058,H*.159,W*.73,27,true);draw(common.prontuario,W*.804,H*.159,W*.14)
    draw(common.nascimento,W*.511,H*.187,W*.14);draw(common.sexo,W*.694,H*.187,W*.15)
    draw(common.mae,W*.058,H*.215,W*.61);draw(common.telefone,W*.683,H*.219,W*.26)
    draw(common.procedimento,W*.058,H*.348,W*.34);draw(common.diagnostico,W*.058,H*.581,W*.50)
    draw(common.cid,W*.572,H*.581,W*.09);draw(common.prescritor,W*.058,H*.735,W*.44,20,true);draw(date,W*.517,H*.735,W*.13)
  }
  ctx.textBaseline='alphabetic'
  const url=canvas.toDataURL('image/png')
  const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.png')?filename:filename+'.png'
  document.body.appendChild(a);a.click();a.remove()
}

