import type {LeitoState} from './uti'
import {SEDATIVOS,nomeProfilaxiaAtual} from './uti'
import {alvosNutricionais,avaliarOfertas,lerOfertas,dietaZeroExclusiva} from './avaliacao-nutricional'
import {totalOutrasCalorias} from './outras-calorias'
import {criteriosAdiarDieta,CRITERIOS_RETORNO} from './revisao-dieta'
import {dadosFluidosComProntuario,dadosParaCalculoFluidos,aplicarPerdasInsensiveis,calcularRevisaoFluidos,criteriosTrs} from './revisao-fluidos'
import {avaliarRiscoLamg,CAPRINI,PADUA,revisarTev} from './revisao-profilaxias'
import {insulinasPrescritasP6} from './revisao-glicemia-p6'
import {camIcuNaoAvaliavel,dorSedacaoNaoAplicavel,dispositivosLegadosBundle} from './bundle-uti'
import {condutaAtualBundle,campoMotivoBundle,MOTIVOS_MOBILIZACAO} from './condutas-bundle-p6'
import {gerarResumoBundle} from './resumo-bundle'
import {linhasExecucaoBundle} from './execucao-bundle'
import {narrarItemBundleP6} from './narrativa-bundle-p6'

export type RelatoClinicoBundleP6={id:string;titulo:string;linhas:string[]}
const limpo=(v:unknown)=>String(v??'').trim()
const fmt=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:2})
const texto=(v:string)=>v.replace(/\s+/g,' ').trim().replace(/[.;\s]+$/,'')
const frase=(v:string)=>texto(v)+'.'
const juntar=(xs:(string|false|undefined|null)[])=>xs.filter((v):v is string=>typeof v==='string'&&!!v.trim())

export function avaliacaoNutricionalBundleP6(s:LeitoState,d:Record<string,string>){
 if(dietaZeroExclusiva(s.dietaVia))return []
 const alvo=alvosNutricionais(s,d),ofertas=lerOfertas(s,d),r=avaliarOfertas(ofertas,alvo.vet,alvo.proteina,/parenteral.*perif/i.test(s.dietaVia),totalOutrasCalorias(d))
 const registrada=!!d.nutriOfertasV2&&(!d.nutriViaReferencia||d.nutriViaReferencia===s.dietaVia)
 const estimada=ofertas.some(o=>o.modo==='vazao'&&o.formula!=='refeicao'&&o.formula!=='artesanal')
 return juntar([
  alvo.vet!==null&&'Calculo VET alvo de '+fmt(alvo.vet)+' kcal/dia',
  alvo.proteina!==null&&'Defino proteína alvo de '+fmt(alvo.proteina)+' g/dia',
  registrada&&(estimada?'Estimo oferta energética de ':'Quantifico VET recebido de ')+fmt(r.kcal)+' kcal/dia'+(!r.energiaCompleta?' (quantificação parcial)':''),
  registrada&&(r.proteinaCompleta?'Quantifico proteína recebida de '+fmt(r.ptn)+' g/dia':'Registro proteína recebida ainda não completamente quantificada'),
  registrada&&r.alcanca!==null&&(r.alcanca?'Identifico VET alcançado':'Identifico VET não alcançado')+(r.percentual!==null?' ('+fmt(r.percentual)+'% da meta)':''),
  registrada&&r.alcanca===null&&'Mantenho a avaliação do alcance do VET em aberto por dados incompletos',
  registrada&&r.alcancaProteina!==null&&(r.alcancaProteina?'Identifico meta proteica alcançada':'Identifico meta proteica não alcançada'),
 ])
}

export function usarAvaliacaoNutricionalNoPlanoP6(s:LeitoState,d:Record<string,string>){
 const resumo=avaliacaoNutricionalBundleP6(s,d).join('. ')
 const anterior=d.dietaResumoAvaliacao||''
 const manual=(anterior?(d.dietaMotivo||'').replace(anterior,''):d.dietaMotivo||'').trim()
 return {resumo,plano:[manual===resumo?'':manual,resumo].filter(Boolean).join('\n')}
}

