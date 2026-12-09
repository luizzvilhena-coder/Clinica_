import {LAB_FIELDS,type LabField,type LabValues} from './lab-history'
import {lerGasometria,type GasometriaImportada} from './gasometria'

type LinhaResultado = {nome:string; valor:string}
type ColetaLaudo = { date:string; horaColeta:string; values:LabValues; rotulos?:Partial<Record<LabField,string>>; gasometrias?:GasometriaImportada[]; pendencias?:string[] }

const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const numero=String.raw`[<>≤≥]?[ \t]*[+-]?\d+(?:[.,]\d+)*`
const valorIsolado=new RegExp(String.raw`^(${numero})(?:[ \t]*(\(?\s*(?:%|s(?:egundos?)?|mmHg|kPa|U\/?L|[mµμu]?(?:g|mol|Eq)\s*/\s*(?:dL|L|mL)|(?:/\s*)?mm[³3]|[µu]L)\s*\)?))?$`,'i')
const valorInicial=new RegExp('^('+numero+')')
const rotulo=/^(.+?)(?:[ \t]*\.{3,}[ \t]*:?|[ \t]*[:=]|[ \t]{2,}(?=[<>≤≥+\d-]))[ \t]*(.*)$/
const linhaResultado=/^resultado(?:[ \t]*\.{3,}[ \t]*:?|[ \t]*[:=]|[ \t]+(?=[<>≤≥+\d-])|$)[ \t]*(.*)$/i
const qualitativo=/^(?:n[aã]o\s+(?:reagente|detect[aá]vel)|reagente|positivo|negativo|indeterminado|detect[aá]vel|inconclusivo)\b/i
const rodape=/^(?:respons[aá]vel t[eé]cnic[oa]\b|unidade\s+|paciente\s*[:.]|dra?\.[ \t]*[A-ZÀ-Ý])/i
const metadado=/^(?:data e hora\b|coleta\b|libera[cç][aã]o\b|liberado eletronicamente\b|assinatura digital\b|material\b|m[ée]todo\b|cnes\b|cl[ií]nica\s|idade\s*[/.:]|filia[cç][aã]o\s*[.:]|solicitante\s*[.:]|(?:cadastro|emiss[aã]o)\s*[.:]|laudo\b|p[aá]gina\s*\d|_+|\d{1,2}\/\d{1,2}\/\d{4}\b)/i
const historico=/^resultados?\s+anteriores?\b/i
const referencia=/^(?:(?:valores?|intervalos?|faixas?)\s+de\s+)?refer[êe]ncias?\b/i
const cabecalhoHemograma=/^(?:hemograma|eritrograma|leucograma|plaquetograma)\b/i
const tituloTfg=/^taxa[ \t]+de[ \t]+filtra[cç][aã]o\s+glomerular\b/im
const tfgComUnidade=new RegExp(String.raw`^(${numero})[ \t]*ml[ \t]*\/[ \t]*min\b`,'i')
const tfgSemUnidade=new RegExp('^('+numero+')$')
const hemogramaObservacoes=/^observa[cç](?:[aã]o|[oõ]es)(?:\s+(?:do\s+hemograma|da\s+s[eé]rie\s+vermelha))?$/i
export const CAMPOS_HEMOGRAMA=new Set<LabField>(['hemacias','hb','ht','vcm','hcm','chcm','rdw','leuco','neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','bastonetes','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos','plaquetas','vpm','pdw','reticulocitos'])
const DIFERENCIAL=new Set<LabField>(['neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','bastonetes','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos'])
const nomesHemograma=LAB_FIELDS.filter(([key])=>CAMPOS_HEMOGRAMA.has(key)).map(([,,alias])=>alias.source).join('|')
const titulosLaudo=LAB_FIELDS.map(([,,alias])=>alias.source).join('|')
const antesDoExame=new RegExp(String.raw`[ \t]+(?=(?:\.?\s*(?:${nomesHemograma})[ \t]*[:=]|(?:${titulosLaudo}|hemograma|eritrograma|leucograma|plaquetograma)(?:[ \t]+(?:s[eé]ric[oa]|arterial|i[oô]nico))?[ \t]+material[ \t.:]+|taxa[ \t]+de[ \t]+filtra[cç][aã]o[ \t]+glomerular\b))`,'gi')
const antesDaSecao=/[ \t]+(?=(?:resultados?\s+anteriores?\b|resultados?[ \t]*[:=]|observa[cç](?:[aã]o|[oõ]es)\s*:|(?:valor(?:es)?|faixa(?:s)?)\s+de\s+refer[êe]ncia\b|(?:paciente|cadastro|emiss[aã]o)[ \t]*[.:]|p[aá]gina[ \t]+\d+|(?:leucograma|eritrograma|plaquetograma)[ \t]+valores\b|laudo[ \t]+[^\n:]{1,45}[ \t]+cadastro[ \t]*:|liberado eletronicamente\b|assinatura digital\b))/gi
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
 const nome=normalizar(titulo)
 if(/^colesterol total\b/.test(nome))return 'CT'
 if(/^colesterol hdl\b/.test(nome))return 'HDL'
 if(/^colesterol ldl\b/.test(nome))return 'LDL'
 if(/^triglicerideos?\b/.test(nome))return 'TG'
 if(/^acido latico arterial\b/.test(nome))return 'lactato'
 return LAB_FIELDS.find(([,,alias])=>alias.exec(titulo)?.index===0)?.[0]
   ?? LAB_FIELDS.find(([key,,alias])=>(key==='tgo'||key==='tgp')&&alias.test(titulo))?.[0]
   ?? titulo.toLocaleUpperCase('pt-BR')
}

