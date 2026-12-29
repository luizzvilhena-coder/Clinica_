import {normalizarCalcioLaboratorioP6} from './calcio-laboratorio-p6'
import {separarExameResultadoCatalogoP6} from './catalogo-importacao-laboratorio-p6'
import {mesmoConteudo} from './confirmar-salvamento'
import {agruparPaineisLabP6,valoresDaColetaP6,type LabSnapshot,LAB_FIELDS,ehMetodoLaboratorialP6,compararColetasLabP6,separarLaboratoriosPorData,parseLabText,type LabExtraValue,type LabField,type LabImportBlock} from './lab-history'
import {lerGasometria,separarGasometrias,textoSemGasometriasExcluidasP6,atualizarGasometrias,type GasometriaImportada} from './gasometria'
import {type TrechoRevisaoLabP6,CAMPOS_HEMOGRAMA,campoExato,desdobrarMedidas,extrairLaudoPontilhado} from './laudo-laboratorio-pontilhado'
import type {LeitoState} from './uti'
import {mesmoResultadoLabP6} from './valor-resultado-lab-p6'
export type BlocoLabGasoP6=LabImportBlock&{trechosRevisao?:TrechoRevisaoLabP6[];horaColeta?:string;rotulos?:Partial<Record<LabField,string>>;gasometrias?:GasometriaImportada[];pendencias?:string[]}
const formatoColeta=/^\s*(\d{2})\/(\d{2})\/(\d{4})(?:\s*\(((?:[01]\d|2[0-3]):[0-5]\d)\))?\s*:\s*(.*)$/
const resumoSemData=/^\s*(?:(?:HEMOGRAMA|BIOQU[ÍI]MICA|COAGULOGRAMA):\s+[^:]+?\s+[<>≤≥+-]?\d|OBSERVAÇÕES DO HEMOGRAMA:\s+\S)/i
const gruposDoResumo=/(?:^|\s+[\/|•]\s+|;\s+)(HEMOGRAMA|OBSERVAÇÕES DO HEMOGRAMA|BIOQU[ÍI]MICA|COAGULOGRAMA|GASOMETRIA(?:\s+(?:ARTERIAL|VENOSA|CAPILAR))?|EAS)\s*:\s*/gi
const hemogramaPrincipal=new Set<LabField>(['hb','ht','leuco','plaquetas'])
const coag=new Set<LabField>(['tp','inr','ttpa','tpAtividade','ttpaRatio'])
const gasometria=new Set<LabField>(['ph','pco2','po2','baseExcess'])
const rotulosHemograma:Partial<Record<LabField,string>>={hemacias:'HM',neutrofilos:'SEG'}

