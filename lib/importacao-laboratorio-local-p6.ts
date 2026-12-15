import {LAB_FIELDS,type LabField} from './lab-history'
import {CATALOGO_IMPORTACAO_LABORATORIO_P6} from './catalogo-importacao-laboratorio-p6'
import {aplicarAliasesLaboratorioP6,type AliasClinicoP6} from './dicionario-clinico-p6'
import {separarLabGasoP6,temResultadosLabGasoP6,textoResumoLabGasoP6,type BlocoLabGasoP6} from './laboratorio-gasometria-p6'

// Uma seção do laudo não é uma nova coleta. A data e o horário só podem
// completar trechos da mesma colagem quando há um único destino possível.
function reunirColetas(blocos:BlocoLabGasoP6[]){
 const datas=new Set(blocos.map(b=>b.date).filter(Boolean))
 const dataUnica=datas.size===1?[...datas][0]:''
 const horas=new Map<string,Set<string>>()
 for(const b of blocos){
  const data=b.date||dataUnica
  if(!horas.has(data))horas.set(data,new Set())
  if(b.horaColeta)horas.get(data)!.add(b.horaColeta)
 }
 const grupos=new Map<string,BlocoLabGasoP6[]>()
 for(const b of blocos){
  const data=b.date||dataUnica
  const horarios=horas.get(data)!
  const hora=b.horaColeta||(horarios.size===1?[...horarios][0]:'')
  const ambiguo=(!data&&datas.size>1)||(!hora&&horarios.size>1)
  const chave=ambiguo?b.id:data+'|'+hora
  const grupo=grupos.get(chave)||[]
  grupo.push(b)
  grupos.set(chave,grupo)
 }
 return [...grupos.values()].flatMap(partes=>{
  if(partes.length===1)return partes
  // Não sobrescrever dois controles do mesmo exame, mesmo sem horário.
  const vistos=new Set<string>()
  for(const b of partes){
   const chaves=Object.keys(b.values).filter(c=>c!=='outrosExames')
   for(const e of b.values.outrosExames||[])chaves.push('extra:'+e.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase())
   if(b.gasometrias?.length)chaves.push('gasometria')
   for(const chave of chaves){
    if(vistos.has(chave))return partes
    vistos.add(chave)
   }
  }
  const date=partes.find(b=>b.date)?.date||''
  const horaColeta=partes.find(b=>b.horaColeta)?.horaColeta||''
  const unico:BlocoLabGasoP6={...partes[0],date,horaColeta,values:{},rotulos:{},pendencias:[...new Set(partes.flatMap(b=>b.pendencias||[]))]}
  const trechos=partes.flatMap(b=>b.trechosRevisao||[])
  if(trechos.length)unico.trechosRevisao=trechos
  for(const b of partes){
   const {outrosExames,...valores}=b.values
   Object.assign(unico.values,valores)
   if(outrosExames?.length)(unico.values.outrosExames??=[]).push(...outrosExames)
   Object.assign(unico.rotulos!,b.rotulos)
   if(b.gasometrias?.length)unico.gasometrias=b.gasometrias.map(g=>({...g,data:date,horaColeta}))
  }
  unico.text=textoResumoLabGasoP6(unico,true)
  return [unico]
 })
}

// Horários diferentes permanecem separados até o usuário confirmar que
// pertencem à mesma coleta. Nunca escolher um dos horários por conta própria.
export function juntarColetaRevisadaP6(blocos:BlocoLabGasoP6[]){
 if(blocos.length<2||blocos.some(b=>b.gasometrias?.length||!temResultadosLabGasoP6(b)))return
 if(new Set(blocos.map(b=>b.date).filter(Boolean)).size!==1)return
 const reunidos=reunirColetas(blocos.map(b=>({...b,horaColeta:''})))
 return reunidos.length===1?reunidos[0]:undefined
}

