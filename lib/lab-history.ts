import {calcioSanguineoP6,calcioIonicoP6,calcioIonicoPh74P6,calcioIonicoCorrigidoP6,calcioCorrigidoP6,normalizarCalcioLaboratorioP6} from './calcio-laboratorio-p6'
import type { LeitoState } from '@/lib/uti'
import { separarGasometrias } from './gasometria'
import {mesmoResultadoLabP6} from './valor-resultado-lab-p6'

// Alguns PDFs quebram o nome da técnica para outra linha, sem o rótulo "Método".
export function ehMetodoLaboratorialP6(linha:string){
  const t=linha.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/^[.:•\s–—-]+/,'')
  return /^(?:metodo(?:logia)?|c[ao]lorimetr(?:ia|ic[oa])|eletrodo[s]?(?:[\s-]+(?:de|ion|ions|ionico|ionica|seletivo[s]?)){1,4}|ion[\s-]+seletivo|potenciometr(?:ia|ic[oa])|i\.?s\.?e\.?|cinetic[oa]|enzimatic[oa]|jaffe|(?:imuno)?turbidimetr(?:ia|ic[oa])|(?:imuno)?nefelometr(?:ia|ic[oa])|(?:eletro)?quimioluminescencia|espectrofotometr(?:ia|ic[oa])|fotometr(?:ia|ic[oa])|imunoensaio|hexoquinase|urease|automatizad[oa])\b/i.test(t)
}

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
  ['calcio','CA',calcioSanguineoP6],
  ['calcioIonico','CA IÔNICO',calcioIonicoP6],
  ['calcioIonicoPh74','CA IÔNICO (PH 7,4)',calcioIonicoPh74P6],
  ['calcioIonicoCorrigido','CA IÔNICO CORRIGIDO',calcioIonicoCorrigidoP6],
  ['calcioCorrigido','CA CORRIGIDO',calcioCorrigidoP6],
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
  ['ttpa','TTPA',/\b(?:ttpa|ttp|ptt|aptt|tempo de tromboplastina parcial(?: ativada)?)\b/i],
  ['tgo','TGO',/\b(?:aspartato\s+amino\s*transferase|tgo|ast)\b/i],
  ['tgp','TGP',/\b(?:alanina\s+amino\s*transferase|tgp|alt)\b/i],
  ['pas','PAS',/\bpas\b/i],
  ['hemacias','HEM',/\b(?:hem[aá]cias|eritr[oó]citos?|rbc|hem)\b/i],
  ['blastos','BLASTOS',/\bblastos?\b/i],
  ['promielocitos','PROMIELO',/\bpromiel[oó]citos?\b/i],
  ['mielocitos','MIELO',/\bmiel[oó]citos?\b/i],
  ['metamielocitos','METAMIELO',/\bmetamiel[oó]citos?\b/i],
  ['linfocitosAtipicos','LINF ATÍPICOS',/\blinf[oó]citos\s+at[ií]picos\b/i],
  ['tpAtividade','ATIVIDADE TP',/\batividade\b/i],
  ['ttpaRatio','RÁTIO TTPA',/\br[aá]tio\b/i],
  ['neutrofilos','NEUT',/\b(?:neutr[oó]filos|segmentados|neut)\b/i],
  ['linfocitos','LINF',/\b(?:linf[oó]citos|linf)\b/i],
  ['monocitos','MON',/\b(?:mon[oó]citos|mono|mon)\b/i],
  ['eosinofilos','EOS',/\b(?:eosin[oó]filos|eos)\b/i],
  ['basofilos','BASO',/\b(?:bas[oó]filos|baso)\b/i],
  ['bastonetes','BAST',/\b(?:bastonetes|bast[oõ]es|bast)\b/i],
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
  ['hba1c','HBA1C',/\b(?:hba1c|hemoglobina\s+glic(?:ada|osilada))\b/i],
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
export type LabValues = Partial<Record<LabField,string>> & { outrosExames?:LabExtraValue[]; observacaoHemograma?:string }
export type HorariosLaboratorioP6 = {horaColeta?:string;dataLiberacao?:string;horaLiberacao?:string}
type PainelLab = HorariosLaboratorioP6 & { id?:string; date:string; values:LabValues; text:string }
export type LabSnapshot = PainelLab & { partesColeta?:PainelLab[] }