function lerColetaResumida(linha:string,ano:number,lista=false):BlocoLabGasoP6|undefined{
 const m=formatoColeta.exec(linha)
 if(!m&&!lista&&!resumoSemData.test(linha))return
 const [,dia,mes,anoColeta,horaColeta,corpo]=m??['','','','','',linha.trim()]
 const date=m?[anoColeta,mes,dia].join('-'):''
 const b:BlocoLabGasoP6={id:crypto.randomUUID(),date,horaColeta,text:linha.trim(),values:{},rotulos:{}}
 const trechos=corpo.split(gruposDoResumo)
 if(trechos[0].trim()){
  // Aceita também o formato antigo, sem títulos de painel.
  if(lista||/\s+\/\s+/.test(trechos[0]))trechos.unshift('','RESULTADOS')
  else b.values=parseLabText(trechos[0])
 }
 for(let i=1;i<trechos.length;i+=2){
  const grupo=trechos[i].toLocaleUpperCase('pt-BR'),valor=trechos[i+1].trim()
  if(grupo.startsWith('GASOMETRIA')){
   const g=lerGasometria(grupo+(date?' '+dia+'/'+mes+'/'+anoColeta:'')+': '+valor,ano)
   if(Object.values(g.valores).some(Boolean))(b.gasometrias??=[]).push(g)
  }else if(grupo==='EAS')b.values.eas='EAS: '+valor
  else if(grupo==='OBSERVAÇÕES DO HEMOGRAMA')b.values.observacaoHemograma=valor
  else{
   const pares=valor.split(/\s+\/\s+/).flatMap(par=>desdobrarMedidas(par).split('\n'))
   const resto:string[]=[]
   const numericos:LabExtraValue[]=[]
   for(const par of pares){
    if(ehMetodoLaboratorialP6(par))continue
    const creatComUnidade=/^CR\s+([<>≤≥]?[+-]?\d+(?:[.,]\d+)*)\s*[µμu]mol\s*\/\s*l$/i.exec(par.trim())
    if(creatComUnidade){b.values.creat=creatComUnidade[1]+' µmol/L';continue}
    const m=/^(.+?)\s+([<>≤≥]?[+-]?\d+(?:[.,]\d+)*)(%?)(?:\s*(\([\d.,]+\)))?(?:\s+S)?$/i.exec(par.trim())
    if(!m){const conhecido=separarExameResultadoCatalogoP6(par.trim());if(conhecido){if(conhecido.exame.campo)b.values[conhecido.exame.campo]=conhecido.resultado;else numericos.push({nome:conhecido.exame.rotulo,valor:conhecido.resultado})}else resto.push(par);continue}
    const rotulo=m[1].trim().replace(/[:=]$/,'').trim().toLocaleUpperCase('pt-BR')
    const campo=LAB_FIELDS.find(([k,label])=>rotulo===label.toLocaleUpperCase('pt-BR')||rotulo===rotulosHemograma[k])?.[0]
      ?? (rotulo==='RELAÇÃO'?'ttpaRatio':rotulo==='LACTATO ARTERIAL'?'lactato':campoExato(rotulo)?.[0])
    const resultado=m[2]+m[3]+(m[4]?' '+m[4]:'')
    if(!campo){numericos.push({nome:rotulo,valor:resultado});continue}
    b.values[campo]=resultado
    if(rotulo==='CA IÔNICO'||rotulo==='LACTATO ARTERIAL')b.rotulos![campo]=rotulo
   }
   const extras=parseLabText(resto.join(' | '))
   const outros=[...(b.values.outrosExames||[]),...numericos,...(extras.outrosExames||[])]
   b.values={...extras,...b.values,...(outros.length?{outrosExames:outros}:{})}
  }
 }
 if(temResultadosLabGasoP6(b))return b
}

export function textoResumoLabGasoP6(b:Pick<BlocoLabGasoP6,'date'|'horaColeta'|'values'|'rotulos'|'gasometrias'>,incluirDetalhes:boolean,formato:'resumo'|'resultado'|'revisao'='resumo'){
 const {values}=b
 const hemo:string[]=[],bio:string[]=[],coagu:string[]=[]
 const ordem=['hemacias','hb','ht','vcm','hcm','chcm','rdw','leuco','neutrofilos','eosinofilos','basofilos','linfocitos','monocitos','plaquetas','vpm','creat','tfg','ureia','sodio','magnesio','potassio','tp','inr','ttpa','ttpaRatio']
 const posicoes=new Map(ordem.map((campo,i)=>[campo,i]))
 for(const [k,label] of [...LAB_FIELDS].sort(([a],[b])=>(posicoes.get(a)??ordem.length)-(posicoes.get(b)??ordem.length))){
  const v=values[k]
  if(!v||k==='eas'||k==='sorologias'||gasometria.has(k))continue
  if(CAMPOS_HEMOGRAMA.has(k)){
   if(incluirDetalhes||hemogramaPrincipal.has(k))hemo.push((rotulosHemograma[k]||label)+' '+v)
  }else if(coag.has(k))coagu.push((k==='ttpaRatio'?'RELAÇÃO':label)+' '+v+(k==='tp'||k==='ttpa'?' S':''))
  else bio.push((b.rotulos?.[k]||label)+' '+(k==='creat'?v:v.replace(/\s*[µμu]mol\s*\/\s*l$/i,'')))
 }
 for(const exame of values.outrosExames||[]){
  const numero=/^([<>≤≥]?\s*[+-]?\d+(?:[.,]\d+)*)(?:\s*(?:mg|g|u|mEq|mmol|ng|pg|µmol)\s*\/\s*(?:dL|mL|L))$/i.exec(exame.valor)
  bio.push(exame.nome+' '+(numero?.[1]||exame.valor))
 }
 const gases=b.gasometrias?.map(({tipo,valores,complementares})=>{
  const medidas=[['PH',valores.ph],['PCO2',valores.pco2],['PO2',valores.po2],['TCO2',complementares?.tco2],['HCO3',valores.hco3],['BE',valores.be],['SO2',complementares?.satO2?complementares.satO2+'%':'']]
  return 'GASOMETRIA'+(tipo?' '+tipo.toUpperCase():'')+': '+medidas.flatMap(([nome,v])=>v?[nome+' '+v]:[]).join(' / ')
 })||[]
 if(formato==='resultado'){
  return [...hemo,...bio,...coagu,values.observacaoHemograma?'OBSERVAÇÕES DO HEMOGRAMA: '+values.observacaoHemograma:'',...gases,values.sorologias,values.eas].filter(Boolean).join(' / ')
 }
 const partes=[
  hemo.length?'HEMOGRAMA: '+hemo.join(' / '):'',
  values.observacaoHemograma?'OBSERVAÇÕES DO HEMOGRAMA: '+values.observacaoHemograma:'',
  bio.length?'BIOQUÍMICA: '+bio.join(' / '):'',
  coagu.length?'COAGULOGRAMA: '+coagu.join(' / '):'',
  ...gases,values.sorologias,values.eas,
 ].filter(Boolean)
 if(formato==='revisao')return partes.join(' • ')
 if(!partes.length)return ''
 return (b.date?b.date.split('-').reverse().join('/')+(b.horaColeta?' ('+b.horaColeta+')':'')+': ':'')+partes.join(' / ')
}

