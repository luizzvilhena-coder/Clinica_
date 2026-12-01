export type DadosCadastroLocal = {nome:string;nomeMae:string;cartaoSus:string;nascimento:string;diagnostico:string;admissao:string;admissaoExplicita:string;procedencia:string;idade:string;prontuario:string;sexo:''|'Masculino'|'Feminino'}
export function lerCadastroLocal(texto:string,ano=new Date().getFullYear()):DadosCadastroLocal {
 const linhas=texto.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
 const campo=(labels:string[])=>{
  const rx=new RegExp('^\\s*(?:[-#•–—>*→⇒]\\s*)*(?:'+labels.join('|')+')\\s*[:=\\-]\\s*(.+)$','i')
  return linhas.map(x=>x.match(rx)?.[1]?.trim()||'').find(Boolean)||''
 }
 const data=(raw:string,anoPadrao?:number)=>{
  let y:number,m:number,d:number
  const iso=raw.match(/\b(\d{4})-(\d{2})-(\d{2})\b/)
  if(iso){y=+iso[1];m=+iso[2];d=+iso[3]}
  else {
   const a=raw.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b(?![/.-]\d)/)
   if(!a||(!a[3]&&!anoPadrao))return ''
   d=+a[1];m=+a[2];y=a[3]?+a[3]:anoPadrao!
   if(y<100)y+=y>=50?1900:2000
  }
  const dt=new Date(y,m-1,d)
  return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d?y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):''
 }
 const achados=[...texto.matchAll(/\b(?:\d{1,2}[/.\\-]\d{1,2}[/.\\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/g)].map(m=>({pos:m.index||0,raw:m[0],iso:data(m[0])})).filter(x=>x.iso)
 const nascimento=data(campo(['data\\s+de\\s+nascimento','nascimento','nasc\\.?','dn','d\\.n\\.']))||
   achados.find(x=>!/(?:\bdi[hh]?|\bdhi|admiss[aã]o|interna[cç][aã]o)\s*[:=-].*$/i.test(texto.slice(0,x.pos).split(/\r?\n/).at(-1)||'')&&ano-Number(x.iso.slice(0,4))>=12&&ano-Number(x.iso.slice(0,4))<=120)?.iso||''
 const admissaoExplicita=data(campo(['data\\s+de\\s+(?:admiss[aã]o|interna[cç][aã]o)(?:\\s+hospitalar)?','admiss[aã]o(?:\\s+hospitalar|\\s+no\\s+hospital)?','di[hh]','dhi']),ano)
 const admissao=admissaoExplicita||
   achados.find(x=>x.iso!==nascimento&&Number(x.iso.slice(0,4))>=ano-5&&Number(x.iso.slice(0,4))<=ano)?.iso||''
 const nomeRotulado=campo(['nome(?:\\s+completo)?','paciente'])
 const primeiro=linhas[0]||''
 // Em colagens de ficha, a identificação normalmente começa pelo nome, seguido da primeira data.
 const antesDaData=primeiro.split(/\b(?:\d{1,2}[/.\\-]\d{1,2}[/.\\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/)[0]
 const nomeLivre=antesDaData.replace(/^(?:nome|paciente)\s*[:=-]\s*/i,'').replace(/\b(?:DN|NASCIMENTO)\s*[:=-]?\s*$/i,'').trim()
 const nome=nomeRotulado||(/^[\p{L}]+(?:[\s'\-]+[\p{L}]+){1,12}$/u.test(nomeLivre)?nomeLivre:'')
 const idadeTexto=campo(['idade'])||linhas.find(l=>/^[-#•–—\s]*\d{1,3}\s+anos?$/i.test(l))||''
 const idadeNumero=idadeTexto.match(/^[-#•–—\s]*(\d{1,3})(?:\s+anos?)?$/i)?.[1]
 const idade=idadeNumero!==undefined&&Number(idadeNumero)<=130?String(Number(idadeNumero)):''
 const diagRotulado=campo(['diagn[oó]stico(?:\\s+(?:inicial|principal))?','hip[oó]tese\\s+diagn[oó]stica','diag\\.?','dx','hd'])
 const aposNascimento=nascimento?texto.slice(achados.find(x=>x.iso===nascimento)?.pos??0).replace(/^[^\s]+/,''):texto
 // Diagnóstico não rotulado: usar só trecho clínico alfabético próximo ao CID, ignorando números de identificação.
 const cid=aposNascimento.match(/(?:^|[\s,;])([A-Z][0-9]{2}(?:\.[0-9A-Z]+)?)\b/i)
 const antesCid=cid?aposNascimento.slice(0,cid.index):''
 const clinico=antesCid.match(/([\p{L}À-ÿ]{3,}(?:[\s-]+[\p{L}À-ÿ]{3,}){0,8})\s*$/u)?.[1]?.trim()||''
 const rotuloDiagnostico=/^\s*(?:#|[-•])?\s*(?:diagn[oó]sticos?(?:\s+(?:inicial|principal|de\s+admiss[aã]o))?|hip[oó]teses?\s+diagn[oó]sticas?|diag\.?|dx|hd)\s*(?:[:=–—-]\s*|$)/i
 const indiceDiagnostico=linhas.findIndex(linha=>rotuloDiagnostico.test(linha))
 const diagnosticoEmBloco=indiceDiagnostico<0?'':linhas[indiceDiagnostico].replace(rotuloDiagnostico,'').trim()||
   linhas[indiceDiagnostico+1]?.match(/^\s*(?:[-•]\s*)?([^:=]+)$/)?.[1]?.trim()||''
 const diagnostico=diagRotulado||diagnosticoEmBloco||clinico||(cid?.[1]?.toUpperCase()==='J46'?'Estado de mal asmático':'')
 const prontuarioRotulado=campo(['prontu[aá]rio','registro','n[úu]mero\\s+do\\s+prontu[aá]rio'])
 // Prontuário solto com 6-12 dígitos após nome/nascimento, sem transformar em data.
 const candidatosNumero=[...texto.matchAll(/\b\d{6,12}(?:[.-]\d)?\b/g)].map(x=>x[0])
 const prontuario=prontuarioRotulado||candidatosNumero[0]||''
 const sexoBruto=campo(['sexo','g[eê]nero'])
 const sexo=/^m(?:asculino)?$/i.test(sexoBruto)?'Masculino':/^f(?:eminino)?$/i.test(sexoBruto)?'Feminino':''
 const nomeMae=campo(['nome\\s+da\\s+m[aã]e','m[aã]e','filia[cç][aã]o'])
 const cartaoSus=campo(['cart[aã]o\\s+sus(?:\\s*\\(cns\\))?','cns','sus']).replace(/[^0-9]/g,'')
 const procedencia=campo(['proced[eê]ncia'])
 return {nome,nomeMae,cartaoSus,nascimento,diagnostico,admissao,admissaoExplicita,procedencia,idade,prontuario,sexo}
}

