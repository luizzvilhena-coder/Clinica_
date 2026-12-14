import {estimarPerdasInsensiveis,numeroBalancoFluidos,calcularRevisaoFluidos,dadosParaCalculoFluidos} from './revisao-fluidos'

type Dados=Record<string,string>
const positivo=(v?:string)=>{const n=numeroBalancoFluidos(v);return n!==null&&n>=0?n:null}
export const perfisHidricosP6=['Adulto jovem / sem fragilidade','Idoso / frágil','Insuficiência cardíaca / renal','Desnutrição / risco de realimentação','Individualizado']
export const estadosVolemicosP6=['Hipovolêmico','Euvolêmico','Congesto','Indeterminado']

/** Referências e simulações. O estado volêmico é informado pelo examinador. */
export function planejamentoHidricoP6(d:Dados,peso:string){
 const p=positivo(d.fluidosPesoCalculo??peso),h=positivo(d.fluidosHorasPlano??'24')
 const perfil=d.fluidosPerfil||''
 const reduzido=['Idoso / frágil','Insuficiência cardíaca / renal','Desnutrição / risco de realimentação'].includes(perfil)||d.fluidosRevisaoSimplificada!=='sim'&&(d.fluidosIdosoFragil==='sim'||d.fluidosCardiopatia==='sim'||d.fluidosDesnutricao==='sim'||d.fluidosRenal==='Doença renal crônica estável')
 const min=reduzido?20:25,max=reduzido?25:30
 const faixa=perfil&&perfil!=='Individualizado'&&p!==null&&p>0?[p*min,p*max]:null
 const fator=positivo(d.fluidosRevisaoSimplificada==='sim'&&perfil!=='Individualizado'?(perfil?String(min):''):d.fluidosAlvoKgDia??(perfil&&perfil!=='Individualizado'?String(min):''))
 const basal=p!==null&&p>0&&h!==null&&h>0&&h<=24&&fator!==null&&fator>0&&fator<=100?p*fator*h/24:null
 const pi=estimarPerdasInsensiveis(d,d.fluidosPesoCalculo??peso)
 const controles=calcularRevisaoFluidos(dadosParaCalculoFluidos(d),d.fluidosPesoCalculo??peso)
 const extras=pi.febre!==null&&pi.sudorese!==null?pi.febre+pi.sudorese:null
 const horasObservadas=positivo(d.fluidosHoras)
 const extrasPlano=d.fluidosProjetarExtras==='sim'&&extras!==null&&horasObservadas!==null&&horasObservadas>0&&h!==null?extras*h/horasObservadas:0
 const reposicao=positivo(d.fluidosReposicao??'0')
 const totalManutencao=basal!==null&&reposicao!==null&&(d.fluidosProjetarExtras!=='sim'||extras!==null)?basal+extrasPlano+reposicao:null
 const meta=numeroBalancoFluidos(d.fluidosMetaBalanco)
 const tipoMeta=d.fluidosMetaTipo||'medido'
 const saidasPrevistas=positivo(d.fluidosSaidasPrevistas),insensiveisPrevistas=positivo(d.fluidosInsensiveisPrevistas)
 const porMeta=d.fluidosPlanejamentoModo==='meta'
 const somaMeta=saidasPrevistas!==null&&meta!==null&&(tipoMeta!=='estimado'||insensiveisPrevistas!==null)?saidasPrevistas+meta+(tipoMeta==='estimado'?insensiveisPrevistas!:0):null
 const totalMeta=somaMeta!==null&&somaMeta>=0&&h!==null&&h>0&&h<=24?somaMeta:null
 const total=porMeta?totalMeta:totalManutencao
 const aportes=positivo(d.fluidosAportePlanejado)
 const saldo=total!==null&&aportes!==null?total-aportes:null
 const entradas=positivo(d.fluidosEntradas)
 const du=positivo(d.fluidosDiurese),outras=positivo(d.fluidosOutrasPerdas)
 const perdasMedidas=du!==null&&outras!==null?du+outras:null
 const perdasTotais=perdasMedidas!==null&&pi.total!==null?perdasMedidas+pi.total:null
 const estimado=d.fluidosInsensiveisModo==='calculado'&&controles.balanco!==null&&pi.total!==null?controles.balanco-pi.total:null
 const divergencia=controles.balanco!==null&&numeroBalancoFluidos(d.fluidosBalancoInformado)!==null&&Math.abs(controles.balanco-numeroBalancoFluidos(d.fluidosBalancoInformado)!)>1
 // Sem projeção automática de diurese passada nem indicação automática de expansão/diurético.
 const vol=d.fluidosVolemia||''
 const estrategia=vol==='Hipovolêmico'?'Corrigir o déficit e recuperar perfusão; balanço positivo pode ser necessário. Definir reposição após avaliação de responsividade e tolerância.':vol==='Congesto'?'Considerar balanço negativo conforme perfusão e tolerância; reduzir aportes dispensáveis. Diurético depende da avaliação clínica.':vol==='Euvolêmico'?'Evitar acúmulo e buscar equilíbrio. Balanço medido zero pode corresponder a saldo negativo após perdas insensíveis.':'Selecionar o estado volêmico após avaliação clínica para orientar a estratégia.'
 const individualizar=vol!=='Euvolêmico'||d.fluidosPerfusao!=='Adequada'||d.fluidosFase!=='Estabilizado / sem necessidade de expansão'||['Disfunção renal','Terapia renal substitutiva'].includes(d.fluidosRenal)||d.fluidosCongestao==='Sinais de congestão'||d.fluidosEdemaPulmonar==='Sim'||d.fluidosCasoComplexo==='Sim'||d.fluidosEletrolitos!=='Sem alteração relevante'||controles.diureseKgHora!==null&&controles.diureseKgHora<.5
 return {p,h,perfil,min,max,faixa,fator,basal,pi,extras,extrasPlano,total,totalManutencao,totalMeta,porMeta,saidasPrevistas,insensiveisPrevistas,aportes,saldo,restante:saldo!==null?Math.max(0,saldo):null,excesso:saldo!==null?Math.max(0,-saldo):null,mlHora:saldo!==null&&h!==null&&h>0?Math.max(0,saldo)/h:null,meta,tipoMeta,entradas,controles,perdasMedidas,perdasTotais,estimado,divergencia,estrategia,individualizar}
}

