import type {LabSnapshot,LabValues,LabExtraValue} from './lab-history'

export type SelecaoResumoLabP6={itens:Record<string,string[]>;versao?:2;dataReferencia?:string}
const detalhesHemogramaResumo=new Set(['hemacias','blastos','promielocitos','mielocitos','metamielocitos','linfocitosAtipicos','neutrofilos','linfocitos','monocitos','eosinofilos','basofilos','bastonetes','reticulocitos','vcm','hcm','chcm','rdw','vpm','pdw','observacaoHemograma'])
function extraPadraoResumoLabP6(nome:string){
 const n=nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,' ').trim()
 if(/^(?:hb|hgb|hemoglobina|ht|hct|hematocrito|leuco|leucocitos?|wbc|gb|plaquetas?|plaq|plq|plt)$/i.test(n))return true
 return !/^(?:hemograma|eritrograma|leucograma|plaquetograma|hemacias?|eritrocitos?|rbc|hm|hem|vcm|mcv|hcm|mch|chcm|mchc|rdw|vpm|mpv|pdw|retic\w*|blastos?|(?:pro|meta)?mielo\w*|linf\w*|neut\w*|monocitos?|mon|mono|eos\w*|baso\w*|bast\w*|seg\w*|granulocitos?|serie (?:branca|vermelha|plaquetaria)|observacoes do hemograma)\b/i.test(n)
}
function chavePadraoResumoLabP6(chave:string){
 if(chave.startsWith('campo:'))return !detalhesHemogramaResumo.has(chave.slice(6))
 if(chave.startsWith('extra:')){try{return extraPadraoResumoLabP6(JSON.parse(chave.slice(6))[0])}catch{return false}}
 return false
}
export function valoresPadraoResumoLabP6(valores:LabValues):LabValues{
 const result=Object.fromEntries(Object.entries(valores).filter(([k])=>k!=='outrosExames'&&!detalhesHemogramaResumo.has(k))) as LabValues
 const extras=(valores.outrosExames||[]).filter(e=>extraPadraoResumoLabP6(e.nome))
 if(extras.length)result.outrosExames=extras.map(e=>({...e}))
 return result
}
export function mesmaSelecaoResumoLabP6(a?:SelecaoResumoLabP6|null,b?:SelecaoResumoLabP6|null){
 const canonica=(s?:SelecaoResumoLabP6|null)=>s?JSON.stringify(Object.entries(s.itens).filter(([,v])=>v.length).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,[...new Set(v)].sort()])):'automatico'
 return canonica(a)===canonica(b)&&(!a||!b||a.versao===b.versao&&a.dataReferencia===b.dataReferencia)
}
const partes=(historico:LabSnapshot[])=>historico.flatMap(p=>p.partesColeta?.length?p.partesColeta:[p])
export const chaveExtraResumoLabP6=(extra:LabExtraValue)=>'extra:'+JSON.stringify([extra.nome,extra.valor])
export function chavePainelResumoLabP6(p:LabSnapshot){
 return p.id?'id:'+p.id:'legado:'+JSON.stringify([p.date,p.horaColeta||'',Object.entries(p.values).sort(([a],[b])=>a.localeCompare(b))])
}
function campos(p:LabSnapshot,padrao=false){
 return [...Object.entries(p.values).filter(([k,v])=>k!=='outrosExames'&&typeof v==='string'&&v.trim()).map(([k])=>'campo:'+k),
  ...(p.values.outrosExames||[]).map(chaveExtraResumoLabP6)].filter(k=>!padrao||chavePadraoResumoLabP6(k))
}
export function estadoSelecaoResumoLabP6(selecao:SelecaoResumoLabP6,item:LabSnapshot,campo?:string){
 let total=0,marcados=0
 for(const p of partes([item]))for(const k of new Set(campos(p))){
  if(campo&&k!==campo)continue
  total++;if(selecao.itens[chavePainelResumoLabP6(p)]?.includes(k))marcados++
 }
 return {total,marcados,todos:total>0&&marcados===total,parcial:marcados>0&&marcados<total}
}
export function alterarSelecaoResumoLabP6(selecao:SelecaoResumoLabP6,item:LabSnapshot,ativo:boolean,campo?:string,padrao=false):SelecaoResumoLabP6{
 const itens={...selecao.itens}
 for(const p of partes([item])){
  const origem=chavePainelResumoLabP6(p),chaves=new Set(itens[origem]||[])
  for(const k of campos(p,padrao))if(!campo||campo===k){if(ativo)chaves.add(k);else chaves.delete(k)}
  if(chaves.size)itens[origem]=[...chaves];else delete itens[origem]
 }
 return {...selecao,itens,versao:2}
}
function ultimaData(paineis:LabSnapshot[]){
 return paineis.reduce((dia,p)=>p.date>dia&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&campos(p).length?p.date:dia,'')
}
export function selecaoVigenteResumoLabP6(historico:LabSnapshot[],selecao?:SelecaoResumoLabP6|null){
 if(!selecao)return null
 if(!Object.keys(selecao.itens).length)return selecao
 const paineis=partes(historico),dia=ultimaData(paineis)
 // A referência é o último dia disponível quando o usuário fez a escolha.
 // Ele pode selecionar exames mais antigos de propósito até chegar um novo dia.
 if(selecao.dataReferencia)return dia>selecao.dataReferencia?null:selecao
 // Seleções antigas não tinham referência. Preservar comparações entre datas
 // e escolhas excluídas, mas não deixar uma única data antiga travar o resumo.
 const datas=new Set(paineis.filter(p=>selecao.itens[chavePainelResumoLabP6(p)]?.length).map(p=>p.date).filter(Boolean))
 return datas.size===1&&dia>[...datas][0]?null:selecao
}
export function iniciarSelecaoResumoLabP6(historico:LabSnapshot[],atual?:SelecaoResumoLabP6|null):SelecaoResumoLabP6{
 const paineis=partes(historico),dataReferencia=ultimaData(paineis)
 const vigente=selecaoVigenteResumoLabP6(historico,atual)
 if(vigente)return {itens:Object.fromEntries(Object.entries(vigente.itens).map(([k,v])=>[k,v.filter(c=>vigente.versao===2||chavePadraoResumoLabP6(c))])),versao:2,dataReferencia}
 return paineis.filter(p=>p.date===dataReferencia).reduce<SelecaoResumoLabP6>((s,p)=>alterarSelecaoResumoLabP6(s,p,true,undefined,true),{itens:{},versao:2,dataReferencia})
}
/** null = modo automático. [] = escolha manual vazia, sem recuperar resultados ocultos. */
export function laboratoriosSelecionadosResumoP6(historico:LabSnapshot[],atual?:SelecaoResumoLabP6|null):LabSnapshot[]|null{
 const selecao=selecaoVigenteResumoLabP6(historico,atual)
 if(!selecao)return null
 return partes(historico).flatMap(p=>{
  const escolhidos=new Set((selecao.itens[chavePainelResumoLabP6(p)]||[]).filter(k=>selecao.versao===2||chavePadraoResumoLabP6(k)))
  const values=Object.fromEntries(Object.entries(p.values).filter(([k,v])=>k!=='outrosExames'&&typeof v==='string'&&v.trim()&&escolhidos.has('campo:'+k))) as LabValues
  const extras=(p.values.outrosExames||[]).filter(e=>escolhidos.has(chaveExtraResumoLabP6(e)))
  if(extras.length)values.outrosExames=extras.map(e=>({...e}))
  // Texto bruto pode conter exames desmarcados; gerar a apresentação só com values.
  return Object.keys(values).length?[{...p,values,text:'',partesColeta:undefined}]:[]
 }).sort((a,b)=>b.date.localeCompare(a.date)||(b.horaColeta||'').localeCompare(a.horaColeta||''))
}
