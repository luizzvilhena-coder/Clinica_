import {numeroClinicoP6} from './numero-clinico-p6'
import type {LeitoState} from './uti'
import {rotuloNptPrescricaoP6} from './npt-prescricao-p6'

export const SOLUCOES_EV=['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 25%','SG 50%','Aporte glicêmico','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução']
export const SOLUCOES_ORAIS=['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']
export const aporteGlicemico=(v:string)=>/^aporte\s+(?:glic[eê]mico|cal[oó]rico)$/i.test(v.trim())
const numero=(v?:string)=>numeroClinicoP6(v)
export const decimalAporte=(v:number)=>Number(v.toFixed(2)).toLocaleString('pt-BR',{maximumFractionDigits:2})
export function calcularAporte({peso,meta,unidade,vazao,concentracao}:{peso?:string;meta?:string;unidade?:string;vazao?:string;concentracao:number}){
 const p=numero(peso),m=numero(meta),q=numero(vazao)
 if(!Number.isFinite(m)||m<=0||!Number.isFinite(concentracao)||concentracao<=0)return null
 if(unidade!=='g/dia'&&(!Number.isFinite(p)||p<=0))return null
 if(vazao?.trim()&&(!Number.isFinite(q)||q<=0))return null
 const gramas=unidade==='g/dia'?m:m*p*1440/1000
 const sg=gramas*100/concentracao
 const total=Number.isFinite(q)?q*24:sg
 if(![gramas,sg,total].every(Number.isFinite)||total<=0)return null
 const sf=total-sg
 return {gramas,sg,sf:Math.max(0,sf),vazao:total/24,concentracaoFinal:gramas*100/total,compativel:sf>=-0.000001,semVazao:!Number.isFinite(q)}
}
export function montagemAporte(s:LeitoState){
 const vazao=s.hidroVia==='ambas'?s.hidroVenosaMlH:s.hidroMlH
 const c=Number(s.aporteConcentracao)
 return [5,10,25,50].includes(c)?calcularAporte({peso:s.peso,meta:s.aporteMeta,unidade:s.aporteUnidade,vazao,concentracao:c}):null
}
export function textoAporte(s:LeitoState){
 const a=montagemAporte(s)
 if(!a?.compativel){const q=s.hidroVia==='ambas'?s.hidroVenosaMlH:s.hidroMlH;return 'Aporte glicêmico'+(q?' — '+q+' ML/H':'')}
 return `Aporte glicêmico: SG ${s.aporteConcentracao}% ${decimalAporte(a.sg)} ML${a.sf>0?' + SF 0,9% '+decimalAporte(a.sf)+' ML':''} EV ${decimalAporte(a.vazao)} ML/H, INFUNDIR EM 24H`
}
export const dietaComVazao=(via:string)=>/enteral|parenteral|npt/i.test(via)
/** Rótulos de cálculo pertencem ao card; a prescrição apresenta a solução. */
export function textoSolucaoPrescricaoP6(texto:string){
 if(/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:/i.test(texto))return texto
 if(/^\s*Dieta\b/i.test(texto))return textoDietaCompacto(texto)
 let direto=texto.trim().replace(/^Hidrata[çc][aã]o(?:\s+(?:Venosa|Oral\s*\/\s*Gavagem|Oral|H[ií]drica|EV))?\s*:\s*/i,'')
 if(/^Aporte\s+glic[eê]mico\b/i.test(direto)){
  direto=direto.replace(/^Aporte\s+glic[eê]mico\s*(?::|[—–-])?\s*/i,'')
  if(!/^(?:SG|Soro\s+glicosado)\b/i.test(direto))direto='Soro glicosado'+(direto?' '+direto:'')
 }
 return direto.replace(/^SG\s*(?=\d)/i,'Soro glicosado ').replace(/\bSF\s*0,9%/gi,'Soro fisiológico 0,9%').replace(/\b(?:via\s+)?(SNG(?:\s*\/\s*SNE)?|SNE)\b/gi,(_,via:string)=>'via '+via.toUpperCase().replace(/\s/g,''))
}
export function linhasDietaHidratacao(s:LeitoState):string[]{
 const itens:string[]=[]
 if(s.dietaVia){
  const zero=/^(?:zero|jejum|npo)$/i.test(s.dietaVia.trim())
  const tipos=[s.dietaTipo,rotuloNptPrescricaoP6(s),s.dietaDrc&&'DRC',s.dietaDiabetico&&'DM2',s.dietaHipertenso&&'Hipossódica / HAS'].filter(Boolean)
  itens.push(zero?'Dieta zero':`Dieta: ${s.dietaVia}${tipos.length?' — '+tipos.join(' / '):''}${/oral/i.test(s.dietaVia)&&s.dietaHorario?' — '+s.dietaHorario:''}${dietaComVazao(s.dietaVia)&&s.dietaVazao?' — '+s.dietaVazao+' ML/H':''}`)
 }
 const ev=(sol:string,vol?:string,min?:string,q?:string)=>{
  if(!sol)return
  if(aporteGlicemico(sol)){itens.push('Hidratação Venosa: '+textoAporte(s));return}
  const n=numero(min),intervalo=Number.isFinite(n)&&n>0?(n<60?`${min}/${min} MIN`:`${decimalAporte(n/60)}/${decimalAporte(n/60)}H`):''
  itens.push(`Hidratação Venosa: ${sol}${vol?' '+vol+' ML':''} EV${intervalo?' '+intervalo:''}${q?' '+q+' ML/H':''}`)
 }
 const oral=(sol:string,vol?:string,h?:string)=>{if(sol)itens.push(`Hidratação Oral/Gavagem: ${sol}${vol?' '+vol+' ML':''}${h?' '+h+'/'+h+'H':''}`)}
 if(s.hidroVia==='ambas'){
  ev(s.hidroVenosaSol||'',s.hidroVenosaDoseMl,s.hidroVenosaIntervaloMin,s.hidroVenosaMlH)
  oral(s.hidroOralSol||'',s.hidroOralDoseMl,s.hidroOralIntervaloH)
 }else if(s.hidroVia==='venosa')ev(s.hidroSol,s.hidroVenosaDoseUnicaMl,s.hidroVenosaIntervaloUnicoMin,s.hidroMlH)
 else if(s.hidroVia==='oral_gavagem')oral(s.hidroSol,s.hidroDoseMl,s.hidroIntervaloH)
 if(s.restricaoHidrica)itens.push('Hidratação: Restrição hídrica'+(s.limiteHidrico24h?' '+s.limiteHidrico24h+' mL/24h':''))
 return itens
}