export function lerBlocoLabGasoP6(text:string,ano:number,lista=false){
 text=normalizarCalcioLaboratorioP6(text)
 const resumida=lerColetaResumida(text,ano,lista&&!/[\r\n]/.test(text)&&/\s+[\/|•]\s+/.test(text))
 if(resumida)return {values:resumida.values,gasometrias:resumida.gasometrias||[],rotulos:resumida.rotulos,horaColeta:resumida.horaColeta,pendencias:[]}
 const laudo=extrairLaudoPontilhado(text,ano)
 if(laudo?.length===1)return {values:laudo[0].values,gasometrias:laudo[0].gasometrias||[],rotulos:laudo[0].rotulos,horaColeta:laudo[0].horaColeta,pendencias:laudo[0].pendencias}
 const g=separarGasometrias(text,ano)
 return {values:parseLabText(g.restante),gasometrias:g.gasometrias,pendencias:[]}
}
export function separarLabGasoP6(text:string,ano:number):BlocoLabGasoP6[]{
 text=normalizarCalcioLaboratorioP6(text)
 const linhas=text.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.replace(
  /^\s*[-•]?\s*\((\d{2}\/\d{2}\/\d{4})(?:\s*·\s*(\d{2}:\d{2}))?\)\s*:\s*/,
  (_,data,hora)=>data+(hora?' ('+hora+')':'')+': '
 ))
 if(linhas.length&&linhas.every(l=>formatoColeta.test(l)||resumoSemData.test(l)))return linhas.flatMap(l=>lerColetaResumida(l,ano)||[])
 const laudo=extrairLaudoPontilhado(text,ano)
 if(laudo)return laudo.map(b=>({...b,id:crypto.randomUUID(),text:textoResumoLabGasoP6(b,true)}))
 const {gasometrias,restante}=separarGasometrias(text,ano)
 const blocos:BlocoLabGasoP6[]=separarLaboratoriosPorData(restante,ano,true,true)
 for(const g of gasometrias){
  const b=g.data?blocos.find(x=>x.date===g.data):undefined
  if(b){b.text+='\n'+g.texto;b.gasometrias=[...(b.gasometrias||[]),g]}
  else blocos.push({id:crypto.randomUUID(),date:g.data,text:g.texto,values:{},gasometrias:[g]})
 }
 return blocos
}
export function temResultadosLabGasoP6(b:BlocoLabGasoP6){return Object.keys(b.values).length>0||!!b.gasometrias?.length}
export function datasLabGasoValidasP6(b:BlocoLabGasoP6){
 const d=new Date(b.date+'T00:00:00Z');return /^\d{4}-\d{2}-\d{2}$/.test(b.date)&&(!b.horaColeta||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(b.horaColeta))&&Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===b.date&&!b.gasometrias?.some(g=>g.data&&g.data!==b.date)
}
// Manter os painéis originais permite confirmar cada envio e repetir uma gravação
// ou editar um único painel sem apagar os demais exames da coleta.
const paineisDe=(item:LabSnapshot)=>item.partesColeta?.length?item.partesColeta:[item]
// Uma linha por coleta, com separação visual entre painéis. Usar os textos
// revisados para manter rótulos específicos e a escolha de detalhes do hemograma.
export function resultadosEmLinhaLabP6(item:LabSnapshot,s?:LeitoState){
 const paineis=new Map<string,string[]>()
 for(const p of paineisDe(item)){
  const original=p.text?.trim()||textoResumoLabGasoP6({...p,date:''},true)
  const texto=s?textoSemGasometriasExcluidasP6(original,p.date,s):original
  const linha=texto.trim().replace(/\s*[\r\n]+\s*/g,' / ')
  const corpo=formatoColeta.exec(linha)?.[5]??linha
  if(!corpo)continue
  const trechos=corpo.split(gruposDoResumo)
  for(let i=0;i<trechos.length;i+=2){
   const valor=trechos[i].trim()
   if(!valor)continue
   const nome=i?trechos[i-1].toLocaleUpperCase('pt-BR'):''
   const anteriores=paineis.get(nome)||[]
   if(nome==='HEMOGRAMA'||nome==='BIOQUÍMICA'||nome==='COAGULOGRAMA'){
    for(const medida of valor.split(/\s+\/\s+/))if(!anteriores.includes(medida))anteriores.push(medida)
   }else anteriores.push(valor)
   paineis.set(nome,anteriores)
  }
 }
 const ordem=['HEMOGRAMA','OBSERVAÇÕES DO HEMOGRAMA','BIOQUÍMICA','COAGULOGRAMA']
 const prioridade=(nome:string)=>ordem.includes(nome)?ordem.indexOf(nome):ordem.length
 return [...paineis].sort(([a],[b])=>prioridade(a)-prioridade(b))
  .map(([nome,partes])=>(nome?nome+': ':'')+partes.join(' / ')).join(' • ')
}

