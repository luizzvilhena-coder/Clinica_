import {normalizarCalcioLaboratorioP6} from './calcio-laboratorio-p6'
import {reconhecerExameCatalogoP6,valorResultadoCatalogoP6,separarExameResultadoCatalogoP6} from './catalogo-importacao-laboratorio-p6'
import {LAB_FIELDS,ehMetodoLaboratorialP6,type LabField,type LabValues} from './lab-history'
import {lerGasometria,type GasometriaImportada} from './gasometria'

type LinhaResultado = {nome:string; valor:string}
export type TrechoRevisaoLabP6={rotulo:string;trecho:string;temDeclaracao:boolean}
type ColetaLaudo = { trechosRevisao?:TrechoRevisaoLabP6[]; date:string; horaColeta:string; values:LabValues; rotulos?:Partial<Record<LabField,string>>; gasometrias?:GasometriaImportada[]; pendencias?:string[] }

const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const numero=String.raw`[<>≤≥]?[ \t]*[+-]?\d+(?:[.,]\d+)*`
const unidadeLaboratorial=String.raw`(?:milh[oõ]es\s*/\s*mm[³3]|(?:/\s*)?(?:mm[³3]|[µμu]L)|(?:[munpfµμ]?(?:g|mol|Eq|i?U))\s*/\s*(?:dL|mL|L)|g\s*%|[fµμu]L|[pn]g|[µμu][³3]|%|mmHg|kPa|s(?:egundos?)?)`
const valorIsolado=new RegExp(String.raw`^(${numero})(?:[ \t]*(\(?\s*${unidadeLaboratorial}\s*\)?))?$`,'i')
const unidadeNoTitulo=new RegExp('[ \\t]+\\('+unidadeLaboratorial+'\\)$','i')
const unidadeIsolada=new RegExp('^'+unidadeLaboratorial+'$','i')
const valorInicial=new RegExp('^('+numero+')')
const rotulo=/^(.+?)(?:[ \t]*\.{3,}[ \t]*:?|[ \t]*[:=]|[ \t]{2,}(?=[<>≤≥+\d-]))[ \t]*(.*)$/
const faixaAposValor=new RegExp(String.raw`^[ \t]*(?:${unidadeLaboratorial}[ \t]*)?(?:a[ \t]+|[-–—][ \t]*)\d`,'i')
const linhaResultado=/^resultado(?:[ \t]+(?:obtido|atual))?(?:[ \t]*\([^\n)]{1,26}\))?(?:[ \t]*\.+[ \t]*:?|[ \t]*[:=]|[ \t]+(?=[<>≤≥+\d-])|$)[ \t]*(.*)$/i
const qualitativo=/^(?:n[aã]o\s+(?:reagente|detect[aá]vel)|reagente|positivo|negativo|indeterminado|detect[aá]vel|inconclusivo)\b/i
const rodape=/^(?:respons[aá]vel t[eé]cnic[oa]\b|unidade\s+|paciente\s*[:.]|dra?\.[ \t]*[A-ZÀ-Ý])/i
const metadado=/^(?:t[ií]tulo\b|data e hora\b|coleta\b|libera[cç][aã]o\b|liberado eletronicamente\b|assinatura digital\b|material\b|m[ée]todo\b|cnes\b|cl[ií]nica\s|idade\s*[/.:]|filia[cç][aã]o\s*[.:]|solicitante\s*[.:]|(?:cadastro|emiss[aã]o)\s*[.:]|laudo\b|p[aá]gina\s*\d|_+|\d{1,2}\/\d{1,2}\/\d{4}\b)/i
const historico=/^resultados?\s+anterior(?:es)?\b/i
const referencia=/^(?:(?:valores?|intervalos?|faixas?)\s+de\s+)?refer[êe]ncias?\b/i
const historicoNaLinha=/^resultados?\s+anterior(?:es)?\s*:\s*\d{1,2}\/\d{1,2}\/\d{2,4}\b/i
const cabecalhoHemograma=/^(?:hemograma|eritrograma|leucograma|plaquetograma)\b/i
const tituloTfg=/^taxa[ \t]+de[ \t]+filtra[cç][aã]o\s+glomerular\b/im
const tfgComUnidade=new RegExp(String.raw`^(${numero})[ \t]*ml[ \t]*\/[ \t]*min\b`,'i')
const tfgSemUnidade=new RegExp('^('+numero+')$')
const hemogramaObservacoes=/^observa[cç](?:[aã]o|[oõ]es)(?:\s+(?:do\s+hemograma|da\s+s[eé]rie\s+vermelha))?$/i
const rotuloComNumero=/^(\.?[A-ZÀ-Ý][A-ZÀ-Ý0-9 .()+-]*?)[ \t]+(?=[<>≤≥+-]?[ \t]*\d)(.*)$/i
const metadadosExame=/^(?:(?:material|amostra|m[ée]todo|libera[cç][aã]o)\b|(?:data(?:\s+e\s+hora)?\s+d[ae]\s+)?coleta\b|coletad[oa]\s+em\b)/i
const inicioMetadadosExame=/[ \t]+(?=(?:(?:material|amostra|m[ée]todo|libera[cç][aã]o)[ \t.:]+|(?:data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+)?coleta[ \t.:]+|coletad[oa][ \t]+em[ \t.:]+))/i
export const CAMPOS_HEMOGRAMA=new Set<LabField>(['hemacias','hb','ht','vcm','hcm','chcm','rdw','leuco','neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','bastonetes','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos','plaquetas','vpm','pdw','reticulocitos'])
const DIFERENCIAL=new Set<LabField>(['neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','bastonetes','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos'])
const nomesHemograma=LAB_FIELDS.filter(([key])=>CAMPOS_HEMOGRAMA.has(key)).map(([,,alias])=>alias.source).join('|')
const titulosLaudo=LAB_FIELDS.map(([,,alias])=>alias.source).join('|')
const antesDoExame=new RegExp(String.raw`[ \t]+(?=(?:\.?\s*(?:contagem[ \t]+de[ \t]+plaquetas|leuc[oó]citos[ \t]+totais|rdw[ \t]+cv|v\.c\.m\.|h\.c\.m\.|c\.h\.c\.m\.|(?:${nomesHemograma}))[ \t]*[:=]|(?:${titulosLaudo}|hemograma(?:[ \t]+completo)?|eritrograma|leucograma|plaquetograma)(?:[ \t]+(?:s[eé]ric[oa]|arterial|i[oô]nico))?[ \t]+(?:(?:material|amostra|m[ée]todo|coleta)[ \t.:]+|data[ \t]+d[ae][ \t]+coleta[ \t.:]+|resultado[ \t.:=]+)|taxa[ \t]+de[ \t]+filtra[cç][aã]o[ \t]+glomerular\b))`,'gi')
const antesDaSecao=/[ \t]+(?=(?:resultados?\s+anterior(?:es)?\b|resultado(?:[ \t]+(?:obtido|atual))?(?:[ \t]*\([^\n)]{1,26}\))?[ \t]*[:=]|observa[cç](?:[aã]o|[oõ]es)\s*:|(?:valor(?:es)?|faixa(?:s)?)\s+de\s+refer[êe]ncia\b|(?:paciente|cadastro|emiss[aã]o)[ \t]*[.:]|p[aá]gina[ \t]+\d+|(?:leucograma|eritrograma|plaquetograma)[ \t]+valores\b|laudo[ \t]+[^\n:]{1,45}[ \t]+cadastro[ \t]*:|liberado eletronicamente\b|assinatura digital\b))/gi
const resultadoAposEmissao=new RegExp(String.raw`^(emiss[aã]o[ \t.:]+\d{1,2}/\d{1,2}/\d{4}[ \t]*[-–][ \t]*\d{1,2}:\d{2})[ \t]+(?=${numero}[ \t]*(?:mg|g|mEq|mmol|µmol)[ \t]*/)`,'gim')
const paineis=[
  {titulo:/^bilirrubinas? totais? e frac/,campos:[['direta','bilirrubinaDireta'],['indireta','bilirrubinaIndireta'],['total','bilirrubinaTotal']]},
  {titulo:/^proteinas totais e frac/,campos:[['albumina','albumina'],['globulinas','GLOB'],['proteinas totais','PROT TOTAIS'],['relacao a/g','A/G']]},
  {titulo:/^coagulograma\b/,campos:[['tempo de prot(?:r)?ombina','tp'],['i\\.?n\\.?r','inr'],['tempo de tromboplastina parcial(?: ativada)?','ttpa'],['relacao paciente/normal','ttpaRatio']]},
] as const

