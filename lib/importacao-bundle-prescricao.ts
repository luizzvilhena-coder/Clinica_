import {prescricaoAuto,totalPeriodico24hP6,type LeitoState} from './uti'
import {antibioticoNoInicioP6} from './antibioticos-alias-p6'

const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const limpar=(v:string)=>v.trim().replace(/^\s*(?:(?:\d+[.)-]|[-•])\s*)+/,'').replace(/^\(MAV\)\s*/i,'').trim()
const vazao=(v:string)=>normal(v).match(/\b(\d+(?:[.,]\d+)?)\s*ML\s*(?:\/\s*H(?:ORA)?|POR\s+HORA|HORA)\b/)?.[1]?.replace(',','.')||''
const dose=(v:string)=>normal(v).match(/\b(\d+(?:[.,]\d+)?)\s*ML\b(?!\s*\/\s*(?:H|24\s*H))/)?.[1]?.replace(',','.')||''
const intervaloMin=(v:string)=>{
 const n=normal(v)
 const par=n.match(/\b(\d+(?:[.,]\d+)?)\s*\/\s*\1\s*(H|HORAS?|MIN|MINUTOS?)\b/)
 if(par)return String(Number(par[1].replace(',','.'))*(par[2].startsWith('M')?1:60))
 if(/\b(?:MEIA\s+HORA|30\s*(?:MIN|MINUTOS?))\b/.test(n)&&/\b(?:A\s+CADA|DE)\b/.test(n))return '30'
 const porExtenso=n.match(/\b(?:A\s+CADA|DE)\s+(\d+(?:[.,]\d+)?)\s+EM\s+\1\s*(HORAS?|H|MINUTOS?|MIN)?\b/)
 if(porExtenso)return String(Number(porExtenso[1].replace(',','.'))*((porExtenso[2]||'H').startsWith('M')?1:60))
 const simples=n.match(/\b(?:A\s+CADA|DE)\s+(\d+(?:[.,]\d+)?)\s*(H|HORAS?|MIN|MINUTOS?)\b/)
 return simples?String(Number(simples[1].replace(',','.'))*(simples[2].startsWith('M')?1:60)):''
}
const intervalo=(v:string)=>{const min=Number(intervaloMin(v));return min&&min%60===0?String(min/60):''}

const inicio=(v:string)=>{
 const m=normal(v).match(/\b(?:D0|D\.?I\.?|INICIO|INICIADO(?:\s+EM)?|DATA\s+DE\s+INICIO)\s*[:：=-]?\s*(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})\b/)
 if(!m)return ''
 const ano=Number(m[3])<100?(Number(m[3])>=50?1900:2000)+Number(m[3]):Number(m[3])
 const date=new Date(Date.UTC(ano,Number(m[2])-1,Number(m[1])))
 return date.getUTCFullYear()===ano&&date.getUTCMonth()===Number(m[2])-1&&date.getUTCDate()===Number(m[1])?ano+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''
}
const negado=(v:string)=>/\b(?:SUSPENS[AO]|SUSPENDID[OA]|SUSPENDER|STOP|CONTRAINDICAD[OA]|NAO ADMINISTRAR|NAO USAR)\b/.test(v)
export type OrdemBundle=
 |{tipo:'dieta';via:string;descricao:string;vazao:string}
 |{tipo:'hidratacao';via:'venosa'|'oral_gavagem';solucao:string;vazao:string;volume24h:string;volumeDose:string;intervalo:string}
 |{tipo:'atb';nome:string;data:string}