export function relatosClinicosBundleP6(s:LeitoState,chave:string):RelatoClinicoBundleP6[]{
 const p=s.bundleUtiP6?.plantoes?.[chave],d=p?.dados||{},x=s.p6Integracoes||{},data=chave.split(':')[0],turno=chave.slice(11)
 return gerarResumoBundle(s,chave).map(sec=>{
  const id=sec.id==='dieta'?'6':sec.id==='hidratacao'?'bundle-hidratacao':sec.id
  const acao=limpo(condutaAtualBundle(s,id,d)),motivo=limpo(d[campoMotivoBundle(id)])
  let linhas:string[]=[]
  const add=(...vs:(string|false|undefined|null)[])=>linhas.push(...juntar(vs))
  if(sec.id==='dieta'){
   const zero=dietaZeroExclusiva(s.dietaVia),criterios=criteriosAdiarDieta.filter(([k])=>d[k]==='sim').map(([,v])=>v)
   const conduta=acao||(zero&&d.dietaPodeProgredir==='Não'?'Mantenho dieta zero':zero&&d.dietaPodeProgredir==='Sim'?'Programo retorno progressivo da dieta':'')
   if(conduta)add(conduta+((motivo||zero&&criterios.length)?' por '+[motivo,...(zero?criterios:[])].filter(Boolean).join('; '):''))
   else if(criterios.length)add('Identifico impedimentos à progressão da dieta: '+criterios.join('; '))
   if(!acao&&!zero&&d.dietaProgressao)add(narrarItemBundleP6(sec.id,'Evolução da dieta registrada: '+d.dietaProgressao))
   const avaliacao=avaliacaoNutricionalBundleP6(s,d);add(...avaliacao)
   if(d.dietaVomitos)add(d.dietaVomitos==='Sim'?'Registro vômitos no período':'Não registro vômitos no período')
   if(d.dietaTolerancia)add('Avalio tolerância à dieta: '+d.dietaTolerancia)
   const retorno=CRITERIOS_RETORNO.filter(([k])=>d[k]==='sim').map(([,v])=>v)
   if(zero&&retorno.length)add('Confirmo critérios para retorno da dieta: '+retorno.join('; '))
   const plano=d.dietaResumoAvaliacao?d.dietaMotivo?.replace(d.dietaResumoAvaliacao,'').trim():d.dietaMotivo
   if(plano&&(!d.dietaMotivoVia||d.dietaMotivoVia===s.dietaVia)&&!(zero&&/^Calculo VET alvo|^VET [\d.,]+ kcal/.test(plano))&&texto(plano)!==texto(avaliacao.join('. ')))add('Defino plano nutricional: '+plano)
  }else if(sec.id==='hidratacao'){
   const revisada=Object.keys(d).some(k=>/^(fluidos|pi|trs)/.test(k)&&limpo(d[k]))||!!acao
   if(revisada){
    const f=dadosParaCalculoFluidos(aplicarPerdasInsensiveis(dadosFluidosComProntuario(d,s),d.fluidosPesoCalculo||s.peso)),r=calcularRevisaoFluidos(f,d.fluidosPesoCalculo||s.peso)
    if(acao)add(acao+(motivo?' por '+motivo:''))
    if(limpo(f.fluidosDiurese))add('Registro diurese de '+f.fluidosDiurese+' mL'+(f.fluidosHoras?' em '+f.fluidosHoras+' h':''))
    if(r.diureseKgHora!==null)add('Calculo diurese de '+fmt(r.diureseKgHora)+' mL/kg/h')
    if(r.balanco!==null)add('Registro balanço hídrico de '+fmt(r.balanco)+' mL'+(f.fluidosHoras?' em '+f.fluidosHoras+' h':''))
    else if(limpo(f.fluidosBalancoInformado))add('Registro balanço hídrico informado de '+f.fluidosBalancoInformado+' mL')
    if(r.balancoEstimado!==null)add('Estimo balanço com perdas não medidas de '+fmt(r.balancoEstimado)+' mL')
    for(const [key,label] of Object.entries({fluidosCongestao:'Congestão',fluidosPerfusao:'Perfusão',fluidosRenal:'Função renal',fluidosEletrolitos:'Eletrólitos',fluidosFase:'Fase hemodinâmica',fluidosResponsividade:'Responsividade a fluidos',fluidosDiureticoResposta:'Resposta ao diurético',fluidosEdemaPulmonar:'Edema pulmonar por sobrecarga',fluidosPerdas:'Perdas adicionais',fluidosMetaBalanco:'Meta de balanço (mL)',trsUrgencia:'Urgência dialítica'}))if(limpo(d[key]))add(narrarItemBundleP6(sec.id,label+': '+d[key].replace(/\|/g,'; ')))
    for(const [key,label] of criteriosTrs)if(d[key]==='Sim')add('Identifico critério de TRS: '+label)
    if(d.fluidosAjusteRealizado==='Sim')add('Realizo ajuste da hidratação'+(d.fluidosAjusteDescricao?': '+d.fluidosAjusteDescricao:''))
    else if(d.fluidosAjusteRealizado==='Não'&&!acao)add('Mantenho a hidratação sem ajuste nesta revisão')
    if(d.fluidosInsensiveisModo&&limpo(f.fluidosInsensiveis))add('Estimo perdas insensíveis de '+f.fluidosInsensiveis+' mL'+(f.fluidosMetodo?' pelo método '+f.fluidosMetodo:''))
    if(d.fluidosManutencao==='sim')add('Defino finalidade de manutenção e alvo hídrico individual')
    for(const [key,label] of [['fluidosIdosoFragil','idoso / fragilidade'],['fluidosCardiopatia','insuficiência cardíaca'],['fluidosDesnutricao','desnutrição / risco de realimentação']])if(d[key]==='sim')add('Considero '+label+' no planejamento hídrico')
    if(d.fluidosAlvoModo==='total'&&limpo(d.fluidosAlvoTotal))add('Defino alvo hídrico total de '+d.fluidosAlvoTotal+' mL no período')
    else if(limpo(d.fluidosAlvoKgDia))add('Defino alvo hídrico de '+d.fluidosAlvoKgDia+' mL/kg/dia')
    if(d.fluidosAvaliacao)add('Registro avaliação hídrica: '+d.fluidosAvaliacao)
    if(d.fluidosPlano)add('Defino plano de fluidos: '+d.fluidosPlano)
    if(d.fluidosReavaliar)add('Programo reavaliação: '+d.fluidosReavaliar)
   }
  }else if(sec.id==='bundle-dor'){
   const revisao=d.revisaoSedacao||x.revisaoSedacao
   if(acao)add(acao+(motivo?' por '+motivo:''))
   else if(revisao)add(narrarItemBundleP6(sec.id,'Sedação: '+revisao))
   if(acao||revisao||s.bps||x.rassMeta||d.sedacaoPlano){
    if(s.bps)add('Avalio a dor com BPS de '+s.bps)
    if(!dorSedacaoNaoAplicavel(s)){
     if(s.rass)add('Registro RASS atual de '+s.rass)
     if(x.rassMeta)add((/Mantenho/.test(acao)||revisao==='Manter'?'Mantenho':'Defino')+' meta de RASS em '+x.rassMeta)
     if(x.indicacaoProfunda)add('Registro indicação de sedação profunda: '+x.indicacaoProfunda)
    }
    if(s.sedoSim){const sedativos=SEDATIVOS.filter(v=>s.sedo?.[v.k]?.on).map(v=>v.n+(s.sedo[v.k].vazao?' '+s.sedo[v.k].vazao+' mL/h':''));if(sedativos.length)add('Registro sedoanalgesia em uso: '+sedativos.join('; '))}
    if(d.sedacaoPlano)add('Defino reavaliação da sedoanalgesia: '+d.sedacaoPlano)
   }
  }else if(sec.id==='bundle-tre'){
   if(x.despertar&&x.despertar!=='Pendente')add(narrarItemBundleP6(sec.id,'Despertar: '+x.despertar))
   if(x.tre==='Realizado'){
    add('Realizo teste de respiração espontânea'+(x.resultadoTre?': '+x.resultadoTre.replace(' — extubado',''):''))
    if(x.viaAereaPosTre==='Foi extubado'||x.resultadoTre==='Tolerado — extubado')add('Registro paciente extubado após o TRE')
    else if(x.viaAereaPosTre==='Permanece intubado')add('Mantenho o paciente intubado após o TRE')
   }else if(x.tre&&x.tre!=='Pendente')add(narrarItemBundleP6(sec.id,'TRE: '+x.tre))
   if(d.despertarMotivo)add('Registro impedimento ao despertar: '+d.despertarMotivo)
   if(d.treMotivo)add('Registro impedimento / reavaliação do TRE: '+d.treMotivo)
  }else if(sec.id==='bundle-delirium'){
   const cam=(s.camIcu||[]).filter(v=>v.data===data&&v.turno===turno&&v.resultado!=='Pendente').at(-1)
   if(cam)add(camIcuNaoAvaliavel(s)?'Registro CAM-ICU não avaliável no estado atual':'Avalio CAM-ICU '+cam.resultado.toLocaleLowerCase('pt-BR')+(cam.resultado==='Positivo'?' para delirium':cam.resultado==='Negativo'?' para delirium':''))
   const medidas=['orientação e comunicação','ciclo dia/noite e sono','óculos / aparelhos auditivos','revisão de medicamentos','controle da dor','mobilização conforme segurança']
   const realizadas=medidas.filter((_,i)=>d['deliriumStatus'+i]==='Realizada'||!d['deliriumStatus'+i]&&d['delirium'+i]==='sim')
   if(realizadas.length)add('Realizo medidas não farmacológicas para delirium: '+realizadas.join('; '))
   for(let i=0;i<medidas.length;i++)if(['Não realizada','Impedida'].includes(d['deliriumStatus'+i]))add('Não realizo '+medidas[i]+(d['deliriumMotivo'+i]?' por '+d['deliriumMotivo'+i]:''))
   if(acao)add(acao+(motivo?': '+motivo:''))
   if(d.sono)add('Defino medidas para sono: '+d.sono)
   for(const [key,label] of [['contencaoMecanica','contenção mecânica'],['contencaoQuimica','controle medicamentoso da agitação']]){
    const v=d[key];if(!v)continue
    add((v==='Não utilizo'?'Não utilizo ':v==='Suspendo'?'Suspendo ':v==='Inicio temporariamente'?'Inicio temporariamente ':'Mantenho temporariamente ')+label+(d[key+'Motivo']?' por '+d[key+'Motivo']:''))
    if(['Mantenho temporariamente','Inicio temporariamente'].includes(v)){if(d[key+'Detalhe'])add('Defino '+label+': '+d[key+'Detalhe']);if(d[key+'Reavaliar'])add('Programo reavaliação de '+label+': '+d[key+'Reavaliar'])}
   }
  }else if(sec.id==='9'){
   const pr=s.revisoesProfilaxiasP6?.[data]||{}
   for(const tipo of ['tev','lamg'] as const){
    const nome=tipo==='tev'?'TEV':'LAMG',v=pr[tipo+'Conduta'],riscos=tipo==='lamg'?avaliarRiscoLamg(pr).riscos:(pr[pr.tevModelo==='caprini'?'tevCaprini':'tevPadua']||'').split('|').map(id=>(pr.tevModelo==='caprini'?CAPRINI:PADUA).find(c=>c.id===id)?.label).filter((v):v is string=>!!v)
    const detalhes=tipo==='tev'?juntar([pr.tevContexto==='uti'&&'paciente crítico / UTI',pr.tevSangramento==='Sim'&&'sangramento ativo / risco hemorrágico',pr.tevTerapeutica==='Sim'&&'anticoagulação terapêutica em curso',pr.tevContraHeparina==='Sim'&&'contraindicação a heparinas / HIT',...riscos]):riscos
    if(v){const agente=(tipo==='tev'?s.tevSim&&s.tevTxt:s.lamgSim&&s.lamgTxt)||'';add(v+' profilaxia de '+nome+(['Mantenho','Inicio'].includes(v)&&agente?' com '+nomeProfilaxiaAtual(agente,tipo):'')+((pr[tipo+'Motivo']||detalhes.length)?' por '+[pr[tipo+'Motivo'],...detalhes].filter(Boolean).join('; '):''))}
    else if(pr[tipo==='tev'?'tevRevisado':'lamgRevisada']==='sim')add('Reviso indicação de profilaxia de '+nome+(detalhes.length>0?': '+detalhes.join('; '):' sem critérios de risco assinalados'))
    if(tipo==='tev'&&(pr.tevPadua||pr.tevCaprini)){const r=revisarTev(pr);add('Calculo '+(r.modelo==='caprini'?'Caprini':'Pádua')+' de '+r.pontos+' pontos')}
   }
   if(!pr.tevConduta&&!pr.lamgConduta&&pr.conclusao&&pr.conclusaoRevisar!=='sim')add('Defino plano de profilaxias: '+pr.conclusao)
  }else if(sec.id==='bundle-mobilizacao'){
   if(limpo(d.imsAtual))add('Avalio IMS atual em '+d.imsAtual)
   if(limpo(d.imsAlvo))add('Defino IMS alvo em '+d.imsAlvo)
   const motivos=MOTIVOS_MOBILIZACAO.filter(([k])=>d[k]==='sim').map(([,v])=>v)
   if(acao)add(acao+((motivo||motivos.length)?' por '+[motivo,...motivos].filter(Boolean).join('; '):''))
   else if(d.mobilizacaoEvolucao)add(narrarItemBundleP6(sec.id,'Mobilização: '+d.mobilizacaoEvolucao))
   else if(motivos.length)add('Identifico impedimentos à mobilização: '+motivos.join('; '))
   if(d.mobilizacaoPlano)add('Defino atividade / reavaliação: '+d.mobilizacaoPlano)
   add(...sec.revisao.filter(v=>/^Revisão em|^Após ajuste/.test(v)).map(v=>narrarItemBundleP6(sec.id,v)))
  }else if(sec.id==='bundle-dispositivos'){
   const ds=[...(x.dispositivos||[]),...dispositivosLegadosBundle(s).map(a=>({...a,id:'legado-'+a.nome,revisao:'',justificativa:'',retirado:''}))]
   for(const a of ds){
    if(a.retirado){add('Registro retirada de '+a.nome+' em '+a.retirado);continue}
    if(a.revisao)add((a.revisao==='Manter'?'Mantenho '+a.nome:a.revisao==='Planejar retirada'?'Planejo retirada de '+a.nome:'Reavalio '+a.nome)+(a.justificativa?' por '+a.justificativa:''))
    else if(a.justificativa)add('Registro indicação de '+a.nome+': '+a.justificativa)
    const m=s.bundleUtiP6?.dispositivos?.[a.id]
    if(m?.funcionamento)add('Avalio funcionamento de '+a.nome+': '+m.funcionamento)
    if(m?.curativo)add('Avalio curativo / local de '+a.nome+': '+m.curativo)
    if(m?.acao)add('Programo '+m.acao.toLocaleLowerCase('pt-BR')+' de '+a.nome+(m.dataReferencia?' a partir de '+m.dataReferencia:'')+(m.intervaloDias?' a cada '+m.intervaloDias+' dia(s)':'')+(m.protocolo?' conforme '+m.protocolo:''))
   }
  }else if(sec.id==='21'){
   for(const [i,a] of (s.atbSim?s.atbs||[]:[]).entries()){
    const r=x.atbRevisoes?.[a.nome+'-'+a.data+'-'+i];if(!r)continue
    if(r.conduta)add((r.conduta==='Manter'?'Mantenho ':r.conduta==='Suspender'?'Suspendo ':r.conduta==='Trocar'?'Defino troca de ':r.conduta==='Descalonar'?'Defino descalonamento de ':'Defino escalonamento de ')+a.nome+(r.justificativa?' por '+r.justificativa:''))
    if(r.renal&&r.renal!=='Pendente')add(r.renal==='Realizo ajuste renal'?'Realizo ajuste renal de '+a.nome:r.renal==='Programo ajuste renal'?'Programo ajuste renal de '+a.nome:r.renal==='Mantenho dose após revisão renal'?'Mantenho a dose de '+a.nome+' após revisão da função renal':r.renal==='Revisado'?'Reviso a necessidade de ajuste renal de '+a.nome:'Registro ajuste renal não aplicável a '+a.nome)
    if(r.duracao)add('Defino duração planejada de '+a.nome+' em '+r.duracao+' dias')
    if(r.culturas)add('Reviso culturas para '+a.nome+': '+r.culturas.toLocaleLowerCase('pt-BR'))
   }
  }else if(sec.id==='bundle-glicemia'){
   const aval=s.glicemiaRevisaoP6?.avaliacoes?.[chave]
   add(...sec.revisao.filter(v=>!v.startsWith('Observação registrada:')).map(v=>narrarItemBundleP6(sec.id,v)))
   if(aval?.fatores)add('Identifico fatores relacionados à glicemia: '+aval.fatores)
   if(aval?.justificativa)add('Defino avaliação glicêmica: '+aval.justificativa)
   if(acao==='Mantenho o esquema de insulina prescrito'){
    const ins=insulinasPrescritasP6(s)
    if(ins.length)add('Mantenho insulinoterapia nas doses prescritas: '+ins.map(i=>i.texto+(i.horario?' ('+i.horario+')':'')).join('; '))
    else add('Planejo manter insulinoterapia; esquema de insulina não identificado na prescrição atual')
   }else if(acao)add(acao)
   if(motivo)add('Defino ajuste / reavaliação glicêmica: '+motivo)
  }else if(sec.id==='bundle-cabeceira'){
   if(acao){const angulo=acao==='Ajusto a cabeceira para o ângulo alvo'?d.cabeceiraAlvo:s.cabeceiraGraus;add((acao==='Mantenho a cabeceira no ângulo atual'?'Mantenho cabeceira':acao==='Ajusto a cabeceira para o ângulo alvo'?'Ajusto cabeceira':'Individualizo posicionamento')+(angulo&&angulo!=='Outro'?' a '+angulo+'°':'')+((d.cabeceiraMotivo||motivo)?' para '+[d.cabeceiraMotivo,motivo].filter(Boolean).join('; '):''))}
   else {if(s.cabeceiraGraus)add('Registro cabeceira atual a '+s.cabeceiraGraus+'°');if(d.cabeceiraAlvo)add('Defino cabeceira alvo em '+d.cabeceiraAlvo+(d.cabeceiraAlvo!=='Outro'?'°':''));if(d.cabeceiraMotivo)add('Defino finalidade do posicionamento: '+d.cabeceiraMotivo)}
   if(d.cabeceiraJustificativa)add('Registro justificativa do posicionamento: '+d.cabeceiraJustificativa)
  }else if(sec.id==='bundle-familia'){
   const c=s.bundleUtiP6?.contatos?.[p?.contatoId||'']
   if(c?.status&&c.status!=='Pendente')add((c.status==='Realizada'?'Realizo comunicação com a família':c.status==='Tentativa sem sucesso'?'Registro tentativa de comunicação sem sucesso':'Registro comunicação familiar não aplicável')+(c.nome?' — '+c.nome:'')+(c.forma?', '+c.forma:'')+(c.horario?' às '+c.horario:'')+(c.motivo?' por '+c.motivo:''))
   if(c?.resumo)add(narrarItemBundleP6(sec.id,c.resumo))
   if(c?.pendencias)add('Programo retorno / apoio: '+c.pendencias)
  }
  const checagem=Object.entries(p?.checagens||{}).find(([key])=>key===id)?.[1]
  if(checagem?.observacao)add(narrarItemBundleP6(sec.id,checagem.observacao))
  if(checagem?.status==='contraindicado'&&!acao)add('Identifico contraindicação neste tópico'+(checagem.observacao?': '+checagem.observacao:''))
  add(...linhasExecucaoBundle(id,d).map(v=>narrarItemBundleP6(sec.id,v)))
  return {id:sec.id,titulo:sec.titulo,linhas:[...new Set(linhas.map(texto).filter(Boolean))].map(frase)}
 })
}
