// Os sinais de carga fazem parte do nome do analito, nunca do valor.
// Normalizar antes de remover pontuação, inclusive em listas coladas de PDFs.
const ionico=String.raw`(?:[íi][oôó]n(?:ic[oa]?|izad[oa]|ised|ized)?|livre|free)`
const elemento=String.raw`(?:c[aá]lci[ou]m?|ca)`
const carga=String.raw`(?:\^?[2²][ \t]*[+⁺]|[+⁺][ \t]*[+⁺]|[+⁺][2²])`
const separador=String.raw`[ \t._–-]*`
const sufixo=String.raw`(?:${ionico}|[ií]|tot(?:al)?|t|corr(?:igid[oa]|ected)?|ajustad[oa])`
const variacoes=new RegExp(String.raw`\b(?:`+
 String.raw`(?:${ionico}|[ií]|total|t)${separador}${elemento}(?:[ \t]*${carga})?|`+
 String.raw`c?${elemento}[ \t]*${carga}|`+
 String.raw`${elemento}${separador}(?:\([ \t]*${sufixo}[ \t]*\)|${sufixo})(?:[ \t]*${carga})?`+
 String.raw`)(?![a-zÀ-ÿ])(?:[ \t]*\((?:ca[ií](?:on)?|ica|ca[+⁺]{2}|ca[2²][+⁺])\))?`,'gi')

// Na lista corrida a primeira bioquímica encerra a gasometria. Separar
// os resultados de cálcio, sem atravessar datas, coletas ou outras linhas.
function organizarGasometria(linha:string){
 const medidas:string[]=[]
 const inicio=linha.indexOf('CA IÔNICO')
 if(inicio<0||!(/\b(?:pH|pCO2|pO2|HCO3|BE)\b/i.test(linha.slice(inicio))||/^(?:gaso|gasometria)(?:\s+(?:arterial|venosa|capilar))?[ \t:.-]*$/i.test(linha.slice(0,inicio)))||/\d[./-]\d{1,2}[./-]\d|\d:\d|\b(?:coleta|refer[eê]ncia)\b/i.test(linha))return linha
 const gas=linha.replace(/\bCA IÔNICO(?: \(7,4\)| CORRIGIDO)?[ \t.:=]+[<>≤≥]?\d+(?:[.,]\d+)?(?:[ \t]*(?:mmol\/L|mg\/dL))?(?=[ \t/;|]|$)[ \t]*(?:[;|/][ \t]*)?/gi,m=>{
  medidas.push(m.replace(/[ \t;|/]+$/,''))
  return ''
 })
 if(!medidas.length||!/\b(?:pH|pCO2|pO2|HCO3|BE)\b/i.test(gas))return linha
 return [gas.replace(/[ \t;|/]+$/,''),...medidas].join(' / ')
}

export function normalizarCalcioLaboratorioP6(texto:string){
 return texto.normalize('NFC').replace(variacoes,(nome:string,indice:number,original:string)=>{
  const chave=nome.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]/gi,'').toLowerCase()
  const rotulo=/(?:corr|ajust)/.test(chave)?'CA CORRIGIDO':/^(?:t(?:otal)?ca|ca(?:lci[ou]m?)?t)/.test(chave)?'CA TOTAL':'CA IÔNICO'
  return rotulo+(/^\d/.test(original[indice+nome.length]||'')?' ':'')
 })
 .replace(/\b(?:c[aá]lcio|calcium|ca total)[ \t]*\(ca\)/gi,'CA TOTAL')
 .replace(/\bCA IÔNICO[ \t]+i[oô]n(?:ic[oa]|izad[oa])\b/gi,'CA IÔNICO')
 // O pH entre parênteses qualifica o exame. Não é uma medida do paciente.
 .replace(/\bCA IÔNICO(?:[ \t]+corrigido)?[ \t]*(?:\([ \t]*(?:ph[ \t]*[=:]?[ \t]*)?7[.,]40?[ \t]*\)|(?:a[ \t]+|no[ \t]+)?ph[ \t]*[=:]?[ \t]*7[.,]40?\b)/gi,'CA IÔNICO (7,4)')
 .replace(/\bCA CORRIGIDO[ \t]+(?:pela|por|para|p\/|com)(?:[ \t]+a)?[ \t]+albumina\b/gi,'CA CORRIGIDO')
 .replace(/\b(?:gasometria|gaso)\b(?:(?!\b(?:gasometria|gaso)\b)[^\r\n])*/gi,organizarGasometria)
}

// CA 125, CA 19-9, CA 15-3 etc. são marcadores distintos. Evitar também
// concentrações de produtos e títulos de exames de urina.
export const calcioSanguineoP6=/(?<!\b(?:gluconato|carbonato|cloreto|oxalato|citrato|fosfato|sulfato|lactato|acetato)\s+(?:de\s+)?)\b(?:c[aá]lcio|calcium|ca)(?:[ \t]+(?:total|s[ée]rico))?\b(?![ \t]*(?:i[oô]n|corr|ajust|livre|urin|(?:na|em|de)\s+urina|[+⁺]|[²2]\s*[+⁺]|[-–]?\s*(?:125|19[ .-]?9|15[ .-]?3|72[ .-]?4|27[ .-]?29|50|242)\b))/i
export const calcioIonicoPh74P6=/\bca[ \t]+i[oô]nico[ \t]*\((?:ph )?7,4\)/i
export const calcioIonicoCorrigidoP6=/\bca[ \t]+i[oô]nico[ \t]+corrigido\b/i
export const calcioIonicoP6=/\bca[ \t]+i[oô]nico\b(?![ \t]*(?:corrigido|\((?:ph )?7,4\)|urin|(?:na|em|de)\s+urina))/i
export const calcioCorrigidoP6=/\bca[ \t]+corrigido\b/i
export function tipoCalcioP6(nome:string){
 const n=normalizarCalcioLaboratorioP6(nome.trim()).replace(/\s*(?:[,–-]\s*)?(?:s[ée]rico|soro|sangue total|plasma|plasm[aá]tico)$/i,'').trim()
 if(calcioIonicoPh74P6.exec(n)?.[0]===n)return 'calcioIonicoPh74'
 if(calcioIonicoCorrigidoP6.exec(n)?.[0]===n)return 'calcioIonicoCorrigido'
 if(calcioIonicoP6.exec(n)?.[0]===n)return 'calcioIonico'
 if(calcioCorrigidoP6.exec(n)?.[0]===n)return 'calcioCorrigido'
 if(calcioSanguineoP6.exec(n)?.[0]===n)return 'calcio'
}
