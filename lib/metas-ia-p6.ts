// Reusable outcomes, not routine review tasks. Each pattern requires a documented active problem.
export const modelosMetasP6=[
 {id:'v2-congestao',texto:'Melhora dos sinais clínicos de congestão.'},
 {id:'v2-renal',texto:'Recuperação da função renal ou estabilização da disfunção renal aguda.'},
 {id:'v2-perfusao',texto:'Estabilização hemodinâmica e melhora da perfusão tecidual.'},
 {id:'v2-dva',texto:'Estabilidade hemodinâmica com redução progressiva do suporte vasoativo, conforme tolerância.'},
 {id:'v2-hipoxemia',texto:'Melhora da oxigenação com redução da necessidade de suporte de oxigênio, conforme tolerância.'},
 {id:'v2-desmame',texto:'Progressão do desmame ventilatório conforme critérios de segurança e tolerância.'},
 {id:'v2-etiologia-infeccao',texto:'Definição do foco infeccioso e da etiologia microbiológica.'},
 {id:'v2-atb',texto:'Definição de antibioticoterapia direcionada conforme agente e perfil de sensibilidade.'},
 {id:'v2-potassio',texto:'Correção do distúrbio de potássio identificado.'},
 {id:'v2-sodio',texto:'Correção segura do distúrbio de sódio identificado.'},
 {id:'v2-acidose',texto:'Melhora da acidose metabólica documentada.'},
 {id:'v2-dieta',texto:'Melhora da tolerância nutricional e progressão do aporte conforme tolerância.'},
 {id:'v2-dor',texto:'Controle da dor com melhora do conforto clínico.'},
 {id:'v2-delirium',texto:'Melhora do estado de alerta e dos sintomas de delirium.'},
] as const
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
export function textoMetasSemIdentificacaoP6(texto:string,identificadores:string[]=[]){
 let t=texto.replace(/\r\n?/g,'\n')
 t=t.split('\n').filter(l=>!/^#\s*(?:ID|NOME COMPLETO|IDADE|DIH|DIU|EVOLU[CÇ][AÃ]O M[EÉ]DICA)(?:\s*[:—]|\s*$)/i.test(l)&&!/^\s*(?:PLANT[AÃ]O|PACIENTE|NOME(?: COMPLETO| DA M[AÃ]E)?|PRONTU[AÁ]RIO|CPF|CNS|CRM|DN|DATA DE NASCIMENTO|ENDERE[CÇ]O|TELEFONE|E-?MAIL)\s*[:—]/i.test(l)).join('\n')
 for(const raw of identificadores){const v=String(raw||'').trim();if(v.length>=4)t=t.replace(new RegExp(v.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'),'gi'),'[IDENTIFICAÇÃO RETIRADA]')}
 return t.replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,'[IDENTIFICAÇÃO RETIRADA]').replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,'[IDENTIFICAÇÃO RETIRADA]').trim()
}

// Old monitoring templates must not silently become approved therapeutic goals.
export function textoClinicoMetasP6(texto:string){
 let excluir=false
 return texto.split('\n').filter(l=>{
  if(/^\s*#/.test(l))excluir=/^\s*#\s*(?:METAS|OBJETIVOS)(?:\s*:|\s*$)/i.test(l)
  return !excluir
 }).join('\n')
}
export function contextoMetasP6(texto:string,setor:string){
 const clinico=textoClinicoMetasP6(texto)
 const blocos=new Map<string,string>()
 let atual=''
 for(const linha of clinico.split('\n')){const h=/^\s*#\s*(.+?)(?:\s*:\s*)?$/.exec(linha);if(h){atual=norm(h[1]);continue}if(atual&&linha.trim())blocos.set(atual,(blocos.get(atual)||'')+'\n'+linha.trim())}
 // Conservative: do not reuse goals based on old history, negative findings or prior therapies.
 const ativosTexto=(titulos:string[])=>titulos.flatMap(t=>(blocos.get(t)||'').split('\n')).map(l=>norm(l.replace(/^\s*[-•*]\s*/,''))).filter(l=>l&&!/\b(?:SEM|NEGA|AUSENTE|NEGATIV[OA]|RESOLVID[OA]|PREVI[OA]S?|ANTERIOR|HISTORICO|STOP|SUSPENS[OA]|RETIRAD[OA]|INATIV[OA]|DESCARTAD[OA])\b|\bNAO\b/.test(l))
 const problemas=ativosTexto(['PROBLEMAS ATIVOS','HIPOTESE DIAGNOSTICA','HD','EVOLUCAO','EXAME FISICO','PENDENCIAS','CONDUTA'])
 const suporte=ativosTexto(['DROGAS VASOATIVAS'])
 const vent=ativosTexto(['PARAMETROS VENTILATORIOS'])
 const atb=ativosTexto(['ANTIBIOTICOS ATUAIS','ANTIMICROBIANOS ATUAIS'])
 const culturas=ativosTexto(['CULTURAS'])
 const sinais=(re:RegExp,ls=problemas)=>ls.some(l=>re.test(l))
 const ids:string[]=[]
 if(sinais(/\b(?:CONGESTAO|HIPERVOLEMIA|SOBRECARGA (?:HIDRICA|VOL[EU]MICA)|EDEMA AGUDO (?:DE|DO) PULMAO)\b/))ids.push('v2-congestao')
 if(sinais(/\b(?:IRA|INJURIA RENAL AGUDA|LESAO RENAL AGUDA|DISFUNCAO RENAL AGUDA|INSUFICIENCIA RENAL AGUDA)\b/))ids.push('v2-renal')
 if(sinais(/\b(?:HIPOPERFUSAO|INSTABILIDADE HEMODINAMICA|CHOQUE)\b/))ids.push('v2-perfusao')
 if(sinais(/\b(?:NORADRENALINA|ADRENALINA|DOBUTAMINA|VASOPRESSINA|DOPAMINA)\b.*\b(?:ML\/H|MCG\/KG\/MIN|UI\/MIN)\b/,suporte)&&sinais(/\b(?:REDUZIR|REDUCAO|DESMAME|ESTABILIDADE HEMODINAMICA)\b/))ids.push('v2-dva')
 if(sinais(/\b(?:HIPOXEMIA|INSUFICIENCIA RESPIRATORIA HIPOXEMICA|DESSATURACAO)\b/))ids.push('v2-hipoxemia')
 if(sinais(/\b(?:VM|PCV|PSV|VCV|VENTILACAO MECANICA)\b/,vent)&&sinais(/\b(?:DESMAME VENTILATORIO|TRE|EXTUBACAO|LIBERACAO DA VM)\b/))ids.push('v2-desmame')
 if(sinais(/\b(?:FOCO INDEFINIDO|FOCO INFECCIOSO A ESCLARECER|ETIOLOGIA INFECCIOSA A ESCLARECER|INFECCAO A ESCLARECER)\b/))ids.push('v2-etiologia-infeccao')
 if(atb.length&&culturas.length&&sinais(/\b(?:ANTIBIOGRAMA|SENSIBILIDADE|AGENTE ISOLADO|TERAPIA DIRIGIDA|TERAPIA DIRECIONADA)\b/,[...problemas,...culturas]))ids.push('v2-atb')
 if(sinais(/\b(?:HIPERCALEMIA|HIPERKALEMIA|HIPOC[AÁ]LEMIA|HIPOKALEMIA|HIPERPOTASSEMIA|HIPOPOTASSEMIA)\b/))ids.push('v2-potassio')
 if(sinais(/\b(?:HIPONATREMIA|HIPERNATREMIA)\b/))ids.push('v2-sodio')
 if(sinais(/\bACIDOSE METABOLICA\b/))ids.push('v2-acidose')
 if(sinais(/\b(?:INTOLERANCIA (?:A |DA )?DIETA|INTOLERANCIA NUTRICIONAL|BAIXA ACEITACAO (?:DA )?DIETA|PROGRESSAO (?:DA )?DIETA)\b/))ids.push('v2-dieta')
 if(sinais(/\b(?:DOR INTENSA|DOR MODERADA|DOR PERSISTENTE|DOR NAO CONTROLADA|DOR IMPORTANTE)\b/))ids.push('v2-dor')
 if(sinais(/\bDELIRIUM\b/))ids.push('v2-delirium')
 const tipo=/^UTI\b/i.test(setor)?'UTI':setor==='Pediatria'?'PEDIATRIA':setor==='Enfermaria'?'ENFERMARIA':/Sala/i.test(setor)?'SALA':'OUTRO'
 return {chave:'v2|'+tipo+'|'+ids.sort().join(','),ativos:ids}
}
export function modelosCompativeisMetasP6(ativos:readonly string[],ids:readonly string[]){
 return modelosMetasP6.filter(m=>ativos.includes(m.id)&&ids.includes(m.id)).map(m=>({id:m.id,texto:m.texto}))
}
export function metaClinicaValidaP6(texto:string,evidencia:string,clinico:string){
 const t=norm(texto.replace(/^[-•*]\s*/,''))
 if(!t||texto.length>350||/^(?:REVIS(?:AR|AO)|MONITOR(?:AR|IZAR|AMENTO|IZACAO)|ACOMPANH(?:AR|AMENTO)|REAVALI(?:AR|ACAO)|AVALI(?:AR|ACAO)|OBSERV(?:AR|ACAO)|VERIFIC(?:AR|ACAO)|CHEC(?:AR|AGEM)|CONTROLE DE ROTINA|MANTER MONITOR)/.test(t))return false
 if(!evidencia.trim()||evidencia.length>300)return false
 const compacto=(s:string)=>norm(s).replace(/\s+/g,' ')
 return compacto(clinico).includes(compacto(evidencia))
}
