import {prepararRevisaoHidricaSimplesP6} from './revisao-hidrica-simples-p6'
import type {LeitoState} from './uti'
import {laboratorioFluidos,calcularRevisaoFluidos,dadosParaCalculoFluidos} from './revisao-fluidos'
const numero=(v?:string)=>{const s=(v||'').trim();return /^\d+(?:[.,]\d+)?$/.test(s)?Number(s.replace(',','.')):null}

export function revisarRimHidratacaoP6(s:LeitoState,d:Record<string,string>,hoje:string){
 if(d.fluidosRevisaoSimplificada==='sim')d=prepararRevisaoHidricaSimplesP6(d)
 const lab=laboratorioFluidos(s,hoje),diurese=calcularRevisaoFluidos(dadosParaCalculoFluidos(d),d.fluidosPesoCalculo??s.peso)
 const c=numero(lab.values.creat),ca=numero(lab.anterior?.values.creat),u=numero(lab.values.ureia)
 const anteriorUreia=(s.labHistory||[]).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(Date.parse(x.date+'T12:00:00Z'))&&x.date<=(hoje)&&x.date<(lab.datas.ureia||hoje)&&numero(String(x.values.ureia??''))!==null).sort((a,b)=>b.date.localeCompare(a.date))[0]
 const ua=numero(String(anteriorUreia?.values.ureia??'')),deltaCreat=c!==null&&ca!==null?c-ca:null,deltaUreia=u!==null&&ua!==null?u-ua:null
 const oliguria=diurese.diureseKgHora!==null&&diurese.diureseKgHora<.5&&Number(d.fluidosHoras)>=6
 const pioraAutomatica=lab.alertaRenal||deltaCreat!==null&&deltaCreat>0||deltaUreia!==null&&deltaUreia>0||oliguria||d.fluidosTendenciaRenal==='Piora'
 const clinica=['Piora','Estável','Melhora'].includes(d.fluidosTendenciaRenal)?d.fluidosTendenciaRenal:''
 const tendencia=d.fluidosRevisaoSimplificada==='sim'&&clinica?clinica:pioraAutomatica?'Piora':deltaCreat!==null&&deltaCreat<0?'Melhora':deltaCreat===0?'Estável':clinica||'Sem comparação'
 const piora=tendencia==='Piora'
 const deficit=d.fluidosDeficitVolume==='Provável / confirmado'||d.fluidosVolemia==='Hipovolêmico'
 const ofertaBaixa=d.fluidosOfertaInsuficiente==='Sim',congesto=d.fluidosCongestao==='Sinais de congestão'||d.fluidosVolemia==='Congesto'||d.fluidosEdemaPulmonar==='Sim'
 const hipoperfusao=d.fluidosPerfusao==='Comprometida',tolerante=d.fluidosTolerancia==='Sem sinais de intolerância'
 const estavel=d.fluidosFase==='Estabilizado / sem necessidade de expansão',adequado=d.fluidosPerfusao==='Adequada'
 const respostaRuim=['Sem melhora identificada','Piora da perfusão / sinais de intolerância'].includes(d.fluidosRespostaRenal)
 const causaInvestigada=d.fluidosCausaRenal==='Sem outra causa identificada após avaliação'
 const comparativoIncompleto=(c!==null&&ca===null||u!==null&&ua===null)&&!['Piora','Estável','Melhora'].includes(d.fluidosTendenciaRenal)
 let titulo='Evolução renal e adequação da oferta',texto='Comparar função renal, entradas efetivas e perdas. Ureia ou creatinina isoladas não determinam volume de reposição.',meta='Definir a meta após avaliar déficit, perfusão e congestão.',acao='Programo reavaliação hídrica'
 if(congesto){titulo=piora?'Piora renal com congestão':'Congestão identificada';texto='A congestão pode contribuir para a disfunção renal. Não aumentar líquidos apenas pelo exame; avaliar redução de aportes e descongestão conforme perfusão.';meta='Considerar meta negativa somente conforme estabilidade e tolerância; não gerar valor fixo pela creatinina.'}
 else if(d.fluidosTolerancia==='Sinais de intolerância'||respostaRuim){titulo='Reavaliar após ausência de resposta ou intolerância';texto='Não repetir líquidos automaticamente. Rever perfusão, congestão e outras causas da disfunção renal antes de nova reposição.';meta='Reavaliar a meta e interromper progressão automática da oferta até esclarecer a resposta.'}
 else if(hipoperfusao){titulo='Possível comprometimento da perfusão renal';texto='Se houver suspeita de hipovolemia, avaliar responsividade e tolerância antes de reposição monitorizada. Hipotensão ou oligúria isoladas não confirmam déficit de volume.';meta='Reavaliar a meta neutra ou negativa; um saldo positivo pode ser necessário na correção do déficit, conforme resposta.';acao='Realizo teste de responsividade'}
 else if(deficit||ofertaBaixa){titulo=piora?'Piora renal com possível oferta insuficiente':'Possível déficit de volume / oferta insuficiente';texto='Conferir interrupções de dieta/soro, entradas efetivas, febre e demais perdas. Se o déficit for sustentado pela avaliação e houver tolerância, considerar aumentar a oferta e corrigir o déficit gradualmente.';meta='Rever a meta neutra ou negativa durante a correção do déficit; pode ser necessário saldo positivo conforme resposta. Não converter ureia/creatinina em +500 ou +1.000 mL automaticamente.';
  if(piora&&deficit&&ofertaBaixa&&adequado&&estavel&&tolerante&&causaInvestigada&&d.fluidosRenal!=='Terapia renal substitutiva'){
   titulo='Considerar aumento da oferta para corrigir déficit';texto='Déficit e oferta insuficiente informados, com piora renal, perfusão adequada e sem intolerância identificada. Individualizar volume, via e prazo de reavaliação; preferir via oral/enteral quando viável.'
   if(d.fluidosViaCorrecao==='Venosa')acao='Aumento a hidratação venosa'
   else if(d.fluidosViaCorrecao==='Oral / sonda')acao='Ajusto a oferta hídrica oral / enteral'
  }
 }
 else if(piora){titulo='Piora renal: reavaliar antes de manter a oferta';texto='Investigar possível déficit, sepse, medicamentos/nefrótoxicos e obstrução. Não presumir hipovolemia pela ausência de outra causa aparente. Sem evidência de déficit, não indicar soro apenas para baixar ureia ou creatinina.';meta='A meta anterior precisa ser reavaliada, sem aumento ou retirada automáticos.'}
 else if(comparativoIncompleto){titulo='Comparação renal incompleta';texto='Há exame disponível sem comparação anterior suficiente. Conferir tendência e avaliação clínica antes de concluir que a oferta atual é adequada.'}
 const reavaliar=piora||deficit||ofertaBaixa||comparativoIncompleto||respostaRuim||d.fluidosTolerancia==='Sinais de intolerância'
 return {lab,c,ca,u,ua,tendencia,pioraAutomatica,anteriorUreia,deltaCreat,deltaUreia,oliguria,piora,deficit,ofertaBaixa,congesto,comparativoIncompleto,reavaliar,titulo,texto,meta,acao}
}