export function resumoPlanejamentoHidricoP6(d:Dados,peso:string){
 if(!d.fluidosPerfil&&!d.fluidosVolemia&&!d.fluidosMetaTipo)return []
 const r=planejamentoHidricoP6(d,peso),fmt=(v:number)=>v.toLocaleString('pt-BR',{maximumFractionDigits:1}),linhas:string[]=[]
 if(r.perfil&&r.faixa)linhas.push('Perfil hídrico: '+r.perfil+'; referência basal '+r.min+'–'+r.max+' mL/kg/dia ('+fmt(r.faixa[0])+'–'+fmt(r.faixa[1])+' mL/24h), incluindo todas as vias e perdas basais')
 if(d.fluidosVolemia)linhas.push('Estado volêmico informado: '+d.fluidosVolemia)
 if(r.total!==null)linhas.push((r.porMeta?'Simulação pela meta de balanço para '+r.h+' h: '+fmt(r.saidasPrevistas!)+' mL de saídas medidas previstas + '+fmt(r.meta!)+' mL de meta'+(r.tipoMeta==='estimado'?' + '+fmt(r.insensiveisPrevistas!)+' mL de perdas não medidas previstas':''):'Simulação de manutenção para '+r.h+' h: '+fmt(r.basal!)+' mL basais + '+fmt(r.extrasPlano)+' mL de perdas adicionais projetadas + '+(d.fluidosReposicao||'0')+' mL de reposição individualizada')+' = '+fmt(r.total)+' mL totais'+(r.restante!==null?', descontados '+fmt(r.aportes!)+' mL de outros aportes: complemento '+fmt(r.restante)+' mL ('+fmt(r.mlHora!)+' mL/h)':'')+'; confirmar antes de prescrever')
 if(r.meta!==null)linhas.push('Meta definida de balanço '+(r.tipoMeta==='estimado'?'incluindo perdas estimadas':'medido')+': '+fmt(r.meta)+' mL em '+r.h+' h')
 return linhas
}
