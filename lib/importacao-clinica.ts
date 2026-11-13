import { DVAS, SEDATIVOS, type LeitoState } from './uti'

export const DESTINOS_CLINICOS = [
  ['sedativoP6','Sedação / analgesia — medicamento'],['vasoativoP6','Droga vasoativa — medicamento'],
  ['sedacaoSituacaoP6','Sedação — em uso / sem uso / STOP'],['dvaSituacaoP6','DVA — em uso / sem uso / STOP'],
  ['suporteRespiratorioP6','Oxigênio e parâmetros ventilatórios'],['neurologiaP6','Avaliação neurológica — RASS / BPS / Glasgow'],
  ['diureseP6','Diurese — volume, período e via'],['evacuacaoP6','Evacuação — presença e aspecto'],
  ['rass','RASS'],['bps','BPS'],['pupilas','Pupilas'],['neuroDescricao','Descrição neurológica'],
  ['estadoGeralP6','Estado geral'],['tec','Tempo de enchimento capilar'],['lactato','Lactato'],
  ['fcMin','Frequência cardíaca mínima'],['fcMax','Frequência cardíaca máxima'],
  ['pasMin','Pressão sistólica mínima'],['padMin','Pressão diastólica mínima'],['pasMax','Pressão sistólica máxima'],['padMax','Pressão diastólica máxima'],
  ['spo2Min','Saturação mínima'],['spo2Max','Saturação máxima'],['glicemiaMin','Glicemia mínima'],['glicemiaMax','Glicemia máxima'],
  ['hidroVol','Hidratação — volume em 24 horas'],['hidroMlH','Hidratação — vazão em mL/h'],
  ['hidroDoseMl','Hidratação oral — volume por dose'],['hidroIntervaloH','Hidratação oral — intervalo em horas'],
  ['hidroVenosaSol','Hidratação venosa — solução'],['hidroVenosaVol','Hidratação venosa — volume em 24 horas'],['hidroVenosaMlH','Hidratação venosa — vazão'],
  ['hidroOralSol','Hidratação oral — solução'],['hidroOralDoseMl','Hidratação oral — volume por dose'],['hidroOralIntervaloH','Hidratação oral — intervalo'],
  ['hemodialiseP6','Hemodiálise — situação registrada'],['lesaoPressaoLocal','Lesão por pressão — local'],['lesaoPressaoGrau','Lesão por pressão — grau'],
] as const
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const numero=(s:string)=>s.trim().replace(',','.')
const numericKeys=new Set(['fcMin','fcMax','pasMin','padMin','pasMax','padMax','spo2Min','spo2Max','glicemiaMin','glicemiaMax','hidroVol','hidroMlH','hidroDoseMl','hidroIntervaloH','hidroVenosaVol','hidroVenosaMlH','hidroOralDoseMl','hidroOralIntervaloH','lactato','tec','temp','fr','spo2','glicemiaValor','dietaVazao','balanco'])
export type RevisaoInfusao={medicamento?:string;concentracao?:string;vazao?:string;situacao?:string}
const aliases:Record<string,string[]>={noradrenalina:['noradrenalina','norepinefrina','nora'],adrenalina:['adrenalina','epinefrina'],dobutamina:['dobutamina'],dopamina:['dopamina'],vasopressina:['vasopressina'],nipride:['nipride','nitroprussiato','nitroprussiato de sodio'],nitroglicerina:['nitroglicerina','tridil'],propofol:['propofol'],midazolam:['midazolam','midazolan','dormonid'],fentanil:['fentanil','fentanila'],precedex:['precedex','dexmedetomidina'],ketamina:['cetamina','ketamina','dextrocetamina'],morfina:['morfina'],dipirona:['dipirona'],tramadol:['tramadol']}
export function drogasImportacao(destino:string){return destino==='vasoativoP6'?DVAS:SEDATIVOS}
export function unidadeImportacao(destino:string,key:string){return destino==='vasoativoP6'?(key==='vasopressina'?'UI/mL':'mcg/mL'):key==='midazolam'?'mg/mL':'mcg/mL'}
export function lerInfusaoImportada(destino:string,texto:string,revisao:RevisaoInfusao={}){
 const n=normal(texto),catalogo=drogasImportacao(destino)
 const encontradas=catalogo.filter(d=>(aliases[d.k]||[normal(d.n)]).some(a=>new RegExp('\\b'+a+'\\b').test(n)))
 const key=revisao.medicamento??(encontradas.length===1?encontradas[0].k:'')
 const unidade=unidadeImportacao(destino,key)
 const rate=texto.match(/(\d+(?:[.,]\d+)?)\s*m[lL]\s*(?:\/\s*(?:h(?:ora)?s?)\b|h-?1\b)/i)
 const concentration=texto.match(/(\d+(?:[.,]\d+)?)\s*(mcg|mg|ug|µg|μg|UI|U)\s*\/\s*m[lL]\b/i)
 const actualUnit=concentration?.[2].toLowerCase().replace(/ug|µg|μg/,'mcg').replace(/^u$/,'ui')+'/mL'
 const concentrationFits=actualUnit?.toLowerCase()===unidade.toLowerCase()
 const suspended=/\b(?:stop|suspens[ao]|suspendid[ao]|interrompid[ao]|retirad[ao]|desligad[ao])\b/.test(n)
 const historical=/\b(?:previo|previa|anterior|recebeu|administrad[ao]|bolus|para\s+intubacao|na\s+intubacao)\b/.test(n)
 const active=/\b(?:em\s+uso|sob|mantid[ao]|mantendo|sedacao\s+com|sedoanalgesia\s+com|infusao\s+de|infundindo)\b/.test(n)||!!rate
 return {key,unidade,concentracao:revisao.concentracao??(concentration&&concentrationFits?numero(concentration[1]):''),vazao:revisao.vazao??(rate?numero(rate[1]):''),situacao:revisao.situacao??(suspended?'suspenso':historical?'revisar':active?'emuso':'revisar'),multiplas:encontradas.length>1,unidadeDiferente:!!concentration&&!concentrationFits}
}
function statusTexto(value:string){const v=normal(value);return /\b(?:stop|suspens[ao]|suspendid[ao]|interrompid[ao])\b/.test(v)?'suspenso':/\b(?:sem|nao|ausente)\b/.test(v)?'semuso':/\b(?:em\s+uso|sim|com|sob)\b/.test(v)?'emuso':''}
function numeric(value:string){const m=value.trim().match(/^[^\d+\-]*([+\-]?\d+(?:[.,]\d+)?)\s*(?:%|bpm|irpm|mmhg|°?c|ml(?:\/h|\/24h)?|h|s|seg|mg\/dl|mmol\/l)?\s*$/i);return m?numero(m[1]):''}
export function aplicarComplementoClinico(prev:LeitoState,key:string,value:string,opcoes:RevisaoInfusao&{data?:string}={}):LeitoState|null{
 const next={...prev} as LeitoState&Record<string,any>,n=normal(value)
 if(key==='sedativoP6'||key==='vasoativoP6'){
  const inf=lerInfusaoImportada(key,value,opcoes)
  if(!inf.key||!drogasImportacao(key).some(x=>x.k===inf.key)||inf.multiplas)throw Error('Selecione um medicamento por sugestão antes de aplicar.')
  if(!['emuso','suspenso'].includes(inf.situacao))throw Error('Confirme se o medicamento está em uso ou suspenso. Menção antiga ou dose de procedimento não confirma infusão atual.')
  for(const v of [inf.concentracao,inf.vazao])if(v&&!/^\d+(?:\.\d+)?$/.test(v))throw Error('Concentração e vazão devem ser números; confira as unidades indicadas.')
  const ativo=inf.situacao==='emuso',sedacao=key==='sedativoP6',grupo=sedacao?'sedo':'dva'
  const original=next[grupo]||{},old=original[inf.key]||{conc:'',vazao:''}
  const registro={...old,conc:old.conc||'',on:ativo,...(ativo?{conc:inf.concentracao,vazao:inf.vazao}:{}),textoImportado:value}
  if(sedacao)next.sedo={...next.sedo,[inf.key]:registro}
  else next.dva={...next.dva,[inf.key]:registro}
  if(ativo){next[sedacao?'sedoSim':'dvaSim']=true;next[sedacao?'sedoStop':'dvaStop']=false}
  else if(!Object.values(next[grupo]).some((x:any)=>x.on!==false&&(x.on||x.conc||x.vazao)))next[sedacao?'sedoSim':'dvaSim']=false
  return next
 }
 if(key==='sedacaoSituacaoP6'||key==='dvaSituacaoP6'){
  const status=statusTexto(value);if(!status)throw Error('Informe em uso, sem uso ou STOP/suspenso.')
  const prefix=key==='sedacaoSituacaoP6'?'sedo':'dva'
  next[prefix+'Sim']=status==='emuso';next[prefix+'Stop']=status==='suspenso'
  if(opcoes.data&&status==='suspenso')next[prefix+'StopData']=opcoes.data
  if(prefix==='dva')next.confirmacoes={...next.confirmacoes,dva:true}
  return next
 }
 if(key==='neurologiaP6'){
  next.neuroDescricao=[next.neuroDescricao,value].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join('\n')
  const rass=n.match(/\brass\s*[:=]?\s*([+\-]?[0-5])(?![\d/]|\s*\/)/),bps=n.match(/\bbps\s*[:=]?\s*(1[0-2]|[3-9])\b/)
  if(rass){const r=Number(rass[1]);if(r>=-5&&r<=4)next.rass=r>0?'+'+r:String(r)}
  if(bps)next.bps=bps[1]
  const g=n.match(/\bo\s*([1-4])\s*[+/,; -]*v\s*([1-5t])\s*[+/,; -]*m\s*([1-6])\b/)
  if(g){next.glasgowOcular=g[1];next.glasgowVerbal=g[2].toUpperCase();next.glasgowMotora=g[3]}
  return next
 }
 if(key==='rass'||key==='bps'){
  const v=numeric(value),num=Number(v);if(!v||!Number.isInteger(num)||(key==='rass'?(num< -5||num>4):(num<3||num>12)))throw Error('Confira o valor de '+key.toUpperCase()+'. Intervalos devem ficar na descrição neurológica.')
  next[key]=key==='rass'&&num>0?'+'+num:v;return next
 }
 if(key==='suporteRespiratorioP6'){
  next.vmParams=value
  if(/\bar\s+ambiente\b|\bsem\s+(?:suporte\s+de\s+)?o2\b/.test(n))next.o2Sim=false
  else if(/\b(?:iot|tot|intubad[oa]|intubacao\s+orotraqueal)\b/.test(n)){next.o2Interface='iot';next.o2Sim=true}
  else if(/\b(?:tqt|traqueostomia)\b/.test(n)){next.o2Interface='tqt';next.o2Sim=true}
  else if(/\bmnr\b|mascara\s+(?:nao\s+reinalante|com\s+reservatorio)/.test(n)){next.o2Interface='MNR';next.o2Sim=true}
  else if(/\b(?:cateter|canula)\s+nasal\b|\bcn\b/.test(n)){next.o2Interface='Cateter Nasal';next.o2Sim=true}
  const fluxo=n.match(/(\d+(?:[.,]\d+)?)\s*l\s*\/\s*min\b/);if(fluxo)next.o2Litros=numero(fluxo[1])
  const mode=n.match(/\b(pcv|psv|vcv|simv|cpap|bipap)\b/);if(mode)next.vmModo=mode[1].toUpperCase()
  const params={fio2:'',peep:'',volumeCorrente:'',frequencia:'',pressaoSuporte:'',pressaoInspiratoria:'',pressaoPico:'',pressaoPlato:'',relacaoIE:'',volumeMinuto:'',...next.vmParametrosP6}
  for(const [field,pattern]of Object.entries({fio2:/\b(?:fio2|fi)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*%/i,peep:/\bpeep\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i,pressaoSuporte:/\b(?:ps|pressao\s+de\s+suporte)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i,pressaoInspiratoria:/\b(?:pinsp|pressao\s+inspiratoria)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i,frequencia:/\b(?:fr|frequencia|f)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i,volumeCorrente:/\b(?:vc|volume\s+corrente)\s*[:=]?\s*(\d+(?:[.,]\d+)?)/i})){const m=n.match(pattern);if(m)params[field as keyof typeof params]=numero(m[1])}
  next.vmParametrosP6=params;next.confirmacoes={...next.confirmacoes,o2:true};return next
 }
 if(key==='diureseP6'){
  const x={...next.p6Integracoes}
  const volume=n.match(/(?:\b(?:du|diurese|debito)\s*[:=]?\s*)(\d+(?:[.,]\d+)?)(?:\s*ml\b)?/)||n.match(/(\d+(?:[.,]\d+)?)\s*ml\b/)
  const periodo=n.match(/(?:\b(?:em|nas\s+ultimas)|\/)\s*(\d+)\s*(?:h|horas)\b/)
  if(volume)x.diureseMl=numero(volume[1]);if(periodo)x.diureseHoras=periodo[1]
  if(/\bsvd\b|sonda\s+vesical/.test(n)){x.viaUrinaria='SVD';next.svdSim=true;if(volume)next.svdDebito=numero(volume[1])}
  else if(/\bfralda\b/.test(n)){x.viaUrinaria='Fralda';next.diureseSemSvd='fralda'}
  else if(/espontanea/.test(n))x.viaUrinaria='Espontânea'
  if(/\banuri/.test(n)){x.padraoUrinario='Anúria';next.diureseSemSvd='anurico'}else if(/\boliguri/.test(n))x.padraoUrinario='Oligúria';else if(/\bpoliuri/.test(n))x.padraoUrinario='Poliúria'
  x.aspectoUrinario=[x.aspectoUrinario,value].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join('\n')
  next.p6Integracoes=x;return next
 }
 if(key==='evacuacaoP6'){
  if(/\b(?:sem|nao|ausente|negativ[ao])\b/.test(n))next.evac='nao'
  else if(/\b(?:presente|positiv[ao]|evacuou|sim)\b/.test(n)||/evacuac(?:ao|oes)\s*\+/.test(n))next.evac='sim'
  else throw Error('Confirme se a evacuação está presente ou ausente no trecho.')
  next.evacAspecto=value;if(opcoes.data)next.evacUltima=opcoes.data;next.confirmacoes={...next.confirmacoes,evac:true};return next
 }
 if(key==='estadoGeralP6'){const estado=/gravissimo|ggeg/.test(n)?'gravissimo':/\bgrave\b|\bgeg\b/.test(n)?'grave':/regular|\breg\b/.test(n)?'regular':'';if(!estado)throw Error('Confira o estado geral registrado.');next.estadoGeralP6=estado;return next}
 if(key==='hemodialiseP6'){const status=statusTexto(value)||(/em\s+hemodialise|hemodialise\s+em\s+andamento/.test(n)?'emuso':'');if(!status)throw Error('Confirme a situação da hemodiálise no trecho.');next.hdSim=status==='emuso';next.hdTxt=value;return next}
 if(key==='fc'&&numeric(value)){next.fcMin=numeric(value);next.fcMax=numeric(value);next.fc='';return next}
 if(key==='pa'){
  const p=n.match(/^\s*(?:pa\s*[:=]?\s*)?(\d{2,3})\s*[x/×]\s*(\d{2,3})(?:\s*mmhg)?\s*$/)
  if(p){next.pasMin=p[1];next.pasMax=p[1];next.padMin=p[2];next.padMax=p[2];next.pa='';return next}
 }
 if(numericKeys.has(key)){
  const v=numeric(value);if(!v)throw Error('Confira o número e a unidade de '+key+'. Selecione somente o valor correspondente.')
  next[key]=v;if(key==='glicemiaMax')next.glicemiaValor=v;return next
 }
 if(['hidroVenosaSol','hidroOralSol'].includes(key)){
  next[key]=value
  const via=key==='hidroVenosaSol'?'venosa':'oral_gavagem'
  next.hidroVia=next.hidroVia&&next.hidroVia!==via?'ambas':via
  if(next.hidroVia!=='ambas')next.hidroSol=value
  return next
 }
 return null
}