function guardar(values:LabValues,campo:LabField|string,valor:string){
 if(LAB_FIELDS.some(([key])=>key===campo)){
  values[campo as LabField]=valor
 }else{
  (values.outrosExames??=[]).push({nome:campo,valor})
 }
}

function valorDaTabela(linhas:string[],inicio:number){
 const bloco=linhas.slice(inicio)
 const cnes=bloco.findIndex(l=>/^cnes\s*:/i.test(l))
 return bloco.flatMap((l,i)=>{
  const m=valorIsolado.exec(l)
  if(!m||(!m[2]&&cnes>=0&&i>cnes&&/^\d{7}$/.test(m[1])))return []
  return [{numero:m[1].replace(/\s+/g,''),unidade:m[2]?.trim()||''}]
 })
}

const rotulosUrina=[
 ['ph','PH'],['densidade','DENS'],['cor','COR'],['aspecto','ASPECTO'],['glicose','GLIC'],['bilirrubina','BIL'],
 ['corpos cetonicos','CETONAS'],['sangue','SANGUE'],['proteina','PROT'],['urobilinogenio','UROB'],['nitrito','NITRITO'],
 ['leucocitos','LEUCO'],['celulas epiteliais','CÉL EPIT'],['piocitos','PIÓCITOS'],['hemacias','HEMÁCIAS'],
 ['flora bacteriana','FLORA'],['filamento de muco','MUCO'],['cilindros','CILINDROS'],['cristais','CRISTAIS'],
] as const

function lerUrina(resultados:LinhaResultado[]){
 const itens=rotulosUrina.flatMap(([nome,rotulo])=>{
  const linha=resultados.find(l=>normalizar(l.nome)===nome)
  if(!linha)return []
  const valor=/^(?:\d+(?:[.,]\d+)*(?:\s*[-–]\s*\d+)?|amarelo\s+claro|amarelo\s+escuro|n[aã]o\s+reagente|[A-Za-zÀ-ÿ]+)/i.exec(linha.valor)?.[0]
  if(!valor)return []
  const curto=/^negativ[oa]$/i.test(valor)?'NEG':/^raras$/i.test(valor)&&nome==='flora bacteriana'?'RARA':valor.toLocaleUpperCase('pt-BR').replace(/\s*[-–]\s*/g,'–')
  return [rotulo+' '+curto]
 })
 return itens.length?'EAS: '+itens.join(' / '):''
}

function campoDoTitulo(titulo:string):LabField|string{
 const catalogado=reconhecerExameCatalogoP6(titulo)
 if(catalogado)return catalogado.campo||catalogado.rotulo
 const nome=normalizar(titulo)
 if(/^colesterol total\b/.test(nome))return 'CT'
 if(/^colesterol hdl\b/.test(nome))return 'HDL'
 if(/^colesterol ldl\b/.test(nome))return 'LDL'
 if(/^triglicerideos?\b/.test(nome))return 'TG'
 if(/^acido latico arterial\b/.test(nome))return 'lactato'
 const exato=campoExato(titulo)
 if(exato)return exato[0]
 return LAB_FIELDS.find(([,,alias])=>{
  const m=alias.exec(titulo)
  return m?.index===0&&!/^[\p{L}\p{N}]/u.test(titulo.slice(m[0].length))
 })?.[0]
   ?? LAB_FIELDS.find(([key,,alias])=>(key==='tgo'||key==='tgp')&&alias.test(titulo))?.[0]
   ?? titulo.toLocaleUpperCase('pt-BR')
}

export function campoExato(titulo:string){
 const catalogado=reconhecerExameCatalogoP6(titulo)
 if(catalogado)return catalogado.campo?LAB_FIELDS.find(([key])=>key===catalogado.campo):undefined
 const nome=titulo.replace(/^[.\s*•–-]+/,'').replace(/\s+\([A-Z0-9]{1,6}\)$/i,'').replace(/\s+em\s+jejum$/i,'').trim()
 const abreviacao=normalizar(nome).replace(/\./g,'')
 const chave=abreviacao==='rdw cv'?'rdw':abreviacao==='mpv'?'vpm':abreviacao==='eritrocito'?'hem':abreviacao==='leucocitos totais'?'leuco':abreviacao==='contagem de plaquetas'?'plaq':abreviacao
 return LAB_FIELDS.find(([key,label,alias])=>alias.exec(nome)?.[0].length===nome.length||alias.exec(chave)?.[0].length===chave.length||normalizar(label)===chave||
  (chave==='hm'&&key==='hemacias')||(chave==='seg'&&key==='neutrofilos'))
}

function tituloComMetadados(titulo:string){
 const limpo=titulo.trim().replace(/^\[\s*|\s*\]$/g,'').replace(/\s*[:–—-]\s*$/,'')
 const nome=limpo.replace(unidadeNoTitulo,'').replace(/(?:\s*[,–—-]\s*|\s+)(?:s[ée]ric[ao]|plasm[aá]tic[ao]|soro|plasma|sangue(?: total)?)$/i,'')
 return campoExato(nome)?nome:limpo
}

// Em sorologias, "Amostra não reagente" é o resultado. "Amostra: soro"
// continua sendo metadado. Não procurar palavras soltas nas notas do laudo.
function tituloSorologia(titulo:string){
 const e=reconhecerExameCatalogoP6(titulo)
 const nome=normalizar(e?.nome||titulo)
 if(/\b(?:pcr|rna|dna|carga viral|cd4|molecular|referencia|resultado|anterior|observacao|interpretacao|nota)\b/.test(nome))return false
 return /^(?:hiv\b|teste r[aá]pido (?:para )?(?:hiv|sifilis|hbsag|anti.hcv)\b|hbsag\b|hbeag\b|anti[ -]?h(?:iv|bv|bc|bs|be|cv|av|ev)\b|vdrl\b|fta[ -]?abs\b|htlv\b|teste treponemico\b|sifilis\b|sorologia\b)|\b(?:igg|igm|sorologia|anticorpos|hiv)\b/.test(nome)
}
function resultadoSorologia(titulo:string,valor:string){
 if(!valor||!tituloSorologia(titulo))return
 const m=/^(?:(?:a\s+)?amostra\b[\s.:=–—-]*(?:foi\s+|[eé]\s+)?)?(n[aã]o[\s‑–-]+(?:reagente|reativ[oa]|detectad[oa]|detect[aá]vel)|reagente|reativ[oa]|positiv[oa]|negativ[oa]|indeterminad[oa]|inconclusiv[oa]|detectad[oa]|detect[aá]vel)\b(.*)$/i.exec(valor.trim())
 if(!m||/^\s*(?:ou|\/)\s*(?:n[aã]o\s+)?(?:reagente|positiv[oa]|negativ[oa])\b/i.test(m[2]))return
 const literal=m[1].replace(/[\s‑–-]+/g,' ')
 return valorResultadoCatalogoP6(literal+m[2])||literal
}

