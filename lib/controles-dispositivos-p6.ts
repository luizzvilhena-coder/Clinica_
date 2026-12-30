import {normalizarNomeDispositivoP6} from './nomes-dispositivos-p6'
import {numeroClinicoP6} from './numero-clinico-p6'
import {DVAS, infusaoAtiva, type LeitoState} from './uti'

export type DispositivoP6 = NonNullable<NonNullable<LeitoState['p6Integracoes']>['dispositivos']>[number]
type AfericaoDispositivo = Pick<DispositivoP6, 'debito' | 'debitoHoras'>

const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const chaveNome = (nome: string) => normalizar(normalizarNomeDispositivoP6(nome))
const formatar = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:6})

export function medidaControleP6(valor: string | undefined, minimo = 0) {
  const numero = numeroClinicoP6(valor?.trim().replace(/\s*mL\s*$/i,''))
  return Number.isFinite(numero) && numero >= minimo ? formatar.format(numero) : ''
}

export function dispositivoComDebitoP6(nome: string) {
  const n = normalizar(nome)
  return /dren|penrose|portovac|jackson|blake|pigtail|\bdve\b|ostomia|\bsn[ge]\b|naso[ -]?(?:gastrica|enteral|enterica)|orogastrica|sonda retal|pressao negativa/i.test(n)
    && !/traqueostomia|sonda vesical|\bsvd\b/.test(n)
}

export function rotuloDispositivoControleP6(nome: string, local = '') {
  const tipo = /^(penrose|portovac|jackson[- ]pratt|blake)\b/i.test(nome.trim()) ? 'Dreno '+nome.trim() : nome.trim()
  const curto = normalizar(local).replace(/^(?:(?:a|ao) |lado )/,'')
  const lado = /^(?:esq\.?|e|esquerd[ao]|left)$/.test(curto) ? 'à esquerda'
    : /^(?:dir\.?|d|direit[ao]|right)$/.test(curto) ? 'à direita' : ''
  if (lado && normalizar(tipo).includes(normalizar(lado).slice(2))) return tipo
  return tipo + (lado ? ' '+lado : local.trim() ? ' — '+local.trim() : '')
}

const legadosDebitoP6=[
 {id:'controle-legado-sng',nome:'SNG',ativo:'sngSim',volume:'sngDebito',horas:'sngDebitoHoras',data:'sngImplante',aspecto:'sngAspecto'},
 {id:'controle-legado-sne',nome:'SNE',ativo:'sneSim',volume:'sneDebito',horas:'sneDebitoHoras',data:'sneImplante',aspecto:'sneAspecto'},
] as const
const mesmaSonda=(nome:string,tipo:'SNG'|'SNE')=>tipo==='SNG'?/\bsng\b|naso[ -]?gastrica/.test(chaveNome(nome)):/\bsne\b|naso[ -]?(?:enteral|enterica)/.test(chaveNome(nome))
/** Os controles incluem sondas cadastradas e fichas antigas, sem recriar uma
 * sonda que já foi retirada nem duplicar uma que foi trazida para os registros. */
export function dispositivosDebitoControlesP6(s:LeitoState):DispositivoP6[]{
 const registrados=s.p6Integracoes?.dispositivos||[]
 const ativos=registrados.filter(d=>!d.retirado&&dispositivoComDebitoP6(d.nome))
 const legados=legadosDebitoP6.flatMap(l=>s[l.ativo]&&!registrados.some(d=>mesmaSonda(d.nome,l.nome))?[{
  id:l.id,nome:l.nome,data:s[l.data]||'',local:'',debito:s[l.volume]||'',debitoHoras:s[l.horas]||'',aspecto:s[l.aspecto]||'',revisao:'',justificativa:''
 }]:[])
 return [...ativos,...legados]
}

