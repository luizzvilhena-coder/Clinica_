type SugestaoFonte={valor?:string;evidencia?:string}
/** Character coverage is only a check against silent omissions. It is not a
 * clinical accuracy score. Unmatched source text always stays available. */
export function trechosSemCobertura(texto:string,sugestoes:SugestaoFonte[]):string[]{
 let normalizado='';const indices:number[]=[]
 for(let i=0;i<texto.length;i++){
  const letra=texto[i].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  for(const c of letra){if(/\s/.test(c)&&normalizado.endsWith(' '))continue;normalizado+=/\s/.test(c)?' ':c;indices.push(i)}
 }
 const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
 const coberto=new Uint8Array(texto.length)
 for(const item of sugestoes)for(const valor of [item.valor,item.evidencia]){
  if(!valor||valor.trim().length<8)continue
  const alvo=normal(valor);if(!alvo)continue
  let inicio=normalizado.indexOf(alvo)
  while(inicio>=0){const a=indices[inicio],b=(indices[inicio+alvo.length-1]??a)+1;coberto.fill(1,a,b);inicio=normalizado.indexOf(alvo,inicio+alvo.length)}
 }
 const faltantes:string[]=[]
 for(let i=0;i<texto.length;){if(coberto[i]){i++;continue}const inicio=i;while(i<texto.length&&!coberto[i])i++;const trecho=texto.slice(inicio,i).trim();if(trecho.replace(/[^\p{L}\p{N}]/gu,'').length>=4)for(let j=0;j<trecho.length;j+=6000)faltantes.push(trecho.slice(j,j+6000))}
 return faltantes
}
