import {revisarRimHidratacaoP6} from './revisao-renal-hidratacao-p6'
import {resumoPlanejamentoHidricoP6} from './planejamento-hidrico-p6'
import {prescricaoVisualAtual,type LeitoState} from './uti'
import {dadosFluidosComProntuario,dadosParaCalculoFluidos,aplicarPerdasInsensiveis,calcularRevisaoFluidos,laboratorioFluidos,estimarPerdasInsensiveis,statusUrgenciaTrs} from './revisao-fluidos'
import {motivosCondutaBundleP6} from './motivos-conduta-bundle-p6'
import {campoCondutaBundle} from './condutas-bundle-p6'
const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
export function numeroHidratacaoP6(v?:string){let t=(v??'').trim().replace(/\s*(?:mL\/h|mL|h)\s*$/i,'');if(/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(t))t=t.replace(/\./g,'');const n=/^[+-]?\d+(?:[.,]\d+)?$/.test(t)?Number(t.replace(',','.')):NaN;return Number.isFinite(n)?n:null}
const valido=(v:number|null)=>v!==null&&Number.isFinite(v)&&v>=0
const fmt=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:2})
export function hidratacaoPrescritaBundleP6(s:LeitoState){
 const todas=prescricaoVisualAtual(s).map(v=>v.texto),hidratacoes=todas.filter(v=>/^(?:HIDRATACAO\b|SF\s*(?:0[,.]9|0[,.]45|3)\b|SG\s*(?:5|10)\b|RINGER\b|SORO FISIOLOGICO\b)/.test(normal(v.trim())))
 const limites=todas.filter(v=>/RESTRICAO HIDRICA/.test(normal(v))).map(v=>{const m=/([\d.,]+)\s*ML\s*(?:\/\s*24\s*H|EM\s*24\s*H|\/\s*DIA)/.exec(normal(v));return m?numeroHidratacaoP6(m[1]):null}).filter((v):v is number=>v!==null&&v>0)
 if(!limites.length&&s.restricaoHidrica){const v=numeroHidratacaoP6(s.limiteHidrico24h);if(v!==null&&v>0)limites.push(v)}
 const unicos=[...new Set(limites)],limite24h=unicos.length===1?unicos[0]:null
 const ev=hidratacoes.filter(v=>/\b(?:EV|VENOSA|IV)\b/.test(normal(v)))
 const taxas=ev.map(v=>{const m=/([\d.,]+)\s*ML\s*\/\s*H\b/.exec(normal(v));return m?numeroHidratacaoP6(m[1]):null})
 const vazao=ev.length&&taxas.every(v=>valido(v))?taxas.reduce<number>((a,v)=>a+v!,0):!s.hidroVia&&s.confirmacoes?.hidro?0:null
 const volume24h=vazao!==null?vazao*24:null
 return {linhas:hidratacoes,ev,vazao,volume24h,limite24h,restricao:unicos.length>0||!!s.restricaoHidrica,limites:unicos,conflitoLimite:unicos.length>1}
}
/** Editing the explicit restriction also updates its imported prescription line. */
export function ajustarRestricaoHidricaPrescritaP6(s:LeitoState,patch:Partial<LeitoState>):Partial<LeitoState>{
 const ativo=patch.restricaoHidrica??s.restricaoHidrica,valor=numeroHidratacaoP6(patch.limiteHidrico24h??s.limiteHidrico24h)
 const editar=(linha:string)=>{
  if(!/^RESTRICAO HIDRICA\b/.test(normal(linha.trim())))return linha
  if(ativo===false)return ''
  if(valor===null||valor<=0)return linha
  return linha.replace(/[\d.,]+\s*mL\s*(?:\/\s*24\s*h|em\s*24\s*h|\/\s*dia)/i,String(valor)+' mL/24h')
 }
 return {...patch,prescManual:(s.prescManual||[]).map(editar),prescEditados:Object.fromEntries(Object.entries(s.prescEditados||{}).map(([k,v])=>[k,editar(v)]))}
}
export function dadosHidratacaoIntegradosP6(s:LeitoState,d:Record<string,string>):Record<string,string>{
 const base=dadosFluidosComProntuario(d,s),h=numeroHidratacaoP6(base.fluidosHoras),ingesta=numeroHidratacaoP6(s.ingestaHidrica24h)
 const f:Record<string,string>={...base,fluidosHorasPlano:d.fluidosHorasPlano??'24'}
 if(d.fluidosRenal===undefined&&s.hdSim)f.fluidosRenal='Terapia renal substitutiva'
 // Intake is measured data, whereas an infusion rate is a prescription reference.
 if(d.fluidosEntradas===undefined&&d.fluidosEntradasModo!=='detalhar'&&h===24&&valido(ingesta))f.fluidosEntradas=String(ingesta)
 if(d.piFebre==='sim'&&d.piTemperatura===undefined&&numeroHidratacaoP6(s.temp)!==null)f.piTemperatura=s.temp
 const auto=d.fluidosInsensiveisModo==='calculado'||d.fluidosInsensiveisModo===undefined
 return dadosParaCalculoFluidos(aplicarPerdasInsensiveis({...f,...(auto?{fluidosInsensiveisModo:'calculado'}:{})},d.fluidosPesoCalculo||s.peso))
}
export function avaliarHidratacaoIntegradaP6(s:LeitoState,dados:Record<string,string>,hoje:string){
 const prescricao=hidratacaoPrescritaBundleP6(s),d=dadosHidratacaoIntegradosP6(s,dados),calculo=calcularRevisaoFluidos(d,d.fluidosPesoCalculo||s.peso),lab=laboratorioFluidos(s,hoje)
 const informado=numeroHidratacaoP6(d.fluidosBalancoInformado),balanco=calculo.balanco??informado,pi=estimarPerdasInsensiveis(d,d.fluidosPesoCalculo||s.peso)
 const perdas=numeroHidratacaoP6(d.fluidosInsensiveis),balancoAjustado=balanco!==null&&valido(perdas)&&!!d.fluidosMetodo?balanco-perdas!:null
 const horas=numeroHidratacaoP6(d.fluidosHorasPlano)||24,outros=numeroHidratacaoP6(d.fluidosAportePlanejado)
 const limitePeriodo=prescricao.limite24h!==null?prescricao.limite24h*horas/24:null
 const tetoEv=limitePeriodo!==null&&valido(outros)?Math.max(0,limitePeriodo-outros!)/horas:null
 const excede=prescricao.volume24h!==null&&prescricao.limite24h!==null&&prescricao.volume24h>prescricao.limite24h
 let sugestao={acao:'Programo reavaliação hídrica',motivo:'Completar avaliação de perfusão, congestão e perdas antes de definir a intervenção',texto:'Conferir perfusão e congestão; creatinina e balanço isolados não definem soro ou diurético.'}
 const renal=revisarRimHidratacaoP6(s,d,hoje)
 const adequado=d.fluidosPerfusao==='Adequada',congesto=d.fluidosCongestao==='Sinais de congestão',semCongestao=d.fluidosCongestao==='Sem sinais identificados',estavel=d.fluidosFase==='Estabilizado / sem necessidade de expansão'
 if(statusUrgenciaTrs(d)==='Sim')sugestao={acao:'Solicito avaliação da nefrologia / TRS',motivo:'Critério de urgência dialítica assinalado',texto:'Discussão imediata de suporte renal conforme complicação e resposta ao tratamento.'}
 else if(d.fluidosPerfusao==='Comprometida')sugestao={acao:'Realizo teste de responsividade',motivo:congesto?'Hipoperfusão com congestão; necessidade de avaliação hemodinâmica individual':'Hipoperfusão; necessidade de esclarecer responsividade e tolerância a fluidos',texto:congesto?'Avaliação hemodinâmica imediata; não indicar expansão ou diurético automaticamente.':'Considerar teste dinâmico com avaliação de débito / volume sistólico e tolerância, antes de decidir por expansão.'}
 else if(congesto&&adequado&&estavel)sugestao={acao:d.fluidosRenal==='Terapia renal substitutiva'?'Solicito avaliação da nefrologia / TRS':'Administro diurético',motivo:'Congestão com perfusão adequada e estabilidade hemodinâmica',texto:'Considerar redução de aportes dispensáveis e remoção de fluidos após avaliação renal, eletrólitos e resposta prévia; individualizar a dose.'}
 else if(renal.reavaliar)sugestao={acao:renal.acao,motivo:renal.titulo,texto:renal.texto+' '+renal.meta}
 else if(excede&&adequado&&semCongestao)sugestao={acao:'Reduzo a hidratação venosa',motivo:'Aporte EV prescrito de '+fmt(prescricao.volume24h!)+' mL/24h acima da restrição de '+fmt(prescricao.limite24h!)+' mL/24h',texto:'Conferir todos os aportes e a vigência do limite hídrico antes de ajustar a vazão.'}
 else if(adequado&&semCongestao&&estavel)sugestao={acao:prescricao.restricao?'Mantenho a restrição hídrica':prescricao.ev.length?'Mantenho a hidratação atual':'Mantenho acompanhamento do balanço',motivo:lab.alertaRenal?'Perfusão adequada sem congestão; piora renal requer reavaliação individual':'Perfusão adequada e sem congestão identificada',texto:lab.alertaRenal?'Rever tendência renal, medicamentos, perdas e metas; não aumentar volume apenas pela elevação de creatinina.':'Rever a oferta total e as perdas quantificadas. Febre e pós-operatório exigem individualização, sem reposição fixa automática.'}
 if(d.fluidosPosOperatorio==='sim')sugestao.texto+=' Considerar retenção / redistribuição do pós-operatório e perdas por drenos.'
 return {prescricao,d,calculo,lab,balanco,balancoInformado:informado,divergenciaBalanco:informado!==null&&calculo.balanco!==null&&Math.abs(informado-calculo.balanco)>1,balancoAjustado,pi,tetoEv,excede,sugestao,renal}
}
export function validarCondutaHidricaP6(d:Record<string,string>,acao:string){
 const faltam:string[]=[]
 if(/Aumento|Reduzo|Ajusto a hidratação/.test(acao)&&!valido(numeroHidratacaoP6(d.fluidosNovaVazao)))faltam.push('nova vazão em mL/h')
 if(acao==='Administro diurético'&&!(d.fluidosDiureticoNome?.trim()&&d.fluidosDiureticoDose?.trim()&&d.fluidosDiureticoVia?.trim()))faltam.push('diurético, dose e via definidos')
 if(acao==='Ajusto a oferta hídrica oral / enteral'&&!(numeroHidratacaoP6(d.fluidosReposicao)!>0))faltam.push('volume adicional oral / enteral em mL')
 if(acao==='Realizo teste de responsividade'&&!d.fluidosTeste?.trim())faltam.push('teste utilizado')
 if(/Aumento|Reduzo|Ajusto a hidratação|oferta hídrica|diurético|teste de|reposição|Suspendo/.test(acao)&&!['Planejada','Realizada','Não realizada'].includes(d.fluidosEstadoConduta))faltam.push('situação da intervenção')
 if(d.fluidosEstadoConduta==='Não realizada'&&!d.fluidosImpedimento?.trim())faltam.push('motivo de não realização')
 const antes=numeroHidratacaoP6(d.fluidosVazaoAntes),depois=numeroHidratacaoP6(d.fluidosNovaVazao)
 if(antes!==null&&depois!==null&&(/Aumento/.test(acao)&&depois<=antes||/Reduzo/.test(acao)&&depois>=antes))faltam.push('nova vazão compatível com o aumento ou redução selecionado')
 return faltam
}

