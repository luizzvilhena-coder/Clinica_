import {narrarItemBundleP6} from './narrativa-bundle-p6'
import {previaGlicemiaAtualP6} from './revisao-glicemia-p6'
import {registrosCulturasCompactosP6} from './culturas-importacao'
import {SEDATIVOS, nomeProfilaxiaAtual, type LeitoState} from './uti'
import {previasBundleUti,dispositivosLegadosBundle,resumoGlicemia,dorSedacaoNaoAplicavel,treNaoAplicavel,camIcuNaoAvaliavel} from './bundle-uti'
import {alvosNutricionais,avaliarOfertas,lerOfertas,dietaZeroExclusiva} from './avaliacao-nutricional'
import {totalOutrasCalorias} from './outras-calorias'
import {textoDietaCompacto,linhasDietaHidratacao,aporteGlicemico,decimalAporte} from './dieta-hidratacao'
import {glicosePorPeso} from './metas-nutricionais'
import {dadosFluidosComProntuario,dadosParaCalculoFluidos,aplicarPerdasInsensiveis,calcularRevisaoFluidos,orientacoesPreviaFluidos} from './revisao-fluidos'
import {emVentilacaoMecanica,sincroniaAtualVm,textoSincroniaVm,CAMPOS_PARAMETROS_VM} from './revisao-ventilatoria'
export const separarItensResumoBundle=(itens:string[])=>itens.join('  •  ')
export type SecaoResumoBundle={id:string;titulo:string;atual:string[];revisao:string[];naoAvaliavel?:boolean}
const limpar=(v:unknown)=>String(v??'').trim()
const presentes=(xs:(string|false|null|undefined)[])=>xs.filter((x):x is string=>typeof x==='string'&&!!x.trim())
const registrado=(v:unknown)=>!!limpar(v)&&!/^(?:pendente|não avaliad[oa])$/i.test(limpar(v))
const fmt=decimalAporte
export function gerarResumoBundle(s:LeitoState,chave:string):SecaoResumoBundle[]{
 const p=s.bundleUtiP6?.plantoes?.[chave],d=p?.dados||{},x=s.p6Integracoes||{},prev=previasBundleUti(s,chave)
 const seccao=(id:string,titulo:string,atual:(string|false|null|undefined)[],revisao:(string|false|null|undefined)[]):SecaoResumoBundle=>{const nota=Object.entries(p?.checagens||{}).find(([k])=>k===(id==='dieta'?'6':id==='hidratacao'?'bundle-hidratacao':id))?.[1]?.observacao;const naoAvaliavel=id==='bundle-tre'&&treNaoAplicavel(s)||id==='bundle-dor'&&dorSedacaoNaoAplicavel(s);return {id,titulo:titulo.toLocaleUpperCase('pt-BR'),atual:presentes(atual),revisao:naoAvaliavel?[]:presentes([...revisao,nota&&'Observação registrada: '+nota]),naoAvaliavel}}
 const dieta=linhasDietaHidratacao(s).filter(x=>/^Dieta/i.test(x)).map(textoDietaCompacto)
 const hidr=linhasDietaHidratacao(s).filter(x=>/^Hidrata/i.test(x))
 const alvo=alvosNutricionais(s,d),r=avaliarOfertas(lerOfertas(s,d),alvo.vet,alvo.proteina,/parenteral.*perif/i.test(s.dietaVia),totalOutrasCalorias(d))
 const temOferta=!!d.nutriOfertasV2&&(!d.nutriViaReferencia||d.nutriViaReferencia===s.dietaVia)
 const revisaoDieta=dietaZeroExclusiva(s.dietaVia)?presentes([d.dietaPodeProgredir&&`Pode progredir a dieta: ${d.dietaPodeProgredir}. Decisão da revisão; não confirma progressão realizada.`,d.dietaMotivo]):presentes([
  d.dietaProgressao&&`Evolução da dieta registrada: ${d.dietaProgressao}.`,d.dietaVomitos&&`Vômitos no período: ${d.dietaVomitos}.`,d.dietaTolerancia&&`Tolerância: ${d.dietaTolerancia}.`,
  alvo.vet!==null&&`Meta energética calculada: ${fmt(alvo.vet)} kcal/dia.`,alvo.proteina!==null&&`Meta proteica calculada: ${fmt(alvo.proteina)} g/dia.`,
  temOferta&&`Oferta ${r.energiaCompleta?'quantificada':'parcialmente quantificada'}: ${fmt(r.kcal)} kcal/dia; proteína ${r.proteinaCompleta?fmt(r.ptn)+' g/dia':'incompletamente quantificada'}.`,...(temOferta?r.itens.map(i=>`${i.formula?.nome|| (i.entrada.formula==='artesanal'?'Enteral artesanal':i.entrada.formula==='refeicao'?'Refeição hospitalar':'Fórmula não selecionada')}${i.volume!==null?' — '+fmt(i.volume)+' mL/dia':''}${i.entrada.modo==='vazao'&&i.formula?' (estimativa por vazão × horas)':''}.`):[]),temOferta&&`VET: ${r.alcanca===null?'alcance não concluído por dados incompletos':r.alcanca?'atingido':'não atingido'}${r.percentual!==null?' ('+fmt(r.percentual)+'% da meta)':''}. Proteína: ${r.alcancaProteina===null?'alcance não concluído por dados incompletos':r.alcancaProteina?'meta atingida':'meta não atingida'}.`,d.dietaMotivo])
 const f=dadosParaCalculoFluidos(aplicarPerdasInsensiveis(dadosFluidosComProntuario(d,s),s.peso)),bf=calcularRevisaoFluidos(f,s.peso)
 const temFluidos=Object.keys(d).some(k=>k.startsWith('fluidos')||k.startsWith('pi')||k.startsWith('trs'))
 const sol=s.hidroVia==='ambas'?s.hidroVenosaSol||'':s.hidroVia==='venosa'?s.hidroSol:''
 const q=s.hidroVia==='ambas'?s.hidroVenosaMlH:s.hidroMlH
 const g=aporteGlicemico(sol)&&q?glicosePorPeso(d.nutriGlicosePeso??s.peso,d.nutriGlicoseKg||'1.5'):null
 const fPlano=presentes([temFluidos&&bf.diureseKgHora!==null&&`Diurese calculada: ${fmt(bf.diureseKgHora)} mL/kg/h.`,temFluidos&&bf.balanco!==null&&`Balanço calculado: ${bf.balanco>0?'+':''}${fmt(bf.balanco)} mL${d.fluidosHoras?' em '+d.fluidosHoras+' h':''}.`,temFluidos&&bf.balancoEstimado!==null&&`Balanço estimado com perdas não medidas: ${fmt(bf.balancoEstimado)} mL.`,registrado(d.fluidosCongestao)&&`Congestão na revisão: ${d.fluidosCongestao}.`,...orientacoesPreviaFluidos(d,s,chave.split(':')[0]),d.fluidosAjusteRealizado&&`Ajuste de hidratação realizado: ${d.fluidosAjusteRealizado}.`,d.fluidosAjusteRealizado==='Sim'&&d.fluidosAjusteDescricao,d.fluidosPlano,d.fluidosReavaliar&&`Reavaliação: ${d.fluidosReavaliar}.`,g!==null&&`Meta do aporte glicêmico na revisão: ${fmt(g)} g/dia (${d.nutriGlicoseKg||'1,5'} g/kg/dia), vazão registrada ${q} mL/h.`])
 const atb=(s.atbSim?s.atbs||[]:[]).flatMap((a,i)=>{const v=x.atbRevisoes?.[a.nome+'-'+a.data+'-'+i];if(!v)return [];const partes=[v.conduta,v.renal&&'ajuste renal: '+v.renal,v.duracao&&'duração: '+v.duracao,v.culturas&&'culturas: '+v.culturas,v.justificativa].filter(z=>registrado(z));return partes.length?[`${a.nome} — revisão cadastrada: ${partes.join('; ')}.`]:[]})
 const culturas=registrosCulturasCompactosP6(s).map(c=>c.linha)
 const delirium=(s.camIcu||[]).filter(c=>c.data===chave.split(':')[0]&&c.turno===chave.split(':').slice(1).join(':')&&registrado(c.resultado)).at(-1)
 const medidas=['Orientação e comunicação','Ciclo dia/noite e sono','Óculos / aparelhos auditivos','Revisão de medicamentos','Dor controlada','Mobilização conforme segurança'].filter((_,i)=>d['delirium'+i]==='sim')
 const dispositivos=[...(x.dispositivos||[]),...dispositivosLegadosBundle(s).map(a=>({...a,id:'legado-'+a.nome,revisao:'',justificativa:'',retirado:''}))]
 const revisaoDispositivos=dispositivos.flatMap(a=>{const m=s.bundleUtiP6?.dispositivos?.[a.id],partes=[a.retirado?'retirado em '+a.retirado:a.revisao,a.justificativa,m?.funcionamento,m?.curativo,m?.acao,m?.dataReferencia&&'referência '+m.dataReferencia,m?.protocolo].filter(z=>registrado(z));return partes.length?[a.nome+' — '+partes.join(', ')+'.']:[]})
 const contato=s.bundleUtiP6?.contatos?.[p?.contatoId||'']
 const glic=previaGlicemiaAtualP6(s),emVm=emVentilacaoMecanica(s),vm=emVm?p?.ventilacao?.historico?.at(-1):undefined
 const parametrosVm=vm?CAMPOS_PARAMETROS_VM.filter(c=>vm.depois.parametros[c.key]).map(c=>c.label+' '+vm.depois.parametros[c.key]+(c.unit?' '+c.unit:'')).join('; '):''
 const profilaxias=s.revisoesProfilaxiasP6?.[chave.split(':')[0]]||{}
 const vmAtual=emVm&&s.vmModo?'VM '+s.vmModo+(s.vmParams?' — '+s.vmParams:''):''
 const sedativos=s.sedoSim?SEDATIVOS.filter(a=>s.sedo?.[a.k]?.on).map(a=>a.n+(s.sedo[a.k].vazao?' '+s.sedo[a.k].vazao+' mL/h':'')):[]
 return [
  seccao('dieta','Dieta',dieta,revisaoDieta),seccao('hidratacao','Hidratação',[...hidr,s.balanco&&'Balanço informado no prontuário: '+s.balanco+' mL.'],fPlano),
  seccao('bundle-dor','Dor e sedação',[!s.sedoSim&&s.confirmacoes?.sedo&&'Sem sedação e analgesia.',s.bps&&'BPS atual: '+s.bps+'.',...(dorSedacaoNaoAplicavel(s)?['Meta RASS não se aplica.']: [s.rass&&'RASS atual: '+s.rass+'.',...sedativos,x.rassMeta&&`Meta RASS: ${x.rassMeta}.`,x.indicacaoProfunda&&`Indicação de sedação profunda: ${x.indicacaoProfunda}.`])],[(d.revisaoSedacao||x.revisaoSedacao)&&`Sedação: ${d.revisaoSedacao||x.revisaoSedacao}.`,d.sedacaoPlano]),
  seccao('bundle-tre','Despertar e teste de respiração espontânea',[(s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado))?registrado(x.despertar)&&`Despertar: ${x.despertar}.`:'Não avaliável — sem ventilação mecânica invasiva.',x.tre==='Realizado'?`TRE previamente registrado${x.resultadoTre?': '+x.resultadoTre:''}.`:s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)&&registrado(x.tre)&&`TRE: ${x.tre}.`,x.tre==='Realizado'&&x.viaAereaPosTre&&`Via aérea após TRE: ${x.viaAereaPosTre}.`],s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)?[d.despertarMotivo,d.treMotivo]:[]),
  seccao('bundle-delirium','Delirium e sono',[],[camIcuNaoAvaliavel(s)?'CAM-ICU não avaliável.':delirium&&`CAM-ICU: ${delirium.resultado}.`,medidas.length>0&&`Medidas registradas: ${medidas.join('; ')}.`,d.sono,...Array.from({length:6},(_,i)=>d['deliriumStatus'+i]&&['Orientação e comunicação','Ciclo dia/noite e sono','Óculos / aparelhos auditivos','Revisão de medicamentos','Dor controlada','Mobilização'][i]+': '+d['deliriumStatus'+i]+(d['deliriumStatus'+i]!=='Realizada'&&d['deliriumMotivo'+i]?' · '+d['deliriumMotivo'+i]:''))]),
  seccao('9','Profilaxias',[s.tevSim&&s.tevTxt&&`TEV: ${nomeProfilaxiaAtual(s.tevTxt,'tev')}.`,s.lamgSim&&s.lamgTxt&&`LAMG: ${nomeProfilaxiaAtual(s.lamgTxt,'lamg')}.`],[profilaxias.conclusaoRevisar==='sim'?'Critérios de profilaxia alterados após a conclusão registrada; rever o plano.':profilaxias.conclusao&&'Conclusão da revisão de '+chave.split(':')[0]+': '+profilaxias.conclusao]),
  seccao('bundle-mobilizacao','Mobilização e ventilação mecânica',emVm?[vmAtual||'VM — modo não informado',textoSincroniaVm(sincroniaAtualVm(s))]:['Ventilação mecânica não avaliável — sem VMI ativa.'],[registrado(d.imsAtual)&&'IMS atual: '+d.imsAtual+'.',registrado(d.imsAlvo)&&'IMS alvo: '+d.imsAlvo+'.',d.mobilizacaoEvolucao&&'Mobilização: '+d.mobilizacaoEvolucao+'.',d.mobilizacaoPlano&&'Atividade planejada / impedimentos: '+d.mobilizacaoPlano,vm&&(vm.guiada?`Revisão em ${vm.data} às ${vm.hora}: ${vm.guiada.status==='realizado'?'ajustes realizados':vm.guiada.status==='impossibilitado'?'ajustes impossibilitados':'ajustes não realizados'}${vm.guiada.motivo?'; '+vm.guiada.motivo:''}${vm.guiada.plano?'; '+vm.guiada.plano:''}; ${vm.resultado==='nao-reavaliado'?'sincronia não reavaliada':textoSincroniaVm(vm.depois.sincronia)}${vm.guiada.reavaliar?'; reavaliar: '+vm.guiada.reavaliar:''}.`:`Após ajuste em ${vm.data} às ${vm.hora}: ${vm.depois.modo}; ${textoSincroniaVm(vm.depois.sincronia)}${parametrosVm?'; '+parametrosVm:''}.${vm.depois.observacoes?' '+vm.depois.observacoes:''}`)]),
  seccao('bundle-dispositivos','Dispositivos',prev['bundle-dispositivos']||[],revisaoDispositivos),
  seccao('21','Antibióticos',prev['21']||[],[...atb,...culturas,p?.checagens?.['bundle-atb']?.observacao]),
  seccao('bundle-glicemia','Controle glicêmico',presentes([glic.min!==null&&glic.max!==null&&`Faixa registrada: ${glic.min}–${glic.max} mg/dL${glic.ultima?.data?' em '+glic.ultima.data:''}.`]),[d.glicemiaAtual&&`Glicemia na revisão: ${d.glicemiaAtual} mg/dL${d.dataGlicemia?' em '+d.dataGlicemia:''}${d.horaGlicemia?' às '+d.horaGlicemia:''}.`,d.contextoGlicemico&&`Contexto: ${d.contextoGlicemico}.`,d.protocoloInsulina&&`Protocolo registrado: ${d.protocoloInsulina}.`,d.hipoCausas]),
  seccao('bundle-cabeceira','Cabeceira e posicionamento',[s.cabeceiraGraus&&`Cabeceira atual: ${s.cabeceiraGraus}°.`],[d.cabeceiraAlvo&&`Alvo: ${d.cabeceiraAlvo}°.`,d.cabeceiraMotivo,d.cabeceiraJustificativa]),
  seccao('bundle-familia','Comunicação com família',[],[contato&&registrado(contato.status)&&`Contato: ${contato.status}${contato.nome?' — '+contato.nome:''}${contato.forma?', '+contato.forma:''}${contato.horario?' às '+contato.horario:''}.`,contato?.resumo,contato?.pendencias&&`Retorno / apoio: ${contato.pendencias}.`,contato?.motivo])
 ]
}
export function textoResumoBundle(s:LeitoState,chave:string){return gerarResumoBundle(s,chave).map(x=>'# '+x.titulo+'\n'+(x.atual.length?'Atual: '+separarItensResumoBundle(x.atual)+'\n':'')+(x.revisao.length?'Revisão: '+separarItensResumoBundle(x.revisao.map(v=>narrarItemBundleP6(x.id,v))):x.naoAvaliavel?(x.atual.length?'':'Não avaliável.'):'Sem revisão específica registrada neste plantão.')).join('\n\n')}


