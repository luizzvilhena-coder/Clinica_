/** Read only labelled maternal data and an unambiguous 15-digit CNS. */
export function lerCadastroComplementar(texto:string){
 const t=texto.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ')
 const rotulos=/(?:nome\s+(?:da|de)\s+m[aã]e|m[aã]e|filia[cç][aã]o|cart[aã]o\s+(?:nacional\s+de\s+sa[uú]de|(?:do\s+)?sus)(?:\s*\(cns\))?|cns|sus|prontu[aá]rio|registro|nome(?:\s+completo)?(?:\s+do\s+paciente)?|paciente|data\s+de\s+nascimento|nascimento|idade|sexo|diagn[oó]stico|admiss[aã]o(?:\s+hospitalar)?|proced[eê]ncia)\s*[:=：–—-]?\s*/gi
 const marcas=[...t.matchAll(rotulos)].filter(m=>(!m.index||!/[\p{L}\d]/u.test(t[m.index-1]))&&(/m[aã]e|filia[cç][aã]o|cart[aã]o|cns|^sus\b/i.test(m[0])||/[:=：–—]/.test(m[0])||!t.slice(0,m.index).split('\n').at(-1)?.trim()))
 let nomeMae='',cartaoSus=''
 const cns=(v:string)=>{const n=v.replace(/[^0-9]/g,'');return /^\d{15}$/.test(n)?n:''}
 for(let i=0;i<marcas.length;i++){
  const m=marcas[i],rotulo=m[0].trim(),valor=t.slice(m.index!+m[0].length,marcas[i+1]?.index).split(/\n|[|;\t]/)[0].trim()
  if(/m[aã]e|filia[cç][aã]o/i.test(rotulo)&&/^[\p{L}][\p{L} .'-]+$/u.test(valor))nomeMae=valor
  if(/cart[aã]o|cns|^sus\b/i.test(rotulo))cartaoSus=cns(valor)
 }
 if(!cartaoSus){const encontrados=[...new Set([...t.matchAll(/(?<!\d)\d(?:[ .-]*\d){14}(?![ .-]*\d)/g)].filter(m=>!/(?:prontu[aá]rio|registro)\s*[:=]?\s*$/i.test(t.slice(0,m.index).split('\n').at(-1)||'')).map(m=>cns(m[0])).filter(Boolean))];if(encontrados.length===1)cartaoSus=encontrados[0]}
 return {nomeMae,cartaoSus}
}
export function admissaoNoSetor(local:string,setor:string){
 const n=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const a=n(local),b=n(setor)
 if(/\b(?:uti|cti)\b/.test(a)&&/\b(?:uti|cti)\b/.test(b)){const numero=a.match(/\b(?:uti|cti)\s*(\d+)/)?.[1];return !numero||b.match(/\b(?:uti|cti)\s*(\d+)/)?.[1]===numero}
 if(/\b(?:sala vermelha|sv|grande sala)\b/.test(a))return /\b(?:sala vermelha|sv|grande sala)\b/.test(b)
 return !!a&&a===b
}
