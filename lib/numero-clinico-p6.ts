/** Brazilian grouping and decimal notation; reject partial numbers and unknown units. */
export function numeroClinicoP6(valor:unknown):number{
 let s=String(valor??'').trim().replace(/\u00a0/g,'').replace(/[−–]/g,'-')
 if(/^[+-]?[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(s))s=s.replace(/\./g,'')
 else if(/^[+-]?\d{1,3}(?:,\d{3})+\.\d+$/.test(s))s=s.replace(/,/g,'')
 if(!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s))return NaN
 return Number(s.replace(',','.'))
}
