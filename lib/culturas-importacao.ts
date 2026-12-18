import type { LeitoState } from './uti'

const TIPOS = [
  {nome:'Secreção traqueal', padrao:/^(?:cultura\s+(?:de\s+)?|aspirado\s+)?secre[cç][aã]o\s+traqueal\b|^aspirado\s+traqueal\b/i},
  {nome:'Urocultura', padrao:/^(?:uroculturas?|culturas?\s+(?:de\s+)?urina)\b/i},
  {nome:'Hemocultura', padrao:/^(?:hemoculturas?|culturas?\s+(?:de\s+)?sangue)\b/i},
  {nome:'LCR', padrao:/^(?:culturas?\s+(?:de\s+)?lcr|lcr)\b/i},
  {nome:'Baciloscopia', padrao:/^baciloscopias?\b/i}
] as const

export function separarTiposCulturaImportada(titulo:string):string[] {
  const partes=titulo.trim().split(/\s+e\s+|\s*[+&/]\s*/i)
  return partes.every(parte=>TIPOS.some(({padrao})=>padrao.exec(parte)?.[0]===parte))?partes:[]
}

export function resultadoCulturaDisponivel(texto?:string) {
  const valor=(texto||'').trim()
  return Boolean(valor&&!/^(?:(?:[-—–]|p\.?)\s*$|pendente\b|aguard(?:ando)?\b|em\s+(?:andamento|an[aá]lise)\b|sem\s+resultado\b|n[aã]o\s+liberad[oa]\b|solicitad[oa]\b|coletad[oa]\b)/i.test(valor))
}

export function lerCulturaImportada(texto:string) {
  const valor=texto.trim()
  const tipo=TIPOS.find(item=>item.padrao.test(valor))?.nome||''
  if(!tipo)return {tipo:'',detalhe:valor}
  const prefixo=TIPOS.find(item=>item.nome===tipo)!.padrao.exec(valor)![0]
  const resto=valor.slice(prefixo.length).trim()
  const detalhe=resto
    .replace(/^(?:\(\s*\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?\s*\)|\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?)\s*/,'')
    .replace(/^(?:[:;—–-]|\bresultado\s*:)\s*/i,'').trim()
  return {tipo,detalhe}
}

export function aplicarCulturaImportada(s:LeitoState, valor:string, data:string):LeitoState {
  const {tipo,detalhe}=lerCulturaImportada(valor)
  if(!tipo){
    const atuais=(s.outrasCulturas||[]).filter(item=>item.texto)
    if(atuais.some(item=>item.data===data&&item.texto.trim().toLowerCase()===valor.trim().toLowerCase()))return s
    return {...s,outrasCulturas:[...atuais,{texto:valor,data}]}
  }
  const anterior=s.culturas?.[tipo]||{on:false,detalhe:'',data:''}
  const mesmo=(c:{data:string;detalhe:string})=>c.data===data&&c.detalhe.trim().toLowerCase()===detalhe.toLowerCase()
  if((anterior.on&&mesmo(anterior))||(anterior.coletas||[]).some(mesmo))return s
  const vazio=!anterior.on&&!anterior.data&&!anterior.detalhe&&!anterior.solicitacao
  const registro={on:true,detalhe,data}
  const grupo=vazio?{...anterior,...registro}:{...anterior,coletas:[...(anterior.coletas||[]),{...registro,id:typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)}]}
  return {...s,culturas:{...s.culturas,[tipo]:grupo}}
}


// Shared presentation only; keep collection, request and result dates in the chart.
export function textoCulturaCompactoP6(nome:string,registro:{material?:string;amostra?:string;hora?:string;data?:string;coletaData?:string;solicitacao?:string;resultadoData?:string;detalhe?:string;sensibilidade?:string;pendente?:boolean}){
 const dataBr=(v?:string)=>String(v||'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
 const coleta=registro.coletaData||registro.data||'',solicitacao=registro.solicitacao||'',liberacao=registro.resultadoData||''
 const dataExibicao=coleta?dataBr(coleta):solicitacao?'(sol. '+dataBr(solicitacao)+')':liberacao?'(lib. '+dataBr(liberacao)+')':''
 const titulo=[nome,registro.material,registro.amostra,dataExibicao,registro.hora].filter(Boolean).join(' ')
 if(registro.pendente&&!coleta&&registro.detalhe==='Amostra pendente')return {nome,dataExibicao,titulo,texto:'AMOSTRA PENDENTE',linha:titulo+': AMOSTRA PENDENTE'}
 if(registro.pendente)return {nome,dataExibicao,titulo,texto:'PENDENTE',linha:titulo+': PENDENTE'}
 const detalhe=String(registro.detalhe||'').trim().replace(/^resultado\s*:\s*/i,'')
 const sens=String(registro.sensibilidade||'').trim()
 const texto=[detalhe,sens?( /^sens[ií]vel|^resistente|^sensibilidade/i.test(sens)?sens:'Sensibilidade: '+sens):'',liberacao&&(coleta||solicitacao)&&liberacao!==(coleta||solicitacao)?'(lib. '+dataBr(liberacao)+')':''].filter(Boolean).join('; ')
 return {nome,dataExibicao,titulo,texto,linha:titulo+(texto?': '+texto:'')}
}
export function registrosCulturasCompactosP6(s:LeitoState){
 const itens=Object.entries(s.culturas||{}).flatMap(([nome,grupo])=>[
  ...[grupo,...(grupo.coletas||[])].filter(c=>c.on||c.data||c.solicitacao||c.detalhe||c.resultadoData||c.sensibilidade||c.pendente).map(c=>textoCulturaCompactoP6(nome,c)),
  ...(grupo.resultados||[]).filter(r=>r.detalhe?.trim()||r.sensibilidade?.trim()||r.pendente).map(r=>textoCulturaCompactoP6(nome,r))
 ])
 for(const item of s.outrasCulturas||[]){
  if(!item.texto.trim())continue
  const r=lerCulturaImportada(item.texto)
  itens.push(textoCulturaCompactoP6(r.tipo||'Outra cultura',{data:item.data,detalhe:r.detalhe}))
 }
 return itens.filter((x,i,a)=>a.findIndex(y=>y.linha===x.linha)===i)
}

