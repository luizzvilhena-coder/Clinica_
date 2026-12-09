import {LAB_FIELDS,type LabField,type LabValues} from './lab-history'
import {lerGasometria,type GasometriaImportada} from './gasometria'

type LinhaResultado = {nome:string; valor:string}
type ColetaLaudo = { date:string; horaColeta:string; values:LabValues; rotulos?:Partial<Record<LabField,string>>; gasometrias?:GasometriaImportada[] }

const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const numero=String.raw`[<>≤≥]?[ \t]*[+-]?\d+(?:[.,]\d+)*`
const valorIsolado=new RegExp(String.raw`^(${numero})(?:[ \t]*(\(?\s*(?:%|s(?:egundos?)?|mmHg|kPa|U\/?L|[mµμu]?(?:g|mol|Eq)\s*/\s*(?:dL|L|mL)|(?:/\s*)?mm[³3]|[µu]L)\s*\)?))?$`,'i')
const valorInicial=new RegExp('^('+numero+')')
const rotulo=/^(.+?)(?:[ \t]*\.{3,}[ \t]*:?|[ \t]*[:=]|[ \t]{2,}(?=[<>≤≥+\d-]))[ \t]*(.*)$/
const linhaResultado=/^resultado(?:[ \t]*\.{3,}[ \t]*:?|[ \t]*[:=]|[ \t]+(?=[<>≤≥+\d-])|$)[ \t]*(.*)$/i
const qualitativo=/^(?:n[aã]o\s+(?:reagente|detect[aá]vel)|reagente|positivo|negativo|indeterminado|detect[aá]vel|inconclusivo)\b/i
const rodape=/^(?:respons[aá]vel t[eé]cnic[oa]\b|unidade\s+|paciente\s*[:.]|dra?\.[ \t]*[A-ZÀ-Ý])/i
const metadado=/^(?:data e hora\b|liberado eletronicamente\b|material biol[oó]gico\b|m[ée]todo\b|cnes\b|cl[ií]nica\s|\d{1,2}\/\d{1,2}\/\d{4}\b)/i
const tfgNoLaudo=/^taxa de filtra[cç][aã]o\s+glomerular[ \t.:]*(?:\n[ \t]*)?(?:resultado[ \t.:]+)?([<>≤≥]?[ \t]*\d+(?:[.,]\d+)?)[ \t]*ml[ \t]*\/[ \t]*min\b/im
export const CAMPOS_HEMOGRAMA=new Set<LabField>(['hemacias','hb','ht','vcm','hcm','chcm','rdw','leuco','neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','bastonetes','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos','plaquetas','vpm','pdw','reticulocitos'])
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

function lerExames(titulo:string,linhas:string[]){
 const values:LabValues={}
 const inicioReferencias=linhas.findIndex(l=>/^(?:(?:valores?|intervalos?|faixas?)\s+de\s+)?refer[êe]ncias?\b/i.test(l))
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
 }else if(/^\s*(?:hemograma|eritrograma|leucograma|plaquetograma)\b/i.test(titulo)){
  for(const {nome,valor} of resultados){
   const rotuloExame=nome.replace(/^\.+\s*/,'')
   const campo=LAB_FIELDS.find(([key,,alias])=>CAMPOS_HEMOGRAMA.has(key)&&alias.exec(rotuloExame)?.index===0)?.[0]
   const m=valorInicial.exec(valor)
   if(!campo||!m)continue
   const depois=valor.slice(m[0].length)
   const percentual=/^\s*%/.test(depois)
   const diferencial=percentual&&/^\s*%\s*(?:\(([\d.,]+)\)|([\d.,]+)\s*\/\s*mm[³3])/i.exec(depois)
   values[campo]=m[1]+(percentual?'%':'')+(diferencial?' ('+(diferencial[1]||diferencial[2])+')':'')
  }
 }else{
  const campo=campoDoTitulo(titulo)
  const linha=cabecalho.findIndex(l=>linhaResultado.test(l))
  const declarado=linha>=0?linhaResultado.exec(linhas[linha])![1]:
   resultados.find(r=>campoDoTitulo(r.nome)===campo)?.valor||''
  const inline=valorInicial.exec(declarado)
  const avulsos=linha>=0&&!declarado?valorDaTabela(linhas,linha+1):[]
  const avulso=avulsos.length===1?avulsos[0]:undefined
  const valor=inline?.[1]||avulso?.numero
  const unidade=inline?declarado.slice(inline[0].length):avulso?.unidade||''
  if(valor){
   guardar(values,campo,valor+(campo==='creat'&&/^\s*[µμu]mol\s*\/\s*l\b/i.test(unidade)?' µmol/L':''))
  }else{
   const resultado=qualitativo.exec(declarado)?.[0]
   if(resultado){
    if(campo==='sorologias')values.sorologias=titulo+' '+resultado
    else guardar(values,campo,resultado)
   }
  }
 }
 return values
}

