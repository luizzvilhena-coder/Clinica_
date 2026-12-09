import {LAB_FIELDS,type LabField,type LabValues} from './lab-history'
import {lerGasometria,type GasometriaImportada} from './gasometria'

type LinhaResultado = {nome:string; valor:string}
type ColetaLaudo = { date:string; horaColeta:string; values:LabValues; rotulos?:Partial<Record<LabField,string>>; gasometrias?:GasometriaImportada[] }

const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const numero=String.raw`[<>≤≥]?[ \t]*[+-]?\d+(?:[.,]\d+)*`
const valorIsolado=new RegExp(String.raw`^(${numero})(?:[ \t]*(\(?\s*(?:%|s(?:egundos?)?|mmHg|kPa|U\/?L|[mµμu]?(?:g|mol|Eq)\s*/\s*(?:dL|L|mL)|(?:/\s*)?mm[³3]|[µu]L)\s*\)?))?$`,'i')
const valorInicial=new RegExp('^('+numero+')')
const rotulo=/^(.+?)\.{3,}\s*(.*)$/
const rodape=/^(?:respons[aá]vel t[eé]cnic[oa]\b|unidade\s+|paciente\s*[:.]|dra?\.[ \t]*[A-ZÀ-Ý])/i
const metadado=/^(?:data e hora\b|liberado eletronicamente\b|material biol[oó]gico\b|m[ée]todo\b|cnes\b|cl[ií]nica\s|\d{1,2}\/\d{1,2}\/\d{4}\b)/i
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
 const resultados=linhas.flatMap((l,indice)=>{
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
   const campo=LAB_FIELDS.find(([, ,alias])=>alias.exec(nome)?.index===0)?.[0]
   const m=valorInicial.exec(valor)
   if(!campo||!m)continue
   const percentual=/^\s*%/.test(valor.slice(m[0].length))
   const diferencial=percentual&&/^\s*%\s*(\([\d.,]+\))/.exec(valor.slice(m[0].length))
   values[campo]=m[1]+(percentual?'%':'')+(diferencial?' '+diferencial[1]:'')
  }
 }else{
  const linha=linhas.findIndex(l=>/^resultado\.{3,}/i.test(l))
  if(linha>=0){
   const inline=valorInicial.exec((rotulo.exec(linhas[linha])?.[2]||'').replace(/^:\s*/,''))
   const avulsos=valorDaTabela(linhas,linha+1)
   const valor=inline?.[1]||(avulsos.length===1?avulsos[0].numero:'')
   if(valor)guardar(values,campoDoTitulo(titulo),valor)
  }
 }
 return values
}

/** Reassocia as colunas quando a cópia do PDF deixa os resultados abaixo dos rótulos. */
export function extrairLaudoPontilhado(texto:string,ano:number):ColetaLaudo[]|undefined{
 const textoLimpo=texto.replace(/\r\n?/g,'\n').replace(/[\u00a0\u202f]/g,' ')
 const marcas=[...textoLimpo.matchAll(/^([^\n]+)\n[ \t]*data e hora de coleta\s*:?\.{3,}[ \t]*(\d{2})\/(\d{2})\/(\d{4})[ \t]+(\d{2}:\d{2})[^\n]*/gim)]
 if(!marcas.length||!/^material biol[oó]gico\b/im.test(textoLimpo))return
 const grupos:ColetaLaudo[]=[]
 for(const [i,m] of marcas.entries()){
  const [,titulo,dia,mes,anoColeta,horaColeta]=m
  const date=[anoColeta,mes,dia].join('-')
  const data=new Date(date+'T00:00:00Z')
  if(!Number.isFinite(data.getTime())||data.toISOString().slice(0,10)!==date)continue
  const corpo=textoLimpo.slice(m.index+m[0].length,marcas[i+1]?.index??textoLimpo.length).split('\n').map(l=>l.trim()).filter(Boolean)
  const fim=corpo.findIndex(l=>rodape.test(l))
  const linhas=fim<0?corpo:corpo.slice(0,fim)
  if(/^gasometria\b/i.test(titulo)){
   const historico=linhas.findIndex(l=>/^resultados? anteriores?\b/i.test(l))
   const medidas=(historico<0?linhas:linhas.slice(0,historico)).map(l=>l.replace(/^BEb(?=\.)/i,'BE'))
   const gas=lerGasometria([titulo+' '+dia+'/'+mes+'/'+anoColeta,...medidas].join('\n'),ano)
   if(!Object.values(gas.valores).some(Boolean))continue
   const grupo=grupos.find(g=>g.date===date&&g.horaColeta===horaColeta)
   if(grupo)grupo.gasometrias=[...(grupo.gasometrias||[]),gas]
   else grupos.push({date,horaColeta,values:{},gasometrias:[gas]})
   continue
  }
  const values=lerExames(titulo.trim(),linhas)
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
