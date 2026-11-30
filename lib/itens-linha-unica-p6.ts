/** List separators in single-line clinical fields. Preserve ordinary spaces,
 * numeric dates, decimal commas, dose units and parenthetical qualifiers. */
export function itensLinhaUnicaP6(valor:string):string[]{
 const text=String(valor||'').replace(/\r\n?/g,'\n')
 const itens:string[]=[]
 let inicio=0,prof=0
 const emitir=(fim:number)=>{const item=text.slice(inicio,fim).trim().replace(/^[-•*]\s*/,'').trim();if(item)itens.push(item)}
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch==='('||ch==='['){prof++;continue}
  if(ch===')'||ch===']'){prof=Math.max(0,prof-1);continue}
  if(prof)continue
  const antes=text.slice(0,i),depois=text.slice(i)
  let tamanho=0
  if(ch==='\n'||ch===';'||ch==='|'||ch==='\\')tamanho=1
  else if(ch===','&&!(/\d$/.test(antes)&&/^\d/.test(depois.slice(1))))tamanho=1
  else if(ch==='+'&&!(/\d$/.test(antes)&&/^\+?(?:\s|$)/.test(depois.slice(1)))&&!/^\++(?:\s*[;,|]|\s*$)/.test(depois))tamanho=1
  else if(ch==='/'){
   const numerico=/\d\s*$/.test(antes)&&/^\/\s*\d/.test(depois)
   const unidade=/\b(?:mg|mcg|µg|g|kg|ml|l|ui|mmol|meq|mmhg|cmh2o|km|m|u|mm|cm)\s*$/i.test(antes)&&/^\/\s*(?:kg|ml|l|min|h|dia|d|s|m2|m²|mm3|mm³)\b/i.test(depois)
   const abreviacao=/\b(?:c|s|p)\s*$/i.test(antes)&&/^\/\s*(?:c|s|p|n)\b/i.test(depois)
   if(!numerico&&!unidade&&!abreviacao)tamanho=1
  }else if(ch===' '||ch==='\t'){
   const m=/^[ \t]+(?:e|mais)[ \t]+/i.exec(depois)||/^[ \t]{2,}/.exec(depois)||/^\t+/.exec(depois)
   if(m)tamanho=m[0].length
  }
  if(tamanho){emitir(i);inicio=i+tamanho;i=inicio-1}
 }
 emitir(text.length)
 return itens
}
export function juntarLinhaUnicaP6(valor:string){return itensLinhaUnicaP6(valor).join(' e ')}