export type LabImportBlock = HorariosLaboratorioP6 & { id:string; date:string; text:string; values:LabValues }
export const compararColetasLabP6=(a:{date:string;horaColeta?:string},b:{date:string;horaColeta?:string})=>a.date.localeCompare(b.date)||(a.horaColeta||'').localeCompare(b.horaColeta||'')

// Um horário ausente só pode acompanhar um único horário de coleta da data.
// Na colagem, uma página sem data pode herdar a data única do laudo. No histórico, nunca.
export function agruparPaineisLabP6<T extends PainelLab & {gasometrias?:unknown[]}>(itens:T[],origem:'colagem'|'historico'){
  const datas=new Set(itens.map(b=>b.date).filter(Boolean))
  const dataUnica=origem==='colagem'&&datas.size===1?[...datas][0]:''
  const horas=new Map<string,Set<string>>()
  for(const b of itens){
    const data=b.date||dataUnica
    if(!horas.has(data))horas.set(data,new Set())
    if(b.horaColeta)horas.get(data)!.add(b.horaColeta)
  }
  const grupos=new Map<string,T[]>()
  itens.forEach((b,i)=>{
    const data=b.date||dataUnica
    const horarios=horas.get(data)!
    const hora=b.horaColeta||(horarios.size===1?[...horarios][0]:'')
    const ambiguo=(!data&&(origem==='historico'||datas.size>1))||(!hora&&horarios.size>1)
    const chave=ambiguo?'isolado:'+i:data+'|'+hora
    const grupo=grupos.get(chave)||[]
    grupo.push(b)
    grupos.set(chave,grupo)
  })
  const saida:T[][]=[]
  for(const partes of grupos.values()){
    // Uma página pode repetir um valor já impresso na anterior. Só aceitar
    // a sobreposição se o resultado for idêntico e cada painel acrescentar
    // exames próprios. Controles repetidos e resultados discordantes ficam separados.
    if(partes.length===1){saida.push(partes);continue}
    const mesmaHora=!!partes[0].date&&!!partes[0].horaColeta&&partes.every(p=>p.date===partes[0].date&&p.horaColeta===partes[0].horaColeta)
    const vistos=new Map<string,string>()
    const repetidos=new Set<string>()
    const campos:string[][]=[]
    const conflito=partes.some(b=>{
      const medidas=Object.entries(b.values||{}).filter(([k,v])=>k!=='outrosExames'&&String(v??'').trim())
        .map(([k,v])=>[k,String(v)] as const)
      for(const e of b.values?.outrosExames||[])medidas.push(['extra:'+e.nome,e.valor])
      if(b.gasometrias?.length)medidas.push(['gasometria',''])
      if(!medidas.length&&origem==='historico')return true
      campos.push(medidas.map(([k])=>k))
      for(const [k,v] of medidas){
        const chave=k.startsWith('extra:')?k.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase():k
        if(vistos.has(chave)){
          if(!mesmoResultadoLabP6(k,vistos.get(chave),v)||k==='gasometria'||!mesmaHora&&(k.startsWith('extra:')||k.startsWith('calcio')||k==='lactato'))return true
          repetidos.add(k)
        }
        vistos.set(chave,v)
      }
      return false
    })
    const repetido=conflito||!mesmaHora&&campos.some(lista=>lista.length&&!lista.some(k=>!repetidos.has(k)))
    if(repetido)for(const b of partes)saida.push([b])
    else saida.push(partes)
  }
  return saida
}

export function valoresDaColetaP6(partes:PainelLab[]){
  const values:LabValues={}
  for(const b of partes){
    const {outrosExames,...campos}=b.values
    for(const [k,v] of Object.entries(campos))if(String(v??'').trim())values[k as keyof typeof campos]=v
    for(const e of outrosExames||[]){
      const nome=e.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()
      if(!(values.outrosExames||[]).some(x=>x.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()===nome&&mesmoResultadoLabP6('extra:'+nome,x.valor,e.valor)))(values.outrosExames??=[]).push({...e})
    }
  }
  return values
}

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

