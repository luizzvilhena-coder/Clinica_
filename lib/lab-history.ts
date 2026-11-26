import type { LeitoState } from '@/lib/uti'
import { separarGasometrias } from './gasometria'

export const LAB_FIELDS = [
  ['hb','HB',/\b(?:hemoglobina|hgb|hb)\b/i],
  ['ht','HT',/\b(?:hemat[oó]crito|hct|ht)\b/i],
  ['leuco','LEUCO',/\b(?:leuc[oó]citos?|leuco|leu|leuc|wbc|gb)\b/i],
  ['plaquetas','PLAQ',/\b(?:plaquetas?|plaquetometria|plaq|plq|plt)\b/i],
  ['creat','CR',/\b(?:creatinina|creat|crea|cra|cre|cr)\b/i],
  // O resumo clínico costuma abreviar ureia como "U". O limite de palavra
  // e a leitura do número seguinte evitam confundir a letra com unidades.
  ['ureia','UR',/\b(?:ureia|ur[eé]ia|ure|ur|u)\b/i],
  ['sodio','NA',/\b(?:s[oó]dio|na)(?:\s*\+)?\b/i],
  ['potassio','K',/\b(?:pot[aá]ssio|k)(?:\s*\+)?\b/i],
  ['magnesio','MG',/\b(?:magn[eé]sio|mg)(?=2\s*\+|\b)/i],
  ['calcio','CA',/\b(?:c[aá]lcio(?:\s+(?:i[oô]nico|total))?|ca)(?=2\s*\+|\b)/i],
  ['fosforo','P',/\b(?:f[oó]sforo|fosfato|po4|p)(?:\s*(?:3\s*)?[−-])?\b/i],
  ['cloro','CL',/\b(?:cloro|cloreto|cl)(?:\s*[−-])?\b/i],
  ['bicarbonato','HCO3',/\b(?:bicarbonato|bic|hco\s*3)(?:\s*[−-])?\b/i],
  ['glicose','GLIC',/\b(?:glicose|glicemia|glic|gc)\b/i],
  ['lactato','LAC',/\b(?:lactato|[aá]cido\s+l[aá]ctico|lac)\b/i],
  ['albumina','ALB',/\b(?:albumina|alb)\b/i],
  ['bilirrubinaTotal','BT',/\b(?:bilirrubina\s+total|bt)\b/i],
  ['bilirrubinaDireta','BD',/\b(?:bilirrubina\s+direta|bd)\b/i],
  ['bilirrubinaIndireta','BI',/\b(?:bilirrubina\s+indireta|bi)\b/i],
  ['dhl','DHL',/\b(?:dhl|ldh|desidrogenase\s+l[aá]ctica)\b/i],
  ['fosfataseAlcalina','FA',/\b(?:fosfatase\s+alcalina|alk\s*phos|alp|fa)\b/i],
  ['gamaGt','GGT',/\b(?:gam[am]a[ -]?gt|gama\s+glutamil\s+transferase|ggt)\b/i],
  ['amilase','AMIL',/\b(?:amilase|amil)\b/i],
  ['lipase','LIP',/\b(?:lipase|lip)\b/i],
  ['pcr','PCR',/\b(?:pcr|crp|prote[ií]na\s+c\s+reativa)\b/i],
  ['eas','EAS',/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i],
  ['sorologias','SORO',/\b(?:hiv|hbsag|anti[- ]?hbs|anti[- ]?hbc|anti[- ]?hcv|vdrl|fta[- ]?abs|toxoplasmose|cmv|chagas)\b/i],
  ['inr','INR',/\binr\b/i],
  ['tp','TP',/\b(?:tp|tap|tempo de protrombina)\b/i],
  ['ttpa','TTPA',/\bttpa\b/i],
  ['tgo','TGO',/\b(?:tgo|ast)\b/i],
  ['tgp','TGP',/\b(?:tgp|alt)\b/i],
  ['pas','PAS',/\bpas\b/i],
  ['hemacias','HEM',/\b(?:hem[aá]cias|eritr[oó]citos|rbc|hem)\b/i],
  ['neutrofilos','NEUT',/\b(?:neutr[oó]filos|neut)\b/i],
  ['linfocitos','LINF',/\b(?:linf[oó]citos|linf)\b/i],
  ['monocitos','MON',/\b(?:mon[oó]citos|mono|mon)\b/i],
  ['eosinofilos','EOS',/\b(?:eosin[oó]filos|eos)\b/i],
  ['basofilos','BASO',/\b(?:bas[oó]filos|baso)\b/i],
  ['bastonetes','BAST',/\b(?:bastonetes|bast)\b/i],
  ['reticulocitos','RETIC',/\b(?:reticul[oó]citos|retic)\b/i],
  ['haptoglobina','HAPTO',/\b(?:haptoglobina|aptoglobina|hapto|hpt)\b/i],
  ['c3','C3',/\b(?:c3|complemento\s*c3)\b/i],
  ['c4','C4',/\b(?:c4|complemento\s*c4)\b/i],
  ['fan','FAN',/\b(?:fan|fator\s+antinuclear|anticorpos\s+antinucleares|ana)\b/i],
  ['fatorReumatoide','FR',/\b(?:fator\s+reumatoide|fator\s+reum[aá]tico|rheumatoid\s+factor)\b/i],
  ['ph','pH',/\bph\b/i],
  ['pco2','pCO2',/\bpco2\b/i],
  ['po2','pO2',/\bpo2\b/i],
  ['baseExcess','BE',/\b(?:base\s+excess|excesso\s+de\s+base|be)\b/i],
  ['troponina','TROP',/\b(?:(?:troponina|trop)(?:\s*[it])?)\b/i],
  ['dDimero','D-DÍMERO',/\b(?:d[íi]-?d[íi]mero|d[ií]mero\s*d)\b/i],
  ['procalcitonina','PCT',/\b(?:procalcitonina|pct)\b/i],
  ['ferritina','FERR',/\b(?:ferritina|ferritin)\b/i],
  ['fibrinogenio','FIB',/\b(?:fibrinog[eê]nio|fibrinogen)\b/i],
  ['ckmb','CK-MB',/\b(?:ck[- ]?mb|c[kp]mb)\b/i],
  ['ck','CK',/\b(?:ck|cpk|creatin[ao]?\s+fosfoquinase)\b/i],
  ['tsh','TSH',/\btsh\b/i],
  ['t4Livre','T4L',/\b(?:t4\s*(?:livre|l)|free\s*t4|ft4)\b/i],
  ['hba1c','HBA1C',/\b(?:hba1c|hemoglobina\s+glicada)\b/i],
  ['acidoUrico','AU',/\b(?:[aá]cido\s+[uú]rico|uric\s+acid)\b/i],
  ['vcm','VCM',/\bvcm\b/i],
  ['hcm','HCM',/\bhcm\b/i],
  ['chcm','CHCM',/\bchcm\b/i],
  ['rdw','RDW',/\brdw\b/i],
  ['vpm','VPM',/\bvpm\b/i],
  ['pdw','PDW',/\bpdw\b/i],
  ['tfg','TFG',/\b(?:tfg|taxa\s+de\s+filtra[cç][aã]o\s+glomerular)\b/i],
] as const