export function atualizarDebitoDispositivoP6(s: LeitoState, id: string, afericao: Partial<AfericaoDispositivo>): LeitoState {
  const dispositivos = s.p6Integracoes?.dispositivos
  if (!dispositivos?.some(d=>d.id===id && !d.retirado)) {
    const legado=legadosDebitoP6.find(l=>l.id===id)
    if(!legado||!dispositivosDebitoControlesP6(s).some(d=>d.id===id))return s
    return {...s,...(afericao.debito!==undefined?{[legado.volume]:afericao.debito}:{}),...(afericao.debitoHoras!==undefined?{[legado.horas]:afericao.debitoHoras}:{})}
  }
  return {...s,p6Integracoes:{...s.p6Integracoes,dispositivos:dispositivos.map(d=>d.id===id && !d.retirado?{...d,...afericao}:d)}}
}

export function atualizarPeriodoControlesP6(s: LeitoState, periodo?: string): LeitoState {
  const x=s.p6Integracoes||{}
  const horas=periodo||x.controlesHoras||'24'
  const dispositivos=x.dispositivos?.map(d=>{
    if(d.retirado||!dispositivoComDebitoP6(d.nome))return d
    if(!periodo&&d.debitoHoras?.trim())return d
    return d.debitoHoras===horas?d:{...d,debitoHoras:horas}
  })
  const diureseHoras=periodo||x.diureseHoras||horas
  const alterouDispositivos=dispositivos?.some((d,i)=>d!==x.dispositivos?.[i])
  const legado:Partial<LeitoState>={}
  const visiveis=dispositivosDebitoControlesP6(s)
  for(const l of legadosDebitoP6)if(visiveis.some(d=>d.id===l.id)&&(periodo||!s[l.horas]))legado[l.horas]=horas
  const alterouLegado=legadosDebitoP6.some(l=>legado[l.horas]!==undefined&&legado[l.horas]!==s[l.horas])
  if(x.controlesHoras===horas&&x.diureseHoras===diureseHoras&&!alterouDispositivos&&!alterouLegado)return s
  return {...s,...legado,p6Integracoes:{...x,controlesHoras:horas,diureseHoras,dispositivos}}
}

export function infusoesDvaControleP6(s: LeitoState) {
  if (!s.dvaSim) return []
  return DVAS.flatMap(d=>{
    const registro = s.dva?.[d.k]
    const vazao = medidaControleP6(registro?.vazao)
    return infusaoAtiva(registro) && vazao ? [{id:d.k,nome:d.n,vazao}] : []
  })
}

function dataDia(valor?: string) {
  const texto = valor?.trim() ?? ''
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto)
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto)
  const dia = iso ? texto : br ? `${br[3]}-${br[2]}-${br[1]}` : ''
  const instante = Date.parse(dia+'T00:00:00Z')
  if (!Number.isFinite(instante) || new Date(instante).toISOString().slice(0,10)!==dia) return null
  return {instante,texto:dia.split('-').reverse().join('/')}
}

export function textoHemodialiseControlesP6(s: LeitoState, dataEvolucao: string) {
  if (!s.hdSim) return ''
  const status = normalizar(s.p6Integracoes?.hdStatus ?? '')
  const sessao = dataDia(s.p6Integracoes?.hdData)
  const evolucao = dataDia(dataEvolucao)
  const diferenca = sessao && evolucao ? (evolucao.instante-sessao.instante)/86400000 : null
  const quando = !sessao ? '' : diferenca===0 ? ` hoje (${sessao.texto})`
    : diferenca===1 ? ` ontem (${sessao.texto})` : ` em ${sessao.texto}`
  const registro = s.hdTxt?.trim() ?? ''
  const volume = medidaControleP6(registro)
  if (status==='programada') return 'Hemodiálise programada'+(sessao ? ' para '+(diferenca===0?'hoje ':diferenca===1?'ontem ':'')+(diferenca===0||diferenca===1?`(${sessao.texto})`:sessao.texto) : '')
  if (status==='realizando') return 'Hemodiálise em realização'+quando+(volume?`, com retirada registrada de ${volume} mL`:'')
  if (status==='realizada' || (!status && diferenca!==null && diferenca>=0 && volume)) {
    return 'Hemodiálise realizada'+quando+(volume?`, com retirada de ${volume} mL`:registro?`, ${registro}`:'')
  }
  return 'Hemodiálise'+quando+(volume?`, com retirada de ${volume} mL`:registro?`, ${registro}`:'')
}