// Preserva separadores que desaparecem no Ctrl+A/Ctrl+C de portais e PDFs.
function normalizarLaudo(texto:string){
 return texto.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ').replace(/[\u200b\ufeff]/g,'')
  .replace(/([^\n[(])(?=(?:\[?DATA\s+(?:DA\s+|DE\s+)?COLETA\s*:|MATERIAL\s*[:\-]|M[ÉE]TODO\s*:|RESULTADO\b|(?:VALOR(?:ES)?\s+DE|INTERVALO\s+DE)\s+REFER[ÊE]NCIA\b))/gi,'$1\n')
}
const marcaReferenciaLab=/(?:\b(?:valor(?:es)?|intervalo(?:s)?|faixa(?:s)?)(?:\s+de)?\s+refer[êe]ncia\b|\brefer[êe]ncia\b|\bV\.?\s*R\.?(?=\s*[:=]|\s+\d))/i
const demografiaReferenciaLab=/^(?:adultos?|homem|homens|mulher|mulheres|gestantes|gr[aá]vidas|crian[cç]as|lactentes|neonatos?|rec[eé]m[- ]nascidos?|masculino|feminino|ambos\s+os\s+sexos|idosos?|faixa\s+et[aá]ria|de\s+\d+\s+a\s+\d+\s+anos)(?:\b|\s*[:=])/i
const faixaReferenciaLab=/^[\s:=(|]*[<>≤≥]?\s*[+-]?\d+(?:[.,]\d+)*\s*(?:a\s+|[-–—]\s*)\d/i
/** Remove referências antes de todos os caminhos de leitura, inclusive exames livres. */
export function semReferenciasLaboratorio(texto:string){
 const linhas=texto.split('\n'),saida:string[]=[]
 let emReferencia=false,referenciaGlobal=false,resultadoPendente=false,viuResultado=false,tabelaResultados=false
 for(let i=0;i<linhas.length;i++){
  let linha=linhas[i],l=linha.trim()
  if(!l){saida.push(linha);continue}
  if(/^(?:resultados?\s+anteriores?|hist[oó]rico|uso de anticoagulante|de\s+\d+\s+(?:a\s+\d+\s+)?(?:dias?|meses?|anos?)|at[eé]\s+\d+\s+(?:dias?|meses?|anos?))\b/i.test(l))continue
  if(/^(?:HEMOGRAMA|ERITROGRAMA|LEUCOGRAMA|PLAQUETOGRAMA)\b/i.test(l))tabelaResultados=true
  else if(LAB_FIELDS.some(([, ,re])=>{const m=re.exec(l);return m?.index===0&&!/\d/.test(l.slice(m[0].length))&&!/[.:=]/.test(l)}))tabelaResultados=false
  const analito=l.replace(/^[.•*]+/,'').trim()
  if((!referenciaGlobal||tabelaResultados)&&LAB_FIELDS.some(([, ,re])=>{const m=re.exec(analito);return m?.index===0&&/^[\s.:=]*[<>≤≥+-]?\s*\d/.test(analito.slice(m[0].length))})){emReferencia=false;referenciaGlobal=false;viuResultado=true;linha=analito;l=analito}
  const marca=marcaReferenciaLab.exec(l)
  if(marca){
   const antes=l.slice(0,marca.index).replace(/[\s|([:]+$/,'').trim()
   if(antes&&!(antes.toUpperCase()==='RESULTADO')){saida.push(antes);if(/\d/.test(antes))viuResultado=true}
   const temNumero=/\d/.test(l.slice(marca.index))
   if(resultadoPendente&&!temNumero){saida.push('INTERVALO DE REFERÊNCIA');continue}
   emReferencia=true;referenciaGlobal=!viuResultado;saida.push('VALOR DE REFERÊNCIA');continue
  }
  if(demografiaReferenciaLab.test(l)){continue}
  const resultado=/^RESULTADO\b\s*[:=]?\s*/i.exec(l)
  if(resultado){emReferencia=false;referenciaGlobal=false;resultadoPendente=!/\d|reagente|positivo|negativo|detect/i.test(l.slice(resultado[0].length));if(!resultadoPendente)viuResultado=true;saida.push(linha);continue}
  if(emReferencia){
   if(faixaReferenciaLab.test(l)||/^[\d\s.,+<>≤≥%-]+(?:\s*[A-Za-zµμ/³]+)?$/.test(l))continue
   const proximas=linhas.slice(i+1,i+9).join('\n'),novoTitulo=/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 /().-]{2,75}:?$/.test(l)&&/^\s*(?:(?:Material|M[ée]todo|Data|Amostra)[^\n]*\n\s*)*RESULTADO\b/im.test(proximas)
   if(novoTitulo){emReferencia=false;referenciaGlobal=false}
   else if(referenciaGlobal)continue
   else if(/^[A-Za-zÀ-ÿ]/.test(l)&&!faixaReferenciaLab.test(l.replace(/^[^:=]+[:=]\s*/,''))){emReferencia=false}
   else continue
  }
  if(resultadoPendente&&/^[<>≤≥+-]?\s*\d/.test(l)&&!faixaReferenciaLab.test(l)){resultadoPendente=false;viuResultado=true}
  if(!resultadoPendente&&/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 /().-]*?(?:\s*[:=]\s*|\s+)[<>≤≥+-]?\s*\d/.test(l))viuResultado=true
  saida.push(linha)
 }
 return saida.join('\n')
}
function resultadosDoLaudo(texto:string){
 type Marca={key:LabField;inicio:number;fim:number;nome:string;excluir:boolean}
 const marcas:Marca[]=[]
 for(const[key,,alias]of LAB_FIELDS){
  if(key==='eas'||key==='sorologias')continue
  for(const m of texto.matchAll(new RegExp(alias.source,'gi'))){
   const inicio=m.index!,fim=inicio+m[0].length,apos=texto.slice(fim)
   // "mg/dL" é unidade, não o exame magnésio. Idem outras siglas em unidades.
   if(/^\s*\//.test(apos))continue
   const linhaAntes=texto.slice(texto.lastIndexOf('\n',inicio-1)+1,inicio)
   const imediato=/^[ \t]*(?:[.:=]+[ \t]*)?[<>≤≥]?[ \t]*[+-]?\d/.test(apos)
   if(m[0].length<=3&&!imediato&&!/^[\s|;#*•-]*$/.test(linhaAntes))continue
   if(/(?:refer[êe]ncia|rela[cç][aã]o|depura[cç][aã]o|clearance)\b/i.test(linhaAntes))continue
   const excluir=key==='creat'&&/^[ \t,]*(?:(?:na|em|de)\s+)?(?:urina|urin[aá]ri[ao])\b/i.test(apos)
   marcas.push({key,inicio,fim,nome:m[0],excluir})
  }
 }
 // Nomes maiores vencem aliases contidos (hemoglobina glicada, CK-MB, etc.).
 marcas.sort((a,b)=>a.inicio-b.inicio||b.fim-a.fim)
 const unicas=marcas.filter((m,i)=>!marcas.slice(0,i).some(a=>a.inicio<=m.inicio&&a.fim>=m.fim))
 const values:LabValues={},vistos=new Set<LabField>()
 for(const[mIndex,m]of unicas.entries()){
  vistos.add(m.key)
  if(m.excluir)continue
  const proxima=unicas.slice(mIndex+1).find(n=>n.key!==m.key||n.excluir)
  let corpo=texto.slice(m.fim,proxima?.inicio??texto.length).replace(/^[ \t]*(?:2[ \t]*\+|[+−])[ \t]*/, '')
  // Nunca buscar o resultado do exame seguinte para preencher um exame pendente.
  if(/^[\s\S]*?\b(?:aguardando|pendente|em processamento|n[aã]o realizad[oa])\b/i.test(corpo.split(/\bRESULTADO\s*[:=]/i)[0]))continue
  const temResultado=/\bRESULTADO\b(?!\s*(?:s?\s+anteriores?|hist[oó]rico))/i.test(corpo)
  let referencia=false
  for(let linha of corpo.split('\n')){
   linha=linha.trim()
   if(!linha)continue
   if(/^(?:[\[(]?data\b|coleta\b|coletad[oa]\b|material\b|amostra\b|m[ée]todo\b|paciente\b|idade\b|nascimento\b|libera[cç][aã]o\b|assinad[oa]\b|resp\.|p[aá]g(?:ina)?\b)/i.test(linha))continue
   if(/^(?:resultados?\s+anteriores?|hist[oó]rico|resultado\s+anterior)\b/i.test(linha))break
   if(/^(?:valor(?:es)?\s+de\s+refer[êe]ncia|intervalo\s+de\s+refer[êe]ncia|refer[êe]ncia)\b/i.test(linha)){
    // Cabeçalho de coluna sem números pode vir antes do resultado, após RESULTADO.
    referencia=!temResultado||/\d/.test(linha);if(referencia)break;continue
   }
   linha=linha.replace(/^RESULTADO\b\s*(?:\([^)]*\))?\s*/i,'').replace(new RegExp('^'+LAB_FIELDS.find(x=>x[0]===m.key)![2].source,'i'),'')
    .replace(/^[ \t,]*(?:s[ée]rica?|soro|plasma|sangue)\b[ \t,]*/i,'').replace(/^\s*\((?:mg|g|mEq|mmol|U)[^)]*\)\s*/i,'')
   const n=/^[\s.:=|*–—]*([<>≤≥]?\s*[+-]?\d+(?:[.,]\d+)*(?:\s*\*+)?)(?!\d)/.exec(linha)
   if(!n)continue
   const depois=linha.slice(n[0].length)
   if(/^\s*(?:a\s+\d|[-–]\s*\d|\/\s*\d|:\s*\d)/i.test(depois))continue
   if(!values[m.key])values[m.key]=n[1].replace(/\*/g,'').trim()+(m.key==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(depois)?' µmol/L':'')
   break
  }
 }
 return {values,vistos}
}

function limparMetadadosLaboratorio(texto: string) {
  return normalizarLaudo(texto).split('\n').map(linha=>
    linha.split('|').map(trecho=>trecho.trim()).filter(trecho=>{
      if(!trecho)return false
      if(/\b(?:www\.|https?:\/\/|[\w.-]+@[\w.-]+|endere[cç]o|cnpj|cep|bairro|respons[aá]vel t[eé]cnico|assinad[oa] eletronicamente|raz[aã]o social)\b/i.test(trecho))return false
      if(/^(?:paciente|nascimento|idade|prontu[aá]rio|solicitante|m[eé]dico|unidade|protocolo|cpf|p[aá]gina|emitido|liberado|impress[aã]o|refer[eê]ncia|valor(?:es)? de refer[eê]ncia|m[eé]todo|material|amostra|observa[cç][oõ]es?|rua|avenida|travessa|rodovia|contato|telefone|acesse|data (?:da? |de )?(?:emiss[aã]o|libera[cç][aã]o|cadastro|atendimento|nascimento|impress[aã]o|assinatura))(?:\s|[:.=])/i.test(trecho))return false
      return true
    }).join(' | ')
  ).join('\n').trim()
}

/** Divide um laboratório corrido em blocos por data, sem usar IA. */
export function separarLaboratoriosPorData(text:string,ano=new Date().getFullYear(),soColetas=false,incluirExtras=false):LabImportBlock[] {
  let emDatasAdministrativas=false
  const raw=normalizarLaudo(separarGasometrias(text,ano).restante).split('\n').flatMap(linha=>{
    const inicio=/(?:^|[ \t|;])(?:resultados?[ \t]+anteriores?|(?:data[ \t]+(?:e[ \t]+hora[ \t]+)?d[ae][ \t]+)?libera[cç][aã]o|assinatura[ \t]+digital(?:[ \t]+avan[cç]ada)?|liberado[ \t]+eletronicamente)\b/i.exec(linha)
    if(inicio){emDatasAdministrativas=true;return [linha.slice(0,inicio.index)]}
    if(emDatasAdministrativas&&/^[ \t|]*\d{1,2}\/\d{1,2}\/\d{4}(?:[ \t]*(?:[-–|]|às)|[ \t]*$)/i.test(linha))return []
    if(linha.trim())emDatasAdministrativas=false
    return [linha]
  }).join('\n')
  if(!raw)return []
  const rotulo=String.raw`(?:LAB(?:ORAT[OÓ]RIOS?|S)?\.?|EXAMES?(?:[ \t]+LABORATORIAIS)?|(?:DATA(?:[ \t]+E[ \t]+HORA)?[ \t]+(?:DA|DE)[ \t]+)?COLETA|COLETAD[OA][ \t]+EM)`
  const data=String.raw`(\d{1,2})[ \t]*(?:[/.\-]|DO|DE)[ \t]*(\d{1,2})(?:[ \t]*(?:[/.\-]|DO|DE)[ \t]*(\d{4}|\d{2}))?(?!\d|[/.]\d)`
  const cabecalho=new RegExp(
    String.raw`(^|[;|][ \t]*|[ \t]+)([ \t]*(?:[-•#*>][ \t]*)*[\[(]?(?:${rotulo}[ \t]*[:：–—-]?\s*)?[\[(]?[ \t]*)${data}[ \t]*[\])]?(?:[ \t]*[:：,–—-])?(?=[ \t\n]|$|[a-zÀ-ÿ])`,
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
      const segueResultado=LAB_FIELDS.some(([, , pattern])=>pattern.exec(depois)?.index===0)||(incluirExtras&&!!Object.keys(parseLabText(depois.split(/\r?\n|[;|]/)[0])).length)
      // Uma data seguida de HB/HT/etc. também inicia coleta no texto corrido.
      if(!coleta&&!segueResultado&&!(inicioDaLinha&&(dataDemarcada||finalDaLinha)))return []
    }
    if(!marcado&&!m[0].includes('/')&&!anoTexto&&!/[:：–—-]$/.test(m[0]))return []
    const a=anoTexto?(anoTexto.length===2?2000+Number(anoTexto):Number(anoTexto)):ano
    const d=new Date(Date.UTC(a,Number(mes)-1,Number(dia)))
    const valida=d.getUTCFullYear()===a&&d.getUTCMonth()===Number(mes)-1&&d.getUTCDate()===Number(dia)
    if(!valida&&(soColetas||!marcado&&/^[ \t]+$/.test(limite)))return []
    let inicio=m.index+limite.length
    // O título pode vir imediatamente antes da data de coleta de cada exame.
    const antes=raw.slice(0,inicio),linhaInicio=antes.lastIndexOf('\n')+1
    const prefixo=antes.slice(linhaInicio)
    if(!prefixo.trim()||/coleta/i.test(prefixo)){
      let cursor=linhaInicio
      while(cursor>0){
        const anteriores=raw.slice(0,cursor).trimEnd(),ultimaInicio=anteriores.lastIndexOf('\n')+1,ultima=anteriores.slice(ultimaInicio).trim()
        if(LAB_FIELDS.some(([, ,alias])=>{const x=alias.exec(ultima);return x?.index===0&&!/\d/.test(ultima.slice(x[0].length))})){inicio=ultimaInicio;break}
        if(!/^(?:material\b|m[ée]todo\b|amostra\b|\[?$)/i.test(ultima))break
        cursor=ultimaInicio
      }
    }
    return [{inicio,fim:m.index+m[0].length,date:valida?d.toISOString().slice(0,10):''}]
  })
  const adicionar=(date:string,text:string,values:LabValues)=>{
    const horaColeta=text.match(/(?:\bcoleta\s*[.:_-]*\s*|^\s*)\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4}[ \t,(-]*(?:[àa]s[ \t]*)?([01]?\d|2[0-3])[:h]([0-5]\d)\b/i)?.slice(1).map(v=>v.padStart(2,'0')).join(':')
    if(!text.trim()||(soColetas&&!Object.keys(values).some(k=>incluirExtras||k!=='outrosExames')))return
    const anterior=soColetas&&date?blocos.find(b=>b.date===date&&b.horaColeta===horaColeta&&!Object.keys(values).some(k=>k in b.values)):undefined
    if(anterior){
      anterior.text+='\n\n'+text.trim()
      anterior.values={...anterior.values,...values}
    }else blocos.push({id:crypto.randomUUID(),date,horaColeta,text:text.trim(),values})
  }
  const coletas=[...raw.matchAll(/\b(?:data\s+d[ae]\s+)?coleta\s*[.:_-]*\s*(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})/gi)].flatMap(m=>{
    const d=new Date(Date.UTC(Number(m[3]),Number(m[2])-1,Number(m[1])))
    if(d.getUTCDate()!==Number(m[1])||d.getUTCMonth()!==Number(m[2])-1)return []
    const linha=raw.lastIndexOf('\n',m.index!)+1
    const antes=raw.slice(0,linha).trimEnd(),inicioTitulo=antes.lastIndexOf('\n')+1,titulo=antes.slice(inicioTitulo)
    const inicio=titulo.length<160&&!/\d|[:=]/.test(titulo)&&!/^material|m[eé]todo/i.test(titulo)?inicioTitulo:linha
    return [{inicio,date:d.toISOString().slice(0,10)}]
  })
  if(coletas.length){
    for(const [i,c]of coletas.entries()){
      const trecho=raw.slice(i===0?0:c.inicio,coletas[i+1]?.inicio??raw.length)
      adicionar(c.date,trecho,parseLabText(trecho))
    }
    return blocos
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
    if(resultados)adicionar(data.date,raw.slice(data.inicio,fim),parseLabText(raw.slice(data.inicio,fim)))
  }
  return blocos
}

export function parseLabText(text:string):LabValues {
  const result:LabValues={}
  const original=semReferenciasLaboratorio(normalizarLaudo(separarGasometrias(normalizarCalcioLaboratorioP6(text)).restante))
  const bruto=limparMetadadosLaboratorio(original).replace(/(\d)(?=K\+?\s+\d)/g,'$1 ')
  const easMatch=/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.exec(bruto)
  const proximoExame=/(?:\n\s*|[;|]\s*)(?=(?:eas|urina\s*(?:tipo\s*)?1|hiv|vdrl|hbsag|anti[- ]?hbs|anti[- ]?hbc|anti[- ]?hcv|hb|hgb|ht|hct|leuco|leu|leuc|wbc|gb|plaq|plq|plt|na\+?|k\+?|mg|ca(?:[ \t]+(?:total|i[oô]nico|corrigido))?|creatinina|ureia|pcr|crp|trop(?:onina)?|d[íi]-?d[íi]mero|ggt|fa|alp)(?=\s*[:=]|\s+\d))/i
  const trechoUrina=easMatch?bruto.slice(easMatch.index).split(/\r?\n\s*\r?\n/)[0].split(proximoExame)[0].trim():''
  const brutoNumerico=easMatch?bruto.slice(0,easMatch.index)+bruto.slice(easMatch.index+trechoUrina.length):bruto
  const easOriginal=/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.exec(original)
  const urinaOriginal=easOriginal?original.slice(easOriginal.index).split(/\r?\n\s*\r?\n/)[0].split(proximoExame)[0]:''
  const estruturado=resultadosDoLaudo(easOriginal?original.slice(0,easOriginal.index)+original.slice(easOriginal.index+urinaOriginal.length):original)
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
    if(direto&&!estruturado.vistos.has(key))result[key]=direto[1]
  }
  Object.assign(result,estruturado.values)
  const tokens=brutoNumerico.split(/[;\n|]+|\/(?!\s*(?:dL|L|mL|min|mm[23³²]|uL|µL|kg|h|s)\b)|,(?=\s*[A-Za-zÀ-ÿ])/)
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
    const resultado=trecho.slice(m[0].length).replace(/^\s*[:=\-]?\s*/,'').trim()
    // O nome do teste, inclusive a numeração do HIV, não é um resultado.
    if(!resultado||/^(?:teste r[aá]pido|resultado)\s*[:.]?$/i.test(resultado))return []
    if(nome==='HIV'&&/^(?:1|I)(?:\s*(?:e|[+/&])\s*(?:2|II))?\s*[:.]?$/i.test(resultado))return []
    return [nome+' '+resultado]
  })
  if(sorologiaValores.length)result.sorologias=[...new Set(sorologiaValores)].join(' · ')
  for(const token of tokens){
    if(/\b(?:eas|urina\s*(?:tipo\s*)?1|sum[aá]rio\s+de\s+urina)\b/i.test(token))continue
    for(const [key,,alias] of LAB_FIELDS){
      if(result[key]||estruturado.vistos.has(key)||key==='eas'||key==='sorologias')continue
      const match=alias.exec(token)
      if(!match)continue
      const after=token.slice(match.index+match[0].length)
      const number=/^\s*(?:(?:\d\s*)?[+−-]+\s*)?(?:[:=]\s*)?([+-]?\d+(?:[.,]\d+)?(?:\.\d{3})?)/.exec(after)
      if(number)result[key]=number[1]+(key==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(after.slice(number[0].length))?' µmol/L':'')
    }
  }
  const fanTiter=/\b(?:fan|ana|fator\s+antinuclear|anticorpos\s+antinucleares)\s*[:=]?\s*(\d+\s*:\s*\d+)/i.exec(brutoNumerico)
  if(fanTiter)result.fan=fanTiter[1].replace(/\s/g,'')
  // Também captura exames fora da lista fixa quando o nome e o resultado aparecem juntos.
  // Com ':'/'=' aceitamos o valor textual; sem separador exigimos um valor numérico ou qualitativo claro.
  const qualitativos=/^(?:n[aã]o\s+reagente|reagente|positivo|negativo|indeterminado|detect[aá]vel|n[aã]o\s+detect[aá]vel|presente|ausente|inconclusivo|normal|alterado)(?:\s+(?:fraco|forte|homog[eê]neo|pontilhado|nuclear|citoplasm[aá]tico))?$/i
  const extras=new Map<string,LabExtraValue>()
  const metadados=/^(?:laborat[oó]rio|data|hora|coleta|coletad[oa] em|paciente|resultado|refer[eê]ncia|valor(?:es)? de refer[eê]ncia|m[eé]todo|material|amostra|m[eé]dico|prontu[aá]rio)$/i
  const semAcentos=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g,' ').trim()
  for(const tokenOriginal of tokens){
    const token=tokenOriginal.trim().replace(/^[-•*\s]+/,'')
    if(!token||/^(?:mm[23³²]|[uµμ]l)(?:\s|$)/i.test(token)||demografiaReferenciaLab.test(token)||marcaReferenciaLab.test(token)||/^(?:[\[(]?data\b|resultado\b|adultos?\b|homens\b|mulheres\b|\d[\d.,]*\s+a\s+\d)/i.test(token))continue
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
    if(/\b(?:gluconato|carbonato|cloreto|oxalato|citrato|fosfato|sulfato|lactato|acetato)\s+(?:de\s+)?(?:c[aá]lcio|ca)\b/i.test(nome))continue
    if(ehMetodoLaboratorialP6(nome)||metadados.test(nome)||marcaReferenciaLab.test(nome)||demografiaReferenciaLab.test(nome)||faixaReferenciaLab.test(valor)||!/[A-Za-zÀ-ÿ]/.test(nome)||nome.length<3||!valor)continue
    if(!delimitado&&!/[0-9]/.test(valor)&&!qualitativos.test(valor))continue
    if(/\bhiv\s*1\s*e$/i.test(nome)&&valor==='2')continue
    const conhecido=LAB_FIELDS.find(([, , alias])=>{alias.lastIndex=0;return alias.test(nome)})
    if(conhecido){
      const key=conhecido[0]
      if(!result[key]&&!estruturado.vistos.has(key))result[key]=valor
      continue
    }
    const chave=semAcentos(nome)
    if(chave&&!extras.has(chave))extras.set(chave,{nome:nome.toLocaleUpperCase('pt-BR'),valor})
  }
  if(extras.size)result.outrosExames=[...extras.values()]
  if(trechoUrina)result.eas=trechoUrina.slice(0,2000)
  return result
}
// O rascunho costuma permanecer igual durante edições em outros cards.
// Guarde só a leitura do texto: histórico e campos do leito são lidos a cada chamada.
const leiturasBrutas = new Map<string,LabValues>()
const LIMITE_LEITURAS_BRUTAS = 24

export function currentLab(s:LeitoState):LabValues {
  const bruto=s.outrosLaboratorios||''
  let leitura=leiturasBrutas.get(bruto)
  if(!leitura){
    leitura=bruto?parseLabText(bruto):{}
    if(leiturasBrutas.size===LIMITE_LEITURAS_BRUTAS){
      const maisAntiga=leiturasBrutas.keys().next().value
      if(maisAntiga!==undefined)leiturasBrutas.delete(maisAntiga)
    }
    leiturasBrutas.set(bruto,leitura)
  }
  const parsed={...leitura}
  // Sem rascunho, usa os resultados mais recentes de cada exame no último dia salvo;
  // o texto bruto pode ser limpo após a confirmação sem apagar o histórico.
  if(!Object.keys(parsed).length){
    const recentes=[...(s.labHistory||[])].sort((a,b)=>compararColetasLabP6(b,a))
    const dataAtual=recentes[0]?.date
    // Complementa exames distintos do mesmo dia; cada repetição continua no histórico.
    const extras=new Map<string,LabExtraValue>()
    for(const coleta of recentes.filter(c=>c.date===dataAtual).reverse()){
      Object.assign(parsed,coleta.values)
      for(const exame of coleta.values.outrosExames||[])extras.set(exame.nome.toLocaleUpperCase('pt-BR'),exame)
    }
    if(extras.size)parsed.outrosExames=[...extras.values()]
  }
  if(parsed.outrosExames)parsed.outrosExames=parsed.outrosExames.map(exame=>({...exame}))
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