export function grupoColunaLabP6(campo:LabField){
 return CAMPOS_HEMOGRAMA.has(campo)?0:coag.has(campo)?2:gasometria.has(campo)?3:1
}

function consolidarColeta(partes:LabSnapshot[]):LabSnapshot{
 if(partes.length===1)return partes[0]
 const partesColeta=partes.flatMap(paineisDe)
 const date=partes[0].date
 const horaColeta=partes.find(p=>p.horaColeta)?.horaColeta||''
 const values=valoresDaColetaP6(partes)
 const prefixo=date.split('-').reverse().join('/')+(horaColeta?' ('+horaColeta+')':'')+': '
 const coleta={id:partesColeta.find(p=>p.id)?.id,date,horaColeta,values,text:'',partesColeta}
 return {...coleta,text:prefixo+resultadosEmLinhaLabP6(coleta)}
}

// A consulta de registros legados não grava nem apaga dados do prontuário.
export function linhasHistoricoLabP6(historico:LabSnapshot[]){
 return agruparPaineisLabP6(historico,'historico').map(origens=>({item:consolidarColeta(origens),origens}))
  .sort((a,b)=>compararColetasLabP6(b.item,a.item))
}

export function coletasUltimoDiaP6(historico:LabSnapshot[]){
 const linhas=linhasHistoricoLabP6(historico.filter(item=>item?.date))
 return linhas.filter(({item})=>item.date===linhas[0]?.item.date).map(({item})=>item)
}

export function excluirLinhaLabP6(historico:LabSnapshot[],origens:LabSnapshot[]){
 // Se outra edição mudou algum dos painéis durante a confirmação, preservar a coleta.
 const indices=new Set<number>()
 for(const origem of origens){
  const i=historico.findIndex((x,j)=>!indices.has(j)&&x.id===origem.id&&mesmoConteudo(x,origem))
  if(i<0)return historico
  indices.add(i)
 }
 return historico.filter((_,i)=>!indices.has(i))
}