/** Keep bundle totals internally, without adding total-volume notices to the editor. */
export function atualizarDietaHidratacao(s:LeitoState,v:Partial<LeitoState>):LeitoState{
 const n={...s,...v}
 const total=(volume?:string,minutos?:string,q?:string)=>{
  const ml=numero(volume),min=numero(minutos),vazao=numero(q)
  return Number.isFinite(ml)&&ml>0&&Number.isFinite(min)&&min>0?String(ml*1440/min):Number.isFinite(vazao)&&vazao>0?String(vazao*24):''
 }
 if(Object.keys(v).some(k=>/^(?:hidro|aporte|peso)/.test(k))){
  const ambas=n.hidroVia==='ambas',sol=ambas?n.hidroVenosaSol||'':n.hidroSol
  const a=aporteGlicemico(sol)?montagemAporte(n):null
  const ev=aporteGlicemico(sol)?a?.compativel?String(a.vazao*24):'':total(ambas?n.hidroVenosaDoseMl:n.hidroVenosaDoseUnicaMl,ambas?n.hidroVenosaIntervaloMin:n.hidroVenosaIntervaloUnicoMin,ambas?n.hidroVenosaMlH:n.hidroMlH)
  const oral=total(ambas?n.hidroOralDoseMl:n.hidroDoseMl,String(numero(ambas?n.hidroOralIntervaloH:n.hidroIntervaloH)*60))
  if(ambas){n.hidroVenosaVol=ev;n.hidroVol=ev||oral?String((Number(ev)||0)+(Number(oral)||0)):''}
  else n.hidroVol=n.hidroVia==='venosa'?ev:n.hidroVia==='oral_gavagem'?oral:''
 }
 // Once an actual structured field is edited, replace the prior free-text
 // override for that same category; keep unrelated imported orders intact.
 const dieta=Object.keys(v).some(k=>k.startsWith('dieta')),hidro=Object.keys(v).some(k=>/^(?:hidro|aporte|peso|restricaoHidrica|limiteHidrico24h)/.test(k))
 n.prescEditados=Object.fromEntries(Object.entries(n.prescEditados||{}).filter(([k])=>!(dieta&&/^Dieta\b/i.test(k))&&!(hidro&&/^Hidrata[çc][aã]o\b/i.test(k))))
 return n
}

/** Compact display only; original prescription text and details stay intact. */
export function textoDietaCompacto(texto:string){
 const direto=texto.trim().replace(/^Dieta\s*:\s*/i,'Dieta ')
 const parenteral=direto.match(/^Dieta\s+(?:via\s+)?(?:parenteral(?:\s+(?:central|perif[eé]rica))?|NPT)\b/i)
 if(parenteral){
  // Manter a identificação da bolsa industrializada também no texto impresso.
  if(/\bKabiven\s+1\.?026\s*mL\b/i.test(direto))return direto
  const vazao=direto.match(/\b(\d+(?:[.,]\d+)?)\s*mL\s*\/\s*h(?:ora)?\b/i)?.[1]
  return parenteral[0]+(vazao?', '+vazao+' mL/h':'')
 }
 const oral=direto.match(/^Dieta\s+(?:via\s+)?oral\b/i)
 const resto=oral?direto.slice(oral[0].length).replace(/\b(?:via\s+oral|VO)\b/gi,''):direto
 return ((oral?'Dieta via oral ':'')+resto).replace(/\s*[—–|]\s*/g,' ').replace(/[ \t]+/g,' ').replace(/[\s,;—–|]+$/,'').trim()
}