export function relatoHidratacaoIntegradaP6(s:LeitoState,dados:Record<string,string>,hoje:string){
 const r=avaliarHidratacaoIntegradaP6(s,dados,hoje),d=r.d,acao=dados[campoCondutaBundle('bundle-hidratacao')]||'',motivos=motivosCondutaBundleP6(s,'bundle-hidratacao',dados,acao),linhas:string[]=[]
 const revisado=!!acao||Object.keys(dados).some(k=>/^(fluidos|pi|trs)/.test(k)&&dados[k]?.trim())
 if(!revisado)return []
 const por=motivos.length?' por '+motivos.join('; '):''
 if(acao&&por&&!validarCondutaHidricaP6(dados,acao).length){
  const antes=numeroHidratacaoP6(dados.fluidosVazaoAntes)??r.prescricao.vazao,nova=numeroHidratacaoP6(dados.fluidosNovaVazao),estado=dados.fluidosEstadoConduta
  let intervencao=acao
  if(/Aumento|Reduzo|Ajusto a hidratação/.test(acao))intervencao='Hidratação venosa '+(/Aumento/.test(acao)?'aumentada':/Reduzo/.test(acao)?'reduzida':'ajustada')+(antes!==null?' de '+fmt(antes):'')+' para '+fmt(nova!)+' mL/h'
  if(acao==='Ajusto a oferta hídrica oral / enteral')intervencao='Reposição adicional oral / enteral de '+dados.fluidosReposicao+' mL'
  if(acao==='Administro diurético')intervencao='Administrado '+dados.fluidosDiureticoNome+' '+dados.fluidosDiureticoDose+' '+dados.fluidosDiureticoVia
  if(acao==='Realizo teste de responsividade')intervencao='Teste de responsividade realizado: '+dados.fluidosTeste
  if(acao==='Suspendo a hidratação venosa')intervencao='Hidratação venosa suspensa'
  if(estado==='Planejada')intervencao='Planejado: '+intervencao.replace('Administrado ','administrar ').replace(' realizada','').replace(' realizado','').replace(' aumentada',' — aumento').replace(' reduzida',' — redução').replace(' ajustada',' — ajuste').replace(' suspensa',' — suspensão')
  if(estado==='Não realizada')intervencao='Conduta não realizada: '+acao+'; impedimento: '+dados.fluidosImpedimento
  linhas.push(intervencao+por)
 }
 if(r.prescricao.vazao!==null)linhas.push('Oferta EV prescrita atual: '+fmt(r.prescricao.vazao)+' mL/h ('+fmt(r.prescricao.volume24h!)+' mL/24h)')
 if(r.prescricao.limite24h!==null)linhas.push('Restrição hídrica de '+fmt(r.prescricao.limite24h)+' mL/24h, considerando todas as vias')
 if(d.fluidosDiurese?.trim())linhas.push('Diurese '+d.fluidosDiurese+' mL'+(d.fluidosHoras?' em '+d.fluidosHoras+' h':'')+(r.calculo.diureseKgHora!==null?' ('+fmt(r.calculo.diureseKgHora)+' mL/kg/h)':''))
 if(r.balanco!==null)linhas.push('BH '+fmt(r.balanco)+' mL'+(r.calculo.balanco===null?' informado nos controles':' calculado pelas entradas e saídas'))
 if(r.divergenciaBalanco)linhas.push('BH dos controles '+fmt(r.balancoInformado!)+' mL; divergência com o cálculo a conferir')
 if(r.balancoAjustado!==null)linhas.push('BH com perdas não medidas estimadas: '+fmt(r.balancoAjustado)+' mL')
 if(d.piFebre==='sim'&&r.pi.total!==null)linhas.push('Febre de '+d.piTemperatura+' °C por '+d.piHorasFebre+' h; perdas estimadas: basal '+fmt(r.pi.basal!)+' mL + adicional térmico '+fmt(r.pi.febre!)+' mL'+(r.pi.sudorese?' + sudorese '+fmt(r.pi.sudorese)+' mL':''))
 if(r.lab.values.ureia||r.lab.values.creat)linhas.push('Ureia '+(r.lab.values.ureia||'não informada')+'; creatinina '+(r.lab.values.creat||'não informada')+(r.lab.anterior?.values.creat?' (anterior '+r.lab.anterior.values.creat+')':''))
 if(d.fluidosCongestao==='Sinais de congestão')linhas.push('Sinais de congestão')
 if(d.fluidosCongestao==='Sem sinais identificados')linhas.push('Sem sinais de congestão identificados')
 if(d.fluidosDiureticoResposta)linhas.push('Resposta ao diurético: '+d.fluidosDiureticoResposta.toLocaleLowerCase('pt-BR'))
 if(d.fluidosPosOperatorio==='sim')linhas.push('Pós-operatório: considerar retenção / redistribuição e perdas por drenos')
 if(d.fluidosReavaliar)linhas.push('Reavaliação: '+d.fluidosReavaliar)
 linhas.push(...resumoPlanejamentoHidricoP6(d,s.peso))
 if(r.renal.reavaliar)linhas.push('Revisão renal e hídrica: '+r.renal.titulo+'. '+r.renal.texto+' '+r.renal.meta)
 if(d.fluidosOfertaInsuficiente)linhas.push('Oferta insuficiente avaliada: '+d.fluidosOfertaInsuficiente)
 if(d.fluidosDeficitVolume)linhas.push('Déficit de volume: '+d.fluidosDeficitVolume)
 if(d.fluidosCausaRenal)linhas.push('Investigação da piora renal: '+d.fluidosCausaRenal)
 if(d.fluidosEvidenciasDeficit)linhas.push('Evidências de déficit: '+d.fluidosEvidenciasDeficit)
 if(d.fluidosRespostaRenal)linhas.push('Resposta após ajuste hídrico: '+d.fluidosRespostaRenal)
 if(d.fluidosPlano)linhas.push('Plano de fluidos: '+d.fluidosPlano)
 return linhas
}