export type LabField = typeof LAB_FIELDS[number][0]
export type LabExtraValue = { nome:string; valor:string }
export type LabValues = Partial<Record<LabField,string>> & { outrosExames?:LabExtraValue[] }
export type LabSnapshot = { date:string; values:LabValues; text:string }

export type LabImportBlock = { id:string; date:string; text:string; values:LabValues }

const detalhesHemograma = new Set<LabField>([
  'hemacias','neutrofilos','linfocitos','monocitos','eosinofilos','basofilos','bastonetes','vcm','hcm','chcm','rdw','vpm','pdw',
])
const marcadoresGasometria = new Set<LabField>(['ph','pco2','po2','baseExcess'])

export function resumirValoresLaboratorio(valores: LabValues, incluirDetalhes: boolean) {
  const campos=LAB_FIELDS.filter(([k])=>valores[k]&&!marcadoresGasometria.has(k)&&(incluirDetalhes||!detalhesHemograma.has(k)))
  const values: LabValues={}
  const text=campos.map(([k,label])=>{
    values[k]=valores[k]
    return k==='sorologias'||k==='eas'?valores[k]:label+' '+valores[k]
  }).join(' | ')
  return {values,text}
}

function limparMetadadosLaboratorio(texto: string) {
  return texto.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ').split('\n').map(linha=>
    linha.split('|').map(trecho=>trecho.trim()).filter(trecho=>{
      if(!trecho)return false
      if(/\b(?:www\.|https?:\/\/|[\w.-]+@[\w.-]+|endere[cç]o|cnpj|cep|bairro|respons[aá]vel t[eé]cnico|assinad[oa] eletronicamente|raz[aã]o social)\b/i.test(trecho))return false
      if(/^(?:paciente|nascimento|idade|prontu[aá]rio|solicitante|m[eé]dico|unidade|protocolo|cpf|p[aá]gina|emitido|liberado|impress[aã]o|refer[eê]ncia|valores? de refer[eê]ncia|m[eé]todo|material|amostra|observa[cç][oõ]es?|rua|avenida|travessa|rodovia|contato|telefone|acesse|data (?:da? |de )?(?:emiss[aã]o|libera[cç][aã]o|cadastro|atendimento|nascimento|impress[aã]o|assinatura))(?:\s|[:.=])/i.test(trecho))return false
      return true
    }).join(' | ')
  ).join('\n').trim()
}

