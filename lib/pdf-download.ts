'use client'

const latin=(s:string)=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,'?')
const esc=(s:string)=>latin(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
const wrap=(text:string,max=92)=>{const words=latin(text).split(/\s+/);const out:string[]=[];let line='';for(const w of words){if((line+' '+w).trim().length>max){if(line)out.push(line);line=w}else line=(line+' '+w).trim()}if(line)out.push(line);return out}

export function downloadTextPdf(filename:string,title:string,sections:{heading:string;lines:string[]}[]){
 const objects:string[]=[];const add=(s:string)=>{objects.push(s);return objects.length}
 const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
 const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
 const pageIds:number[]=[];let cmds:string[]=[];let y=800
 const start=()=>{cmds=['BT','/F2 15 Tf',`45 800 Td (${esc(title)}) Tj`,'ET'];y=772}
 const finish=()=>{const stream=cmds.join('\n');const content=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);pageIds.push(add(`<< /Type /Page /Parent PAGESREF /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${bold} 0 R >> >> /Contents ${content} 0 R >>`))}
 const ensure=(need=30)=>{if(y<55+need){finish();start()}}
 start()
 for(const s of sections){ensure(35);cmds.push('BT','/F2 11 Tf',`45 ${y} Td (${esc(s.heading)}) Tj`,'ET');y-=18;for(const raw of (s.lines.length?s.lines:['-'])){for(const line of wrap(raw)){ensure(15);cmds.push('BT','/F1 9 Tf',`55 ${y} Td (${esc(line)}) Tj`,'ET');y-=13}y-=2}y-=8}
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


/** Gera o receituário preenchido no modelo visual do P6 (A4 paisagem). */
export function downloadPrescricaoModeloPdf(filename:string, patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;setor?:string;data?:string}, items:string[]){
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
 ctx.fillStyle='#ffffff';ctx.font=font(true,22);ctx.fillText('HOSPITAL MODELO · UTI ADULTO',margin+22,60)
 ctx.font=font(true,20);ctx.textAlign='right';ctx.fillText('PRESCRIÇÃO MÉDICA',W-margin-22,60)
 ctx.font=font(false,10);ctx.fillText('MODELO PREENCHIDO PELO P6 · CONFERIR ANTES DE ADMINISTRAR',W-margin-22,82);ctx.textAlign='left'
 ctx.fillStyle='#1f2937';ctx.font=font(true,16);ctx.fillText(String(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR'),margin,142)
 ctx.font=font(false,12);ctx.fillText([patient.idade?String(patient.idade)+' ANOS':'',patient.prontuario?'PRONTUÁRIO '+patient.prontuario:'',patient.setor||'UTI',patient.data||''].filter(Boolean).join('  |  '),margin,162)
 const top=184,head=34,rowH=38,tableW=W-margin*2
 const cols=[margin,margin+45,margin+660,margin+860,W-margin]
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,top,tableW,head)
 ctx.fillStyle='#fff';ctx.font=font(true,11)
 ;[['Nº',cols[0]+12],['PRESCRIÇÃO / MEDICAÇÃO',cols[1]+10],['APRAZAMENTO',cols[2]+10],['OBSERVAÇÕES / CHECAGEM',cols[3]+10]].forEach(([t,x])=>ctx.fillText(String(t),Number(x),top+22))
 const rows=items.filter(Boolean).slice(0,15)
 while(rows.length<15)rows.push('')
 rows.forEach((item,i)=>{
  const y=top+head+i*rowH
  ctx.fillStyle=i%2?'#e4efed':'#ffffff';ctx.fillRect(margin,y,tableW,rowH)
  ctx.strokeStyle='#b8cbc8';ctx.lineWidth=1
  ctx.strokeRect(margin,y,tableW,rowH)
  cols.slice(1,-1).forEach(x=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+rowH);ctx.stroke()})
  ctx.fillStyle='#1f2937';ctx.font=font(false,11);ctx.fillText(String(i+1).padStart(2,'0'),cols[0]+12,y+23)
  const lines=wrap(item,cols[2]-cols[1]-20,false,10)
  lines.slice(0,2).forEach((line,j)=>ctx.fillText(line,cols[1]+10,y+16+j*13))
  ctx.font=font(false,10);ctx.fillText('Conforme prescrição',cols[2]+10,y+23)
  ctx.fillText('________________________',cols[3]+10,y+23)
 })
 ctx.strokeStyle='#94a3b8';ctx.beginPath();ctx.moveTo(margin,H-78);ctx.lineTo(W-margin,H-78);ctx.stroke()
 ctx.fillStyle='#1f2937';ctx.font=font(true,11);ctx.fillText('CARIMBO / ASSINATURA MÉDICA',margin,H-54)
 ctx.font=font(false,12);ctx.fillText('LUIZ VILHENA  |  CRM-PA 20344',margin,H-34)
 ctx.textAlign='right';ctx.font=font(false,10);ctx.fillText('Documento demonstrativo · revisar dados e assinar conforme rotina institucional',W-margin,H-34);ctx.textAlign='left'
 const base64=canvas.toDataURL('image/jpeg',0.94).split(',')[1],binary=atob(base64),imageBytes=new Uint8Array(binary.length)
 for(let i=0;i<binary.length;i++)imageBytes[i]=binary.charCodeAt(i)
 const enc=new TextEncoder(),chunks:Uint8Array[]=[];let length=0,obj=0;const offsets:number[]=[0]
 const add=(v:string|Uint8Array)=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length}
 const begin=()=>{obj++;offsets[obj]=length;add(obj+' 0 obj\\n');return obj}
 const end=()=>add('endobj\\n')
 add('%PDF-1.4\\n')
 const imageId=begin();add('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+imageBytes.length+' >>\\nstream\\n');add(imageBytes);add('\\nendstream\\n');end()
 const stream='q\\n842 0 0 595 0 0 cm\\n/Im0 Do\\nQ\\n'
 const contentId=begin();add('<< /Length '+enc.encode(stream).length+' >>\\nstream\\n'+stream+'endstream\\n');end()
 const pageId=begin();add('<< /Type /Page /Parent 4 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>\\n');end()
 const pagesId=begin();if(pagesId!==4)throw Error('PDF page reference');add('<< /Type /Pages /Kids ['+pageId+' 0 R] /Count 1 >>\\n');end()
 const rootId=begin();add('<< /Type /Catalog /Pages '+pagesId+' 0 R >>\\n');end()
 const xref=length;add('xref\\n0 '+(obj+1)+'\\n0000000000 65535 f \\n');for(let i=1;i<=obj;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \\n')
 add('trailer\\n<< /Size '+(obj+1)+' /Root '+rootId+' 0 R >>\\nstartxref\\n'+xref+'\\n%%EOF')
 const url=URL.createObjectURL(new Blob(chunks as BlobPart[],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}

/** Modelo compacto de AIH/APAC preenchido com os dados do leito. */
export function downloadFormularioProntuarioPdf(filename:string,type:'AIH'|'APAC',patient:{nomeCompleto?:string;idade?:number|string;prontuario?:string;dataNascimento?:string;admissaoHospital?:string;admissaoSetor?:string;diag?:string;diagSecundaria?:string;cid?:string;procedimento?:string},numero:number,hoje:string){
 const W=595,H=842,margin=34
 const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível')
 ctx.scale(2,2)
 const font=(bold:boolean,size:number)=> (bold?'bold ':'')+size+'px Arial, sans-serif'
 const wrap=(value:string,width:number,bold=false,size=10)=>{ctx.font=font(bold,size);const out:string[]=[];let line='';for(const word of String(value||'—').split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width<=width){line=next;continue}if(line)out.push(line);line=word}if(line)out.push(line);return out.length?out:['—']}
 const text=(value:string,x:number,y:number,size=10,bold=false,color='#1f2937')=>{ctx.fillStyle=color;ctx.font=font(bold,size);ctx.fillText(value,x,y)}
 ctx.fillStyle='#f7f4ec';ctx.fillRect(0,0,W,H)
 ctx.fillStyle='#0f766e';ctx.fillRect(margin,24,W-margin*2,70)
 text('HOSPITAL MODELO · UTI ADULTO',margin+14,52,13,true,'#fff')
 ctx.textAlign='right';text(type==='AIH'?'AIH · AUTORIZAÇÃO DE INTERNAÇÃO HOSPITALAR':'APAC · PROCEDIMENTO AMBULATORIAL',W-margin-14,52,13,true,'#fff');text('MODELO PREENCHIDO PELO P6 · CONFERIR ANTES DE USAR',W-margin-14,72,8,false,'#e2f5f1');ctx.textAlign='left'
 text(String(patient.nomeCompleto||'PACIENTE NÃO IDENTIFICADO').toLocaleUpperCase('pt-BR'),margin,126,14,true)
 text(['LEITO '+String(numero).padStart(2,'0'),patient.prontuario?'PEP '+patient.prontuario:'',patient.idade?String(patient.idade)+' ANOS':'',hoje].filter(Boolean).join('  |  '),margin,145,9,false)
 const box=(title:string,top:number,rows:string[])=>{const h=30+Math.max(1,rows.length)*24;ctx.strokeStyle='#94a3b8';ctx.lineWidth=1;ctx.strokeRect(margin,top,W-margin*2,h);ctx.fillStyle='#d8ece8';ctx.fillRect(margin,top,W-margin*2,24);text(title,margin+8,top+17,10,true,'#0f514b');let y=top+42;for(const row of rows){const line=wrap(row,W-margin*2-18,false,9);line.slice(0,2).forEach(v=>{text(v,margin+9,y,9,false);y+=13});y+=5}return top+h}
 let y=168
 y=box('IDENTIFICAÇÃO DO PACIENTE',y,['Nome: '+(patient.nomeCompleto||'NÃO INFORMADO'),'Nascimento: '+(patient.dataNascimento||'NÃO INFORMADA')+'   |   Idade: '+(patient.idade||'NÃO INFORMADA'),'Prontuário/PEP: '+(patient.prontuario||'NÃO INFORMADO')+'   |   Leito: '+String(numero).padStart(2,'0'),'Admissão hospitalar: '+(patient.admissaoHospital||'NÃO INFORMADA')+'   |   Setor: '+(patient.admissaoSetor||'UTI')])+14
 y=box('DIAGNÓSTICO E PROCEDIMENTO',y,['Hipótese diagnóstica: '+(patient.diag||'NÃO INFORMADA'),'Diagnóstico secundário: '+(patient.diagSecundaria||'NÃO INFORMADO'),'CID-10: '+(patient.cid||'PREENCHER')+'   |   Código/procedimento: '+(patient.procedimento||'PREENCHER')])+14
 y=box(type==='AIH'?'DADOS DA AIH':'DADOS DA APAC',y,['Caráter/justificativa: PREENCHER CONFORME DOCUMENTAÇÃO','Solicitação e critérios: PREENCHER E CONFERIR','Observações: ________________________________________________'])+14
 ctx.strokeStyle='#94a3b8';ctx.beginPath();ctx.moveTo(margin,H-84);ctx.lineTo(W-margin,H-84);ctx.stroke();text('MÉDICO RESPONSÁVEL / CARIMBO',margin,H-62,9,true);text('LUIZ CARLOS VILHENA BATALHA FILHO  |  CRM-PA 20344',margin,H-44,10,false);ctx.textAlign='right';text('ASSINATURA',W-margin,H-44,8,false);ctx.textAlign='left'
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
