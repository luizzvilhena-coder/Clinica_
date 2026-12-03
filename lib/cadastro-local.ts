import {lerCadastroComplementar} from './cadastro-complementar'
export type DadosCadastroLocal = {nome:string;nomeMae:string;cartaoSus:string;nascimento:string;diagnostico:string;admissao:string;admissaoExplicita:string;procedencia:string;idade:string;prontuario:string;sexo:''|'Masculino'|'Feminino'}
export function lerCadastroLocal(texto:string,ano=new Date().getFullYear()):DadosCadastroLocal {
 // Separar os campos rotulados mesmo quando estão na mesma linha da ficha.
 const rotulosFicha=/(?<![\p{L}\d])(?:nome(?:\s+completo)?(?:\s+do\s+paciente)?|paciente|nome\s+(?:da|de)\s+m[aã]e|m[aã]e|filia[cç][aã]o|cart[aã]o\s+(?:nacional\s+de\s+sa[uú]de|(?:do\s+)?sus)(?:\s*\(cns\))?|cns|sus|(?:data|dt\.?)\s*(?:de\s*)?nasc(?:imento)?\.?|nasc(?:imento)?\.?|d\.?\s*n\.?|prontu[aá]rio(?:\s*\/\s*(?:b\.?\s*e\.?|be))?|n[úu]mero\s+do\s+prontu[aá]rio|registro|idade|sexo|g[eê]nero|peso|entrada|data\s+de\s+(?:admiss[aã]o|interna[cç][aã]o)(?:\s+hospitalar)?|admiss[aã]o(?:\s+hospitalar|\s+no\s+hospital)?|di[hh]?|dhi|hip[oó]tese\s*\/\s*diagn[oó]stico|hip[oó]tese\s+diagn[oó]stica|diagn[oó]stico(?:\s+(?:inicial|principal))?|diag\.?|dx|hd|comorbidades?|alergias?|enfermaria|leito|proced[eê]ncia)\s*[:：=]/giu
 texto=texto.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(rotulosFicha,rotulo=>'\n'+rotulo)
 const semPreenchimento=(v:string)=>/^[\s_\-–—.]*$/.test(v)?'':v.trim()
 const linhas=texto.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
 const campo=(labels:string[])=>{
  const rx=new RegExp('^\\s*(?:[-#•–—>*→⇒]\\s*)*(?:'+labels.join('|')+')\\s*[:=：\\-]\\s*(.+)$','i')
  return linhas.map(x=>semPreenchimento(x.match(rx)?.[1]?.trim()||'')).find(Boolean)||''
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
 const nascimento=data(campo(['(?:data|dt\\.?)\\s*(?:de\\s*)?nasc(?:imento)?\\.?','nascimento','nasc\\.?','dn','d\\.n\\.']))||
   achados.find(x=>!/(?:\bdi[hh]?|\bdhi|admiss[aã]o|interna[cç][aã]o)\s*[:=-].*$/i.test(texto.slice(0,x.pos).split(/\r?\n/).at(-1)||'')&&ano-Number(x.iso.slice(0,4))>=12&&ano-Number(x.iso.slice(0,4))<=120)?.iso||''
 const admissaoExplicita=data(campo(['data\\s+de\\s+(?:admiss[aã]o|interna[cç][aã]o)(?:\\s+hospitalar)?','admiss[aã]o(?:\\s+hospitalar|\\s+no\\s+hospital)?','di[hh]','dhi','entrada']),ano)
 const admissao=admissaoExplicita||
   achados.find(x=>x.iso!==nascimento&&Number(x.iso.slice(0,4))>=ano-5&&Number(x.iso.slice(0,4))<=ano)?.iso||''
 const nomeRotulado=campo(['nome(?:\\s+completo)?(?:\\s+do\\s+paciente)?','paciente']).replace(/[\s\-–—|;]+$/,'')
 // Um nome sem rótulo pode vir antes ou depois dos demais campos da ficha.
 const nomeLivre=linhas.map(linha=>linha.split(/\b(?:\d{1,2}[/.\\-]\d{1,2}[/.\\-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/)[0]
   .replace(/^(?:nome|paciente)\s*[:=：-]\s*/i,'').replace(/\b(?:DN|NASCIMENTO)\s*[:=-]?\s*$/i,'').replace(/[\s\-–—|;]+$/,'').trim())
   .find(nome=>/^[\p{L}]+(?:[\s'\-]+[\p{L}]+){1,12}$/u.test(nome)&&!/\b(?:hospital|prontu[aá]rio|prescri[cç][aã]o|enfermaria|comorbidades|alergias|diagn[oó]stico|nascimento|idade|cart[aã]o)\b/i.test(nome))||''
 const nome=nomeRotulado||nomeLivre
 const idadeTexto=campo(['idade'])||linhas.find(l=>/^[-#•–—\s]*\d{1,3}\s+anos?$/i.test(l))||''
 const idadeNumero=idadeTexto.match(/^[-#•–—\s]*(\d{1,3})(?:\s+anos?)?[.\s]*$/i)?.[1]
 const idade=idadeNumero!==undefined&&Number(idadeNumero)<=130?String(Number(idadeNumero)):''
 const diagRotulado=campo(['diagn[oó]stico(?:\\s+(?:inicial|principal))?','hip[oó]tese\\s+diagn[oó]stica','hip[oó]tese\\s*\\/\\s*diagn[oó]stico','diag\\.?','dx','hd'])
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
 const prontuarioRotulado=campo(['prontu[aá]rio(?:\\s*\\/\\s*(?:b\\.?\\s*e\\.?|be))?','registro','n[úu]mero\\s+do\\s+prontu[aá]rio'])
 // Prontuário solto com 6-12 dígitos após nome/nascimento, sem transformar em data.
 const candidatosNumero=[...texto.matchAll(/\b\d{6,12}(?:[.-]\d{1,2})?\b/g)].map(x=>x[0])
 const prontuario=prontuarioRotulado||candidatosNumero[0]||''
 const sexoBruto=campo(['sexo','g[eê]nero'])
 const sexo=/^m(?:asculino)?$/i.test(sexoBruto)?'Masculino':/^f(?:eminino)?$/i.test(sexoBruto)?'Feminino':''
 const {nomeMae,cartaoSus}=lerCadastroComplementar(texto,nome)
 const procedencia=campo(['proced[eê]ncia'])
 return {nome,nomeMae,cartaoSus,nascimento,diagnostico,admissao,admissaoExplicita,procedencia,idade,prontuario,sexo}
}

