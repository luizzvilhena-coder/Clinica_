import type { LeitoState } from './uti'

export type TipoGasometria = '' | 'arterial' | 'venosa' | 'capilar'
export type MedidasGasometria = { ph: string; pco2: string; po2: string; hco3: string; be: string }
export type GasometriaImportada = { horaColeta?:string;dataLiberacao?:string;horaLiberacao?:string; id?:string; tipo: TipoGasometria; data: string; valores: MedidasGasometria; texto: string; complementares?: {tco2?:string;satO2?:string} }
export const CAMPOS_GASOMETRIA = [
  ['ph','pH',/\bp\s*h\b/i],
  ['pco2','PCO₂ (mmHg)',/\b(?:p\s*[av]?\s*co\s*2|press[aã]o\s+(?:parcial\s+)?(?:de\s+)?co\s*2)\b/i],
  ['po2','PO₂ (mmHg)',/\bp\s*[av]?\s*o\s*2\b/i],
  ['hco3','HCO₃⁻ (mmol/L)',/\b(?:hco\s*3|bicarbonato)\b(?:[ \t]*[−⁻-](?=[ \t:=]))?/i],
  ['be','BE (mmol/L)',/\b(?:be|base\s+excess|excesso\s+de\s+bases?)\b/i],
] as const
const numero = /[+-]?\d+(?:[.,]\d+)?/
const marcaGasometria = /\b(?:gasometrias?|gaso)(?:[ \t]+(?:arterial|venosa|capilar))?\b/gi
const fimGasometria = /(?:[\r\n]|[;|/]|\t)[ \t]*(?:[-*>•#]\s*)*(?=(?:gasometrias?|gaso|lab(?:or[aá]torio)?|hemograma|hb|hemoglobina|ht|leuco|plaq|coagulograma|tp|tap|inr|tt(?:p|pa)|eas|urina|creatinina|ureia|cr|ur|sodio|sódio|na|potassio|potássio|k|mg|ca|cl|pcr|crp|tgo|tgp|ggt|albumina|alb|inr|culturas?|imagem|condutas?|evolu[cç][aã]o|paciente|coleta|respons[aá]vel|c[nr]pj|cep)\b)/im

function dataGasometria(texto: string, ano: number) {
  const linha=texto.split(/\r?\n/,1)[0]
  const iso=/\b(\d{4})-(\d{2})-(\d{2})\b/.exec(linha)
  const br=/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4})(?!\d))?\b/.exec(linha)
  if (!iso&&!br) return ''
  const anoCurto=Number(br?.[3]||ano)
  const year=iso?Number(iso[1]):anoCurto<100?2000+anoCurto:anoCurto
  const month=Number(iso?.[2]??br?.[2])
  const day=Number(iso?.[3]??br?.[1])
  const d=new Date(Date.UTC(year,month-1,day))
  return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?d.toISOString().slice(0,10):''
}

export function lerGasometria(texto: string, ano = new Date().getFullYear()): GasometriaImportada {
  const textoNormalizado=texto.replace(/^[ \t]*(?:valores? de refer[eê]ncia|refer[eê]ncia)[ \t:.].*$/gim,'').replace(/[₂₃]/g,c=>c==='₂'?'2':'3').replace(/\u2212/g,'-')
  const tipoTexto=/\b(?:arterial|venosa|capilar)\b/i.exec(textoNormalizado.slice(0,160))?.[0].toLowerCase()
  const tipo = tipoTexto === 'arterial' || tipoTexto === 'venosa' || tipoTexto === 'capilar' ? tipoTexto : ''
  const valores: MedidasGasometria={ph:'',pco2:'',po2:'',hco3:'',be:''}
  for (const [campo,,padrao] of CAMPOS_GASOMETRIA) {
    const leitura=new RegExp(padrao.source+'[ \\t.]*[:=]?[ \\t.]*(?:\\(\\s*(mmhg|kpa|mmol\\s*/\\s*l|meq\\s*/\\s*l)\\s*\\)[ \\t.:=]*)?(?:\\r?\\n[ \\t]*)?(?:resultado[ \\t.:=]+)?('+numero.source+')(?!\\d)(?:[ \\t]*\\(?(kpa|mmhg)\\b)?','i').exec(textoNormalizado)
    if(!leitura)continue
    const valor=Number(leitura[2].replace(',','.'))
    if(!Number.isFinite(valor))continue
    if(campo==='ph'&&(valor<0||valor>14))continue
    if(campo!=='ph'&&campo!=='be'&&valor<0)continue
    valores[campo]=((campo==='pco2'||campo==='po2')&&/kpa/i.test(leitura[1]||leitura[3]||''))
      ? String(Math.round(valor*7.50062*10)/10).replace('.',',')
      : leitura[2]
  }
  const tco2=/\b(?:t\s*co\s*2|co2\s+total)\b[ \t.:=]*([+-]?\d+(?:[.,]\d+)?)/i.exec(textoNormalizado)?.[1]
  const satO2=/\b(?:sat(?:ura[cç][aã]o)?\s*(?:de\s+)?o\s*2|sao2|so2)\b[ \t.:=]*(\d+(?:[.,]\d+)?)/i.exec(textoNormalizado)?.[1]
  const sat=satO2!==undefined&&Number(satO2.replace(',','.'))<=100?satO2:undefined
  const complementares={...(tco2&&Number(tco2.replace(',','.'))>=0?{tco2}:{}),...(sat!==undefined?{satO2:sat}:{})}
  return {tipo,data:dataGasometria(textoNormalizado,ano),valores,texto:texto.trim(),...(Object.keys(complementares).length?{complementares}:{})}
}