/** Only explicit orders are recognized. Do not classify drugs mentioned in clinical HDA. */
export function reconhecerOrdemBundle(texto:string):OrdemBundle|null{
 const original=limpar(texto),n=normal(original)
 if(!n||negado(n))return null
 if(/^DIETA\b/.test(n)){
  const corpo=n.replace(/^DIETA\s*[:：-]?\s*/,'')
  if(/^(?:ZERO|0|NPO|JEJUM)\b/.test(corpo))return {tipo:'dieta',via:'Zero',descricao:'',vazao:''}
  const via=/\b(?:ENTERAL|SNE|SNG|SONDA NASOENTERAL|SONDA NASOGASTRICA)\b/.test(corpo)?'Enteral':
   /\b(?:PARENTERAL|NPT)\b/.test(corpo)?'Parenteral Total':
   /\b(?:VO|VIA ORAL|ORAL|ASSISTIDA)\b/.test(corpo)?'Via Oral':''
  const liquida=/\bLIQUID[AO]\b/.test(corpo),pastosa=/\bPASTOS[AO]\b/.test(corpo)
  const textura=liquida&&pastosa?'Líquida ou pastosa':liquida?'Líquida':pastosa?'Pastosa':''
  const assistida=/\bASSISTID[AO]\b/.test(corpo)?'assistida':''
  const descricao=[textura,assistida].filter(Boolean).join(' — ')||(!via?original.replace(/^dieta\s*/i,'').trim():'')
  return {tipo:'dieta',via:via||original.replace(/^dieta\s*/i,'').trim(),descricao,vazao:vazao(original)}
 }
 const oral=/^(?:AGUA\s+(?:LIVRE|FILTRADA|POR GAVAGEM)|HIDRATACAO\s+(?:ORAL|POR GAVAGEM|ORAL\s*\/\s*GAVAGEM)|SOLUCAO\s+DE\s+REIDRATACAO\s+ORAL)\b/.test(n)
 if(oral){
  const solucao=/AGUA LIVRE/.test(n)?'Água livre':/AGUA FILTRADA|AGUA POR GAVAGEM/.test(n)?'Água filtrada':'Solução de reidratação oral'
  return {tipo:'hidratacao',via:'oral_gavagem',solucao,vazao:'',volume24h:'',volumeDose:dose(original),intervalo:intervalo(original)}
 }
 const venosa=/^(?:HIDRATACAO\s+(?:VENOSA|EV|IV)|SORO\s+FISIOLOGICO|SF\s*\d|CLORETO\s+DE\s+SODIO\s+\d|RINGER(?:\s+LACTATO)?|SORO\s+GLICOSADO|SG\s*\d|SOLUCAO\s+GLICOFISIOLOGICA)\b/.test(n)
  ||/^\d+(?:[.,]\d+)?\s*(?:ML|L)\s+D[EOA]\s+(?:SORO\s+(?:FISIOLOGICO|GLICOSADO)|SF\s*\d|SG\s*\d|RINGER\b|CLORETO\s+DE\s+SODIO\s+\d)/.test(n)
 if(venosa){
  const solucao=/\b(?:SF\s*0[,.]9|FISIOLOGICO\s*0[,.]9|SODIO\s*0[,.]9)\s*%?/.test(n)?'SF 0,9%':
   /\b(?:SF\s*0[,.]45|SODIO\s*0[,.]45)\s*%?/.test(n)?'SF 0,45%':
   /\b(?:SF\s*3|SODIO\s*3)\s*%/.test(n)?'SF 3%':
   /\b(?:RINGER\s+LACTATO|RL)\b/.test(n)?'Ringer Lactato (RL)':
   /\bRINGER\b/.test(n)?'Ringer Simples (RS)':
   /\b(?:SG|GLICOSADO)\s*5\s*%/.test(n)?'SG 5%':
   /\b(?:SG|GLICOSADO)\s*10\s*%/.test(n)?'SG 10%':
   /\b(?:SG|GLICOSADO)\s*50\s*%/.test(n)?'SG 50%':
   /\bGLICOFISIOLOGICA\b/.test(n)?'Solução Glicofisiológica':''
  if(!solucao)return null
  const explicito=n.match(/\b(\d+(?:[.,]\d+)?)\s*ML\s*(?:\/|EM|POR)\s*24\s*H(?:ORAS?)?\b/)?.[1]?.replace(',','.')||''
  const periodicidade=intervaloMin(original)
  const volumePorDose=dose(original)
  const volume24h=explicito||totalPeriodico24hP6(volumePorDose,periodicidade)
  return {tipo:'hidratacao',via:'venosa',solucao,vazao:vazao(original),volume24h,volumeDose:volumePorDose,intervalo:periodicidade}
 }
 const atb=antibioticoNoInicioP6(original)
 return atb?{tipo:'atb',nome:atb.nome,data:inicio(original)}:null
}
function preservarTextoOriginal(estado:LeitoState,texto:string,tipo:'dieta'|'venosa'|'oral_gavagem'):LeitoState{
 const automatico=prescricaoAuto(estado).find(x=>tipo==='dieta'?/^Dieta\b/i.test(x):
  tipo==='venosa'?/^Hidratação Venosa:/i.test(x):/^Hidratação Oral\/Gavagem:/i.test(x))
 return automatico?{...estado,prescEditados:{...(estado.prescEditados||{}),[automatico]:limpar(texto)}}:estado
}
export function aplicarOrdemBundle(s:LeitoState,texto:string):{estado:LeitoState;tipo:OrdemBundle['tipo']|null;manterNaPrescricao:boolean}{
 const ordem=reconhecerOrdemBundle(texto)
 if(!ordem)return {estado:s,tipo:null,manterNaPrescricao:true}
 if(ordem.tipo==='dieta')return {estado:preservarTextoOriginal({...s,dietaVia:ordem.via,dietaTipo:ordem.descricao,dietaVazao:ordem.via==='Zero'?'':ordem.vazao},texto,'dieta'),tipo:'dieta',manterNaPrescricao:false}
 if(ordem.tipo==='atb'){
  const atuais=(s.atbs||[]).filter(x=>x.nome?.trim()),chave=normal(ordem.nome)
  const index=atuais.findIndex(x=>normal(x.nome.split(' — ')[0])===chave)
  const atbs=index>=0?atuais.map((atb,i)=>i===index?{...atb,data:ordem.data||atb.data}:atb):
   [...atuais,{nome:ordem.nome,data:ordem.data,conc:'',vazao:''}]
  return {estado:{...s,atbs,atbSim:true},tipo:'atb',manterNaPrescricao:true}
 }
 const venosa=ordem.via==='venosa'
 const anteriorVenoso=s.hidroVia==='venosa'||s.hidroVia==='ambas'
 const anteriorOral=s.hidroVia==='oral_gavagem'||s.hidroVia==='ambas'
 if(venosa?anteriorOral:anteriorVenoso){
  const estado:LeitoState={...s,hidroVia:'ambas',
   hidroVenosaSol:venosa?ordem.solucao:(s.hidroVenosaSol||(s.hidroVia==='venosa'?s.hidroSol:'')),
   hidroVenosaVol:venosa?(ordem.volume24h||s.hidroVenosaVol||''):(s.hidroVenosaVol||(s.hidroVia==='venosa'?s.hidroVol:'')),
   hidroVenosaMlH:venosa?(ordem.vazao||s.hidroVenosaMlH||''):(s.hidroVenosaMlH||(s.hidroVia==='venosa'?s.hidroMlH:'')),
   hidroVenosaDoseMl:venosa?(ordem.volumeDose||s.hidroVenosaDoseMl||''):(s.hidroVenosaDoseMl||(s.hidroVia==='venosa'?s.hidroVenosaDoseUnicaMl:'')),
   hidroVenosaIntervaloMin:venosa?(ordem.intervalo||s.hidroVenosaIntervaloMin||''):(s.hidroVenosaIntervaloMin||(s.hidroVia==='venosa'?s.hidroVenosaIntervaloUnicoMin:'')),
   hidroOralSol:venosa?(s.hidroOralSol||(s.hidroVia==='oral_gavagem'?s.hidroSol:'')):ordem.solucao,
   hidroOralDoseMl:venosa?(s.hidroOralDoseMl||(s.hidroVia==='oral_gavagem'?s.hidroDoseMl:'')):(ordem.volumeDose||s.hidroOralDoseMl||''),
   hidroOralIntervaloH:venosa?(s.hidroOralIntervaloH||(s.hidroVia==='oral_gavagem'?s.hidroIntervaloH:'')):(ordem.intervalo||s.hidroOralIntervaloH||'')
  }
  return {estado:preservarTextoOriginal(estado,texto,ordem.via),tipo:'hidratacao',manterNaPrescricao:false}
 }
 const estado:LeitoState=venosa?
  {...s,hidroVia:'venosa',hidroSol:ordem.solucao,hidroMlH:ordem.vazao||s.hidroMlH||'',hidroVol:ordem.volume24h||s.hidroVol||'',hidroVenosaDoseUnicaMl:ordem.volumeDose||s.hidroVenosaDoseUnicaMl||'',hidroVenosaIntervaloUnicoMin:ordem.intervalo||s.hidroVenosaIntervaloUnicoMin||''}:
  {...s,hidroVia:'oral_gavagem',hidroSol:ordem.solucao,hidroDoseMl:ordem.volumeDose||s.hidroDoseMl||'',hidroIntervaloH:ordem.intervalo||s.hidroIntervaloH||'',hidroVol:''}
 return {estado:preservarTextoOriginal(estado,texto,ordem.via),tipo:'hidratacao',manterNaPrescricao:false}
}