function lerHemograma(resultados:LinhaResultado[],pendencias:Set<string>){
 const values:LabValues={}
 for(const {nome,valor} of resultados){
  if(hemogramaObservacoes.test(nome)){
   if(valor)values.observacaoHemograma=[values.observacaoHemograma,valor].filter(Boolean).join(' | ')
   continue
  }
  const rotuloExame=nome.replace(/^\.+\s*/,'')
  const campo=LAB_FIELDS.find(([key,,alias])=>CAMPOS_HEMOGRAMA.has(key)&&alias.exec(rotuloExame)?.[0].length===rotuloExame.length)
  if(!campo)continue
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

function lerExames(titulo:string,linhas:string[],pendencias:Set<string>){
 const values:LabValues={}
 const hemo=cabecalhoHemograma.test(titulo)
 const inicioReferencias=hemo?-1:linhas.findIndex(l=>referencia.test(l))
 const cabecalho=inicioReferencias<0?linhas:linhas.slice(0,inicioReferencias)
 const resultados=cabecalho.flatMap((l,indice)=>{
  if(metadado.test(l))return []
  const partes=rotulo.exec(l)
  return partes?[{nome:partes[1].trim(),valor:partes[2].replace(/^:\s*/,'').trim(),indice}]:[]
 })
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
 }else if(/^(?:urina rotina|urina tipo\s*[i1]|eas|sumario de urina)\b/.test(normalizar(titulo))){
  const eas=lerUrina(resultados)
  if(eas)values.eas=eas
 }else if(hemo){
  return lerHemograma(resultados,pendencias)
 }else{
  const campo=campoDoTitulo(titulo)
  const declaracoes=cabecalho.flatMap((l,i)=>{const resultado=linhaResultado.exec(l);return resultado?[{i,valor:resultado[1]}]:[]})
  const linha=declaracoes[0]?.i??-1
  const nomeExame=LAB_FIELDS.find(([key])=>key===campo)?.[1]||titulo
  if(new Set(declaracoes.map(d=>d.valor)).size>1){pendencias.add(nomeExame);return values}
  const declarado=linha>=0?declaracoes[0].valor:
   resultados.find(r=>campoDoTitulo(r.nome)===campo)?.valor||''
  const inline=valorInicial.exec(declarado)
  const colunas=linha>=0&&/^resultado[ \t]*\.{3,}/i.test(linhas[linha])
  const avulsos=linha>=0&&!declarado?valorDaTabela(colunas?linhas:cabecalho.slice(0,linha+2),linha+1):[]
  const avulso=avulsos.length===1?avulsos[0]:undefined
  const valor=inline&&!/^\s*(?:(?:mg\/dL|mEq\/L|%)\s*)?(?:a\s+\d|[-–—]\s*\d)/i.test(declarado.slice(inline[0].length))?inline[1]:avulso?.numero
  const unidade=inline?declarado.slice(inline[0].length):avulso?.unidade||''
  if(valor){
   guardar(values,campo,valor+(campo==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(unidade)?' µmol/L':''))
  }else{
   const resultado=qualitativo.exec(declarado)?.[0]
   if(resultado){
    if(campo==='sorologias')values.sorologias=titulo+' '+resultado
    else guardar(values,campo,resultado)
   }else if(linha>=0&&!/^(?:aguardando|pendente|em processamento|n[aã]o realizad[oa])\b/i.test(declarado))pendencias.add(nomeExame)
  }
 }
 return values
}

/** Reassocia as colunas quando a cópia do PDF deixa os resultados abaixo dos rótulos. */
export function extrairLaudoPontilhado(texto:string,ano:number):ColetaLaudo[]|undefined{
 let textoLimpo=texto.replace(/\r\n?|[\f\u2028\u2029]/g,'\n').replace(/[\u00a0\u202f]/g,' ').replace(/[\u200b\ufeff]/g,'')
 textoLimpo=textoLimpo.replace(/(taxa[ \t]+de[ \t]+filtra[cç][aã]o)[ \t]*\n[ \t]*(glomerular)\b/gi,'$1 $2')
 // O PDF pode juntar rótulos e resultados na mesma linha ao colar.
 if(/\bmaterial[ \t.:]+/i.test(textoLimpo)&&/\b(?:coleta[ \t.:]+|resultado[ \t]*:)/i.test(textoLimpo)){
  textoLimpo=textoLimpo.replace(antesDoExame,'\n').replace(antesDaSecao,'\n').replace(resultadoAposEmissao,'$1\n')
 }
 const dataEHora=String.raw`(\d{1,2})/(\d{1,2})/(\d{4})(?:[ \t]*(?:[àa]s|[-–])?[ \t]*((?:[01]?\d|2[0-3]):[0-5]\d))?`
 const padraoColeta=new RegExp(String.raw`\bcoleta[ \t.:]*[ \t]*(?:\n[ \t]*)?${dataEHora}`,'i')
 const pontilhado=/^\s*data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+coleta[ \t:]*\.{3,}/im.test(textoLimpo)
   &&/^\s*material biol[oó]gico\b/im.test(textoLimpo)
 const padraoCabecalho=String.raw`^([^:\n]+)\n[ \t]*(?:data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+)?coleta[ \t.:]*[ \t]*(?:\n[ \t]*)?${dataEHora}[^\n]*`
 const marcas=[...textoLimpo.matchAll(new RegExp(padraoCabecalho,'gim'))]
   .filter(m=>pontilhado||cabecalhoHemograma.test(m[1].trim()))
   .map(m=>({inicio:m.index!,fim:m.index!+m[0].length,titulo:m[1].trim(),dia:m[2],mes:m[3],anoColeta:m[4],hora:m[5]||''}))
 // No portal, Material e Método podem estar lado a lado com Coleta e Liberação.
 const cabecalhosPortal=/^[ \t]*([A-ZÀ-Ý][^:\n]{1,99}?)(?:[ \t]*\n[ \t]*|[ \t]+)(material(?:[ \t]+biol[oó]gico)?[ \t.:]+[^\n]*(?:\n[ \t]*(?:(?:m[ée]todo|coleta|libera[cç][aã]o)[ \t.:]|\d{1,2}\/\d{1,2}\/\d{4})[^\n]*)*)/gim
 for(const m of textoLimpo.matchAll(cabecalhosPortal)){
  const data=padraoColeta.exec(m[2])
  if(marcas.some(x=>m.index!>=x.inicio&&m.index!<x.fim))continue
  const titulo=m[1].trim()
  if(!data&&campoDoTitulo(titulo)===titulo.toLocaleUpperCase('pt-BR')&&!cabecalhoHemograma.test(titulo)&&!paineis.some(p=>p.titulo.test(normalizar(titulo))))continue
  const resultadoInline=/\bresultado\s*[:=]/i.exec(m[2])
  marcas.push({inicio:m.index!,fim:resultadoInline?m.index!+m[0].lastIndexOf(m[2])+resultadoInline.index:m.index!+m[0].length,
   titulo,dia:data?.[1]||'',mes:data?.[2]||'',anoColeta:data?.[3]||'',hora:data?.[4]||''})
 }
 const cabecalhoSemMaterial=/^[ \t]*([A-ZÀ-Ý][^:\n]{1,99})\n[ \t]*(?:(?:data[ \t]+d[ae][ \t]+)?coleta[ \t.:]+[^\n]*\n[ \t]*)?(?=resultado[ \t.:=]|resultado[ \t]*$)/gim
 for(const m of textoLimpo.matchAll(cabecalhoSemMaterial)){
  const titulo=m[1].trim()
  if(campoDoTitulo(titulo)===titulo.toLocaleUpperCase('pt-BR')||marcas.some(x=>m.index!>=x.inicio&&m.index!<x.fim))continue
  const data=padraoColeta.exec(m[0])
  marcas.push({inicio:m.index!,fim:m.index!+m[0].length,titulo,dia:data?.[1]||'',mes:data?.[2]||'',anoColeta:data?.[3]||'',hora:data?.[4]||''})
 }
 // Um hemograma completo pode começar em outra página sem repetir Coleta.
 for(const m of textoLimpo.matchAll(/^[ \t]*HEMOGRAMA[ \t]*:?[ \t]*$/gim)){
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
 const linhasDoBloco=(trecho:string)=>trecho.split('\n').map(l=>l.trim()).filter(l=>l&&(!metadado.test(l)||/^cnes\s*:/i.test(l))&&!rodape.test(l))
 const trechoInicial=linhasDoBloco(textoLimpo.slice(0,marcas[0]?.inicio??textoLimpo.length))
 const fimInicial=trechoInicial.findIndex(l=>historico.test(l))
 const pendenciasIniciais=new Set<string>()
 const hemograma=lerExames('HEMOGRAMA',fimInicial<0?trechoInicial:trechoInicial.slice(0,fimInicial),pendenciasIniciais)
 // O portal pode começar direto no eritrograma, com apenas a data de cadastro no rodapé.
 if(hemograma.hb&&(hemograma.ht||hemograma.leuco||hemograma.plaquetas)){
  const coletaInicial=trechoInicial.length?textoLimpo.slice(0,marcas[0]?.inicio).split('\n').find(l=>/^\s*(?:data (?:e hora )?d[ae] )?coleta[ \t.:]/i.test(l)):undefined
  const coleta=coletaInicial&&padraoColeta.exec(coletaInicial)
  const [date,horaColeta]=coleta?dataDoBloco(coleta[1],coleta[2],coleta[3],coleta[4]||''):['','']
  grupos.push({date,horaColeta,values:hemograma,pendencias:[...pendenciasIniciais]})
 }
 if(!marcas.length&&!grupos.length)return
 for(const [i,m] of marcas.entries()){
  const {titulo,dia,mes,anoColeta,hora}=m
  const [date,horaColeta]=dataDoBloco(dia,mes,anoColeta,hora)
  const trecho=textoLimpo.slice(m.fim,marcas[i+1]?.inicio??textoLimpo.length)
  const corpo=linhasDoBloco(trecho)
  const fim=corpo.findIndex(l=>historico.test(l))
  const linhas=fim<0?corpo:corpo.slice(0,fim)
  if(/^gasometria\b/i.test(titulo)){
   const medidas=linhas.map(l=>l.replace(/^BEb(?=\.)/i,'BE'))
   const gas=lerGasometria([titulo,...medidas].join('\n'),ano)
   if(!Object.values(gas.valores).some(Boolean))continue
   const gasometria={...gas,data:date}
   const grupo=horaColeta&&grupos.findLast(g=>g.date===date&&g.horaColeta===horaColeta)
   if(grupo)grupo.gasometrias=[...(grupo.gasometrias||[]),gasometria]
   else grupos.push({date,horaColeta,values:{},gasometrias:[gasometria]})
   continue
  }
  const pendencias=new Set<string>()
  const campo=campoDoTitulo(titulo)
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
  if(!Object.keys(values).length&&!pendencias.size)continue
  const rotulos={
   ...(values.calcio&&/^calcio ionico\b/.test(normalizar(titulo))?{calcio:'CA IÔNICO'}:{}),
   ...(values.lactato&&/\barterial\b/i.test(titulo)?{lactato:'LACTATO ARTERIAL'}:{}),
  }
  const ultimo=grupos.at(-1)
  const grupo=horaColeta&&ultimo?.date===date&&ultimo.horaColeta===horaColeta&&Object.keys(values).every(k=>k==='outrosExames'||!(k in ultimo.values))?ultimo:undefined
  if(grupo){
   const extras=[...(grupo.values.outrosExames||[]),...(values.outrosExames||[])]
   grupo.values={...grupo.values,...values,...(extras.length?{outrosExames:extras}:{})}
   grupo.rotulos={...grupo.rotulos,...rotulos}
   grupo.pendencias=[...(grupo.pendencias||[]),...pendencias]
  }else grupos.push({date,horaColeta,values,rotulos,pendencias:[...pendencias]})
 }
 return grupos
}

function dataDoBloco(dia:string,mes:string,ano:string,hora:string){
 const candidata=[ano,mes.padStart(2,'0'),dia.padStart(2,'0')].join('-')
 const data=new Date(candidata+'T00:00:00Z')
 const date=Number.isFinite(data.getTime())&&data.toISOString().slice(0,10)===candidata?candidata:''
 return [date,date&&hora?hora.padStart(5,'0'):''] as const
}