/** Divide um laboratório corrido em blocos por data, sem usar IA. */
export function separarLaboratoriosPorData(text:string,ano=new Date().getFullYear(),soColetas=false):LabImportBlock[] {
  const raw=limparMetadadosLaboratorio(separarGasometrias(text,ano).restante)
  if(!raw)return []
  const rotulo=String.raw`(?:LAB(?:ORAT[OÓ]RIOS?|S)?\.?|EXAMES?(?:[ \t]+LABORATORIAIS)?|(?:DATA(?:[ \t]+E[ \t]+HORA)?[ \t]+(?:DA|DE)[ \t]+)?COLETA|COLETAD[OA][ \t]+EM)`
  const data=String.raw`(\d{1,2})[ \t]*(?:[/.\-]|DO|DE)[ \t]*(\d{1,2})(?:[ \t]*(?:[/.\-]|DO|DE)[ \t]*(\d{4}|\d{2}))?(?!\d|[/.]\d)`
  const cabecalho=new RegExp(
    String.raw`(^|[;|][ \t]*|[ \t]+)([ \t]*(?:[-•#*>][ \t]*)*(?:${rotulo}[ \t]*[:：–—-]?\s*)?[\[(]?[ \t]*)${data}[ \t]*[\])]?(?:[ \t]*[:：,–—-])?(?=[ \t\n]|$|[a-zÀ-ÿ])`,
    'gim',
  )
  const blocos:LabImportBlock[]=[]
  const datas=[...raw.matchAll(cabecalho)].flatMap(m=>{
    const [,limite,marca,dia,mes,anoTexto]=m
    // Exige contexto de cabeçalho para distinguir datas com ponto de decimais.
    const marcado=Boolean(marca.trim())
    if(soColetas){
      const coleta=new RegExp(rotulo,'i').test(marca)
      const inicioDaLinha=/^[ \t]*$/.test(raw.slice(raw.lastIndexOf('\n',m.index-1)+1,m.index))
      const dataDemarcada=/[\[(]/.test(marca)||/[:：]$/.test(m[0].trim())
      const finalDaLinha=/^[ \t]*(?:\n|$)/.test(raw.slice(m.index+m[0].length))
      const depois=raw.slice(m.index+m[0].length).trimStart()
      const segueResultado=LAB_FIELDS.some(([, , pattern])=>pattern.exec(depois)?.index===0)
      // Uma data seguida de HB/HT/etc. também inicia coleta no texto corrido.
      if(!coleta&&!segueResultado&&!(inicioDaLinha&&(dataDemarcada||finalDaLinha)))return []
    }
    if(!marcado&&!m[0].includes('/')&&!anoTexto&&!/[:：–—-]$/.test(m[0]))return []
    const a=anoTexto?(anoTexto.length===2?2000+Number(anoTexto):Number(anoTexto)):ano
    const d=new Date(Date.UTC(a,Number(mes)-1,Number(dia)))
    const valida=d.getUTCFullYear()===a&&d.getUTCMonth()===Number(mes)-1&&d.getUTCDate()===Number(dia)
    if(!valida&&(soColetas||!marcado&&/^[ \t]+$/.test(limite)))return []
    return [{inicio:m.index+limite.length,fim:m.index+m[0].length,date:valida?d.toISOString().slice(0,10):''}]
  })
  const adicionar=(date:string,text:string,values:LabValues)=>{
    if(!text.trim()||(soColetas&&!Object.keys(values).some(k=>k!=='outrosExames')))return
    const anterior=soColetas&&date?blocos.find(b=>b.date===date):undefined
    if(anterior){
      anterior.text+='\n\n'+text.trim()
      anterior.values={...anterior.values,...values}
    }else blocos.push({id:crypto.randomUUID(),date,text:text.trim(),values})
  }
  if(!datas.length){
    adicionar('',raw,parseLabText(raw))
    return blocos
  }
  const anterior=raw.slice(0,datas[0].inicio).trim()
  const valoresAnteriores=parseLabText(anterior)
  if(Object.keys(valoresAnteriores).length)adicionar('',anterior,valoresAnteriores)
  for(const [i,data] of datas.entries()){
    const fim=datas[i+1]?.inicio??raw.length
    const resultados=raw.slice(data.fim,fim).trim()
    if(resultados)adicionar(data.date,raw.slice(data.inicio,fim),parseLabText(resultados))
  }
  return blocos
}

export function parseLabText(text:string):LabValues {
  const result:LabValues={}
  const bruto=limparMetadadosLaboratorio(separarGasometrias(text).restante).replace(/(\d)(?=K\+?\s+\d)/g,'$1 ')
  const easMatch=/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.exec(bruto)
  const proximoExame=/(?:\n\s*|[;|]\s*)(?=(?:eas|urina\s*(?:tipo\s*)?1|hiv|vdrl|hbsag|anti[- ]?hbs|anti[- ]?hbc|anti[- ]?hcv|hb|hgb|ht|hct|leuco|leu|leuc|wbc|gb|plaq|plq|plt|na\+?|k\+?|mg|ca|creatinina|ureia|pcr|crp|trop(?:onina)?|d[íi]-?d[íi]mero|ggt|fa|alp)(?=\s*[:=]|\s+\d))/i
  const trechoUrina=easMatch?bruto.slice(easMatch.index).split(/\r?\n\s*\r?\n/)[0].split(proximoExame)[0].trim():''
  const brutoNumerico=easMatch?bruto.slice(0,easMatch.index)+bruto.slice(easMatch.index+trechoUrina.length):bruto
  const numero=/[+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?/
  const nomesLongos:Partial<Record<LabField,RegExp>>={
    hb:/\b(?:hemoglobina|hgb|hb)\b/i,ht:/\b(?:hemat[oó]crito|hct|ht)\b/i,leuco:/\b(?:leuc[oó]citos?|leuco|leu|leuc|wbc|gb)\b/i,plaquetas:/\b(?:plaquetas?|plaquetometria|plaq|plq|plt)\b/i,
    creat:/\b(?:creatinina|creat|crea|cra|cre|cr)\b/i,ureia:/\b(?:ureia|ur[eé]ia|ure|ur|u)\b/i,sodio:/s[oó]dio/i,potassio:/pot[aá]ssio/i,magnesio:/magn[eé]sio/i,
    pcr:/\b(?:prote[ií]na\s+c\s+reativa|pcr|crp)\b/i,tfg:/taxa\s+de\s+filtra[cç][aã]o\s+glomerular/i,
  }
  // Laudos completos costumam colocar o resultado várias linhas abaixo do nome.
  // Primeiro tentamos o par "nome do exame -> primeiro número seguinte".
  for(const [key,,alias] of LAB_FIELDS){
    if(key==='eas'||key==='sorologias')continue
    const fonte=(nomesLongos[key]||alias).source
    const direto=new RegExp(`${fonte}\\s*(?:[:=.]\\s*)?(${numero.source})`,'i').exec(brutoNumerico)
    const porResultado=new RegExp(`${fonte}[\\s\\S]{0,300}?Resultado\\s*[:=.]?\\s*(${numero.source})`,'i').exec(brutoNumerico)
    const match=direto||porResultado
    if(match)result[key]=match[1]
  }
  const tokens=brutoNumerico.split(/[;\n/|]+|,(?=\s*[A-Za-zÀ-ÿ])/)
  const sorologias:Array<[RegExp,string]>=[
    [/\bhiv(?:\s*1\s*[/+&]?\s*2)?\b/i,'HIV'],
    [/\bhbs?ag\b/i,'HBsAg'],[/\banti[- ]?hbs\b/i,'Anti-HBs'],[/\banti[- ]?hbc\b/i,'Anti-HBc'],
    [/\banti[- ]?hcv\b/i,'Anti-HCV'],[/\bvdrl\b/i,'VDRL'],[/\bfta[- ]?abs\b/i,'FTA-ABS'],
    [/\btoxoplasmose\b/i ,'TOXO'],[/\bc(?:itomegalov[ií]rus|mv)\b/i,'CMV'],[/\bchagas\b/i,'Chagas']
  ]
  const sorologiaValores=sorologias.flatMap(([re,nome])=>{
    const m=new RegExp(re.source,'i').exec(brutoNumerico); if(!m)return []
    const fim=brutoNumerico.indexOf('\n',m.index)<0?brutoNumerico.length:brutoNumerico.indexOf('\n',m.index)
    const trecho=brutoNumerico.slice(m.index,fim).split(proximoExame)[0].split(/[;|]/)[0].replace(/[;|\s]+$/,'').trim()
    const resultado=trecho.slice(m[0].length).replace(/^\s*[:=\-]?\s*/,'').trim();return trecho?[resultado?`${nome} ${resultado}`:nome]:[]
  })
  if(sorologiaValores.length)result.sorologias=[...new Set(sorologiaValores)].join(' · ')
  for(const token of tokens){
    if(/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.test(token))continue
    for(const [key,,alias] of LAB_FIELDS){
      if(result[key]||key==='eas'||key==='sorologias')continue
      const match=alias.exec(token)
      if(!match)continue
      const after=token.slice(match.index+match[0].length)
      const number=/^\s*(?:(?:\d\s*)?[+−-]+\s*)?(?:[:=]\s*)?([+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?)/.exec(after)
      if(number)result[key]=number[1]
    }
  }
  const fanTiter=/\b(?:fan|ana|fator\s+antinuclear|anticorpos\s+antinucleares)\s*[:=]?\s*(\d+\s*:\s*\d+)/i.exec(brutoNumerico)
  if(fanTiter)result.fan=fanTiter[1].replace(/\s/g,'')
  // Também captura exames fora da lista fixa quando o nome e o resultado aparecem juntos.
  // Com ':'/'=' aceitamos o valor textual; sem separador exigimos um valor numérico ou qualitativo claro.
  const qualitativos=/^(?:n[aã]o\s+reagente|reagente|positivo|negativo|indeterminado|detect[aá]vel|n[aã]o\s+detect[aá]vel|presente|ausente|inconclusivo|normal|alterado)(?:\s+(?:fraco|forte|homog[eê]neo|pontilhado|nuclear|citoplasm[aá]tico))?$/i
  const extras=new Map<string,LabExtraValue>()
  const metadados=/^(?:laborat[oó]rio|data|hora|paciente|resultado|refer[eê]ncia|valores? de refer[eê]ncia|m[eé]todo|material|amostra|m[eé]dico|prontu[aá]rio)$/i
  const semAcentos=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim()
  for(const tokenOriginal of tokens){
    const token=tokenOriginal.trim().replace(/^[-•*\s]+/,'')
    if(!token)continue
    let nome='',valor=''
    const delimitado=/^(.{2,70}?)\s*[:=]\s*(.{1,120})$/.exec(token)
    if(delimitado){
      nome=delimitado[1].trim();valor=delimitado[2].trim()
    }else{
      const numerico=/^(.{2,70}?)\s+([<>≤≥]?\s*[+-]?\d+(?:[.,]\d+)?(?:\s*[A-Za-zµμ%]+(?:\s*\/\s*[A-Za-zµμ%]+)?)?)\s*$/.exec(token)
      const qualitativo=/^(.{2,70}?)\s+(n[aã]o\s+reagente|reagente|positivo|negativo|indeterminado|detect[aá]vel|n[aã]o\s+detect[aá]vel|presente|ausente|inconclusivo|normal|alterado)(?:\s+(fraco|forte|homog[eê]neo|pontilhado|nuclear|citoplasm[aá]tico))?$/i.exec(token)
      const par=numerico||qualitativo
      if(!par)continue
      nome=par[1].trim();valor=token.slice(par[1].length).trim()
    }
    nome=nome.replace(/\s+/g,' ').replace(/[.\-–—]+$/,'').trim()
    valor=valor.replace(/\s+/g,' ').trim()
    if(metadados.test(nome)||!/[A-Za-zÀ-ÿ]/.test(nome)||nome.length<3||!valor)continue
    if(!delimitado&&!/[0-9]/.test(valor)&&!qualitativos.test(valor))continue
    const conhecido=LAB_FIELDS.find(([, , alias])=>{alias.lastIndex=0;return alias.test(nome)})
    if(conhecido){
      const key=conhecido[0]
      if(!result[key])result[key]=valor
      continue
    }
    const chave=semAcentos(nome)
    if(chave&&!extras.has(chave))extras.set(chave,{nome:nome.toLocaleUpperCase('pt-BR'),valor})
  }
  if(extras.size)result.outrosExames=[...extras.values()]
  if(trechoUrina)result.eas=trechoUrina.slice(0,2000)
  return result
}
export function currentLab(s:LeitoState):LabValues {
  const parsed=parseLabText(s.outrosLaboratorios||'')
  // Sem rascunho, a tela continua mostrando somente a última coleta salva;
  // o texto bruto pode ser limpo após a confirmação sem apagar o histórico.
  const ultimo=(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]
  if(!Object.keys(parsed).length&&ultimo)Object.assign(parsed,ultimo.values)
  for(const [key] of LAB_FIELDS){const valor=(s as unknown as Record<string,unknown>)[key];if(!parsed[key]&&typeof valor==='string'&&valor)parsed[key]=valor}
  return parsed
}
export function labNumber(v:string):number {
  const t=v.trim()
  return Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t)
}
export function labTrend(current:string,previous?:string):'up'|'down'|'same'|null {
  if(!previous)return null
  const a=labNumber(current),b=labNumber(previous)
  if(!Number.isFinite(a)||!Number.isFinite(b))return null
  return a>b?'up':a<b?'down':'same'
}
export function previousLab(history:LabSnapshot[],date:string,key:LabField):string|undefined {
  return [...history].filter(x=>x.date<date&&x.values[key]).sort((a,b)=>b.date.localeCompare(a.date))[0]?.values[key]
}
