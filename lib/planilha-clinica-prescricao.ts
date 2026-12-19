import {nomeProfilaxiaAtual,prescricaoAuto,prescricaoVisualAtual,type LeitoState} from './uti'
import {lerProfilaxiaPrescrita} from './profilaxias-prescricao'
import {aplicarOrdemBundle,reconhecerOrdemBundle} from './importacao-bundle-prescricao'
import {textoSolucaoPrescricaoP6} from './dieta-hidratacao'

const normal=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const vazio=(v:unknown)=>v==null||typeof v==='string'&&!v.trim()
const ativo=(t:string)=>! /\b(?:SUSPENS[AO]|SUSPENDER|SUSPENDID[OA]|STOP|CONTRAINDICAD[OA]|NAO USAR|NAO ADMINISTRAR|SE NECESSARIO|ACM|SOS)\b/.test(normal(t))
const igual=(a:unknown,b:unknown)=>normal(a)===normal(b)
const textoVisivel=(t:string)=>normal(textoSolucaoPrescricaoP6(t))
const lerOrdem=(t:string)=>reconhecerOrdemBundle(t.replace(/^(\s*[ÁA]GUA\s+)FILTRA\b/i,'$1FILTRADA'))
const viaDieta=(v:unknown)=>normal(v).replace(/^VIA /,'').replace(/ ARTESANAL$/,'')

/** Mirrors explicit, active orders that actually reached the prescription.
 * It fills the controls, without inferring a dose, indication or missing fluid. */
