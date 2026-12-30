import {createHash} from 'node:crypto'
import {chaveMedicamentoPrescricao,createLeito,nomeProfilaxiaAtual,prescricaoAuto,type LeitoState} from './uti'
import {classificarItensPrescricaoPlanilha,espelharTopicosPlanilha,itensHistoricoPrescricaoPlanilha,ordensPrescricaoPlanilha} from './planilha-clinica-prescricao'
import {reconhecerOrdemBundle} from './importacao-bundle-prescricao'

// Chaves independentes da posição da linha no editor. O texto original já
// existe na cópia da planilha e no histórico, não é duplicado no controle.
export type ControlePrescricaoPlanilha={
 data:string
 assinatura:string
 itens:Record<string,string>
 removidos:string[]
 ocultados:string[]
}
export const avisoDataPrescricao='Prescrição · data ausente, inválida ou futura'
const id=(valor:unknown)=>createHash('sha256').update(JSON.stringify(valor)).digest('hex').slice(0,32)
const normal=(t:string)=>t.trim().replace(/\s+/g,' ').toLocaleUpperCase('pt-BR')
const corpo=(t:string)=>t.replace(/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:\s*/i,'').trim()
const cuidado=(t:string)=>/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:/i.test(t)
const linha=(t:string,sos=false)=>id([cuidado(t)?'cuidado':sos?'sos':'regular',normal(corpo(t))])
function chave(t:string){
 const texto=corpo(t)
 if(cuidado(t))return 'CUIDADO '+normal(texto).split(/\d/)[0].trim()
 if(/^dieta\b/i.test(texto))return 'DIETA'
 const ordem=reconhecerOrdemBundle(texto.replace(/^([ÁA]GUA\s+)FILTRA\b/i,'$1FILTRADA'))
 if(ordem?.tipo==='hidratacao')return 'HIDRO '+ordem.via
 if(/^restri[cç][aã]o h[ií]drica\b/i.test(texto))return 'RESTRICAO'
 return chaveMedicamentoPrescricao(texto)||normal(texto)
}
const chaveId=(t:string)=>id(chave(t))
const ehDaPlanilha=(h:NonNullable<LeitoState['prescricaoHistorico']>[number])=>h.id?.startsWith('planilha-')&&!h.snapshot
const editado=(s:LeitoState,t:string)=>!!(s.prescEditadosDetalhes?.[t]||s.prescEditadosMarcadores?.[t])