export function separarGasometrias(texto: string, ano = new Date().getFullYear(), selecionar?: (coleta:GasometriaImportada)=>boolean) {
  const marcadores=[...texto.matchAll(marcaGasometria)]
  const gasometrias: GasometriaImportada[]=[]
  const partes: string[]=[]
  let inicio=0
  for(const [i,m] of marcadores.entries()){
    const ate=marcadores[i+1]?.index??texto.length
    const trecho=texto.slice(m.index,ate)
    const fimCorpo=fimGasometria.exec(trecho)
    const corpo=fimCorpo?trecho.slice(0,fimCorpo.index):trecho
    const gas=lerGasometria(corpo,ano)
    if(!Object.values(gas.valores).some(Boolean))continue
    const linhaAnterior=texto.slice(Math.max(inicio,texto.lastIndexOf('\n',m.index-1)+1),m.index)
    const cabecalhoAnterior=texto.slice(inicio,m.index).trimEnd().split(/\r?\n/).at(-1)||''
    gas.data=gas.data||dataGasometria(linhaAnterior,ano)
      || (/^(?:\W*lab|\W*coleta|\W*data de coleta)/i.test(cabecalhoAnterior)?dataGasometria(cabecalhoAnterior,ano):'')
    // O resumo do laboratório grava o horário uma vez, no início da coleta.
    const horaDoResumo=/^\s*\d{2}\/\d{2}\/\d{4}\s*\(((?:[01]\d|2[0-3]):[0-5]\d)\)\s*:/.exec(linhaAnterior)?.[1]
    if(horaDoResumo&&gas.data===dataGasometria(linhaAnterior,ano))gas.horaColeta=horaDoResumo
    if(selecionar&&!selecionar(gas))continue
    partes.push(texto.slice(inicio,m.index))
    inicio=m.index+corpo.length
    gasometrias.push(gas)
  }
  partes.push(texto.slice(inicio))
  return {gasometrias, restante:partes.join('\n').trim()}
}

export function atualizarGasometrias(s: LeitoState, coletas: GasometriaImportada[]): LeitoState {
  const registros=[...(s.gasometriasP6||[])]
  let atual=s.gasometriaAtualP6
  let valores=s.gaso
  for(const coleta of coletas){
    if(!Object.values(coleta.valores).some(Boolean))continue
    const id=coleta.id||JSON.stringify([coleta.data,coleta.tipo,coleta.valores,...(coleta.complementares?[coleta.complementares]:[])])
    const existente=registros.findIndex(x=>x.id===id)
    if(existente>=0)registros[existente]={...coleta,id}
    else registros.push({...coleta,id})
    if(!atual || coleta.data>atual.data || coleta.data===atual.data&&(!coleta.horaColeta||!atual.horaColeta||coleta.horaColeta>=atual.horaColeta)){
      atual={data:coleta.data,tipo:coleta.tipo,horaColeta:coleta.horaColeta}
      valores=coleta.valores
    }
  }
  return {...s,gasometriasP6:registros,gasometriaAtualP6:atual,gaso:valores}
}

type ValoresColeta = {data:string; horaColeta?:string; tipo?:TipoGasometria; valores:Partial<MedidasGasometria>}

export function chaveGasometriaP6(coleta:ValoresColeta) {
  return JSON.stringify([coleta.data,coleta.tipo||'',...(coleta.horaColeta?[coleta.horaColeta]:[]),...CAMPOS_GASOMETRIA.map(([k])=>coleta.valores[k]?.trim().replace(',','.')||'')])
}

