import {sondaDigestivaP6} from './controles-dispositivos-p6'
import {normalizarNomeDispositivoP6} from './nomes-dispositivos-p6'
import {antibioticosAtuaisBundleP6,profilaxiasPrescritasBundleP6} from './bundle-prescricao-atual'
import {textoBundleConcisoP6} from './texto-bundle-conciso-p6'
import {relatoHidratacaoIntegradaP6} from './hidratacao-integrada-bundle-p6'
import {motivosCondutaBundleP6,motivosProfilaxiaBundleP6} from './motivos-conduta-bundle-p6'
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
  registrada&&r.alcanca===null&&'Não concluo a avaliação do alcance do VET por dados incompletos',
  registrada&&r.alcancaProteina!==null&&(r.alcancaProteina?'Identifico meta proteica alcançada':'Identifico meta proteica não alcançada'),
 ])
}

export function usarAvaliacaoNutricionalNoPlanoP6(s:LeitoState,d:Record<string,string>){
 const resumo=avaliacaoNutricionalBundleP6(s,d).join('. ')
 const anterior=d.dietaResumoAvaliacao||''
 const manual=(anterior?(d.dietaMotivo||'').replace(anterior,''):d.dietaMotivo||'').trim()
 return {resumo,plano:[manual===resumo?'':manual,resumo].filter(Boolean).join('\n')}
}