// Reunir apenas linhas adjacentes do mesmo exame, antes de remover metadados.
function normalizarSorologias(texto:string){
 if(!/\b(?:reagente|reativ[oa]|positiv[oa]|negativ[oa]|indeterminad[oa]|inconclusiv[oa]|detectad[oa]|detect[aá]vel)\b/i.test(texto))return texto
 // Um resultado isolado só identifica o exame quando o nome está na frase.
 const isolado=/^\s*(?:resultado[\s.:=–—-]+)?((?:a\s+)?amostra\s+(?:n[aã]o[\s‑–-]+)?reagente)\s+para\s+(?:o\s+)?(HIV(?:[ -]?1\s*(?:e|\/)\s*2)?|HBsAg|anti[ -]?HCV|VDRL)\s*\.?\s*$/i.exec(texto)
 if(isolado)return isolado[2]+'\nResultado: '+(resultadoSorologia(isolado[2],isolado[1])||isolado[1])
 const linhas=texto.split('\n')
 let titulo='',exigirRotulo=false
 for(let i=0;i<linhas.length;i++){
  const l=linhas[i].trim()
  if(!l)continue
  if(historico.test(l)){titulo='';continue}
  if(referencia.test(l)||/^(?:VR|valor(?:es)?\s+(?:de\s+)?refer[êe]ncia)\b/i.test(l)){
   if(titulo&&!referencia.test(l))linhas[i]='Referência: '+l
   exigirRotulo=true
   continue
  }
  if(titulo&&/^(?:[íi]ndice|coeficiente|rela[cç][aã]o s\/co|cut[- ]?off)\b/i.test(l)){
   // Não substituir o parecer qualitativo pelo índice numérico do ensaio.
   if(linhaResultado.test(linhas[i+1]?.trim()||''))linhas[i]=''
   continue
  }
  const direto=/^(.{2,100}?)(?:\s*[:=]\s*|\s+)(?=(?:a\s+)?amostra\b)(.+)$/i.exec(l)
  if(direto&&!exigirRotulo&&reconhecerExameCatalogoP6(direto[1])){
   const v=resultadoSorologia(direto[1],direto[2])
   if(v){linhas[i]=direto[1]+': '+v;titulo='';continue}
  }
  const declaracao=/^resultado\b(?:\s+(?:obtido|atual))?(?:\s*\([^)]+\))?[\s.:=–—-]*(.*)$/i.exec(l)
  if(titulo&&(declaracao||!exigirRotulo)){
   let valor=declaracao?declaracao[1]:l
   let fim=i
   // Um "não" isolado nunca pode se perder na quebra de linha.
   while(fim+1<linhas.length&&fim-i<4&&/^(?:(?:a\s+)?amostra[\s.:=–—-]*)?(?:n[aã]o[‑–-]?)?$/i.test(valor)){
    valor=(valor+' '+linhas[++fim].trim()).trim()
   }
   const resultado=resultadoSorologia(titulo,valor)
   if(resultado){
    linhas[i]='Resultado: '+resultado
    while(i<fim)linhas[++i]=''
    // Uma segunda declaração explícita será conferida pelo leitor de conflitos.
    exigirRotulo=true
    continue
   }
  }
  if(declaracao||metadado.test(l)||metadadosExame.test(l)||rodape.test(l))continue
  const nome=tituloComMetadados(l)
  if(tituloSorologia(nome)&&!/[=:|]/.test(nome)&&!/\b(?:amostra|reagente|anterior)\b/i.test(nome)){
   titulo=nome;exigirRotulo=false
  }else if(!exigirRotulo||reconhecerExameCatalogoP6(nome))titulo=''
 }
 return linhas.join('\n')
}

const primeiraColunaTabela=/^(?:exame|par[aâ]metro|analito)\b(?=.*\bresultado\b)(?=.*\brefer[êe]ncia\b)/i
const valorComUnidade=new RegExp(String.raw`^(${numero})[ \t]*(?:[*↑↓][ \t]*)?(${unidadeLaboratorial})(?=[ \t*↑↓]|$)`,'i')
const valorEmCelula=new RegExp(String.raw`^(${numero})(?:[ \t]*[*↑↓])?$`)
const lipideosTabela=/^(?:colesterol total|hdl|ldl|triglicer[ií]deos?)$/i
const nomeTabelaValido=/^[A-ZÀ-Ý][A-ZÀ-Ý0-9 ()+.,–-]{1,65}$/i
const nomeExameValido=/^[A-ZÀ-Ý][A-ZÀ-Ý0-9 ()+.,/–-]{1,98}$/i

function separarCelulas(linha:string){
 if(linha.includes('|'))return linha.replace(/^\|\s*|\s*\|$/g,'').split(/[ \t]*\|[ \t]*/)
 if(linha.includes('\t'))return linha.split(/[ ]*\t[ ]*/)
 if(/\S {2,}\S/.test(linha))return linha.split(/ {2,}/)
 return []
}

