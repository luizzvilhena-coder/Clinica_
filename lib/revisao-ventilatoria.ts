import type {LeitoState} from './uti'
import {tipoAssincroniaValido,nomeAssincronia} from './assincronias-ventilatorias'
export type ParametrosVentilacaoP6={fio2:string;peep:string;volumeCorrente:string;frequencia:string;pressaoSuporte:string;pressaoInspiratoria:string;pressaoPico:string;pressaoPlato:string;relacaoIE:string;volumeMinuto:string;tempoInspiratorio?:string;fluxoInspiratorio?:string;riseTime?:string;criterioCiclagem?:string;pausaInspiratoria?:string;frequenciaProgramada?:string;sensibilidadeDisparo?:string}
export const PARAMETROS_VM_VAZIOS:ParametrosVentilacaoP6={fio2:'',peep:'',volumeCorrente:'',frequencia:'',pressaoSuporte:'',pressaoInspiratoria:'',pressaoPico:'',pressaoPlato:'',relacaoIE:'',volumeMinuto:'',tempoInspiratorio:'',fluxoInspiratorio:'',riseTime:'',criterioCiclagem:'',pausaInspiratoria:'',frequenciaProgramada:'',sensibilidadeDisparo:''}
export const CAMPOS_PARAMETROS_VM:Array<{key:keyof ParametrosVentilacaoP6;label:string;unit:string;graph:boolean;texto?:boolean;avancado?:boolean}>=[
 {key:'fio2',label:'FiO₂',unit:'%',graph:true},{key:'peep',label:'PEEP',unit:'cmH₂O',graph:true},{key:'pressaoSuporte',label:'Pressão de suporte',unit:'cmH₂O',graph:true},{key:'pressaoInspiratoria',label:'Pressão inspiratória',unit:'cmH₂O',graph:true},
 {key:'frequencia',label:'FR total observada',unit:'irpm',graph:true},{key:'volumeCorrente',label:'Volume corrente',unit:'mL',graph:true},{key:'volumeMinuto',label:'Volume minuto',unit:'L/min',graph:true},{key:'pressaoPico',label:'Pressão de pico',unit:'cmH₂O',graph:true},{key:'pressaoPlato',label:'Pressão de platô',unit:'cmH₂O',graph:true},{key:'relacaoIE',label:'Relação I:E',unit:'',graph:false,texto:true},
 {key:'frequenciaProgramada',label:'FR programada',unit:'irpm',graph:false,avancado:true},{key:'tempoInspiratorio',label:'Tempo inspiratório',unit:'s',graph:false,avancado:true},{key:'fluxoInspiratorio',label:'Fluxo inspiratório',unit:'L/min',graph:false,avancado:true},{key:'riseTime',label:'Tempo de subida / rise time',unit:'valor e unidade do aparelho',graph:false,texto:true,avancado:true},{key:'criterioCiclagem',label:'Critério de ciclagem',unit:'% do pico de fluxo',graph:false,avancado:true},{key:'pausaInspiratoria',label:'Pausa inspiratória',unit:'s',graph:false,avancado:true},{key:'sensibilidadeDisparo',label:'Sensibilidade do disparo',unit:'valor e unidade do aparelho',graph:false,texto:true,avancado:true},
]
export type SincroniaVmP6={estado:'sincronico'|'assincronico'|'nao-informado';tipo:string;associadas:string[]}
export type EstadoVmP6={modo:string;parametros:ParametrosVentilacaoP6;observacoes:string;sincronia:SincroniaVmP6}
export type CondutaRevisaoVmP6={status:''|'realizado'|'nao-realizado'|'impossibilitado';motivo:string;plano:string;bnm:''|'Sim'|'Não';neurocritico:''|'Sim'|'Não';restricaoSedacao:string;registrarParametros:boolean;parametrosConferidos:boolean;reavaliar:string;protocolo:string;passo:string;seguranca:boolean;frReferencia:string;valorAtual:string}
export type RascunhoRevisaoVmP6={antes:EstadoVmP6;modo:string;parametros:ParametrosVentilacaoP6;observacoes:string;resultado:''|'mantem'|'sincronico'|'outra'|'nao-reavaliado';tipo:string;associadas:string[];avaliacaoInicial?:SincroniaVmP6;guiada?:CondutaRevisaoVmP6}
export type RegistroRevisaoVmP6={id:string;registradoEm:string;data:string;hora:string;profissional:string;antes:EstadoVmP6;depois:EstadoVmP6;resultado:RascunhoRevisaoVmP6['resultado'];guiada?:CondutaRevisaoVmP6}
export type RevisaoVmPlantaoP6={rascunho?:RascunhoRevisaoVmP6;historico?:RegistroRevisaoVmP6[]}
export const emVentilacaoMecanica=(s:Pick<LeitoState,'o2Sim'|'o2Interface'|'vmAcoplado'>)=>!!s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado)
export function tiposAtuaisVm(sincronia:SincroniaVmP6){return sincronia.estado!=='assincronico'?[]:sincronia.tipo==='multiplas'?[...new Set(sincronia.associadas.filter(tipoAssincroniaValido))]:tipoAssincroniaValido(sincronia.tipo)?[sincronia.tipo]:[]}
export function sincroniaAtualVm(s:Pick<LeitoState,'vmSincronico'|'vmAssincronico'|'vmAssincroniaTipoP6'|'vmAssincroniasAssociadasP6'>):SincroniaVmP6{
 return {estado:s.vmAssincronico?'assincronico':s.vmSincronico?'sincronico':'nao-informado',tipo:s.vmAssincroniaTipoP6||'',associadas:[...(s.vmAssincroniasAssociadasP6||[])]}
}
export function textoSincroniaVm(s:SincroniaVmP6){return s.estado==='sincronico'?'Sincrônico':s.estado==='nao-informado'?'Sincronia não informada':'Assincrônico · '+(tiposAtuaisVm(s).map(nomeAssincronia).join(' + ')||'tipo não informado')}
export function estadoAtualVm(s:LeitoState):EstadoVmP6{return {modo:s.vmModo||'',parametros:{...PARAMETROS_VM_VAZIOS,...s.vmParametrosP6},observacoes:s.vmParams||'',sincronia:sincroniaAtualVm(s)}}
export function iniciarRevisaoVm(s:LeitoState):RascunhoRevisaoVmP6{const antes=estadoAtualVm(s);return {antes,modo:antes.modo,parametros:{...antes.parametros},observacoes:antes.observacoes,resultado:'',tipo:'',associadas:[]}}
const assinatura=(s:EstadoVmP6)=>JSON.stringify([s.modo,CAMPOS_PARAMETROS_VM.map(f=>String(s.parametros[f.key]||'').trim()),s.observacoes,s.sincronia.estado,s.sincronia.tipo,[...s.sincronia.associadas].sort()])
export const revisaoVmDesatualizada=(s:LeitoState,r:RascunhoRevisaoVmP6)=>assinatura(estadoAtualVm(s))!==assinatura(r.antes)
export function validarParametrosVm(params:ParametrosVentilacaoP6){
 for(const f of CAMPOS_PARAMETROS_VM){const v=String(params[f.key]??'').trim();if(!v)continue;if(f.texto){if(v.length>80)return 'Revise '+f.label+'.';continue}
 const n=Number(v.replace(',','.'));if(!/^\d+(?:[.,]\d+)?$/.test(v)||!Number.isFinite(n)||n<0)return 'Revise '+f.label+'.'
 if(f.key==='fio2'&&(n<21||n>100))return 'FiO₂ deve estar entre 21 e 100%.'
 if(f.key==='criterioCiclagem'&&(n<=0||n>=100))return 'Critério de ciclagem deve estar entre 0 e 100%, sem incluir os extremos.'
 }
 return ''
}
export function concluirRevisaoVm(s:LeitoState,chave:string,r:RascunhoRevisaoVmP6,profissional:string,agora=new Date(),id=crypto.randomUUID()):LeitoState{
 if(s.bundleUtiP6?.plantoes?.[chave]?.ventilacao?.historico?.some(x=>x.id===id))return s
 if(!emVentilacaoMecanica(s))throw Error('Confirme a ventilação mecânica no suporte de O₂ antes de revisar.')
 if(revisaoVmDesatualizada(s,r))throw Error('Os dados atuais mudaram. Reinicie a revisão para conferir os valores mais recentes.')
 const g=r.guiada,base=estadoAtualVm(s)
 if(g){
  if(!g.status)throw Error('Informe se os ajustes foram realizados.')
  if(g.status==='realizado'&&!g.plano.trim())throw Error('Descreva os ajustes efetivamente realizados.')
  if(g.status!=='realizado'&&!g.motivo.trim())throw Error('Registre o motivo de não realizar os ajustes.')
  if(g.registrarParametros&&(g.status!=='realizado'||!g.parametrosConferidos))throw Error('Só registrar parâmetros após ajuste realizado e conferido no aparelho.')
  if(g.bnm==='Sim'&&r.resultado!=='nao-reavaliado')throw Error('Sob BNM, registre a limitação da avaliação; não inferir sincronia pela ausência de esforço.')
 }
 const modo=g&&!g.registrarParametros?base.modo:r.modo,parametros=g&&!g.registrarParametros?base.parametros:r.parametros,observacoes=g&&!g.registrarParametros?base.observacoes:r.observacoes
 if(!modo.trim())throw Error('Informe o modo ventilatório.')
 const erro=validarParametrosVm(parametros);if(erro)throw Error(erro)
 const inicial=r.avaliacaoInicial||r.antes.sincronia
 let sincronia:SincroniaVmP6
 if(r.resultado==='nao-reavaliado')sincronia={...base.sincronia,associadas:[...base.sincronia.associadas]}
 else if(r.resultado==='sincronico')sincronia={estado:'sincronico',tipo:'',associadas:[]}
 else if(r.resultado==='mantem'){if(inicial.estado==='nao-informado')throw Error('A sincronia atual não foi informada. Selecione o resultado da reavaliação.');sincronia={...inicial,associadas:[...inicial.associadas]}}
 else if(r.resultado==='outra'){
  sincronia={estado:'assincronico',tipo:r.tipo,associadas:[...new Set(r.associadas.filter(tipoAssincroniaValido))]}
  const tipos=tiposAtuaisVm(sincronia);if(!tipos.length||r.tipo==='multiplas'&&tipos.length<2)throw Error('Selecione a nova assincronia; em múltiplas, marque pelo menos dois tipos.')
  if(inicial.estado==='assincronico'&&JSON.stringify([...tipos].sort())===JSON.stringify(tiposAtuaisVm(inicial).sort()))throw Error('O tipo é o mesmo. Selecione “Mantém a assincronia”.')
 }else throw Error('Selecione o resultado após a reavaliação.')
 const instante=agora.toISOString(),partes=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(agora).map(p=>[p.type,p.value])),data=`${partes.year}-${partes.month}-${partes.day}`,hora=`${partes.hour}:${partes.minute}`
 const depois:EstadoVmP6={modo,parametros:{...parametros},observacoes,sincronia},registro:RegistroRevisaoVmP6={id,registradoEm:instante,data,hora,profissional,antes:structuredClone({...r.antes,sincronia:inicial}),depois:structuredClone(depois),resultado:r.resultado,...(g?{guiada:structuredClone(g)}:{})}
 const b=s.bundleUtiP6||{},plantao=b.plantoes?.[chave]||{},revisao=plantao.ventilacao||{}
 return {...s,vmModo:depois.modo,vmParametrosP6:{...depois.parametros},vmParams:depois.observacoes,vmSincronico:sincronia.estado==='sincronico',vmAssincronico:sincronia.estado==='assincronico',vmAssincroniaTipoP6:sincronia.tipo,vmAssincroniasAssociadasP6:[...sincronia.associadas],vmHistoricoP6:[...(s.vmHistoricoP6||[]),{id:registro.id,data,hora,criadoEm:agora.getTime(),origem:'revisao' as const,modo:depois.modo,parametros:{...depois.parametros},observacoes:depois.observacoes,sincronia:structuredClone(sincronia)}].slice(-30),bundleUtiP6:{...b,plantoes:{...b.plantoes,[chave]:{...plantao,ventilacao:{historico:[...(revisao.historico||[]),registro].slice(-30)}}}}}
}