// A ausência de seleção não equivale a uma resposta "Não".
export function sedoanalgesiaInativaP6(s:LeitoState) {
  const via=chaveNome(s.o2Interface||'')
  const intubado=s.o2Sim ? via==='tot'
    : !s.confirmacoes?.o2 && via!=='tqt' && s.p6Integracoes?.dispositivos?.some(d=>!d.retirado&&chaveNome(d.nome)==='tot')
  if(!intubado)return ''
  if(s.sedoStop){
    const data=dataDia(s.sedoStopData)
    return 'EM STOP DE SEDOANALGESIA'+(data?' DESDE '+data.texto:'')
  }
  return !s.sedoSim&&s.confirmacoes?.sedo?'SEM SEDOANALGESIA':''
}

export function viaUrinariaEvolucaoP6(s:LeitoState) {
  const via=s.p6Integracoes?.viaUrinaria?.trim()
  if(via&&chaveNome(via)!=='svd')return via
  const registros=s.p6Integracoes?.dispositivos?.filter(d=>chaveNome(d.nome)==='svd')||[]
  // O seletor pode continuar em SVD após a retirada da última sonda.
  const ativa=registros.length?registros.some(d=>!d.retirado):via||s.svdSim
  return ativa?'SVD':''
}

const formatarTaxa = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})

// Manter a unidade ao converter o restante do texto gerado para maiúsculas.
export function unidadeDiureseP6(texto:string){
  return texto.replace(/(\(<?[\d.]+,\d{2}) ML\/KG\/H\)/g,'$1 mL/kg/h)')
}

// O campo "Diurese medida" grava svdDebito para todas as vias, inclusive sem sonda.
export function medidaDiureseP6(s:LeitoState) {
  const x=s.p6Integracoes
  const svd=viaUrinariaEvolucaoP6(s)==='SVD'?x?.dispositivos?.find(d=>!d.retirado&&chaveNome(d.nome)==='svd'):undefined
  const informado=[s.svdDebito,x?.diureseMl,svd?.debito].map(v=>String(v??'').trim()).find(Boolean)||''
  const ml=numeroClinicoP6(informado.replace(/\s*ml$/i,''))
  const h=numeroClinicoP6(String(x?.diureseHoras||svd?.debitoHoras||x?.controlesHoras||'').replace(/\s*h$/i,''))
  const kg=numeroClinicoP6(String(s.peso??'').trim().replace(/\s*kg$/i,''))
  const volume=Number.isFinite(ml)&&ml>=0?formatar.format(ml):''
  const horas=Number.isFinite(h)&&h>0?formatar.format(h):''
  const valor=volume&&horas&&Number.isFinite(kg)&&kg>0?ml/(kg*h):NaN
  const taxa=Number.isFinite(valor)?(valor>0&&valor<0.005?'<0,01':formatarTaxa.format(valor))+' mL/kg/h':''
  const sufixo=taxa?' ('+taxa+')':''
  const medida=volume?volume+' ML'+(horas?' EM '+horas+' H':'')+sufixo:''
  const resumo=volume?informado.replace(/\s*ml$/i,'')+' mL'+(horas?' / '+horas+'h':'')+sufixo:informado
  const presente=!!taxa&&ml>0&&s.diureseSemSvd!=='anurico'&&x?.padraoUrinario!=='Anúria'&&s.diureseEnfermariaP6!=='ausente'
  return {volume,horas,medida,taxa,resumo,presente}
}

export function diureseSvdEvolucaoP6(s:LeitoState,diurese=medidaDiureseP6(s)) {
  if(viaUrinariaEvolucaoP6(s)!=='SVD')return ''
  const x=s.p6Integracoes
  const {medida,presente}=diurese
  const anuria=x?.padraoUrinario==='Anúria'||s.diureseSemSvd==='anurico'
  const debito=medida?'DÉBITO DE '+medida:anuria?'':'DÉBITO NÃO INFORMADO'
  return [presente?'DIURESE PRESENTE POR SVD':'DIURESE POR SVD',debito,anuria?'ANÚRIA':''].filter(Boolean).join(', ')
}

