'use client'
import { FileDown } from 'lucide-react'
import { PROBLEMAS, computeAutoProblems, isProblemaAtivo, prescricaoAuto } from '@/lib/uti'
import { loadLeito, type Plantao } from '@/lib/leito-storage'

const abrirPdfNovaAba=(url:string)=>{const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';document.body.appendChild(link);link.click();link.remove()}
const latin=(s:string)=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7E]/g,'?')
const esc=(s:string)=>latin(s).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')
function wrap(text:string,max=82){const words=latin(text).split(/\s+/);const lines:string[]=[];let line='';for(const w of words){if((line+' '+w).trim().length>max){if(line)lines.push(line);line=w}else line=(line+' '+w).trim()}if(line)lines.push(line);return lines}
function makePdf(pages:{title:string;pres:string[];probs:string[]}[]){
 const objects:string[]=[]
 const add=(s:string)=>{objects.push(s);return objects.length}
 const font=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
 const bold=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')
 const pageIds:number[]=[]
 for(const p of pages){
  let y=800;const cmds:string[]=['BT','/F2 16 Tf',`50 ${y} Td (${esc(p.title)}) Tj`,'ET'];y-=30
  const section=(title:string,items:string[])=>{cmds.push('BT','/F2 11 Tf',`50 ${y} Td (${esc(title)}) Tj`,'ET');y-=18;for(const item of (items.length?items:['-'])){for(const [j,line] of wrap(item,78).entries()){cmds.push('BT','/F1 9 Tf',`${j===0?60:72} ${y} Td (${esc((j===0?'• ':'')+line)}) Tj`,'ET');y-=13;if(y<55)y=55}y-=2}y-=12}
  section('RESUMO DA PRESCRICAO',p.pres);section('PROBLEMAS ATIVOS',p.probs)
  const stream=cmds.join('\n');const content=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`)
  const page=add(`<< /Type /Page /Parent PAGESREF /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R /F2 ${bold} 0 R >> >> /Contents ${content} 0 R >>`);pageIds.push(page)
 }
 const pagesId=objects.length+1;objects.push(`<< /Type /Pages /Kids [${pageIds.map(id=>id+' 0 R').join(' ')}] /Count ${pageIds.length} >>`)
 for(const id of pageIds)objects[id-1]=objects[id-1].replace('PAGESREF',pagesId+' 0 R')
 const catalog=add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`)
 let out='%PDF-1.4\n';const offsets=[0];objects.forEach((o,i)=>{offsets.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});const xref=out.length;out+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;for(let i=1;i<=objects.length;i++)out+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';out+=`trailer\n<< /Size ${objects.length+1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;return new Blob([out],{type:'application/pdf'})
}
export function ResumoPrescricaoProblemasButton({plantao}:{plantao:Plantao}){
 const baixar=()=>{const pages=Array.from({length:10},(_,i)=>{const st=loadLeito(i+1);if(!st)return null;const s=st.data;const pres=[...prescricaoAuto(s),...(s.prescManual||[]).filter(Boolean)];const auto=computeAutoProblems(s) as Record<string,boolean>;const override=s.probOverride as Record<string,boolean>;const probs=PROBLEMAS.filter(p=>Boolean(override[p.k] ?? auto[p.k])).map(p=>String(p.label));if(s.outrosSim&&s.outrosTxt)probs.push(s.outrosTxt);return{title:'LEITO '+String(i+1).padStart(2,'0')+(s.iniciais?' - '+s.iniciais:''),pres,probs}}).filter(Boolean) as {title:string;pres:string[];probs:string[]}[];if(!pages.length)return alert('Nenhum leito preenchido.');const blob=makePdf(pages);const url=URL.createObjectURL(blob);abrirPdfNovaAba(url);setTimeout(()=>URL.revokeObjectURL(url),60000)}
 return <button type="button" onClick={baixar} className="flex h-11 items-center justify-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary" data-p6-acao="documento"><FileDown className="size-4"/>Abrir PDF — Prescrição + problemas ativos</button>
}

