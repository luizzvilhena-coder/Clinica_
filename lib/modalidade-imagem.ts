const chave=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const torax=/^(?:RX |RADIOGRAFIA (?:DE )?|RAIO[S]?[- ]?X (?:DE )?)?(?:DE )?TORAX[\s_(/.-]*(AP|PA|ANTERO[- ]?POSTERIOR|POSTERO[- ]?ANTERIOR)\)?$/

function modalidade(valor:string){
 const s=chave(valor).replace(/^(?:MODALIDADE|EXAME|PROCEDIMENTO)\s*[:=-]\s*/,'')
 if(/^(?:ANGIO[- ]?)?(?:TC|CT|TOMOGRAFIA|TOMOGRAFIA COMPUTADORIZADA)\b/.test(s))return 'TC'
 if(/^(?:ANGIO[- ]?)?(?:RM|RNM|MR|MRI|RESSONANCIA MAGNETICA)\b/.test(s))return 'RM'
 if(/^(?:RX|DX|CR|XR|RADIOGRAFIA|RAIOS?[- ]?X)\b/.test(s))return 'RX'
 if(/^(?:US|USG|ULTRASSONOGRAFIA|ULTRASSOM|ECOGRAFIA)\b/.test(s))return 'USG'
 if(/^(?:MG|MAMOGRAFIA)\b/.test(s))return 'Mamografia'
 return ''
}
function contraste(texto:string){
 let sim=false,nao=false
 for(const linha of texto.split(/[\n;]+/)){
  const s=chave(linha)
  if(!s||/\b(?:ANTERIOR|PREVIO|COMPARACAO|RECOMEND\w*|SUGER\w*|SOLICIT\w*|INDICACAO|ALERGIA|SE NECESSARIO|CONSIDERAR)\b/.test(s))continue
  if(/\b(?:COM E SEM|SEM E COM) CONTRASTE\b|\bANTES E (?:APOS|DEPOIS D[AO]) (?:A |O )?(?:ADMINISTRACAO |INJECAO |USO )?(?:DE |DO )?(?:MEIO DE )?CONTRASTE\b/.test(s)){sim=true;continue}
  if(/\b(?:SEM|NAO (?:FOI )?(?:UTILIZAD[OA]|ADMINISTRAD[OA]|INJETAD[OA]|USAD[OA])|NAO (?:SE )?(?:UTILIZOU|ADMINISTROU)) (?:O |A )?(?:(?:USO|ADMINISTRACAO|INJECAO|UTILIZACAO)(?: INTRAVENOSA| ENDOVENOSA)? (?:DE |DO ))?(?:MEIO DE )?(?:CONTRASTE|GADOLINIO)\b|\bCONTRASTE\s*[:=-]?\s*(?:NAO|AUSENTE|NENHUM)\b|\bNAO CONTRASTAD[OA]\b|\bS\/\s*CONTRASTE\b/.test(s)){nao=true;continue}
  if(/\b(?:COM|APOS|POS[- ]?|UTILIZANDO|UTILIZAD[OA]|ADMINISTRAD[OA]|INJETAD[OA])\s*(?:O |A )?(?:(?:USO|ADMINISTRACAO|INJECAO|UTILIZACAO)(?: INTRAVENOSA| ENDOVENOSA)? (?:DE |DO ))?(?:MEIO DE )?(?:CONTRASTE|GADOLINIO)\b|\bCONTRASTE\s*[:=-]\s*(?:SIM|IODADO|GADOLINIO|EV|IV|ENDOVENOSO|INTRAVENOSO|ORAL|UTILIZADO)\b|\bCONTRASTE (?:FOI )?ADMINISTRADO\b|\bC\/\s*CONTRASTE\b/.test(s))sim=true
 }
 return sim&&nao?'conferir contraste':sim?'com contraste':nao?'sem contraste':''
}

export function descreverImagem(tipo:string,indicadores:string[]=[],laudo=''){
 const titulo=tipo.trim().replace(/\s+/g,' ')
 const ap=chave(titulo).match(torax)
 const linhas=laudo.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 const inicio=linhas.slice(0,18).filter(l=>!/(?:anterior|comparativ|pr[eé]vio|indica[cç][aã]o|sugere|recomenda)/i.test(l))
 const fonte=inicio.find(l=>modalidade(l))||''
 const modalidades=new Set([modalidade(titulo),...indicadores.map(modalidade),modalidade(fonte)].filter(Boolean))
 const modo=[...modalidades][0]||(ap?'RX':'')
 if(modalidades.size>1||ap&&modo!=='RX')return titulo+' · conferir modalidade'
 let nome=titulo
 if(ap){
  const pos=ap[1].startsWith('P')?'PA':'AP'
  nome='Raio-X de tórax ('+pos+')'
 }else if(modo&&!modalidade(titulo)){
  nome=(modo==='RX'?'Raio-X':modo)+' de '+titulo
 }else if(modo&&/^(?:TC|CT|RM|MR|RNM|MRI|USG|US|RX|DX|CR|XR)$/.test(chave(titulo))&&fonte){
  const area=chave(fonte).match(/\b(TORAX|CRANIO|ABDOM[EÊ]N?(?: TOTAL| SUPERIOR)?|PELVE|COLUNA (?:CERVICAL|TORACICA|LOMBAR)|ENCEFALO)\b/)
  if(area)nome=(modo==='RX'?'Raio-X':modo)+' de '+area[1].toLowerCase().replace('torax','tórax').replace('cranio','crânio').replace('encefalo','encéfalo').replace('toracica','torácica')
 }
 const tecnica=laudo.split(/(?:^|\n)\s*(?:achados|an[aá]lise|conclus[aã]o|impress[aã]o|opini[aã]o)\s*[:\n]/i)[0]
 const uso=contraste([titulo,...indicadores,tecnica].join('\n'))
 if(!uso&&modo!=='TC'&&modo!=='RM')return nome
 const base=nome.replace(/\s*(?:·|-)?\s*(?:com contraste|sem contraste|contraste não informado|conferir contraste)$/i,'').trim()
 return uso?base+' · '+uso:base
}

export function nomeImagemSalva(tipo:string){
 const titulo=tipo.replace(/\s*·\s*contraste não informado$/i,'').trim()
 return torax.test(chave(titulo))?descreverImagem(titulo):titulo
}
