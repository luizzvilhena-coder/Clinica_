export type CelulaPlanilha={valor:string;inicio:number;fim:number}
/** TSV copied from spreadsheets, including quoted multiline cells and "" escapes.
 * Empty columns and source offsets are retained; no delimiter is guessed. */
export function lerCelulasPlanilha(original:string):CelulaPlanilha[][]|null{
 if(!original.includes('\t'))return null
 const linhas:CelulaPlanilha[][]=[];let linha:CelulaPlanilha[]=[],inicio=0,valor='',aspas=false
 const finalizar=(fim:number)=>{linha.push({valor:valor.trim(),inicio,fim});valor=''}
 for(let i=0;i<original.length;i++){
  const c=original[i]
  if(c==='"'&&(i===inicio||aspas)){
   if(aspas&&original[i+1]==='"'){valor+='"';i++}
   else aspas=!aspas
  }else if(!aspas&&(c==='\t'||c==='\n'||c==='\r')){
   finalizar(i)
   if(c!=='\t'){
    if(c==='\r'&&original[i+1]==='\n')i++
    linhas.push(linha);linha=[]
   }
   inicio=i+1
  }else valor+=c
 }
 // A clipped quoted cell must not be interpreted as a complete document.
 if(aspas)return null
 finalizar(original.length);linhas.push(linha)
 return linhas.filter(l=>l.some(c=>c.valor))
}
