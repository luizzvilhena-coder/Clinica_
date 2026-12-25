import type {LabSnapshot,LabValues,LabExtraValue} from './lab-history'

export type SelecaoResumoLabP6={itens:Record<string,string[]>}
export function mesmaSelecaoResumoLabP6(a?:SelecaoResumoLabP6|null,b?:SelecaoResumoLabP6|null){
 const canonica=(s?:SelecaoResumoLabP6|null)=>s?JSON.stringify(Object.entries(s.itens).filter(([,v])=>v.length).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,[...new Set(v)].sort()])):'automatico'
 return canonica(a)===canonica(b)
}
const partes=(historico:LabSnapshot[])=>historico.flatMap(p=>p.partesColeta?.length?p.partesColeta:[p])
export const chaveExtraResumoLabP6=(extra:LabExtraValue)=>'extra:'+JSON.stringify([extra.nome,extra.valor])
export function chavePainelResumoLabP6(p:LabSnapshot){
 return p.id?'id:'+p.id:'legado:'+JSON.stringify([p.date,p.horaColeta||'',Object.entries(p.values).sort(([a],[b])=>a.localeCompare(b))])
}
function campos(p:LabSnapshot){
 return [...Object.entries(p.values).filter(([k,v])=>k!=='outrosExames'&&typeof v==='string'&&v.trim()).map(([k])=>'campo:'+k),
  ...(p.values.outrosExames||[]).map(chaveExtraResumoLabP6)]
}
export function estadoSelecaoResumoLabP6(selecao:SelecaoResumoLabP6,item:LabSnapshot,campo?:string){
 let total=0,marcados=0
 for(const p of partes([item]))for(const k of new Set(campos(p))){
  if(campo&&k!==campo)continue
  total++;if(selecao.itens[chavePainelResumoLabP6(p)]?.includes(k))marcados++
 }
 return {total,marcados,todos:total>0&&marcados===total,parcial:marcados>0&&marcados<total}
}
export function alterarSelecaoResumoLabP6(selecao:SelecaoResumoLabP6,item:LabSnapshot,ativo:boolean,campo?:string):SelecaoResumoLabP6{
 const itens={...selecao.itens}
 for(const p of partes([item])){
  const origem=chavePainelResumoLabP6(p),chaves=new Set(itens[origem]||[])
  for(const k of campos(p))if(!campo||campo===k){if(ativo)chaves.add(k);else chaves.delete(k)}
  if(chaves.size)itens[origem]=[...chaves];else delete itens[origem]
 }
 return {itens}
}
export function iniciarSelecaoResumoLabP6(historico:LabSnapshot[],atual?:SelecaoResumoLabP6|null):SelecaoResumoLabP6{
 if(atual)return {itens:Object.fromEntries(Object.entries(atual.itens).map(([k,v])=>[k,[...v]]))}
 const paineis=partes(historico),dia=paineis.map(p=>p.date).sort().at(-1)
 return paineis.filter(p=>p.date===dia).reduce((s,p)=>alterarSelecaoResumoLabP6(s,p,true),{itens:{}} as SelecaoResumoLabP6)
}
/** null = modo automático. [] = escolha manual vazia, sem recuperar resultados ocultos. */
export function laboratoriosSelecionadosResumoP6(historico:LabSnapshot[],selecao?:SelecaoResumoLabP6|null):LabSnapshot[]|null{
 if(!selecao)return null
 return partes(historico).flatMap(p=>{
  const escolhidos=new Set(selecao.itens[chavePainelResumoLabP6(p)]||[])
  const values=Object.fromEntries(Object.entries(p.values).filter(([k,v])=>k!=='outrosExames'&&typeof v==='string'&&v.trim()&&escolhidos.has('campo:'+k))) as LabValues
  const extras=(p.values.outrosExames||[]).filter(e=>escolhidos.has(chaveExtraResumoLabP6(e)))
  if(extras.length)values.outrosExames=extras.map(e=>({...e}))
  // Texto bruto pode conter exames desmarcados; gerar a apresentação só com values.
  return Object.keys(values).length?[{...p,values,text:'',partesColeta:undefined}]:[]
 }).sort((a,b)=>b.date.localeCompare(a.date)||(b.horaColeta||'').localeCompare(a.horaColeta||''))
}