function salvarPaineis(historico:LabSnapshot[],novos:Map<string,LabSnapshot>){
 const alterados=new Set(novos.keys())
 const anteriores=historico.flatMap(item=>{
  const paineis=paineisDe(item)
  if(!paineis.some(p=>p.id&&alterados.has(p.id)))return [item]
  const atualizados=paineis.map(p=>{
   if(!p.id||!novos.has(p.id))return p
   const novo=novos.get(p.id)!
   novos.delete(p.id)
   return novo
  })
  return agruparPaineisLabP6(atualizados,'historico').map(consolidarColeta)
 })
 // Considerar todos os horários do lote antes de associar painéis sem hora.
 // Só consolidar fisicamente as coletas que receberam resultados nesta gravação.
 return agruparPaineisLabP6([...novos.values()].reverse().concat(anteriores),'historico')
  .flatMap(grupo=>grupo.some(item=>paineisDe(item).some(p=>p.id&&alterados.has(p.id)))?[consolidarColeta(grupo)]:grupo)
  .sort((a,b)=>a.date.localeCompare(b.date)||compararColetasLabP6(b,a))
}

export function salvarLabGasoP6(s:LeitoState,blocos:BlocoLabGasoP6[]){
 let st=s
 const novos=new Map<string,LabSnapshot>()
 for(const b of blocos){
  if(!datasLabGasoValidasP6(b)||!temResultadosLabGasoP6(b))continue
  if(Object.keys(b.values).length){
   novos.set(b.id,{id:b.id,date:b.date,horaColeta:b.horaColeta,dataLiberacao:b.dataLiberacao,horaLiberacao:b.horaLiberacao,text:b.text,values:b.values})
  }
  st=atualizarGasometrias(st,(b.gasometrias||[]).map((g,i)=>({...g,id:g.id||b.id+':gaso:'+i,data:b.date,horaColeta:b.horaColeta,dataLiberacao:b.dataLiberacao,horaLiberacao:b.horaLiberacao})))
 }
 return novos.size?{...st,labHistory:salvarPaineis(st.labHistory||[],novos)}:st
}
export function labGasoSalvoP6(s:Pick<LeitoState,'labHistory'|'gasometriasP6'>,b:BlocoLabGasoP6){
 if(b.horaColeta&&Object.keys(b.values).length&&!b.gasometrias?.length){
  const nome=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()
  const repetido=(s.labHistory||[]).flatMap(paineisDe).some(p=>p.date===b.date&&p.horaColeta===b.horaColeta&&Object.entries(b.values).every(([k,v])=>k==='outrosExames'?(b.values.outrosExames||[]).every(e=>p.values.outrosExames?.some(x=>nome(x.nome)===nome(e.nome)&&mesmoResultadoLabP6('extra:'+nome(e.nome),x.valor,e.valor))):mesmoResultadoLabP6(k,p.values[k as keyof typeof p.values],v)))
  if(repetido)return true
 }
 const lab=s.labHistory?.find(x=>paineisDe(x).some(p=>p.id===b.id))
 const origem=lab&&paineisDe(lab).find(p=>p.id===b.id)
 return (!Object.keys(b.values).length||!!lab&&!!origem&&lab.date===b.date&&origem.date===b.date&&(origem.horaColeta||'')===(b.horaColeta||'')&&(!b.horaColeta||lab.horaColeta===b.horaColeta)&&Object.entries(b.values).every(([k,v])=>k==='outrosExames'?(b.values.outrosExames||[]).every(e=>origem.values.outrosExames?.some(x=>x.nome===e.nome&&x.valor===e.valor)):origem.values[k as keyof typeof origem.values]===v))&&(b.gasometrias||[]).every((g,i)=>s.gasometriasP6?.some(x=>x.id===(g.id||b.id+':gaso:'+i)&&x.data===b.date&&(x.horaColeta||'')===(b.horaColeta||'')&&x.tipo===g.tipo&&JSON.stringify(x.valores)===JSON.stringify(g.valores)&&JSON.stringify(x.complementares)===JSON.stringify(g.complementares)))
}

