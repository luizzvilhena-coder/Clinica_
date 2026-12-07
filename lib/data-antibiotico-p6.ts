export function lerInicioAntibioticoP6(texto:string,anoAtual=new Date().getFullYear()){
 const m=/\b(?:D\s*[01]|D\.?I\.?|IN[IÍ]CIO|INICIADO(?:\s+EM)?|DATA DE IN[IÍ]CIO)\s*[:：=-]?\s*\(?\s*(?:de\s+)?(\d{1,2})\s*(?:[/.-]|do|de)\s*(\d{1,2})(?:\s*(?:[/.-]|do|de)\s*(\d{4}|\d{2}))?(?!\d|\s*[/.-]\s*\d)\s*\)?/i.exec(texto)
 if(!m)return {data:'',trecho:''}
 const ano=m[3]?Number(m[3])+(m[3].length===2?(Number(m[3])>=50?1900:2000):0):anoAtual
 const mes=Number(m[2]),dia=Number(m[1]),d=new Date(Date.UTC(ano,mes-1,dia))
 return {data:d.getUTCFullYear()===ano&&d.getUTCMonth()===mes-1&&d.getUTCDate()===dia?d.toISOString().slice(0,10):'',trecho:m[0]}
}

export function lerFimAntibioticoP6(texto:string,anoAtual=new Date().getFullYear()){
 const m=/\b(?:FIM|FINALIZA[ÇC][AÃ]O|T[ÉE]RMINO|FINALIZADO(?:\s+EM)?)\s*[:：=-]?\s*\(?\s*(\d{1,2}\s*(?:[/.-]|do|de)\s*\d{1,2}(?:\s*(?:[/.-]|do|de)\s*(?:\d{4}|\d{2}))?)(?!\d)/i.exec(texto)
 if(!m)return {data:'',trecho:''}
 return {data:lerInicioAntibioticoP6('INÍCIO '+m[1],anoAtual).data,trecho:m[0]}
}