export function espelharTopicosPlanilha(s:LeitoState,ordens:string[]){
 let next=structuredClone(s)
 const adicionados:string[]=[],divergencias:string[]=[]
 const visiveis=prescricaoVisualAtual(s).filter(i=>{const flags=i.sourceText?s.prescEditadosMarcadores?.[i.sourceText]:s.prescManualMarcadores?.[String(i.index)];return !flags?.sos&&!flags?.acm}).map(i=>textoVisivel(i.texto))
 const fontes=[...new Map(ordens.filter(t=>t.trim()&&ativo(t)&&visiveis.includes(textoVisivel(t))).map(t=>[normal(t),t])).values()]
 const conflito=(nome:string)=>{if(!divergencias.includes(nome))divergencias.push(nome)}
 const complementar=(patch:Record<string,unknown>,grupo:string,compativel=(k:string,a:unknown,b:unknown)=>igual(a,b))=>{
  const atual=next as LeitoState&Record<string,any>
  if(Object.entries(patch).some(([k,v])=>!vazio(v)&&!vazio(atual[k])&&!compativel(k,atual[k],v))){conflito(grupo);return false}
  let mudou=false
  for(const [k,v] of Object.entries(patch))if(!vazio(v)&&vazio(atual[k])){atual[k]=v;mudou=true}
  if(mudou)adicionados.push(grupo)
  return true
 }
 const migradas:{texto:string;automatico:string}[]=[]
 const preservarOrdem=(texto:string,tipo:'dieta'|'venosa'|'oral_gavagem'|'restricao')=>{
  const automatico=prescricaoAuto(next).find(t=>tipo==='dieta'?/^Dieta\b/i.test(t):tipo==='venosa'?/^Hidratação Venosa:/i.test(t):tipo==='restricao'?/^Hidratação: Restrição hídrica/i.test(t):/^Hidratação Oral\/Gavagem:/i.test(t))
  if(!automatico)return false
  const existente=next.prescEditados?.[automatico]
  if(existente!==undefined&&!igual(existente,texto)){conflito(tipo==='dieta'?'Dieta · texto editado':'Hidratação · texto editado');return false}
  next.prescEditados={...next.prescEditados,[automatico]:texto}
  migradas.push({texto,automatico});return true
 }
 for(const tipo of ['tev','lamg'] as const){
  const campo=tipo==='tev'?'tevTxt':'lamgTxt',sim=tipo==='tev'?'tevSim':'lamgSim',grupo=tipo==='tev'?'Profilaxia TEV':'Profilaxia LAMG'
  const candidatas=fontes.filter(t=>lerProfilaxiaPrescrita(t)?.campo===campo)
  if(candidatas.length>1){conflito(grupo+' · múltiplas ordens');continue}
  const texto=candidatas[0];if(!texto)continue
  const extra=next as LeitoState&Record<string,any>
  if(!next[sim]&&(next.confirmacoes?.[tipo]||tipo==='tev'&&extra.p6MotivoSemTev||tipo==='lamg'&&extra.p6LamgSemCriterios==='sim')){conflito(grupo);continue}
  const anterior=next[campo]
  if(anterior&&!igual(anterior,texto)&&!igual(anterior,nomeProfilaxiaAtual(texto,tipo))){conflito(grupo);continue}
  if(!anterior)next[campo]=texto
  if(!next[sim]||!anterior)adicionados.push(grupo)
  next[sim]=true;next.confirmacoes={...next.confirmacoes,[tipo]:true}
 }
 const dietas=fontes.filter(t=>lerOrdem(t)?.tipo==='dieta')
 if(dietas.length>1)conflito('Dieta · múltiplas ordens')
 else if(dietas.length){
  const texto=dietas[0],ordem=lerOrdem(texto)!
  if(ordem.tipo==='dieta'){
   const artesanal=/\bENTERAL ARTESANAL\b/.test(normal(texto))
   const via=artesanal?'Enteral artesanal':ordem.via
   const descricao=ordem.via==='Zero'?'':/\b(?:ENTERAL|PARENTERAL|NPT|VIA ORAL|ORAL|SNE|SNG)\b/.test(normal(texto))?
    texto.replace(/^\s*DIETA\s*:?\s*/i,'').replace(/^(?:VIA\s+)?(?:ORAL|ENTERAL(?:\s+ARTESANAL)?|PARENTERAL|NPT|SNE|SNG)\b\s*/i,'').replace(/\b\d+(?:[.,]\d+)?\s*ML\s*\/\s*H(?:ORA)?\b/gi,'').replace(/^[\s:—–-]+|[\s:—–-]+$/g,''):igual(ordem.via,ordem.descricao)?'':ordem.descricao
   const antes=structuredClone(next),q=adicionados.length
   if(complementar({dietaVia:via,dietaTipo:descricao,dietaVazao:ordem.vazao},'Dieta',(k,a,b)=>k==='dietaVia'?viaDieta(a)===viaDieta(b):igual(a,b))&&!preservarOrdem(texto,'dieta')){next=antes;adicionados.length=q}
  }
 }
 const restricoes=fontes.filter(t=>/^RESTRICAO HIDRICA\b/.test(normal(t)))
 if(restricoes.length>1)conflito('Restrição hídrica · múltiplas ordens')
 for(const texto of restricoes.length>1?[]:restricoes){
  const m=/\b(\d+(?:[.,]\d+)?)\s*ML\s*(?:\/\s*(?:DIA|24\s*H)|POR DIA)\b/.exec(normal(texto))
  if(!m){conflito('Hidratação · restrição incompleta');continue}
  if(next.confirmacoes?.hidro&&!next.hidroVia&&!next.restricaoHidrica||next.limiteHidrico24h&&!igual(next.limiteHidrico24h,m[1])){conflito('Restrição hídrica');continue}
  const antes=structuredClone(next),q=adicionados.length
  if(!next.restricaoHidrica||!next.limiteHidrico24h)adicionados.push('Restrição hídrica')
  next.restricaoHidrica=true;next.limiteHidrico24h ||=m[1];next.confirmacoes={...next.confirmacoes,hidro:true}
  if(!preservarOrdem(texto,'restricao')){next=antes;adicionados.length=q}
 }
 for(const via of ['venosa','oral_gavagem'] as const){
  const candidatas=fontes.filter(t=>{const o=lerOrdem(t);return o?.tipo==='hidratacao'&&o.via===via})
  if(candidatas.length>1){conflito('Hidratação · múltiplas ordens '+via);continue}
  const texto=candidatas[0];if(!texto)continue
  if(next.confirmacoes?.hidro&&!next.hidroVia&&!next.restricaoHidrica){conflito('Hidratação');continue}
  const ordem=lerOrdem(texto)!
  if(ordem.tipo!=='hidratacao')continue
  const normalizado=texto.replace(/^(\s*[ÁA]GUA\s+)FILTRA\b/i,'$1FILTRADA')
  const candidata=aplicarOrdemBundle(next,normalizado).estado
  const chaves=Object.keys(candidata).filter(k=>/^hidro/.test(k)) as (keyof LeitoState)[]
  if(chaves.some(k=>k!=='hidroVia'&&!vazio(next[k])&&!vazio(candidata[k])&&!igual(next[k],candidata[k]))){conflito('Hidratação');continue}
  const antes=structuredClone(next),q=adicionados.length
  if(chaves.some(k=>!igual(next[k],candidata[k])))adicionados.push('Hidratação')
  for(const k of chaves)(next as any)[k]=candidata[k]
  next.confirmacoes={...next.confirmacoes,hidro:true}
  if(!preservarOrdem(texto,via)){next=antes;adicionados.length=q}
 }
 for(const texto of fontes)if(!lerOrdem(texto)&&/^(?:\d+\s*ML\s*DE\s+)?(?:HIDRATACAO|SG\b|SF\b|SORO\b|AGUA\b)/.test(normal(texto))&&!/^RESTRICAO/.test(normal(texto)))conflito('Hidratação · ordem incompleta ou não reconhecida')
 // Move only the exact orders mirrored above. Unrelated manual rows, their
 // administration fields and conflicting prescriptions retain their indices.
 const removidos=new Map<number,string>()
 for(const {texto,automatico} of migradas)(next.prescManual||[]).forEach((t,i)=>{
  if(!igual(t,texto))return
  const detalhes=next.prescManualDetalhes?.[String(i)],marcadores=next.prescManualMarcadores?.[String(i)]
  if(detalhes)next.prescEditadosDetalhes={...next.prescEditadosDetalhes,[automatico]:{...detalhes,...next.prescEditadosDetalhes?.[automatico]}}
  if(marcadores)next.prescEditadosMarcadores={...next.prescEditadosMarcadores,[automatico]:{...marcadores,...next.prescEditadosMarcadores?.[automatico]}}
  removidos.set(i,automatico)
 })
 if(removidos.size){
  const indices=(next.prescManual||[]).flatMap((t,i)=>!removidos.has(i)&&t.trim()?[i]:[])
  const remap=(v?:Record<string,any>)=>Object.fromEntries(indices.flatMap((i,j)=>v?.[String(i)]!==undefined?[[String(j),v[String(i)]]]:[]))
  next={...next,prescManual:[...indices.map(i=>next.prescManual[i]),''],prescManualDetalhes:remap(next.prescManualDetalhes),prescManualMarcadores:remap(next.prescManualMarcadores),prescEscolhas:{}}
 }
 return {dados:next,adicionados:[...new Set(adicionados)],divergencias}
}