/** Remove legacy manual diet/fluids after their verified replacement is
 * represented by the editable automatic bundle order. Other orders and their
 * original manual index-based details are preserved. */
export function limparOrdensManuaisEspelhadas(s:LeitoState,confirmadas:string[]):LeitoState{
 const categorias=new Set(confirmadas.map(reconhecerOrdemBundle).filter((x):x is Extract<OrdemBundle,{tipo:'dieta'|'hidratacao'}>=>Boolean(x&&(x.tipo==='dieta'||x.tipo==='hidratacao'))).map(x=>x.tipo==='dieta'?'dieta':'hidratacao:'+x.via))
 if(!categorias.size)return s
 const indices=(s.prescManual||[]).flatMap((texto,index)=>{
  if(!texto.trim())return []
  const ordem=reconhecerOrdemBundle(texto)
  const categoria=ordem?.tipo==='dieta'?'dieta':ordem?.tipo==='hidratacao'?'hidratacao:'+ordem.via:''
  return categoria&&categorias.has(categoria)?[]:[index]
 })
 if(indices.length===(s.prescManual||[]).filter(Boolean).length)return s
 const remap=(itens?:Record<string,any>)=>Object.fromEntries(indices.flatMap((old,index)=>itens?.[String(old)]!==undefined?[[String(index),itens[String(old)]]]:[]))
 return {...s,prescManual:[...indices.map(i=>s.prescManual[i]),''],
  prescManualMarcadores:remap(s.prescManualMarcadores),
  prescManualDetalhes:remap(s.prescManualDetalhes),prescEscolhas:{}}
}