export function relatosClinicosBundleP6(s:LeitoState,chave:string,paraEvolucao=false):RelatoClinicoBundleP6[]{
 const p=s.bundleUtiP6?.plantoes?.[chave],d=p?.dados||{},x=s.p6Integracoes||{},data=chave.split(':')[0],turno=chave.slice(11)
 return gerarResumoBundle(s,chave).map(sec=>{
  const id=sec.id==='dieta'?'6':sec.id==='hidratacao'?'bundle-hidratacao':sec.id
  const acaoSelecionada=limpo(condutaAtualBundle(s,id,d)),motivos=motivosCondutaBundleP6(s,id,d,acaoSelecionada,chave),motivo=motivos.join('; '),acao=acaoSelecionada
  let linhas:string[]=[]
  const add=(...vs:(string|false|undefined|null)[])=>linhas.push(...juntar(vs))
  if(sec.id==='dieta'){
   const zero=dietaZeroExclusiva(s.dietaVia),criterios=criteriosAdiarDieta.filter(([k])=>d[k]==='sim').map(([,v])=>v)
   const conduta=acao||(zero&&d.dietaPodeProgredir==='Não'&&criterios.length?'Não progrido a dieta':'')
   const causaDieta=motivo||(zero?criterios.join('; '):'')
   if(conduta)add(conduta+(causaDieta?' por '+causaDieta:''))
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
   add(...relatoHidratacaoIntegradaP6(s,d,data))
  }else if(sec.id==='bundle-dor'){
   const revisao=d.revisaoSedacao||x.revisaoSedacao
   const legada:Record<string,string>={Manter:'Mantenho sedação',Reduzir:'Planejo reduzir a sedação','Avaliar troca':'Avalio a troca da sedação','Sem sedação / não se aplica':'Mantenho o paciente sem sedação'}
   const conduta=acao||revisao&&legada[revisao]||''
   const semSedacao=paraEvolucao&&conduta===legada['Sem sedação / não se aplica']
   if(conduta&&!semSedacao){
    const detalhes:string[]=[]
    if(s.bps)detalhes.push('BPS '+s.bps)
    if(!dorSedacaoNaoAplicavel(s)){
     if(s.rass)detalhes.push('RASS '+s.rass)
     if(s.rass?.trim()&&x.rassMeta)detalhes.push('meta de RASS '+x.rassMeta)
    }
    if(s.sedoSim){const sedativos=SEDATIVOS.filter(v=>s.sedo?.[v.k]?.on).map(v=>v.n+(s.sedo[v.k].vazao?' '+s.sedo[v.k].vazao+' mL/h':''));if(sedativos.length)detalhes.push('em uso de '+sedativos.join('; '))}
    add(conduta+(motivo?' por '+motivo:'')+(detalhes.length?'; '+detalhes.join('; '):''))
   }
   if(conduta&&d.sedacaoPlano)add('Programo reavaliação da sedoanalgesia: '+d.sedacaoPlano)
  }else if(sec.id==='bundle-tre'){
   if(x.despertar&&x.despertar!=='Pendente')add(narrarItemBundleP6(sec.id,'Despertar: '+x.despertar))
   if(x.tre==='Realizado'){
    add('Realizo teste de respiração espontânea'+(x.resultadoTre?': '+x.resultadoTre.replace(' — extubado',''):''))
    if(x.viaAereaPosTre==='Foi extubado'||x.resultadoTre==='Tolerado — extubado')add('Registro paciente extubado após o TRE')
    else if(x.viaAereaPosTre==='Permanece intubado'&&(d.motivoViaAerea||x.resultadoTre==='Não tolerado'))add('Mantenho o paciente intubado por '+(d.motivoViaAerea||'TRE não tolerado'))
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
   if(acao)add(acao+(motivo?' por '+motivo:''))
   if(d.sono)add('Defino medidas para sono: '+d.sono)
   for(const [key,label] of [['contencaoMecanica','contenção mecânica'],['contencaoQuimica','controle medicamentoso da agitação']]){
    const v=d[key];if(!['Não utilizo','Suspendo','Inicio temporariamente','Mantenho temporariamente'].includes(v))continue;if(['Mantenho temporariamente','Inicio temporariamente'].includes(v)&&!d[key+'Motivo']?.trim())continue
    add((v==='Não utilizo'?'Não utilizo ':v==='Suspendo'?'Suspendo ':v==='Inicio temporariamente'?'Inicio temporariamente ':'Mantenho temporariamente ')+label+(d[key+'Motivo']?' por '+d[key+'Motivo']:''))
    if(['Mantenho temporariamente','Inicio temporariamente'].includes(v)){if(d[key+'Detalhe'])add('Defino '+label+': '+d[key+'Detalhe']);if(d[key+'Reavaliar'])add('Programo reavaliação de '+label+': '+d[key+'Reavaliar'])}
   }
  }else if(sec.id==='9'){
   const pr=s.revisoesProfilaxiasP6?.[data]||{}
   for(const tipo of ['tev','lamg'] as const){
    const nome=tipo==='tev'?'TEV':'LAMG',v=pr[tipo+'Conduta'],riscos=tipo==='lamg'?avaliarRiscoLamg(pr).riscos:(pr[pr.tevModelo==='caprini'?'tevCaprini':'tevPadua']||'').split('|').map(id=>(pr.tevModelo==='caprini'?CAPRINI:PADUA).find(c=>c.id===id)?.label).filter((v):v is string=>!!v)
    const detalhes=tipo==='tev'?juntar([pr.tevContexto==='uti'&&'paciente crítico / UTI',pr.tevSangramento==='Sim'&&'sangramento ativo / risco hemorrágico',pr.tevTerapeutica==='Sim'&&'anticoagulação terapêutica em curso',pr.tevContraHeparina==='Sim'&&'contraindicação a heparinas / HIT',...riscos]):riscos
    const causas=motivosProfilaxiaBundleP6(tipo,pr)
    if(v){const profilaxia=profilaxiasPrescritasBundleP6(s)[tipo],agente=profilaxia.prescrita?(tipo==='tev'?s.tevTxt:s.lamgTxt):'';add(v+' profilaxia de '+nome+(['Mantenho','Inicio'].includes(v)&&agente?' com '+nomeProfilaxiaAtual(agente,tipo):'')+(causas.length?' por '+causas.join('; '):''))}
    else if(pr[tipo==='tev'?'tevRevisado':'lamgRevisada']==='sim')add('Reviso indicação de profilaxia de '+nome+(detalhes.length>0?': '+detalhes.join('; '):' sem critérios de risco assinalados'))
    if(tipo==='tev'&&(pr.tevPadua||pr.tevCaprini)){const r=revisarTev(pr);add('Calculo '+(r.modelo==='caprini'?'Caprini':'Pádua')+' de '+r.pontos+' pontos')}
   }
   if(!pr.tevConduta&&!pr.lamgConduta&&pr.conclusao&&pr.conclusaoRevisar!=='sim')add('Defino plano de profilaxias: '+pr.conclusao)
  }else if(sec.id==='bundle-mobilizacao'){
   const motivos=MOTIVOS_MOBILIZACAO.filter(([k])=>d[k]==='sim').map(([,v])=>v)
   if(acao)add(acao+(motivo?' por '+motivo:''))
   else if(d.mobilizacaoEvolucao&&motivo)add(narrarItemBundleP6(sec.id,'Mobilização: '+d.mobilizacaoEvolucao)+(motivo?' por '+motivo:''))
   else if(motivos.length)add('Identifico impedimentos à mobilização: '+motivos.join('; '))
   if(d.mobilizacaoPlano)add('Defino atividade / reavaliação: '+d.mobilizacaoPlano)
   if(limpo(d.imsAtual))add('Avalio IMS atual em '+d.imsAtual)
   if(limpo(d.imsAlvo))add('Defino IMS alvo em '+d.imsAlvo)
   add(...sec.revisao.filter(v=>/^Revisão em|^Após ajuste/.test(v)).map(v=>narrarItemBundleP6(sec.id,v)))
  }else if(sec.id==='bundle-dispositivos'){
   const ds=[...(x.dispositivos||[]),...dispositivosLegadosBundle(s).map(a=>({...a,id:'legado-'+a.nome,revisao:'',justificativa:'',retirado:''}))]
   for(const a of ds){
    if(paraEvolucao&&sondaDigestivaP6(a.nome))continue
    if(a.retirado){
     const semData=paraEvolucao&&normalizarNomeDispositivoP6(a.nome)==='SVD'
     add('Retiro '+a.nome+(semData?'':' em '+a.retirado))
     continue
    }
    const verbos:Record<string,string>={Manter:'Mantenho ',Reavaliar:'Reavalio a indicação de ','Planejar retirada':'Planejo retirada de ',Retirar:'Retiro ',Trocar:'Troco '}
    if(!a.revisao||!verbos[a.revisao])continue
    const partes:string[]=[verbos[a.revisao]+a.nome+(a.justificativa?.trim()?' por '+a.justificativa:'')]
    const m=s.bundleUtiP6?.dispositivos?.[a.id]
    if(m?.funcionamento)partes.push('funcionamento '+m.funcionamento.toLocaleLowerCase('pt-BR'))
    if(m?.curativo)partes.push('curativo local '+m.curativo.toLocaleLowerCase('pt-BR'))
    if(m?.acao)partes.push('programação: '+m.acao.toLocaleLowerCase('pt-BR')+(m.dataReferencia?' a partir de '+m.dataReferencia:'')+(m.intervaloDias?' a cada '+m.intervaloDias+' dia(s)':'')+(m.protocolo?' conforme '+m.protocolo:''))
    if(partes.length)add(partes.join(', '))
   }
  }else if(sec.id==='21'){
   if(x.culturasAtb)add('Culturas '+x.culturasAtb.toLocaleLowerCase('pt-BR'))
   for(const {a,chave} of antibioticosAtuaisBundleP6(s)){
    const r=x.atbRevisoes?.[chave];if(!r)continue
    const partes:string[]=[]
    const verbos:Record<string,string>={Manter:'Mantenho ',Suspender:'Suspendo ',Trocar:'Defino troca de ',Descalonar:'Defino descalonamento de ',Escalonar:'Defino escalonamento de '}
    if(!r.conduta||!verbos[r.conduta])continue
    let principal=verbos[r.conduta]+a.nome+(r.justificativa?.trim()?' por '+r.justificativa:'')
    const renal=r.renal==='Realizo ajuste renal'?'com ajuste renal realizado':r.renal==='Programo ajuste renal'?'com ajuste renal programado':['Mantenho dose após revisão renal','Sem ajuste'].includes(r.renal)?'sem ajuste renal':r.renal==='Não aplicável'?'ajuste renal não aplicável':r.renal&&r.renal!=='Pendente'&&r.renal!=='Revisado'?'ajuste renal: '+r.renal:''
    if(renal)principal+=', '+renal
    partes.push(principal)
    if(r.culturas&&r.culturas!==x.culturasAtb)partes.push('Culturas '+(r.culturas==='Aguardar'?'pendentes':r.culturas.toLocaleLowerCase('pt-BR')))
    if(r.duracao)partes.push('Duração planejada: '+r.duracao+(/^\d+(?:[.,]\d+)?$/.test(r.duracao)?' dias':''))
    add(partes.join('; '))
   }
  }else if(sec.id==='bundle-glicemia'){
   const aval=s.glicemiaRevisaoP6?.avaliacoes?.[chave]
   add(...sec.revisao.filter(v=>!v.startsWith('Observação registrada:')).map(v=>narrarItemBundleP6(sec.id,v)))
   if(aval?.fatores)add('Identifico fatores relacionados à glicemia: '+aval.fatores)
   if(aval?.justificativa)add('Defino avaliação glicêmica: '+aval.justificativa)
   if(acao==='Mantenho o esquema de insulina prescrito'){
    const ins=insulinasPrescritasP6(s)
    if(ins.length)add('Mantenho insulinoterapia nas doses prescritas: '+ins.map(i=>i.texto+(i.horario?' ('+i.horario+')':'')).join('; ')+(motivo?' por '+motivo:''))
    else add('Planejo manter insulinoterapia'+(motivo?' por '+motivo:'')+'; esquema de insulina não identificado na prescrição atual')
   }else if(acao)add(acao+(motivo?' por '+motivo:''))
   if(d.glicemiaAjusteDescricao&&acao)add('Ajuste definido: '+d.glicemiaAjusteDescricao)
  }else if(sec.id==='bundle-cabeceira'){
   if(acao){const angulo=acao==='Ajusto a cabeceira para o ângulo alvo'?d.cabeceiraAlvo:s.cabeceiraGraus;add((acao==='Mantenho a cabeceira no ângulo atual'?'Mantenho cabeceira':acao==='Ajusto a cabeceira para o ângulo alvo'?'Ajusto cabeceira':'Individualizo posicionamento')+(angulo&&angulo!=='Outro'?' a '+angulo+'°':'')+(motivo?' por '+motivo:''))}
   else {if(s.cabeceiraGraus)add('Registro cabeceira atual a '+s.cabeceiraGraus+'°');if(d.cabeceiraAlvo)add('Defino cabeceira alvo em '+d.cabeceiraAlvo+(d.cabeceiraAlvo!=='Outro'?'°':''));if(d.cabeceiraMotivo)add('Defino finalidade do posicionamento: '+d.cabeceiraMotivo)}
   if(d.cabeceiraJustificativa)add('Registro justificativa do posicionamento: '+d.cabeceiraJustificativa)
  }else if(sec.id==='bundle-familia'){
   const c=s.bundleUtiP6?.contatos?.[p?.contatoId||'']
   if(c?.status&&['Realizada','Tentativa sem sucesso','Não aplicável'].includes(c.status))add((c.status==='Realizada'?'Realizo comunicação com a família':c.status==='Tentativa sem sucesso'?'Registro tentativa de comunicação sem sucesso':'Registro comunicação familiar não aplicável')+(c.nome?' — '+c.nome:'')+(c.forma?', '+c.forma:'')+(c.horario?' às '+c.horario:'')+(c.motivo?' por '+c.motivo:''))
   if(c?.resumo)add(narrarItemBundleP6(sec.id,c.resumo))
   if(c?.pendencias)add('Programo retorno / apoio: '+c.pendencias)
  }
  const principal=acao?linhas.findIndex(v=>v.startsWith(acao)||id==='bundle-glicemia'&&acao==='Mantenho o esquema de insulina prescrito'&&/^Mantenho insulinoterapia|^Planejo manter insulinoterapia/.test(v)):-1
  if(principal>0)linhas.unshift(...linhas.splice(principal,1))
  const checagem=Object.entries(p?.checagens||{}).find(([key])=>key===id)?.[1]
  if(checagem?.observacao)add(narrarItemBundleP6(sec.id,checagem.observacao))
  if(checagem?.status==='contraindicado'&&!acao)add('Identifico contraindicação neste tópico'+(checagem.observacao?': '+checagem.observacao:''))
  add(...linhasExecucaoBundle(id,d).map(v=>narrarItemBundleP6(sec.id,v)))
  return {id:sec.id,titulo:sec.titulo,linhas:[...new Set(linhas.map(v=>textoBundleConcisoP6(texto(v))).filter(Boolean))].map(frase)}
 })
}

