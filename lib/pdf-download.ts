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
