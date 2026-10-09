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


/** Compact A4 landscape PDF with five columns per bed, downloaded as a real .pdf file. */
export function downloadPlantaoColumnsPdf(filename:string,title:string,beds:{title:string;columns:{title:string;entries:{label:string;text:string}[]}[]}[]){
 const escPdf=(s:string)=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,'?').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
 const objs:string[]=[];const add=(s:string)=>{objs.push(s);return objs.length}
 const regular=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
 const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
 const pages:number[]=[]
 const W=842,H=595,margin=22,gap=7,colW=(W-2*margin-4*gap)/5
 const rgb=(r:number,g:number,b:number)=>`${r} ${g} ${b} rg`
 let cmds:string[]=[],y=H-23
 const txt=(x:number,yy:number,t:string,size=7,b=false)=>{cmds.push(`BT /${b?'F2':'F1'} ${size} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${escPdf(t)}) Tj ET`)}
 const rect=(x:number,yy:number,w:number,h:number,r=.9,g=.94,b=.99)=>{cmds.push(rgb(r,g,b),`${x.toFixed(1)} ${yy.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`,'0 0 0 rg')}
 const wrapWords=(s:string,max:number)=>{const out:string[]=[];let line='';for(const word of String(s||'—').split(/\s+/)){if((line+' '+word).trim().length>max){if(line)out.push(line);line=word}else line=(line+' '+word).trim()}if(line)out.push(line);return out}
 const finish=()=>{if(!cmds.length)return;const stream=cmds.join('\n');const cid=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);pages.push(add(`<< /Type /Page /Parent PAGESREF /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${regular} 0 R /F2 ${bold} 0 R >> >> /Contents ${cid} 0 R >>`))}
 const start=()=>{cmds=[];y=H-22;txt(margin,y,title,14,true);y-=18;rect(margin,y-2,W-2*margin,1,.80,.86,.93);y-=14}
 start()
 for(const bed of beds){
  const prepared=bed.columns.map(col=>{const lines:{s:string;bold:boolean}[]=[];for(const entry of col.entries){if(entry.label)for(const s of wrapWords(entry.label.toUpperCase(),27))lines.push({s,bold:true});for(const s of wrapWords(entry.text,32))lines.push({s,bold:false});lines.push({s:'',bold:false})}return {title:col.title,lines}})
  const needed=Math.max(0,...prepared.map(c=>c.lines.length))*8.4+35
  if(y-needed<28){finish();start()}
  const height=Math.min(needed, y-28)
  rect(margin,y-height,W-2*margin,height,.985,.99,1)
  rect(margin,y-23,W-2*margin,23,.88,.93,.99)
  txt(margin+8,y-16,bed.title,13,true)
  prepared.forEach((col,i)=>{
   const x=margin+i*(colW+gap)
   rect(x,y-38,colW,13,.91,.95,.99)
   txt(x+3,y-34,col.title.toUpperCase(),8,true)
   let yy=y-48
   for(const line of col.lines){if(yy<y-height+4)break;if(line.s)txt(x+3,yy,line.s,line.bold?6.6:7,line.bold);yy-=8.4}
  })
  y-=height+9
 }
 finish()
 const pid=objs.length+1;objs.push(`<< /Type /Pages /Kids [${pages.map(id=>id+' 0 R').join(' ')}] /Count ${pages.length} >>`)
 for(const id of pages)objs[id-1]=objs[id-1].replace('PAGESREF',pid+' 0 R')
 const cat=add(`<< /Type /Catalog /Pages ${pid} 0 R >>`)
 let out='%PDF-1.4\n';const offsets=[0]
 objs.forEach((o,i)=>{offsets.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`})
 const xref=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`
 for(let i=1;i<=objs.length;i++)out+=String(offsets[i]).padStart(10,'0')+' 00000 n \n'
 out+=`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R >>\nstartxref\n${xref}\n%%EOF`
 const url=URL.createObjectURL(new Blob([out],{type:'application/pdf'}))
 const a=document.createElement('a');a.href=url;a.download=filename.endsWith('.pdf')?filename:filename+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)
}