export function pareceLaudoLaboratorialLocalP6(texto:string){
 if(/^\s*(?:#\s*)?(?:HDA|EVOLU[CÇ][AÃ]O|ADMISS[AÃ]O|CONDUTAS?)\s*:/im.test(texto))return false
 return /\b(?:coleta|libera[cç][aã]o|valores? de refer[êe]ncia)\b/i.test(texto)&&/\b(?:hemograma|hemoglobina|creatinina|gasometria|leuc[oó]citos|ureia|resultado)\b/i.test(texto)
  ||/^[ \t]*[A-ZÀ-Ý][^:\n]{1,99}\n(?:[ \t]*\n)*[ \t]*resultado[ \t.:=]+/im.test(texto)
}

/** Leitura no próprio app: sem chave, cobrança ou envio do laudo a serviços de IA. */
export function lerLaboratorioLocalP6(original:string,aliases:readonly AliasClinicoP6[]=[],ano?:number){
 if(!original.trim())throw Error('Cole o laudo antes de ler os exames.')
 if(original.length>100000)throw Error('O laudo excede 100.000 caracteres. Divida-o em partes.')
 const texto=aplicarAliasesLaboratorioP6(original,aliases)
 const coletas=separarLabGasoP6(texto,ano??Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'America/Belem'}).format(new Date())))
 const pendencias=[...new Set(coletas.flatMap(b=>b.pendencias||[]))]
 // Não descartar um exame pendente ao reunir os painéis da mesma coleta.
 const temLeitura=coletas.some(temResultadosLabGasoP6)
 const blocos=reunirColetas(coletas.filter(b=>temResultadosLabGasoP6(b)||
   (b.pendencias?.length&&(temLeitura||b.trechosRevisao?.some(t=>t.temDeclaracao)))))
 if(!blocos.length)throw Error('Nenhum resultado do paciente foi reconhecido. O texto original foi preservado; confira os nomes e resultados antes de tentar novamente.')
 return {blocos,pendencias}
}

const nomesRevisao:Partial<Record<LabField,string>>={
 creat:'Creatinina',magnesio:'Magnésio',potassio:'Potássio',pcr:'Proteína C reativa',ureia:'Ureia',
 sodio:'Sódio',hb:'Hemoglobina',ht:'Hematócrito',leuco:'Leucócitos',plaquetas:'Plaquetas',hemacias:'Hemácias',
 linfocitos:'Linfócitos',neutrofilos:'Neutrófilos',monocitos:'Monócitos',basofilos:'Basófilos',eosinofilos:'Eosinófilos',
 tfg:'Taxa de filtração glomerular',vpm:'Volume plaquetário médio',inr:'Razão normalizada internacional'
}
const quantitativos=new Set<LabField>(['creat','magnesio','potassio','pcr','ureia','sodio','cloro','fosforo','hb','leuco','plaquetas','glicose','albumina','tgo','tgp','ferritina','inr','amilase','lipase'])
export function examesParaConferirP6(b:BlocoLabGasoP6){
 return [...new Set(b.pendencias)].map(rotulo=>{
  const [campo,sigla]=LAB_FIELDS.find(([,label])=>label===rotulo.replace(/ \(contagem absoluta\)$/,''))||[]
  const nome=campo&&(nomesRevisao[campo]||CATALOGO_IMPORTACAO_LABORATORIO_P6.find(e=>e.campo===campo)?.nome)
  const trechos=b.trechosRevisao?.filter(t=>t.rotulo===rotulo).map(t=>t.trecho)||[]
  const entrada=campo&&sigla===rotulo&&quantitativos.has(campo)&&!b.values[campo]?campo:undefined
  return {rotulo,nome:nome&&nome!==rotulo?nome+' ('+rotulo+')':rotulo,trecho:trechos.join(' / '),entrada}
 })
}

// A inclusão só altera a revisão local. Não troca valores existentes, data ou horário.
export function incluirResultadoRevisadoP6(b:BlocoLabGasoP6,rotulo:string,entrada:string){
 const campo=examesParaConferirP6(b).find(p=>p.rotulo===rotulo)?.entrada
 const medida=/^([<>≤≥]?)\s*([+-]?\d+(?:[.,]\d+)?)(?:\s*([µμu]mol\s*\/\s*l))?$/i.exec(entrada.trim())
 if(!campo||!medida||(medida[3]&&campo!=='creat'))return
 const valor=medida[1]+medida[2]+(medida[3]?' µmol/L':'')
 const novo={...b,values:{...b.values,[campo]:valor},pendencias:b.pendencias?.filter(p=>p!==rotulo),
  trechosRevisao:b.trechosRevisao?.filter(t=>t.rotulo!==rotulo)}
 return {...novo,text:textoResumoLabGasoP6(novo,true)}
}
