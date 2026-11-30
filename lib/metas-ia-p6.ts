// Only generic, clinician-confirmed review goals may be reused.
export const modelosMetasP6=[
 {id:'atb',topico:'ANTIBIOTICOS ATUAIS',texto:'Reavaliar necessidade, duração e adequação do esquema antimicrobiano conforme evolução e microbiologia.'},
 {id:'culturas',topico:'CULTURAS',texto:'Revisar resultados microbiológicos disponíveis e acompanhar culturas pendentes.'},
 {id:'ventilacao',topico:'PARAMETROS VENTILATORIOS',texto:'Reavaliar necessidade de suporte ventilatório, tolerância e parâmetros registrados.'},
 {id:'dva',topico:'DROGAS VASOATIVAS',texto:'Reavaliar perfusão, estabilidade hemodinâmica e necessidade de suporte vasoativo.'},
 {id:'sedacao',topico:'SEDACAO E ANALGESIA',texto:'Reavaliar analgesia, nível de sedação e necessidade de suporte sedativo.'},
 {id:'dispositivos',topico:'DISPOSITIVOS',texto:'Revisar indicação e possibilidade de retirada dos dispositivos invasivos.'},
 {id:'dieta',topico:'DIETA',texto:'Reavaliar aporte nutricional, tolerância e adequação da via de alimentação.'},
 {id:'balanco',topico:'DIURESE E BALANCO HIDRICO',texto:'Acompanhar diurese, balanço hídrico e sinais de congestão ou hipovolemia.'},
 {id:'lab',topico:'LABORATORIO',texto:'Revisar alterações laboratoriais registradas e necessidade de controle evolutivo.'},
 {id:'pendencias',topico:'PENDENCIAS',texto:'Acompanhar resolução das pendências clínicas registradas.'},
] as const
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
export function textoMetasSemIdentificacaoP6(texto:string,identificadores:string[]=[]){
 let t=texto.replace(/\r\n?/g,'\n')
 t=t.split('\n').filter(l=>!/^#\s*(?:ID|NOME COMPLETO|IDADE|DIH|DIU|EVOLU[CÇ][AÃ]O M[EÉ]DICA)(?:\s*[:—]|\s*$)/i.test(l)&&!/^\s*(?:PLANT[AÃ]O|PACIENTE|NOME(?: COMPLETO| DA M[AÃ]E)?|PRONTU[AÁ]RIO|CPF|CNS|CRM|DN|DATA DE NASCIMENTO|ENDERE[CÇ]O|TELEFONE|E-?MAIL)\s*[:—]/i.test(l)).join('\n')
 for(const raw of identificadores){const v=String(raw||'').trim();if(v.length>=4)t=t.replace(new RegExp(v.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'),'gi'),'[IDENTIFICAÇÃO RETIRADA]')}
 return t.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,'[IDENTIFICAÇÃO RETIRADA]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[IDENTIFICAÇÃO RETIRADA]').trim()
}
export function contextoMetasP6(texto:string,setor:string){
 const blocos=new Map<string,string>()
 let atual=''
 for(const linha of texto.split('\n')){const h=/^#\s*(.+?)(?:\s*:\s*)?$/.exec(linha);if(h){atual=norm(h[1]);continue}if(atual&&linha.trim())blocos.set(atual,(blocos.get(atual)||'')+'\n'+linha.trim())}
 const ativos=modelosMetasP6.filter(m=>{
  const bruto=blocos.get(m.topico)||(m.id==='sedacao'?blocos.get('SEDACAO'):'')||''
  const validas=bruto.split('\n').map(x=>norm(x.replace(/^\s*[-•*]\s*/,''))).filter(x=>x&&!/^(?:SEM\b|NAO\b|NENHUM|AUSENTE|STOP\b|SUSPENS[OA]|RETIRAD[OA]|INATIV[OA])/.test(x)&&!/\b(?:STOP|SUSPENS[OA]|RETIRAD[OA])\b/.test(x))
  if(m.id==='ventilacao')return validas.some(x=>/\b(?:VM|PCV|PSV|VCV|SIMV|CPAP|BIPAP|IOT|TQT|VENTILACAO MECANICA|CATETER NASAL|MASCARA)\b/.test(x))
  if(m.id==='dva'||m.id==='sedacao')return validas.some(x=>/\b(?:ML\/H|MCG\/KG\/MIN|UI\/MIN|MG\/H)\b/.test(x))
  if(m.id==='dieta')return validas.some(x=>/\b(?:VIA ORAL|VO|ENTERAL|PARENTERAL|SNE|SNG|MISTA)\b/.test(x))
  return validas.some(x=>/[A-Z]{3}/.test(x))
 }).map(m=>m.id).sort()
 const tipo=/^UTI\b/i.test(setor)?'UTI':setor==='Pediatria'?'PEDIATRIA':setor==='Enfermaria'?'ENFERMARIA':/Sala/i.test(setor)?'SALA':'OUTRO'
 return {chave:tipo+'|'+ativos.join(','),ativos}
}
export function modelosCompativeisMetasP6(ativos:readonly string[],ids:readonly string[]){
 return modelosMetasP6.filter(m=>ativos.includes(m.id)&&ids.includes(m.id)).map(m=>({id:m.id,texto:m.texto}))
}