/** Reassocia as colunas quando a cópia do PDF deixa os resultados abaixo dos rótulos. */
export function extrairLaudoPontilhado(texto:string,ano:number):ColetaLaudo[]|undefined{
 const textoLimpo=texto.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ')
 const dataEHora=String.raw`(\d{1,2})/(\d{1,2})/(\d{4})(?:[ \t]*(?:[àa]s|[-–])?[ \t]*((?:[01]?\d|2[0-3]):[0-5]\d))?`
 const padraoColeta=new RegExp(String.raw`\bcoleta[ \t.:]*\s*${dataEHora}`,'i')
 const pontilhado=/^\s*data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+coleta[ \t:]*\.{3,}/im.test(textoLimpo)
   &&/^\s*material biol[oó]gico\b/im.test(textoLimpo)
 const marcas=pontilhado?[...textoLimpo.matchAll(new RegExp(String.raw`^([^\n]+)\n[ \t]*data(?:[ \t]+e[ \t]+hora)?[ \t]+d[ae][ \t]+coleta[ \t.:]*${dataEHora}[^\n]*`,'gim'))]
   .map(m=>({inicio:m.index!,fim:m.index!+m[0].length,titulo:m[1],dia:m[2],mes:m[3],anoColeta:m[4],hora:m[5]||''})):[]
 // No portal, Material e Método podem estar lado a lado com Coleta e Liberação.
 const cabecalhosPortal=/^[ \t]*([A-ZÀ-Ý][^:\n]{1,99}?)(?:[ \t]*\n[ \t]*|[ \t]+)(material(?:[ \t]+biol[oó]gico)?[ \t.:]+[^\n]*(?:\n[ \t]*(?:(?:m[ée]todo|coleta|libera[cç][aã]o)[ \t.:]|\d{1,2}\/\d{1,2}\/\d{4})[^\n]*)*)/gim
 for(const m of textoLimpo.matchAll(cabecalhosPortal)){
  const data=padraoColeta.exec(m[2])
  if(!data||marcas.some(x=>m.index!>=x.inicio&&m.index!<x.fim))continue
  const resultadoInline=/\bresultado\s*[:=]/i.exec(m[2])
  marcas.push({inicio:m.index!,fim:resultadoInline?m.index!+m[0].lastIndexOf(m[2])+resultadoInline.index:m.index!+m[0].length,
   titulo:m[1],dia:data[1],mes:data[2],anoColeta:data[3],hora:data[4]||''})
 }
 if(!marcas.length)return
 marcas.sort((a,b)=>a.inicio-b.inicio)
 const grupos:ColetaLaudo[]=[]
 const trechoInicial=textoLimpo.slice(0,marcas[0].inicio).split('\n').map(l=>l.trim())
 const fimInicial=trechoInicial.findIndex(l=>/^(?:liberado eletronicamente|assinatura digital|resultados? anteriores?)\b/i.test(l)||rodape.test(l))
 const hemograma=lerExames('HEMOGRAMA',fimInicial<0?trechoInicial:trechoInicial.slice(0,fimInicial))
 // O portal pode começar direto no eritrograma, com apenas a data de cadastro no rodapé.
 if(hemograma.hb&&(hemograma.ht||hemograma.leuco||hemograma.plaquetas)){
  grupos.push({date:'',horaColeta:'',values:hemograma})
 }
 for(const [i,m] of marcas.entries()){
  const {titulo,dia,mes,anoColeta,hora}=m
  const date=[anoColeta,mes.padStart(2,'0'),dia.padStart(2,'0')].join('-')
  const horaColeta=hora?hora.padStart(5,'0'):''
  const data=new Date(date+'T00:00:00Z')
  if(!Number.isFinite(data.getTime())||data.toISOString().slice(0,10)!==date)continue
  const corpo=textoLimpo.slice(m.fim,marcas[i+1]?.inicio??textoLimpo.length).split('\n').map(l=>l.trim()).filter(Boolean)
  const fim=corpo.findIndex(l=>rodape.test(l)||/^resultados? anteriores?\b/i.test(l))
  const linhas=fim<0?corpo:corpo.slice(0,fim)
  if(/^gasometria\b/i.test(titulo)){
   const medidas=linhas.map(l=>l.replace(/^BEb(?=\.)/i,'BE'))
   const gas=lerGasometria([titulo+' '+dia+'/'+mes+'/'+anoColeta,...medidas].join('\n'),ano)
   if(!Object.values(gas.valores).some(Boolean))continue
   const grupo=grupos.find(g=>g.date===date&&g.horaColeta===horaColeta)
   if(grupo)grupo.gasometrias=[...(grupo.gasometrias||[]),gas]
   else grupos.push({date,horaColeta,values:{},gasometrias:[gas]})
   continue
  }
  const values=lerExames(titulo.trim(),linhas)
  if(values.creat){
   // A TFG pode vir depois dos resultados anteriores da creatinina, na mesma seção.
   const fimSecao=corpo.findIndex(l=>rodape.test(l)||/^liberado eletronicamente\b/i.test(l))
   const tfg=tfgNoLaudo.exec((fimSecao<0?corpo:corpo.slice(0,fimSecao)).join('\n'))?.[1]
   if(tfg)values.tfg=tfg.replace(/\s/g,'')
  }
  if(!Object.keys(values).length)continue
  const rotulos={
   ...(values.calcio&&/^calcio ionico\b/.test(normalizar(titulo))?{calcio:'CA IÔNICO'}:{}),
   ...(values.lactato&&/\barterial\b/i.test(titulo)?{lactato:'LACTATO ARTERIAL'}:{}),
  }
  const grupo=grupos.find(g=>g.date===date&&g.horaColeta===horaColeta&&Object.keys(values).every(k=>k==='outrosExames'||!(k in g.values)))
  if(grupo){
   const extras=[...(grupo.values.outrosExames||[]),...(values.outrosExames||[])]
   grupo.values={...grupo.values,...values,...(extras.length?{outrosExames:extras}:{})}
   grupo.rotulos={...grupo.rotulos,...rotulos}
  }else grupos.push({date,horaColeta,values,rotulos})
 }
 return grupos
}