export function sondaDigestivaP6(nome:string){
  return /\b(?:sng|sne|sonda naso[ -]?(?:gastrica|enteral|enterica))\b/.test(chaveNome(nome))
}

export function dispositivoEvolucaoP6(nome:string){
  return dispositivoComDebitoP6(nome)&&!sondaDigestivaP6(nome)&&chaveNome(nome)!=='svd'
}

export function linhasDispositivosControlesP6(s: LeitoState, incluirData = false, somenteComDebito = false, somenteMensuraveis = false, incluir:(nome:string)=>boolean = ()=>true) {
  const registrados = s.p6Integracoes?.dispositivos ?? []
  const linhas: string[] = []
  const abreviar = (nome: string, local = '', volume = '', horas = '', aspecto = '', data = '') => {
    const debito = medidaControleP6(volume)
    const intervalo = medidaControleP6(horas, Number.MIN_VALUE)
    const mensuravel = dispositivoComDebitoP6(nome) || chaveNome(nome)==='svd'
    const dados = debito ? `débito de ${debito} mL${intervalo?' em '+intervalo+' h':''}`
      : [mensuravel?'débito não informado':'',intervalo?`intervalo de ${intervalo} h`:''].filter(Boolean).join(', ')
    const complemento = [dados,aspecto.trim() && 'aspecto '+aspecto.trim()].filter(Boolean).join(', ')
    const dia = incluirData ? dataDia(data) : null
    return rotuloDispositivoControleP6(nome,local) + (dia ? ' — '+dia.texto : '') + (complemento ? ': '+complemento : '')
  }
  for (const d of registrados) {
    if (!d.retirado && d.nome.trim() && incluir(d.nome)) {
      const svd = chaveNome(d.nome)==='svd'
      if(somenteMensuraveis&&!dispositivoComDebitoP6(d.nome)&&!svd)continue
      const volume=svd?s.svdDebito:d.debito
      if (somenteComDebito && !medidaControleP6(volume)) continue
      linhas.push(abreviar(d.nome,d.local,volume,svd?s.p6Integracoes?.diureseHoras:d.debitoHoras,chaveNome(d.nome)==='sng'?d.aspecto:'',d.data))
    }
  }
  const vistos = new Set(registrados.map(d=>chaveNome(d.nome)))
  const legado = (nome: string, local = '', volume = '', horas = '', aspecto = '', data = '') => {
    const chave = chaveNome(nome)
    if(!incluir(nome))return
    if(somenteMensuraveis&&!dispositivoComDebitoP6(nome)&&chave!=='svd')return
    if (!chave || vistos.has(chave) || somenteComDebito && !medidaControleP6(volume)) return
    vistos.add(chave)
    linhas.push(abreviar(nome,local,volume,horas,aspecto,data))
  }
  if (s.cvcSim) legado('CVC',s.cvcTxt,'','','',s.cvcImplante)
  if (s.svdSim || s.p6Integracoes?.viaUrinaria==='SVD') legado('SVD','',s.svdDebito,s.p6Integracoes?.diureseHoras,'',s.svdImplante)
  if (s.sngSim) legado('SNG','',s.sngDebito,'',s.sngAspecto,s.sngImplante)
  if (s.o2Sim && s.o2Interface==='iot') legado('TOT','','','','',s.viaAereaImplante)
  if (s.o2Interface==='tqt') legado('TQT','','','','',s.viaAereaImplante)
  for (const nome of [...(s.drenoSim?s.drenos??[]:[]),...(s.outrosDispositivosSim?s.outrosDispositivos??[]:[])]) legado(nome)
  return linhas
}

/** Na evolução entram somente dispositivos com débito mensurável, mesmo se vazio. */
export function linhasDispositivosEvolucaoP6(s:LeitoState){
 return linhasDispositivosControlesP6(s,false,false,false,dispositivoEvolucaoP6)
}