export function textoSemGasometriasExcluidasP6(texto:string,data:string,s:LeitoState) {
  if(!s.gasometriasExcluidasP6)return texto
  const {gasometrias,restante}=separarGasometrias(texto,Number(data.slice(0,4))||undefined,coleta=>{
    const chave=chaveGasometriaP6({...coleta,data:coleta.data||data})
    return !!s.gasometriasExcluidasP6?.[chave]&&!s.gasometriasP6?.some(registro=>chaveGasometriaP6(registro)===chave)
  })
  return gasometrias.length?restante.replace(/[ \t]*[;|/]\s*$/,'').trimEnd():texto
}

export function gasometriaAtualDoLeito(s:LeitoState):Omit<GasometriaImportada,'texto'> {
  const atual:Omit<GasometriaImportada,'texto'>={data:s.gasometriaAtualP6?.data||'',tipo:s.gasometriaAtualP6?.tipo||'',horaColeta:s.gasometriaAtualP6?.horaColeta,valores:s.gaso}
  const chave=chaveGasometriaP6(atual)
  return s.gasometriasP6?.findLast(registro=>chaveGasometriaP6(registro)===chave)||atual
}

export function excluirGasometriaP6(s:LeitoState,id?:string):LeitoState {
  const atual=gasometriaAtualDoLeito(s)
  const registro=id?s.gasometriasP6?.find(item=>item.id===id):atual.id?undefined:atual
  if(!registro||!Object.values(registro.valores).some(Boolean))return s
  const restantes=(s.gasometriasP6||[]).filter(item=>item.id!==id)
  const gasometriasExcluidasP6={...s.gasometriasExcluidasP6,[chaveGasometriaP6(registro)]:true as const}
  if(id&&atual.id!==id)return {...s,gasometriasP6:restantes,gasometriasExcluidasP6}
  const maisRecente=restantes.reduce<(typeof restantes)[number]|undefined>((recente,item)=>!recente||item.data>recente.data||item.data===recente.data&&(!item.horaColeta||!recente.horaColeta||item.horaColeta>=recente.horaColeta)?item:recente,undefined)
  return {
    ...s,
    gasometriasP6:restantes,
    gasometriasExcluidasP6,
    gasometriaAtualP6:maisRecente?{data:maisRecente.data,tipo:maisRecente.tipo,horaColeta:maisRecente.horaColeta}:undefined,
    gaso:maisRecente?.valores||{ph:'',pco2:'',po2:'',hco3:'',be:''},
  }
}

/** Referência arterial: Manual MSD, Primary Changes and Compensations in Simple Acid-Base Disorders. */
export function interpretarGasometria({tipo,valores}: Pick<GasometriaImportada,'tipo'|'valores'>) {
  if(tipo!=='arterial')return 'Selecione arterial para aplicar a interpretação ácido-base arterial.'
  if(!valores.ph||!valores.pco2||!valores.hco3)return 'Preencha pH, PCO₂ e HCO₃⁻ da mesma coleta para interpretar.'
  const ph=Number(valores.ph.replace(',','.'))
  const pco2=Number(valores.pco2.replace(',','.'))
  const hco3=Number(valores.hco3.replace(',','.'))
  if(![ph,pco2,hco3].every(Number.isFinite))return 'Confira os valores da coleta.'
  if(ph>=7.35&&ph<=7.45){
    return pco2>=35&&pco2<=45&&hco3>=22&&hco3<=26
      ? 'pH, PCO₂ e HCO₃⁻ nas faixas arteriais usuais.'
      : 'pH na faixa arterial usual, com PCO₂ ou HCO₃⁻ fora da faixa. Revise compensação e distúrbio misto.'
  }
  const acidemia=ph<7.35
  const respiratorio=acidemia?pco2>45:pco2<35
  const metabolico=acidemia?hco3<22:hco3>26
  const estado=acidemia?'Acidemia':'Alcalemia'
  if(respiratorio&&metabolico)return estado+' com componentes respiratório e metabólico na mesma direção.'
  if(respiratorio||metabolico)return estado+' com padrão '+(respiratorio?'respiratório':'metabólico')+'. Confira compensação e contexto.'
  return estado+'. Confira a coerência dos valores e a amostra.'
}

export function textoComplementaresGasometriaP6(g:GasometriaImportada){
 return [g.complementares?.tco2?'TCO2 '+g.complementares.tco2:'',g.complementares?.satO2?'SAT O2 '+g.complementares.satO2+'%':''].filter(Boolean).join(' · ')
}
