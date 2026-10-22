'use client'

const latin=(s:string)=>String(s||'').replace(/[–—]/g,'-').replace(/[•·]/g,'-').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,' ').replace(/\s{2,}/g,' ').trim()
const formatPdfDate=(raw:unknown)=>String(raw??'').trim().replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,(match,year,month,day)=>`${day.padStart(2,'0')}/${month.padStart(2,'0')}/${year}`)
const cleanDoctorName=(raw:unknown)=>String(raw??'').replace(/\s*(?:[|,–—-]\s*)?CRM(?:\s*[-/]?\s*[A-Z]{2})?\s*[:.]?\s*\d+(?:[-/]\d+)?/gi,'').replace(/[|,–—-]+\s*$/,'').replace(/\s{2,}/g,' ').trim()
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
 const blob=new Blob([out],{type:'application/pdf'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)
}



/** Real downloadable PDF: rasterized text preserves Unicode glyphs and accents. */
export function downloadPlantaoColumnsPdf(filename:string,title:string,beds:{title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}[]){
 const W=1191,H=842,margin=24,gap=10,cw=(W-48-40)/5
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
 type L={t:string;b:boolean;lab?:boolean;accent?:boolean}
 const prepared=beds.map(b=>({title:b.title.toLocaleUpperCase('pt-BR'),cols:b.columns.map(c=>{
  const lines:L[]=[]
  let inLab=false
  let inAccent=false
  for(const e of c.entries){
   if(e.label){inLab=e.label.toLowerCase()==='laboratório';inAccent=e.label.toLowerCase()==='prescrição'}
   // Visual separation between subtópicos (ATBs prévios, culturas, exames etc.).
   if(e.label&&lines.length&&c.title.toLocaleUpperCase('pt-BR')!=='IDENTIFICAÇÃO')lines.push({t:'',b:false})
   if(e.label)wrap(e.label.toUpperCase(),cw-14,true,10).forEach(t=>lines.push({t,b:true,accent:inAccent}))
   const itemLines=wrap('- '+e.text.toLocaleUpperCase('pt-BR'),cw-14,false,inLab?9:11)
   itemLines.forEach(t=>lines.push({t,b:false,lab:inLab,accent:inAccent}))
  }
  return {title:c.title.toLocaleUpperCase('pt-BR'),lines}
 })}))
 const pages:{title:string;cols:{title:string;lines:L[]}[];top:number;height:number;lineH:number}[][]=[]
 const headerH=24,blockHeader=43,bottom=18
 const countLines=(bed:typeof prepared[number])=>Math.max(1,...bed.cols.map(col=>col.lines.length))
 let current:typeof pages[number]=[],used=headerH
 for(const bed of prepared){
  const count=countLines(bed)
  // Two beds per page at most. A long bed occupies its own page.
  const normalLineH=12
  const fullHeight=blockHeader+count*normalLineH+6
  if(current.length && (current.length>=2 || used+fullHeight>H-bottom)){
   pages.push(current);current=[];used=headerH
  }
  // Fit unusually long beds on one page by adapting vertical spacing,
  // never splitting the patient's record or dropping lines.
  const available=H-bottom-used-blockHeader-6
  const lineH=Math.min(normalLineH,available/count)
  const height=blockHeader+count*lineH+6
  current.push({title:bed.title,cols:bed.cols,top:used,height,lineH})
  used+=height+6
  if(lineH<11){pages.push(current);current=[];used=headerH}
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
   ctx.fillStyle='#10243b';ctx.font=font(true,14);ctx.fillText(block.title,margin+8,top+17)
   block.cols.forEach((col,i)=>{
    const x=margin+i*(cw+gap)
    ctx.fillStyle='#e6f0fb';ctx.fillRect(x,top+27,cw,16)
    ctx.fillStyle='#12283e';ctx.font=font(true,10)
    ctx.fillText(wrap(col.title.toUpperCase(),cw-12,true,10)[0],x+5,top+39)
    let y=top+56
    for(const l of col.lines){if(l.t){
      if(l.accent){ctx.fillStyle='#eaf5f2';ctx.fillRect(x+1,y-11,cw-2,block.lineH+2)}
      ctx.fillStyle='#171717';ctx.font=font(l.b,l.b?10:l.lab?9:11);ctx.fillText(l.t,x+5,y)
      // Sublinha em vermelho os indicadores laboratoriais no texto corrido.
      // Aplicado apenas na terceira coluna e sob o tópico Laboratório.
      if(i===2 && l.lab && !l.b){
       const pattern=/(^|[^A-Za-zÀ-ÿ])((?:HEMOGLOBINA|HEMOGLOBINAS|HB|POTÁSSIO|POTASSIO|K|SÓDIO|SODIO|NA|LEUCOCITOSE|LEUCÓCITOS|LEUCOCITOS|LEUCO|CREATININA|CR|UREIA|UR|\d+(?:[.,]\d+)?))(?=$|[^A-Za-zÀ-ÿ])/gi
       let match:RegExpExecArray|null
       while((match=pattern.exec(l.t))!==null){
        const key=match[2]
        const start=match.index+match[1].length
        const left=x+5+ctx.measureText(l.t.slice(0,start)).width
        const right=left+ctx.measureText(key).width
        ctx.strokeStyle='#dc2626';ctx.lineWidth=1;ctx.beginPath()
        for(let xx=left;xx<=right;xx+=2){
         const yy=y+2+Math.sin((xx-left)*Math.PI/3)*1.2
         if(xx===left)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy)
        }
        ctx.stroke()
       }
      }
     }y+=block.lineH}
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
 const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf'
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}



/** Gera a evolução clínica no modelo corrido de uma página, com dados do leito atual. */
export function downloadEvolucaoModeloPdf(filename:string, patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;sexo?:string;peso?:number|string;admissaoHospital?:string;admissaoSetor?:string;diag?:string;hospital?:string;profissional?:string}, numero:number, data:string, setor:string, sections:{heading:string;lines:string[]}[]){
 const W=595,H=842,scale=2,margin=38
 const canvas=document.createElement('canvas');canvas.width=W*scale;canvas.height=H*scale
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
 ctx.scale(scale,scale)
 const font=(bold:boolean,size:number)=>(bold?'700 ':'400 ')+size+'px Arial, sans-serif'
 const clean=(v:unknown)=>String(v??'').trim()
 const wrap=(v:string,width:number,size:number)=>{ctx.font=font(false,size);const out:string[]=[];let line='';for(const word of clean(v).split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width<=width){line=next;continue}if(line)out.push(line);line=word}if(line)out.push(line);return out}
 ctx.fillStyle='#f7f4ec';ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,20,W-margin*2,36)
 ctx.fillStyle='#fff';ctx.font=font(true,9);ctx.fillText(clean(patient.hospital)||'Painel de UTI',margin+9,36)
 ctx.textAlign='right';ctx.font=font(true,11);ctx.fillText('EVOLUÇÃO MÉDICA',W-margin-9,35);ctx.font=font(false,6.5);ctx.fillText(formatPdfDate(data)+' | PLANTÃO '+(clean(setor)||'UTI'),W-margin-9,47);ctx.textAlign='left'
 ctx.fillStyle='#1f2937';ctx.font=font(true,11);ctx.fillText((clean(patient.nomeCompleto)||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR'),margin,72)
 ctx.font=font(false,6.8);ctx.fillText([patient.idade?clean(patient.idade)+' ANOS':'',patient.prontuario?'PRONTUÁRIO '+clean(patient.prontuario):'',patient.sexo?clean(patient.sexo):'',patient.peso?clean(patient.peso)+' KG':'',patient.admissaoHospital?'DIH '+clean(patient.admissaoHospital):''].filter(Boolean).join(' | '),margin,84)
 ctx.textAlign='right';ctx.font=font(true,8);ctx.fillText('LEITO '+String(numero).padStart(2,'0'),W-margin,72);ctx.textAlign='left'
 ctx.strokeStyle='#1f2937';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(margin,94);ctx.lineTo(W-margin,94);ctx.stroke()
 let y=110
 const available=W-margin*2
 const content=sections.filter(s=>s.heading||s.lines.length)
 const totalChars=content.reduce((n,s)=>n+s.heading.length+s.lines.join(' ').length,0)
 // Start with larger type, then reduce only when the full evolution needs it.
 let size=totalChars>4200?7.2:totalChars>3200?7.8:8.6
 const availableHeight=H-78-y
 const measureHeight=(fontSize:number)=>{
   const lineH=fontSize+2.8
   let height=0
   for(const sec of content){
     height+=lineH+1
     for(const raw of (sec.lines.length?sec.lines:['-'])) height+=Math.max(1,wrap(raw,available,fontSize).length)*lineH+0.8
     height+=1.1
   }
   return height
 }
 while(size>6.2&&measureHeight(size)>availableHeight)size=Math.max(6.2,size-0.2)
 const lineH=size+2.8
 for(const sec of content){
   ctx.fillStyle='#102a2a';ctx.font=font(true,size+1.2);ctx.fillText(clean(sec.heading).toLocaleUpperCase('pt-BR'),margin,y);y+=lineH+1
   ctx.fillStyle='#1f2937';ctx.font=font(false,size)
   for(const raw of (sec.lines.length?sec.lines:['-'])){
     for(const line of wrap(raw,available,size)){ctx.fillText(line,margin+4,y);y+=lineH}
     y+=.8
   }
   y+=1.1
 }
 ctx.strokeStyle='#9aa9a8';ctx.beginPath();ctx.moveTo(margin,H-53);ctx.lineTo(W-margin,H-53);ctx.stroke()
 ctx.fillStyle='#1f2937';ctx.font=font(true,8);const medico=cleanDoctorName(patient.profissional);if(medico)ctx.fillText(medico,margin,H-25)
 const b64=canvas.toDataURL('image/jpeg',.98).split(',')[1],binary=atob(b64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0]
 const add=(v:string|Uint8Array)=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length}
 const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\n');return obj};const end=()=>add('endobj\n');add('%PDF-1.4\n')
 const imageId=begin();add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');add(bytes);add('\nendstream\n');end()
 const stream='q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n';const contentId=begin();add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream\n');end()
 const pageId=begin();add('<< /Type /Page /Parent 4 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>\n');end()
 const pagesId=begin();if(pagesId!==4)throw Error('PDF page reference');add('<< /Type /Pages /Kids ['+pageId+' 0 R] /Count 1 >>\n');end()
 const rootId=begin();add('<< /Type /Catalog /Pages '+pagesId+' 0 R >>\n');end()
 const xref=length;add('xref\n0 '+(obj+1)+'\n0000000000 65535 f \n');for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+(obj+1)+' /Root '+rootId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}