type GrupoOrdemPlanilha='medicacao'|'sos'|'cuidado'
const corpoCuidado=(v:string)=>v.replace(/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:\s*/i,'').trim()
const grupoColunaPrescricao=(i:number):GrupoOrdemPlanilha=>i>=63&&i<=65?'cuidado':i>=53&&i<=61?'sos':'medicacao'
export function ordensPrescricaoPlanilha(celulas:string[]){
 return celulas.slice(16,66).flatMap((texto,j)=>texto?.trim()?[{texto:texto.trim(),coluna:j+16,grupo:grupoColunaPrescricao(j+16)}]:[])
}
/** Use the source's explicit section, including legacy rows imported without
 * a type. Only exact full orders match; drug names alone never move a dose. */
export function classificarItensPrescricaoPlanilha(s:LeitoState,celulas:string[]){
 const next=structuredClone(s),adicionados:string[]=[],divergencias:string[]=[]
 const fontes=new Map<string,{texto:string;grupos:Set<GrupoOrdemPlanilha>}>()
 // Old source cells retain their original column even if an angle or a dose
 // changed later. This repairs old untyped orders that were preserved as conflicts.
 for(const r of s.planilhaClinicaP6?.registros||[]){
  const coluna=/^([A-Z]+)\d+$/.exec(r.celula)?.[1]||''
  const numero=[...coluna].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1
  const grupo=grupoColunaPrescricao(numero)
  if(grupo==='medicacao'||!r.valor.trim())continue
  const chave=normal(corpoCuidado(r.valor)),anterior=fontes.get(chave)
  if(anterior)anterior.grupos.add(grupo);else fontes.set(chave,{texto:r.valor,grupos:new Set([grupo])})
 }
 const atuais=new Map<string,{texto:string;grupos:Set<GrupoOrdemPlanilha>}>()
 for(const o of ordensPrescricaoPlanilha(celulas)){
  const chave=normal(corpoCuidado(o.texto)),grupo=/^\s*CUIDADOS?\s*:/i.test(o.texto)?'cuidado':o.grupo
  const anterior=atuais.get(chave)
  if(anterior)anterior.grupos.add(grupo);else atuais.set(chave,{texto:o.texto,grupos:new Set([grupo])})
 }
 for(const [k,v]of atuais)fontes.set(k,v)
 next.prescManual.forEach((texto,i)=>{
  const fonte=fontes.get(normal(corpoCuidado(texto)));if(!fonte)return
  if(fonte.grupos.size!==1){divergencias.push('Prescrição · item repetido em grupos diferentes');return}
  const grupo=[...fonte.grupos][0],key=String(i)
  if(grupo==='cuidado'){
   if(!/^\s*CUIDADOS?\s*:/i.test(texto)){next.prescManual[i]='CUIDADO: '+texto.trim();adicionados.push('Cuidados da prescrição')}
   return
  }
  if(grupo!=='sos')return
  const flags=next.prescManualMarcadores?.[key]
  if(flags?.sos===false){divergencias.push('Prescrição SOS · marcação divergente preservada');return}
  if(!flags?.sos){next.prescManualMarcadores={...next.prescManualMarcadores,[key]:{...flags,sos:true}};adicionados.push('Medicações SOS')}
 })
 return {dados:next,adicionados:[...new Set(adicionados)],divergencias:[...new Set(divergencias)]}
}

/** A historical source-only row must also retain the groups when replicated
 * without a snapshot. The original cells remain unmodified in source metadata. */
export function itensHistoricoPrescricaoPlanilha(celulas:string[]){
 return ordensPrescricaoPlanilha(celulas).map(o=>o.grupo==='cuidado'?'CUIDADO: '+corpoCuidado(o.texto):o.grupo==='sos'&&!/\bSOS\b/i.test(o.texto)?o.texto+' SOS':o.texto)
}
