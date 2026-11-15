/** Ajusta a apresentação do texto importado sem alterar termos ou números clínicos. */
export function formatarTextoImportado(valor:string):string {
  const linhas=valor.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ')
    .split('\n').map(linha=>linha.replace(/[\t ]+/g,' ').trim())
  const saida:string[]=[]
  for(const linha of linhas){
    if(!linha){if(saida.length&&saida.at(-1)!=='')saida.push('');continue}
    const anterior=saida.at(-1)||''
    const titulo=/^(?:HDA|ADMISS[AÃ]O|PARECER|AVALIA[CÇ][AÃ]O|NEURO|VASCULAR|CIRURGIA|TC|RX|RM|USG|EXAMES?|LABORAT[OÓ]RIO|CONDUTAS?|EAS)\b/i.test(linha)
    const item=/^(?:[-•*]|\d+[.)])\s/.test(linha)
    if(anterior&&!titulo&&!item&&!/[.!?:;]$/.test(anterior)&&!/(?:^|\n)(?:[-•*]|\d+[.)])\s/.test(anterior))saida[saida.length-1]=anterior+' '+linha
    else saida.push(linha)
  }
  return saida.join('\n').replace(/\n{3,}/g,'\n\n').trim()
}