/** Gera o receituário preenchido no modelo visual do P6 (A4 paisagem). */
export function downloadPrescricaoModeloPdf(filename:string, patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;setor?:string;data?:string;hospital?:string;profissional?:string}, items:string[]){
 const W=1191,H=842,margin=42
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
 ctx.scale(2,2)
 const font=(bold:boolean,size:number)=> (bold?'bold ':'')+size+'px Arial, sans-serif'
 const wrap=(value:string,width:number,bold=false,size=10)=>{
  ctx.font=font(bold,size);const out:string[]=[];let line=''
  for(const word of String(value||'—').split(/\s+/)){
   const next=line?line+' '+word:word
   if(ctx.measureText(next).width<=width){line=next;continue}
   if(line)out.push(line)
   line=word
  }
  if(line)out.push(line)
  return out.length?out:['—']
 }
 ctx.fillStyle='#f7f4ec';ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,28,W-margin*2,76)
 ctx.fillStyle='#ffffff';const hospitalName=String(patient.hospital||'Painel de UTI').trim().toLocaleUpperCase('pt-BR');let hospitalFont=22;while(hospitalFont>14){ctx.font=font(true,hospitalFont);if(ctx.measureText(hospitalName).width<=W*.55)break;hospitalFont--}ctx.fillText(hospitalName,margin+22,60)
 ctx.font=font(true,20);ctx.textAlign='right';ctx.fillText('PRESCRIÇÃO MÉDICA',W-margin-22,60)
 ctx.textAlign='left'
 ctx.fillStyle='#1f2937';ctx.font=font(true,16);ctx.fillText(String(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR'),margin,142)
 const data=String(patient.data||'').trim().replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,(match,ano,mes,dia)=>`${dia.padStart(2,'0')}/${mes.padStart(2,'0')}/${ano}`)
 ctx.font=font(false,12);ctx.fillText([patient.idade?String(patient.idade)+' ANOS':'',patient.prontuario?'PRONTUÁRIO '+patient.prontuario:'',patient.setor||'UTI',data].filter(Boolean).join('  |  '),margin,162)
 const top=184,head=38,tableW=W-margin*2
 const cols=[margin,margin+45,margin+660,margin+860,W-margin]
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,top,tableW,head)
 ctx.fillStyle='#fff';ctx.font=font(true,13)
 ;[['Nº',cols[0]+12],['PRESCRIÇÃO / MEDICAÇÃO',cols[1]+10],['APRAZAMENTO',cols[2]+10],['OBSERVAÇÕES / CHECAGEM',cols[3]+10]].forEach(([t,x])=>ctx.fillText(String(t),Number(x),top+22))
 const rows=items.filter(item=>item.trim()).slice(0,14)
 const rowH=Math.min(72,Math.max(36,Math.floor((H-90-(top+head))/Math.max(rows.length,1))))
 if(!rows.length)rows.push('Nenhum item informado.')
 rows.forEach((item,i)=>{
  const y=top+head+i*rowH
  ctx.fillStyle=i%2?'#e4efed':'#ffffff';ctx.fillRect(margin,y,tableW,rowH)
  ctx.strokeStyle='#b8cbc8';ctx.lineWidth=1
  ctx.strokeRect(margin,y,tableW,rowH)
  cols.slice(1,-1).forEach(x=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+rowH);ctx.stroke()})
  ctx.fillStyle='#1f2937';ctx.font=font(false,13);ctx.fillText(String(i+1).padStart(2,'0'),cols[0]+12,y+Math.round(rowH/2)+4)
  const lines=wrap(item,cols[2]-cols[1]-20,false,16)
  ctx.font=font(false,16)
  lines.slice(0,rowH>=52?2:1).forEach((line,j)=>ctx.fillText(line,cols[1]+10,y+22+j*20))
  ctx.font=font(false,13);ctx.fillText('________________________',cols[3]+10,y+Math.round(rowH/2)+4)
 })
 ctx.strokeStyle='#94a3b8';ctx.beginPath();ctx.moveTo(margin,H-78);ctx.lineTo(W-margin,H-78);ctx.stroke()
 ctx.fillStyle='#1f2937';ctx.font=font(true,16);const medico=cleanDoctorName(patient.profissional);if(medico){let tamanho=16;while(tamanho>11){ctx.font=font(true,tamanho);if(ctx.measureText(medico).width<=tableW)break;tamanho--}ctx.fillText(medico,margin,H-45)}
 const base64=canvas.toDataURL('image/jpeg',0.98).split(',')[1],binary=atob(base64),imageBytes=new Uint8Array(binary.length)
 for(let i=0;i<binary.length;i++)imageBytes[i]=binary.charCodeAt(i)
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0]
 const add=(v:string|Uint8Array)=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length}
 const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\n');return obj}
 const end=()=>add('endobj\n')
 add('%PDF-1.4\n')
 const imageId=begin();add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+imageBytes.length+' >>\nstream\n');add(imageBytes);add('\nendstream\n');end()
 const stream='q\n842 0 0 595 0 0 cm\n/Im0 Do\nQ\n'
 const contentId=begin();add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream\n');end()
 const pageId=begin();add('<< /Type /Page /Parent 4 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>\n');end()
 const pagesId=begin();if(pagesId!==4)throw Error('PDF page reference');add('<< /Type /Pages /Kids ['+pageId+' 0 R] /Count 1 >>\n');end()
 const rootId=begin();add('<< /Type /Catalog /Pages '+pagesId+' 0 R >>\n');end()
 const xref=length;add('xref\n0 '+(obj+1)+'\n0000000000 65535 f \n');for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n')
 add('trailer\n<< /Size '+(obj+1)+' /Root '+rootId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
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
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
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
  const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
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