/** Deixa somente as células de resultado. As colunas de referência nunca viram exames. */
function prepararTabelas(texto:string){
 const linhas=texto.split('\n')
 const identificada=linhas.some(l=>primeiraColunaTabela.test(l.trim().replace(/^\|\s*/,'').replace(/\t+/g,' ')))
 const extras=new Set<string>()
 const pendencias=new Set<string>()
 const semLinhas=linhas.filter(l=>l.trim()).length===1&&/\b(?:exame|par[aâ]metro|analito)[ \t|]+resultado\b[^\n]*\brefer[êe]ncia\b[^\n]*\d/i.test(texto)
 if(semLinhas){
  pendencias.add('linhas da tabela perderam a separação na colagem')
  return {texto:'',extras,pendencias,identificada:true}
 }
 if(!identificada)return {texto,extras,pendencias,identificada}
 let tabela=false,diferencial=false,indiceUnidade=-1,indiceResultado=1,indiceAbsoluto=2
 const tratadas=linhas.flatMap(linha=>{
  const limpa=linha.trim().replace(/^#{1,6}[ \t]+/,'')
  if(/^<\/?table\b/i.test(limpa)||/^\|?\s*:?-{3,}/.test(limpa))return []
  const celulas=separarCelulas(limpa)
  const cabecalho=celulas.length?celulas.join(' '):limpa
  if(primeiraColunaTabela.test(cabecalho)){
   tabela=true
   indiceUnidade=celulas.findIndex(c=>/^unidade(?:s| de medida)?$/i.test(c.trim()))
   diferencial=/resultado\s*\(%\).*resultado\s*\(\//i.test(cabecalho)
   const resultados=celulas.flatMap((c,i)=>/^resultado\b/i.test(c.trim())?[i]:[])
   indiceResultado=resultados[0]??1;indiceAbsoluto=resultados[1]??2
   return []
  }
  if(!tabela||!limpa||metadado.test(limpa)||metadadosExame.test(limpa)||referencia.test(limpa)||historico.test(limpa)||linhaResultado.test(limpa))return [limpa]
  const partes=celulas.length?null:rotuloComNumero.exec(limpa)
  const nome=celulas[0]||partes?.[1]||''
  if(ehMetodoLaboratorialP6(nome))return []
  if(!nomeTabelaValido.test(nome)&&!reconhecerExameCatalogoP6(nome))return [limpa]
  const exato=campoExato(nome)
  const peloTitulo=campoDoTitulo(nome)
  const dados=celulas.length?(valorEmCelula.exec(celulas[indiceResultado]||'')||valorIsolado.exec(celulas[indiceResultado]||'')):valorComUnidade.exec(partes?.[2]||'')
  const absoluto=diferencial&&celulas.length?valorEmCelula.exec(celulas[indiceAbsoluto]||'')?.[1]:''
  const unidade=dados?.[2]?.replace(/^[\s(]+|[\s)]+$/g,'')||(indiceUnidade>=0?celulas[indiceUnidade]||'':'')
  const catalogado=reconhecerExameCatalogoP6(nome)
  const celula=celulas[indiceResultado]||''
  const medido=dados?.[1]||resultadoSorologia(nome,celula)||(catalogado&&celulas.length?valorResultadoCatalogoP6(celula,!exato):undefined)
  if(!medido&&!absoluto){
   if(celulas.length){
    if(celulas[indiceResultado]&&!/^[-–—]+$/.test(celulas[indiceResultado]))pendencias.add(exato?.[1]||nome)
    return []
   }
   return [limpa]
  }
  const rotulo=exato?.[1]||catalogado?.rotulo||(peloTitulo!==nome.toLocaleUpperCase('pt-BR')?LAB_FIELDS.find(([key])=>key===peloTitulo)?.[1]:undefined)||nome
  const percentual=Boolean(medido&&(diferencial||unidade==='%'))
  const valor=(medido||absoluto)+(percentual?'%':'')+(percentual&&absoluto?' ('+absoluto+')':'')
  const resultado=rotulo+': '+valor+(exato?.[0]==='creat'&&/^[µμu]mol\s*\/\s*l$/i.test(unidade)?' µmol/L':'')
  if(!exato&&!LAB_FIELDS.some(([,label])=>label===rotulo)&&!lipideosTabela.test(nome))extras.add(resultado)
  return [resultado]
 })
 return {texto:tratadas.join('\n'),extras,pendencias,identificada}
}

function linhasComResultados(linhas:string[],aceitarValorNaLinhaSeguinte=false){
 return linhas.flatMap((linha,indice)=>{
  if(metadado.test(linha)||metadadosExame.test(linha)||referencia.test(linha)||reconhecerExameCatalogoP6(linha))return []
  const direto=separarExameResultadoCatalogoP6(linha)
  const partes=rotulo.exec(linha)||rotuloComNumero.exec(linha)
  if(direto&&(!partes||direto.nome.length>partes[1].trim().length))return [{nome:direto.nome,valor:direto.resultado,indice}]
  if(!partes)return []
  const valor=partes[2].replace(/^:\s*/,'').trim()
  const proxima=linhas[indice+1]||''
  const primeiraMedida=valor||(aceitarValorNaLinhaSeguinte&&valorIsolado.test(proxima)?proxima:'')
  const campo=aceitarValorNaLinhaSeguinte&&campoExato(partes[1])?.[0]
  const seguinte=linhas[indice+(valor?1:2)]||''
  const absoluto=campo&&DIFERENCIAL.has(campo)&&/^\d+(?:[.,]\d+)*[ \t]*%$/.test(primeiraMedida)&&/^\d+(?:[.,]\d+)*\s*\/?\s*(?:mm[³3]|[µμu]L)$/i.test(seguinte)
  return [{nome:partes[1].trim(),valor:primeiraMedida+(absoluto?' ('+valorInicial.exec(seguinte)![1]+')':''),indice}]
 })
}

function lerHemograma(resultados:LinhaResultado[],pendencias:Set<string>){
 const values:LabValues={}
 for(const {nome,valor} of resultados){
  if(hemogramaObservacoes.test(nome)){
   if(valor)values.observacaoHemograma=[values.observacaoHemograma,valor].filter(Boolean).join(' | ')
   continue
  }
  const campo=campoExato(nome)
  if(!campo||!CAMPOS_HEMOGRAMA.has(campo[0]))continue
  const [key,label]=campo
  if(pendencias.has(label))continue
  const m=valorInicial.exec(valor)
  const depois=m?valor.slice(m[0].length):''
  if(!m||/^\s*(?:a\s+\d|[-–—]\s*\d)/i.test(depois)){pendencias.add(label);continue}
  const percentual=/^\s*%/.test(depois)
  const absoluto=percentual&&/^\s*%\s*(?:\(([\d.,]+)\)|([\d.,]+)(?=\s*\/\s*(?:mm[³3]|[µu]l)(?![\w³])|\s*$|\s+\d+(?:[.,]\d+)?\s*%))/i.exec(depois)
  const resultado=m[1]+(percentual?'%':'')+(absoluto?' ('+(absoluto[1]||absoluto[2])+')':'')
  if(values[key]&&values[key]!==resultado){
   delete values[key]
   pendencias.add(label)
   continue
  }
  values[key]=resultado
  if(DIFERENCIAL.has(key)&&percentual&&!absoluto)pendencias.add(label+' (contagem absoluta)')
 }
 return values
}

function lerResultadosAvulsos(linhas:string[],pendencias:Set<string>,extrasDaTabela:ReadonlySet<string>){
 const trechos=linhas.flatMap(l=>l.replace(/^(?:HEMOGRAMA|BIOQU[ÍI]MICA)\s*:\s*/i,'')
  .split(/\s+\/\s+(?=[.A-ZÀ-Ý][A-ZÀ-Ý0-9 .()+-]*?[ \t:]+(?:[<>≤≥+-]?\d|n[aã]o\s+reagente|reagente|negativo|positivo))/i))
 const resultados=linhasComResultados(trechos,true)
 const values=lerHemograma(resultados,pendencias)
 for(const {nome,valor} of resultados){
  const campo=campoExato(nome)
  const catalogado=reconhecerExameCatalogoP6(nome)
  if(catalogado&&!catalogado.campo){
   const resultado=valorResultadoCatalogoP6(valor,true)
   if(resultado!==undefined)guardar(values,catalogado.rotulo,resultado)
   continue
  }
  if(!campo){
   if(lipideosTabela.test(nome)||extrasDaTabela.has(nome+': '+valor)){
    const numero=valorInicial.exec(valor)?.[1]
    if(numero)guardar(values,lipideosTabela.test(nome)?campoDoTitulo(nome):nome.toLocaleUpperCase('pt-BR'),numero)
   }
   continue
  }
  const [key,label]=campo
  if(CAMPOS_HEMOGRAMA.has(key)||['eas','sorologias','ph','pco2','po2','baseExcess'].includes(key)||pendencias.has(label))continue
  const declarado=linhaResultado.exec(valor)?.[1]??valor
  const medida=valorInicial.exec(declarado)
  const resto=medida?declarado.slice(medida[0].length):''
  if(catalogado){const resultado=valorResultadoCatalogoP6(declarado);if(resultado!==undefined&&(!medida||resultado!==medida[1].replace(/\s/g,''))){guardar(values,key,resultado);continue}}
  if(!medida||/^\s*(?:\/\s*\d|(?:(?:mg\s*\/\s*dL|mEq\s*\/\s*L|%)\s*)?(?:a\s+\d|[-–—]\s*\d))/i.test(resto)){
   pendencias.add(label)
   continue
  }
  const valorExame=medida[1]+(key==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(resto)?' µmol/L':'')
  if(values[key]&&values[key]!==valorExame){
   delete values[key]
   pendencias.add(label)
  }else values[key]=valorExame
 }
 return values
}

function lerExames(titulo:string,linhas:string[],pendencias:Set<string>){
 const values:LabValues={}
 const hemo=cabecalhoHemograma.test(titulo)
 const inicioReferencias=hemo?-1:linhas.findIndex(l=>referencia.test(l))
 const cabecalho=inicioReferencias<0?linhas:linhas.slice(0,inicioReferencias)
 const resultados=linhasComResultados(cabecalho,hemo)
 const painel=paineis.find(p=>p.titulo.test(normalizar(titulo)))
 if(painel){
  const campos=resultados.flatMap(({nome,valor,indice})=>{
   const campo=painel.campos.find(([padrao])=>new RegExp('^'+padrao+'$').test(normalizar(nome)))?.[1]
   return campo?[{campo,valor:valorInicial.exec(valor)?.[1],indice}]:[]
  })
  const ultima=campos.at(-1)?.indice??linhas.length
  const avulsos=valorDaTabela(linhas,ultima+1)
  const faltam=campos.filter(c=>!c.valor).length
  let indice=0
  for(const c of campos){
   const valor=c.valor||(avulsos.length===faltam?avulsos[indice++]?.numero:'')
   if(valor)guardar(values,c.campo,valor)
  }
 }else if(campoDoTitulo(titulo)==='eas'||/^(?:urina rotina|urina tipo\s*[i1]|eas|sumario de urina)\b/.test(normalizar(titulo))){
  const eas=lerUrina(resultados)
  if(eas)values.eas=eas
 }else if(hemo){
  if(cabecalho.some(l=>linhaResultado.test(l)))pendencias.add('resultado sem exame identificado')
  return lerHemograma(resultados,pendencias)
 }else{
  const campo=campoDoTitulo(titulo)
  // Uma referência impressa antes do resultado não invalida um Resultado explícito.
  const declaracoes=linhas.flatMap((l,i)=>{const resultado=linhaResultado.exec(l);return resultado?[{i,valor:resultado[1]}]:[]})
  const linha=declaracoes[0]?.i??-1
  const nomeExame=LAB_FIELDS.find(([key])=>key===campo)?.[1]||titulo
  if(new Set(declaracoes.map(d=>d.valor||valorIsolado.exec(linhas[d.i+1]||'')?.[0]||'')).size>1){pendencias.add(nomeExame);return values}
  const declarado=linha>=0?declaracoes[0].valor:
   resultados.find(r=>campoDoTitulo(r.nome)===campo)?.valor||''
  const inline=valorInicial.exec(declarado)
  const colunas=linha>=0&&/^resultado[ \t]*\.{3,}/i.test(linhas[linha])
  const avulsos=linha>=0&&!declarado?valorDaTabela(colunas?linhas:linhas.slice(0,linha+2),linha+1):[]
  // Um valor sem o rótulo Resultado só é atribuível no início do exame,
  // acompanhado da unidade e sem outra medida concorrente.
  const primeira=cabecalho[0]||''
  const unida=unidadeIsolada.test(cabecalho[1]||'')?primeira+' '+cabecalho[1]:primeira
  const avulsoComUnidade=linha<0&&campoExato(titulo)&&valorDaTabela(cabecalho,0).length===1?valorIsolado.exec(unida):null
  const avulso=avulsos.length===1?avulsos[0]:avulsoComUnidade?.[2]?{numero:avulsoComUnidade[1],unidade:avulsoComUnidade[2]}:undefined
  const valor=inline&&!faixaAposValor.test(declarado.slice(inline[0].length))?inline[1]:avulso?.numero
  const unidade=inline?declarado.slice(inline[0].length):avulso?.unidade||''
  const catalogado=reconhecerExameCatalogoP6(titulo)
  const especifico=catalogado&&!ehMetodoLaboratorialP6(declarado)?valorResultadoCatalogoP6(declarado,true):undefined
  if(especifico!==undefined){
   guardar(values,campo,especifico+(campo==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(unidade)?' µmol/L':''))
  }else if(valor){
   guardar(values,campo,valor+(campo==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(unidade)?' µmol/L':''))
  }else{
   const resultado=qualitativo.exec(declarado)?.[0]
   if(resultado){
    if(campo==='sorologias')values.sorologias=titulo+' '+resultado
    else guardar(values,campo,resultado)
   }else if(linha>=0&&!/^(?:aguardando|pendente|em processamento|n[aã]o realizad[oa])\b/i.test(declarado))pendencias.add(nomeExame)
  }
  // Estes resultados pertencem ao mesmo exame/coleta, mesmo quando a faixa de
  // referência é impressa acima da linha Resultado.
  if(valor&&(campo==='tp'||campo==='ttpa')){
   for(const l of linhas){
    const m=/^(atividade|inr|r[aá]tio|rela[cç][aã]o)[ \t.:]*([<>≤≥]?[ \t]*[+-]?\d+(?:[.,]\d+)*)/i.exec(l)
    if(!m)continue
    const nome=normalizar(m[1])
    const k=nome==='inr'?'inr':nome==='atividade'&&campo==='tp'?'tpAtividade':campo==='ttpa'&&/^(ratio|relacao)$/.test(nome)?'ttpaRatio':undefined
    if(k)values[k]=m[2].replace(/\s/g,'')
   }
  }
 }
 return values
}

// Na cópia do PDF, vários pares nome/resultado podem vir na mesma linha.
// Exigir um nome seguido de medida evita separar unidades como mg/dL e /mm³.
const nomeComMedida=String.raw`(?:${titulosLaudo}|leuc[oó]citos totais|contagem de plaquetas|HM|SEG)(?:[ \t]+s[eé]ric[oa])?[ \t]*(?:\.{2,}[ \t]*)?[:=]?[ \t]*(?=[<>≤≥+-]?[ \t]*\d)`
const primeiraMedidaNaLinha=new RegExp('^'+nomeComMedida,'i')
const proximaMedidaNaLinha=new RegExp(String.raw`(?:[ \t]*[|;,/][ \t]*|[ \t]+)(?=(?:(?:HEMOGRAMA|BIOQU[ÍI]MICA|COAGULOGRAMA)[ \t]*:[ \t]*)?${nomeComMedida})`,'gi')
const grupoNaLinha=/^(?:HEMOGRAMA(?: COMPLETO)?|BIOQU[ÍI]MICA|COAGULOGRAMA)[ \t]*:[ \t]*/i
export function desdobrarMedidas(linha:string){
 const inicio=linha.trim().replace(grupoNaLinha,'')
 if(!primeiraMedidaNaLinha.test(inicio))return linha
 return inicio.split(proximaMedidaNaLinha).map(l=>l.replace(grupoNaLinha,'')).join('\n')
}

// Preserva a seção do analito. A linha de método não pode iniciar outro exame,
// nem consumir um Resultado ou uma data de coleta colados na mesma linha.
function marcarMetodos(texto:string){
 const linhas=texto.split('\n')
 let metodoVazio=false
 return linhas.map(linha=>{
  const l=linha.trim()
  if(!l)return linha
  const continuacao=metodoVazio
  metodoVazio=/^m[ée]todo(?:logia)?[\s.:=–—-]*$/i.test(l)
  if(/^(?:soro|plasma|sangue total|soro\s*\/\s*plasma)$/i.test(l))return 'Material: '+l
  const tecnica=ehMetodoLaboratorialP6(l)
  if(!tecnica&&!(continuacao&&nomeExameValido.test(l)&&!campoExato(l)&&!reconhecerExameCatalogoP6(l)
    &&!linhaResultado.test(l)&&!referencia.test(l)&&!historico.test(l)&&!metadado.test(l)&&!cabecalhoHemograma.test(l)))return linha
  const descricao=l.replace(/^m[ée]todo(?:logia)?\b[\s.:=–—-]*/i,'')
  const resultado=descricao.search(/\bresultado(?:\s+(?:obtido|atual))?(?=[\s.:=]|$)/i)
  if(resultado>=0&&linhaResultado.test(descricao.slice(resultado)))return 'Método: '+descricao.slice(0,resultado)+'\n'+descricao.slice(resultado)
  // Certos portais colam a técnica e a única medida na mesma linha.
  const medida=/^([A-ZÀ-Ý .()–—-]+?)\s+([<>≤≥+\d-].*)$/i.exec(descricao)
  if(medida&&ehMetodoLaboratorialP6(medida[1])&&!/\b(?:refer[eê]ncia|anterior|at[eé]|limite|controle|cut[- ]?off|inferior|superior)\b/i.test(medida[1])&&valorIsolado.exec(medida[2])?.[2])return 'Método: '+medida[1]+'\n'+medida[2]
  return 'Método: '+descricao
 }).join('\n')
}

/** Reassocia as colunas quando a cópia do PDF deixa os resultados abaixo dos rótulos. */
export function extrairLaudoPontilhado(texto:string,ano:number):ColetaLaudo[]|undefined{
 let textoLimpo=normalizarCalcioLaboratorioP6(texto).replace(/\r\n?|[\f\u2028\u2029]/g,'\n').replace(/[\u00a0\u202f]/g,' ').replace(/[\u200b\u2060\ufeff]/g,'').replace(/：/g,':').replace(/…/g,'...')
 const tabela=prepararTabelas(textoLimpo)
 textoLimpo=marcarMetodos(tabela.texto).replace(/\bdata[ \t]*(?:e|\/)[ \t]*hora[ \t]+d[ae][ \t]+coleta\b/gi,'Data da coleta')
  .replace(/^(\s*)\[([ \t]*(?:data[ \t]+d[ae][ \t]+)?coleta\b[^\]\n]+)\][ \t]*$/gim,'$1$2')
 textoLimpo=textoLimpo.replace(/(taxa[ \t]+de[ \t]+filtra[cç][aã]o)[ \t]*\n[ \t]*(glomerular)\b/gi,'$1 $2')
 // O PDF pode juntar rótulos e resultados na mesma linha ao colar.
 if(/\b(?:material|amostra|m[ée]todo|coleta|resultado(?:[ \t]+obtido)?)[ \t.:]+/i.test(textoLimpo)||/^\s*resultado\s*$/im.test(textoLimpo)){
  textoLimpo=normalizarSorologias(textoLimpo.replace(antesDoExame,'\n').replace(antesDaSecao,'\n').replace(resultadoAposEmissao,'$1\n'))
   .split('\n').map(l=>{
    const m=inicioMetadadosExame.exec(l)
    if(!m)return l
    const nome=tituloComMetadados(l.slice(0,m.index))
    return campoExato(nome)||cabecalhoHemograma.test(nome)?nome+'\n'+l.slice(m.index).trimStart():l
   }).join('\n')
 }
 const dataEHora=String.raw`(\d{1,2})(?:/|\.|-)(\d{1,2})(?:/|\.|-)(\d{4})(?!\d)(?:[ \t]*(?:[àa]s|[-–—,])?[ \t]*((?:[01]?\d|2[0-3]):[0-5]\d))?`
 // Listas copiadas com data no início e resultados na mesma linha.
 // Aqui não há cabeçalhos de material, liberação ou resultados anteriores.
 const dataDaLista=new RegExp(String.raw`^(?:(?:data[ \t]+d[ae][ \t]+)?coleta[ \t.:]*)?${dataEHora}[ \t]*:?[ \t]*(.*)$`,'i')
 const linhasLista=textoLimpo.split('\n').map(l=>l.trim()).filter(Boolean)
 if(dataDaLista.test(linhasLista[0]||'')&&!/\b(?:material|amostra|resultado|anteriores?|libera[cç][aã]o|refer[êe]ncia|gasometria|urina|EAS)\b/i.test(textoLimpo)){
  const listas:{date:string;horaColeta:string;linhas:string[]}[]=[]
  for(const l of linhasLista){
   const m=dataDaLista.exec(l)
   if(m){
    const [date,horaColeta]=dataDoBloco(m[1],m[2],m[3],m[4]||'')
    listas.push({date,horaColeta,linhas:[]})
   }
   const corpo=m?m[5]:l
   if(!corpo||/^(?:HEMOGRAMA(?: COMPLETO)?|BIOQU[ÍI]MICA|COAGULOGRAMA):?$/i.test(corpo))continue
   listas.at(-1)!.linhas.push(...desdobrarMedidas(corpo).split('\n'))
  }
  if(listas.every(b=>b.linhas.length&&b.linhas.every(l=>primeiraMedidaNaLinha.test(l)))){
   return listas.map(({date,horaColeta,linhas})=>{
    const pendencias=new Set<string>()
    const values=lerResultadosAvulsos(linhas,pendencias,tabela.extras)
    return {date,horaColeta,values,pendencias:[...pendencias,...tabela.pendencias]}
   })
  }
 }
 textoLimpo=textoLimpo.split('\n').map(desdobrarMedidas).join('\n')
 const padraoColeta=new RegExp(String.raw`\b(?:coleta|coletad[oa][ \t]+em)\b[ \t.:–—-]*[ \t]*(?:\n[ \t]*)?${dataEHora}`,'i')
 // Data geral só vale quando documentada antes dos resultados da seção.
 const coletaNoInicio=/^[ \t]*(?:data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+)?(?:coleta\b|coletad[oa][ \t]+em\b)/i
 const coletaUnica=(linhas:string[])=>{
  const datas=linhas.flatMap((l,i)=>{
   if(!coletaNoInicio.test(l)&&!/^[ \t]*(?:material|amostra|m[ée]todo)\b/i.test(l))return []
   const m=padraoColeta.exec(l+'\n'+(linhas[i+1]||''))
   return m?[m.slice(1,5).map(v=>v||'')]:[]
  })
  return new Set(datas.map(d=>d.join('|'))).size===1?datas[0]:undefined
 }
 const pontilhado=/^\s*data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+coleta[ \t:]*\.{3,}/im.test(textoLimpo)
   &&/^\s*material biol[oó]gico\b/im.test(textoLimpo)
 const padraoCabecalho=String.raw`^([^:\n]+)\n[ \t]*(?:data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+)?coleta[ \t.:]*[ \t]*(?:\n[ \t]*)?${dataEHora}[^\n]*`
 // Uma linha que já tem exame e valor não é o título do próximo resultado.
 // Em títulos extensos de sorologia, o 1/2 do HIV e o 4 da geração
 // são identificadores e não medidas do paciente.
 const tituloHiv=/^(?:anti[- ]?)?hiv\s*[- ]?(?:1\s*(?:e|[+\/&])\s*2|i\s*(?:e|[+\/&])\s*ii)\b/i
 const jaMedido=(l:string)=>primeiraMedidaNaLinha.test(l.trim())&&!tituloHiv.test(l.trim())&&!campoExato(l.trim())&&!reconhecerExameCatalogoP6(l.trim())
 const marcas=[...textoLimpo.matchAll(new RegExp(padraoCabecalho,'gim'))]
   .filter(m=>!jaMedido(m[1])&&!metadado.test(m[1].trim())&&!rodape.test(m[1].trim())&&(pontilhado||cabecalhoHemograma.test(m[1].trim())))
   .map(m=>({inicio:m.index!,fim:m.index!+m[0].length,titulo:m[1].trim(),dia:m[2],mes:m[3],anoColeta:m[4],hora:m[5]||''}))
 // No portal, Material e Método podem estar lado a lado com Coleta e Liberação.
 const cabecalhosPortal=/^[ \t]*([A-Z0-9À-Ý][^:\n]{1,99}?)(?:[ \t]*\n[ \t]*|[ \t]+)((?:material(?:[ \t]+biol[oó]gico)?|amostra)[ \t.:]+[^\n]*(?:\n[ \t]*(?:(?:m[ée]todo|coleta|libera[cç][aã]o)[ \t.:]|data[ \t]+d[ae][ \t]+coleta[ \t.:]|\d{1,2}\/\d{1,2}\/\d{4})[^\n]*)*)/gim
 for(const m of textoLimpo.matchAll(cabecalhosPortal)){
  const data=coletaUnica(m[2].split('\n'))
  if(marcas.some(x=>m.index!>=x.inicio&&m.index!<x.fim))continue
  const titulo=tituloComMetadados(m[1])
  if(jaMedido(titulo)||metadado.test(titulo)||rodape.test(titulo))continue
  // Nomes fora do catálogo também são exames; a data pode estar ausente.
  if(!nomeExameValido.test(titulo)&&!reconhecerExameCatalogoP6(titulo)&&campoDoTitulo(titulo)===titulo.toLocaleUpperCase('pt-BR')&&!cabecalhoHemograma.test(titulo))continue
  const resultadoInline=/\bresultado\s*[:=]/i.exec(m[2])
  marcas.push({inicio:m.index!,fim:resultadoInline?m.index!+m[0].lastIndexOf(m[2])+resultadoInline.index:m.index!+m[0].length,
   titulo,dia:data?.[0]||'',mes:data?.[1]||'',anoColeta:data?.[2]||'',hora:data?.[3]||''})
 }
 // Um título pode estar entre colchetes, na mesma linha da coleta ou separado do resultado por um cabeçalho de página.
 for(const m of textoLimpo.matchAll(/^[ \t]*(\[?[A-Z0-9À-Ý][^:\n]{0,99}?)[ \t]*:?[ \t]*$/gim)){
  const inicio=m.index!,titulo=tituloComMetadados(m[1])
  const campo=campoExato(titulo)
  if(jaMedido(titulo)||linhaResultado.test(titulo)||(!campo&&!reconhecerExameCatalogoP6(titulo)&&(!nomeExameValido.test(titulo)||metadado.test(titulo)||referencia.test(titulo)||historico.test(titulo)||rodape.test(titulo)))||marcas.some(x=>inicio>=x.inicio&&inicio<x.fim))continue
  const fim=inicio+m[0].length
  const depois=textoLimpo.slice(fim).split('\n').slice(1)
  const limite=depois.findIndex(l=>l.trim()&&!metadadosExame.test(l.trim())&&!rodape.test(l.trim())&&!metadado.test(l.trim()))
  const dados=depois.slice(0,limite<0?depois.length:limite)
  const cabecalho=dados.some(l=>metadadosExame.test(l.trim()))
  const primeira=limite<0?'':depois[limite].trim()
  const anterior=marcas.reduce<(typeof marcas)[number]|undefined>((ultimo,x)=>x.inicio<inicio&&(!ultimo||x.inicio>ultimo.inicio)?x:ultimo,undefined)
  if(campo&&CAMPOS_HEMOGRAMA.has(campo[0])&&anterior&&cabecalhoHemograma.test(anterior.titulo)&&!cabecalho&&!linhaResultado.test(primeira))continue
  const referenciaSorologia=referencia.test(primeira)&&tituloSorologia(titulo)
  if(!cabecalho&&!referenciaSorologia&&!linhaResultado.test(primeira)&&!((campo||reconhecerExameCatalogoP6(titulo))&&valorIsolado.exec(primeira)?.[2]))continue
  const data=coletaUnica(dados)
  marcas.push({inicio,fim,titulo,dia:data?.[0]||'',mes:data?.[1]||'',anoColeta:data?.[2]||'',hora:data?.[3]||''})
 }
 // Um hemograma completo pode começar em outra página sem repetir Coleta.
 for(const m of textoLimpo.matchAll(/^[ \t]*HEMOGRAMA(?:[ \t]+COMPLETO)?[ \t]*:?[ \t]*$/gim)){
  if(marcas.some(x=>m.index!>=x.inicio&&m.index!<x.fim))continue
  marcas.push({inicio:m.index!,fim:m.index!+m[0].length,titulo:'HEMOGRAMA',dia:'',mes:'',anoColeta:'',hora:''})
 }
 marcas.sort((a,b)=>a.inicio-b.inicio)
 for(const m of textoLimpo.matchAll(new RegExp(tituloTfg.source,'gim'))){
  const anterior=marcas.findLast(x=>x.inicio<=m.index!)
  if(anterior&&(m.index!<anterior.fim||campoDoTitulo(anterior.titulo)==='creat'))continue
  marcas.push({inicio:m.index!,fim:m.index!+m[0].length,titulo:'TFG',dia:'',mes:'',anoColeta:'',hora:''})
 }
 marcas.sort((a,b)=>a.inicio-b.inicio)
 const grupos:ColetaLaudo[]=[]
 const linhasDoBloco=(trecho:string)=>trecho.split('\n').map(l=>l.trim()).filter(l=>l&&(!metadado.test(l)||/^cnes\s*:/i.test(l))&&!rodape.test(l)&&!metadadosExame.test(l))
 const prefixo=textoLimpo.slice(0,marcas[0]?.inicio??textoLimpo.length)
 const trechoInicial=linhasDoBloco(prefixo)
 const fimInicial=trechoInicial.findIndex(l=>historico.test(l))
 const pendenciasIniciais=new Set<string>()
 const linhasIniciais=fimInicial<0?trechoInicial:trechoInicial.slice(0,fimInicial)
 // Sem marca de laudo, as linhas abreviadas e os exames livres seguem pelo leitor de texto corrido.
 const listaDeMedidas=linhasIniciais.length>0&&linhasIniciais.every(l=>primeiraMedidaNaLinha.test(l))&&(linhasIniciais.length>1||coletaUnica(prefixo.split('\n')))
 if(!marcas.length&&!tabela.identificada&&!listaDeMedidas&&!(linhasIniciais.some(jaMedido)&&linhasIniciais.some(l=>linhaResultado.test(l)))&&!linhasIniciais.some(l=>separarExameResultadoCatalogoP6(l)||/^(?:hem[aá]cias|hemoglobina|hemat[oó]crito|leuc[oó]citos)\s*:/i.test(l)))return
 const somenteReferencias=referencia.test(linhasIniciais[0]||'')&&!linhasIniciais.some(l=>cabecalhoHemograma.test(l))
 const avulsosIniciais=somenteReferencias?{}:lerResultadosAvulsos(linhasIniciais,pendenciasIniciais,tabela.extras)
 if(linhasIniciais.some(l=>linhaResultado.test(l)))pendenciasIniciais.add('resultado sem exame identificado')
 if(Object.keys(avulsosIniciais).length||pendenciasIniciais.size){
  const linhasPrefixo=prefixo.split('\n')
  const inicioResultados=linhasPrefixo.findIndex(l=>{const m=rotulo.exec(l.trim())||rotuloComNumero.exec(l.trim());return m&&(campoExato(m[1])||reconhecerExameCatalogoP6(m[1]))})
  const coleta=coletaUnica(linhasPrefixo.slice(0,inicioResultados<0?0:inicioResultados))
  const [date,horaColeta]=coleta?dataDoBloco(coleta[0],coleta[1],coleta[2],coleta[3]):['','']
  grupos.push({date,horaColeta,values:avulsosIniciais,pendencias:[...pendenciasIniciais]})
 }
 if(!marcas.length&&!grupos.length&&!tabela.identificada&&!somenteReferencias)return
 for(const [i,m] of marcas.entries()){
  const {titulo,dia,mes,anoColeta,hora}=m
  const trecho=textoLimpo.slice(m.fim,marcas[i+1]?.inicio??textoLimpo.length)
  const hemo=cabecalhoHemograma.test(titulo)
  const linhasOriginais=trecho.split('\n')
  const primeiroResultado=linhasOriginais.findIndex(l=>{
   const partes=rotulo.exec(l.trim())||rotuloComNumero.exec(l.trim())
   return partes&&campoExato(partes[1])&&valorInicial.test(partes[2])
  })
  const coletaHemo=!dia&&(hemo||i===0&&!Object.keys(avulsosIniciais).length)
   ? coletaUnica(linhasOriginais.slice(0,primeiroResultado<0?0:primeiroResultado))
      ?? (i===0?coletaUnica(prefixo.split('\n')):undefined)
   : undefined
  const [date,horaColeta]=coletaHemo?dataDoBloco(coletaHemo[0],coletaHemo[1],coletaHemo[2],coletaHemo[3]):dataDoBloco(dia,mes,anoColeta,hora)
  const corpo=linhasDoBloco(trecho).filter(l=>!cabecalhoHemograma.test(titulo)||!historicoNaLinha.test(l))
  const fim=corpo.findIndex(l=>historico.test(l))
  const linhas=fim<0?corpo:corpo.slice(0,fim)
  if(/^gasometria\b/i.test(titulo)){
   const medidas=linhas.map(l=>l.replace(/^BEb(?=\.)/i,'BE'))
   const gas=lerGasometria([titulo,...medidas].join('\n'),ano)
   const temGas=Object.values(gas.valores).some(Boolean)
   const pendencias=new Set<string>()
   const exames=lerResultadosAvulsos(medidas.filter(l=>/^ca(?:[ \t.:]|$)/i.test(l.trim())),pendencias,new Set())
   const values:LabValues=Object.fromEntries(Object.entries(exames).filter(([k])=>k.startsWith('calcio')))
   if(!temGas&&!Object.keys(values).length)continue
   const gasometrias=temGas?[{...gas,data:date}]:[]
   const grupo=horaColeta&&grupos.findLast(g=>g.date===date&&g.horaColeta===horaColeta)
   if(grupo&&!Object.keys(values).length)grupo.gasometrias=[...(grupo.gasometrias||[]),...gasometrias]
   else grupos.push({date,horaColeta,values,gasometrias,pendencias:[...pendencias]})
   continue
  }
  const pendencias=new Set<string>()
  const campo=campoDoTitulo(titulo)
  if(campo==='creat'&&(/\b(?:urina|urin[aá]ri[ao])\b/i.test(titulo)
     || /(?:^|[\n\t ])(?:material|amostra)(?: biol[oó]gic[oa])?[ \t.:–—-]*urina\b/i.test(textoLimpo.slice(m.inicio,m.fim)+trecho)))continue
  const tfgNaCreat=campo==='creat'?tituloTfg.exec(trecho):null
  const linhasCreat=tfgNaCreat?linhasDoBloco(trecho.slice(0,tfgNaCreat.index)):linhas
  const fimCreat=linhasCreat.findIndex(l=>historico.test(l))
  const values=lerExames(titulo,fimCreat<0?linhasCreat:linhasCreat.slice(0,fimCreat),pendencias)
  if(tfgNaCreat||campo==='tfg'&&!values.tfg){
   // No mesmo exame de creatinina, a TFG vem em uma seção própria, às vezes depois do histórico de CR.
   const secoes=tfgNaCreat?linhasDoBloco(trecho.slice(tfgNaCreat.index+tfgNaCreat[0].length)):linhas
   const candidato=secoes[0]?.replace(/^[.:\s]+/,'')||''
   const tfg=(tfgComUnidade.exec(candidato)||tfgSemUnidade.exec(candidato))?.[1]
   if(tfg){values.tfg=tfg.replace(/\s/g,'');pendencias.delete('TFG')}
   else if(tfgNaCreat)pendencias.add('TFG')
  }
  const pendenciasAvulsas=new Set<string>()
  const linhasAvulsas=campo==='tfg'?linhas.slice(1):linhas.filter(l=>{
   if(tabela.extras.has(l))return true
   const rotuloValor=rotulo.exec(l)||rotuloComNumero.exec(l)
   if(rotuloValor&&lipideosTabela.test(rotuloValor[1].trim()))return true
   const catalogado=rotuloValor&&reconhecerExameCatalogoP6(rotuloValor[1])
   if(catalogado&&!catalogado.campo&&catalogado.rotulo!==campo)return valorResultadoCatalogoP6(rotuloValor![2],true)!==undefined
   const exame=rotuloValor&&campoExato(rotuloValor[1])
   return exame&&exame[0]!==campo&&!(exame[0] in values)&&!pendencias.has(exame[1])&&valorInicial.test(rotuloValor[2])
  })
  const avulsos=lerResultadosAvulsos(linhasAvulsas,pendenciasAvulsas,tabela.extras)
  if(linhasAvulsas.some(l=>linhaResultado.test(l)))pendenciasAvulsas.add('resultado sem exame identificado')
  // Somente o título e as declarações deste exame, sem cabeçalho pessoal,
  // valores de referência ou medições de outra data.
  const trechosRevisao:TrechoRevisaoLabP6[]=[]
  if(!hemo&&(!Object.keys(values).length||pendencias.size)){
   const declarados=linhas.flatMap((l,j)=>{
    const m=linhaResultado.exec(l)
    if(!m)return []
    const valor=m[1]||valorIsolado.exec(linhas[j+1]||'')?.[0]||''
    return [('Resultado '+(valor||'sem valor')).slice(0,100)]
   })
   const rotulo=LAB_FIELDS.find(([k])=>k===campo)?.[1]||titulo
   const inicio=linhas.findIndex(l=>referencia.test(l))
   const medidas=declarados.length?declarados:linhas.slice(0,inicio<0?linhas.length:inicio).filter(l=>valorIsolado.test(l))
   if(!pendencias.size||pendencias.has(rotulo))trechosRevisao.push({rotulo,trecho:[titulo,...medidas.slice(0,4)].join(' · '),temDeclaracao:medidas.length>0})
  }
  if(!Object.keys(values).length&&!pendencias.size){
   const exame=campoExato(titulo)
   if(exame&&!linhas.some(l=>/^(?:resultado[ \t.:=]*)?(?:aguardando|pendente|em processamento|n[aã]o realizad[oa])\b/i.test(l))){
    grupos.push({date,horaColeta,values,pendencias:[exame[1]],trechosRevisao})
   }
   if(Object.keys(avulsos).length||pendenciasAvulsas.size)grupos.push({date:hemo?date:'',horaColeta:hemo?horaColeta:'',values:avulsos,pendencias:[...pendenciasAvulsas]})
   continue
  }
  const rotulos={
   ...(values.calcioIonico?{calcioIonico:'CA IÔNICO'}:{}),
   ...(values.lactato&&/\barterial\b/i.test(titulo)?{lactato:'LACTATO ARTERIAL'}:{}),
  }
  const ultimo=grupos.at(-1)
  const grupo=horaColeta&&ultimo?.date===date&&ultimo.horaColeta===horaColeta&&Object.keys(values).every(k=>k==='outrosExames'||!(k in ultimo.values))?ultimo:undefined
  if(grupo){
   const extras=[...(grupo.values.outrosExames||[]),...(values.outrosExames||[])]
   grupo.values={...grupo.values,...values,...(extras.length?{outrosExames:extras}:{})}
   grupo.rotulos={...grupo.rotulos,...rotulos}
   grupo.pendencias=[...(grupo.pendencias||[]),...pendencias]
   if(trechosRevisao.length)(grupo.trechosRevisao??=[]).push(...trechosRevisao)
  }else grupos.push({date,horaColeta,values,rotulos,pendencias:[...pendencias],...(trechosRevisao.length?{trechosRevisao}:{})})
  if(Object.keys(avulsos).length||pendenciasAvulsas.size){
   grupos.push({date:hemo?date:'',horaColeta:hemo?horaColeta:'',values:avulsos,pendencias:[...pendenciasAvulsas]})
  }
 }
 if(tabela.pendencias.size){
  if(grupos.length)grupos[0].pendencias=[...(grupos[0].pendencias||[]),...tabela.pendencias]
  else grupos.push({date:'',horaColeta:'',values:{},pendencias:[...tabela.pendencias]})
 }
 return grupos
}

function dataDoBloco(dia:string,mes:string,ano:string,hora:string){
 const candidata=[ano,mes.padStart(2,'0'),dia.padStart(2,'0')].join('-')
 const data=new Date(candidata+'T00:00:00Z')
 const date=Number.isFinite(data.getTime())&&data.toISOString().slice(0,10)===candidata?candidata:''
 return [date,date&&hora?hora.padStart(5,'0'):''] as const
}