// Na versão 5, todas as versões das células ficavam em "registros", mas
// somente a última constava de "atuais". Isso permite localizar doses antigas
// que a importação cumulativa deixou na lista. Nunca excluir só pelo nome.
function linhasLegadas(s:LeitoState){
 const ids=new Set<string>(),atuais=new Set<string>()
 if(s.planilhaClinicaP6?.prescricao||!s.prescricaoHistorico?.some(ehDaPlanilha))return {ids,atuais}
 const ativos=new Set(s.planilhaClinicaP6?.atuais)
 for(const r of s.planilhaClinicaP6?.registros||[]){
  const col=/^([A-Z]+)\d+$/.exec(r.celula)?.[1]||''
  const i=[...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1
  if(i<16||i>65)continue
  const item=linha(i>=63?'CUIDADO: '+corpo(r.valor):r.valor,i>=53&&i<=61)
  ids.add(item)
  if(ativos.has(r.id))atuais.add(item)
 }
 return {ids,atuais}
}

// Dieta e hidratação saem das linhas manuais ao virar tópicos. Só liberar
// campos que ainda reproduzem, por inteiro, o espelho criado pela importação.
function retirarEspelhos(s:LeitoState,pertence:(t:string)=>boolean,retirados:Set<string>){
 const visiveis=prescricaoAuto(s)
 const edicoes={...s.prescEditados}
 const confirmacoes={...s.confirmacoes}
 for(const tipo of ['dieta','hidro'] as const){
  const fontes=visiveis.filter(t=>tipo==='dieta'?/^Dieta\b/i.test(t):/^Hidratação\b/i.test(t))
  if(!fontes.length||fontes.some(t=>!edicoes[t]||!pertence(edicoes[t])||editado(s,t)))continue
  const textos=fontes.map(t=>edicoes[t])
  const vazio=createLeito()
  const modelo=espelharTopicosPlanilha({...vazio,prescManual:[...textos,'']},textos).dados
  if(fontes.some(t=>modelo.prescEditados?.[t]!==edicoes[t]))continue
  const campos=Object.keys(s).filter(k=>tipo==='dieta'?/^dieta[A-Z]/.test(k):/^hidro[A-Z]/.test(k)||k==='restricaoHidrica'||k==='limiteHidrico24h') as (keyof LeitoState)[]
  if(campos.some(k=>(s[k]||'')!==(modelo[k]||'')))continue
  for(const k of campos){
   if(vazio[k]===undefined)delete s[k]
   else Object.assign(s,{[k]:vazio[k]})
  }
  if(tipo==='hidro')delete confirmacoes.hidro
  for(const t of fontes){retirados.add(linha(edicoes[t]));delete edicoes[t]}
 }
 for(const tipo of ['tev','lamg'] as const){
  const campo=tipo==='tev'?'tevTxt':'lamgTxt',sim=tipo==='tev'?'tevSim':'lamgSim'
  const texto=s[campo]
  if(!s[sim]||!texto||!retirados.has(linha(texto)))continue
  const nome=nomeProfilaxiaAtual(texto,tipo)
  if(!visiveis.includes(nome)||editado(s,nome)||edicoes[nome]!==undefined)continue
  s[campo]=''
  s[sim]=false
  delete confirmacoes[tipo]
 }
 s.prescEditados=edicoes
 s.confirmacoes=confirmacoes
}

function negativoExplicito(s:LeitoState,coluna:number){
 if(coluna>=21&&coluna<=25)return !s.atbSim&&s.confirmacoes?.atb
 if(coluna>=31&&coluna<=34)return s.sedoStop||!s.sedoSim&&s.confirmacoes?.sedo
 if(coluna>=40&&coluna<=41)return s.dvaStop||!s.dvaSim&&s.confirmacoes?.dva
 return false
}

export function sincronizarPrescricaoPlanilha(base:LeitoState,c:string[],data:string){
 const anterior=base.planilhaClinicaP6?.prescricao
 const assinatura=id([data,c.slice(15,66)])
 const divergencias=new Set<string>(),adicionados:string[]=[]
 const resultado=(dados:LeitoState,controle=anterior)=>({dados,controle,adicionados,divergencias:[...divergencias]})
 if(anterior?.assinatura===assinatura){
  for(const aviso of base.planilhaClinicaP6?.divergencias||[])if(avisoPrescricaoPlanilha(aviso))divergencias.add(aviso)
  return resultado(base)
 }
 const ordens=ordensPrescricaoPlanilha(c)
 if(!data||!ordens.length||ordens.some(o=>/^#(?:REF!|N\/A|N\/D|VALUE!|VALOR!|ERROR!|ERRO!|DIV\/0!|NAME\?|NOME\?)/i.test(o.texto))){
  if(ordens.length||anterior||c[14])divergencias.add(!data?avisoDataPrescricao:'Prescrição · fonte incompleta ou com erro')
  return resultado(base)
 }
 const historico=base.prescricaoHistorico||[]
 const limite=[anterior?.data,base.prescricaoDataAtualP6,base.prescricaoRascunhoP6?.data,...historico.map(h=>h.data)].some(d=>d&&d>data)
 if(limite){divergencias.add('Prescrição · a data da planilha é anterior à do P6');return resultado(base)}
 const s=structuredClone(base)
 const itens=itensHistoricoPrescricaoPlanilha(c)
 const mesmo=historico.find(h=>ehDaPlanilha(h)&&h.data===data&&(h.profissional||'')===(c[15]||'')&&JSON.stringify(h.itens)===JSON.stringify(itens))
 // A mesma data pode receber uma retificação. Manter as cópias anteriores
 // e apresentar a versão mais recente primeiro nos empates de data.
 if(!mesmo||historico.find(h=>h.data===data&&ehDaPlanilha(h))!==mesmo){
  const entrada=mesmo||{id:'planilha-'+assinatura,data,profissional:c[15],itens,antibioticos:[]}
  s.prescricaoHistorico=[entrada,...historico.filter(h=>h!==mesmo)]
  adicionados.push('Histórico de prescrições')
 }
 if(base.prescricaoRascunhoP6||historico.some(h=>!ehDaPlanilha(h)&&(h.data>=data||h.data===base.prescricaoDataAtualP6))||
    base.prescricaoDataAtualP6&&base.prescricaoDataAtualP6!==anterior?.data||Object.keys(base.prescEscolhas||{}).length){
  divergencias.add('Prescrição · versão local preservada para conferência')
  return resultado(s)
 }
 const legadas=linhasLegadas(base)
 const pertence=(t:string,sos=false)=>anterior?!!anterior.itens[linha(t,sos)]:legadas.ids.has(linha(t,sos))
 const retirados=new Set<string>(),substituidos=new Set<string>()
 const manter:number[]=[]
 s.prescManual??=['']
 s.prescManual.forEach((texto,i)=>{
  const flags=s.prescManualMarcadores?.[i],sos=flags?.sos===true
  if(texto&&pertence(texto,sos)&&!s.prescManualDetalhes?.[i]&&flags?.acm===undefined&&flags?.sos!==false&&!retirados.has(linha(texto,sos))){
   retirados.add(linha(texto,sos))
   substituidos.add(chave(texto))
  }else manter.push(i)
 })
 retirarEspelhos(s,pertence,retirados)
 const remap=<T>(dados?:Record<string,T>)=>Object.fromEntries(manter.flatMap((i,j)=>dados?.[i]!==undefined?[[String(j),dados[i]]]:[]))
 s.prescManual=manter.map(i=>s.prescManual[i])
 s.prescManualDetalhes=remap(s.prescManualDetalhes)
 s.prescManualMarcadores=remap(s.prescManualMarcadores)
 // Um item antes sincronizado que não foi encontrado intacto foi excluído ou
 // editado localmente. Não recriá-lo ao mudar outra célula ou a data.
 const removidos=new Set(anterior?.removidos)
 for(const [item,k] of Object.entries(anterior?.itens||{}))if(!retirados.has(item))removidos.add(k)
 const novos:Record<string,string>={},presentes=new Set<string>(),inseridos:string[]=[]
 const protegidos=s.prescManual.filter(Boolean)
 const automaticos=prescricaoAuto(s)
 for(const t of automaticos){
  if(/^Antibiótico:/i.test(t)&&!editado(s,t)&&s.prescEditados?.[t]===undefined)continue
  protegidos.push(t,s.prescEditados?.[t]??t)
 }
 const ocultados=new Set(anterior?.ocultados)
 const ultimo=s.prescManual.length-1
 if(s.prescManual[ultimo]===''&&!s.prescManualDetalhes?.[ultimo]&&!s.prescManualMarcadores?.[ultimo])s.prescManual.pop()
 for(const {texto,grupo,coluna} of ordens){
  const t=grupo==='cuidado'?'CUIDADO: '+corpo(texto):texto
  const sos=grupo==='sos'&&!cuidado(t),item=linha(t,sos),k=chaveId(t)
  presentes.add(k)
  if(novos[item]||protegidos.some(v=>normal(corpo(v))===normal(corpo(t))))continue
  // No acerto da versão 5, respeitar uma exclusão anterior. O importador
  // antigo registrava a chave das ordens rejeitadas por divergência.
  if(legadas.atuais.has(item)&&!retirados.has(item)&&!substituidos.has(chave(t))){
   const conflito=base.planilhaClinicaP6?.divergencias?.some(d=>{
    if(!d.startsWith('Prescrição · '))return false
    const nome=d.slice('Prescrição · '.length)
    return normal(corpo(t)).startsWith(normal(nome))||chave(nome)===chave(t)
   })
   if(!conflito)removidos.add(k)
  }
  if(negativoExplicito(base,coluna)||removidos.has(k)||protegidos.some(v=>chave(v)===chave(t))||
    base.prescOcultos?.some(v=>!ocultados.has(id(v))&&chave(v)===chave(t))){
   divergencias.add('Prescrição · item da coluna '+(coluna+1)+' preservado para conferência')
   continue
  }
  if(sos)s.prescManualMarcadores![String(s.prescManual.length)]={sos:true}
  s.prescManual.push(t)
  novos[item]=k
  if(ocultados.size)s.prescOcultos=(s.prescOcultos||[]).filter(v=>!ocultados.has(id(v))||chave(v)!==chave(t))
  if(!sos&&!cuidado(t))inseridos.push(t)
 }
 s.prescManual.push('')
 // Retirar uma dose da planilha não deve fazer reaparecer o nome avulso
 // do antimicrobiano do tópico clínico como se ainda fosse uma ordem.
 for(const t of prescricaoAuto(s))if(/^Antibiótico:/i.test(t)&&substituidos.has(chave(t))&&!editado(s,t)&&s.prescEditados?.[t]===undefined){
  s.prescOcultos=[...(s.prescOcultos||[]),t]
  ocultados.add(id(t))
 }
 if(!anterior&&!legadas.ids.size){
  const grupos=classificarItensPrescricaoPlanilha(s,c)
  Object.assign(s,grupos.dados)
  adicionados.push(...grupos.adicionados)
  grupos.divergencias.forEach(d=>divergencias.add(d))
 }
 const espelho=espelharTopicosPlanilha(s,inseridos)
 espelho.divergencias.forEach(d=>divergencias.add(d))
 adicionados.push('Prescrição',...espelho.adicionados)
 espelho.dados.prescricaoDataAtualP6=data
 const ocultos=(s.prescOcultos||[]).map(t=>id(t)).filter(k=>ocultados.has(k))
 return resultado(espelho.dados,{data,assinatura,itens:novos,removidos:[...removidos].filter(k=>presentes.has(k)),ocultados:ocultos})
}

export const avisoPrescricaoPlanilha=(v:string)=>/^(?:Prescrição|Histórico de prescrições|Dieta|Hidratação|Restrição hídrica|Profilaxia (?:TEV|LAMG))/.test(v)
