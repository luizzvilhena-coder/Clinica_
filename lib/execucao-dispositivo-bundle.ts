import type {LeitoState} from './uti'
import {dispositivosLegadosBundle} from './bundle-uti'
type Registro=NonNullable<NonNullable<LeitoState['p6Integracoes']>['dispositivos']>[number]
export type AcaoDispositivoBundle={id:string;dispositivoId:string;nome:string;acao:string;data:string;hora:string;profissional:string;antes?:Registro;depois:Registro;legado?:{campo:'cvcSim'|'svdSim'|'sngSim';antes:boolean;depois:boolean};desfeitoEm?:string}
export function registrarAcaoDispositivo(s:LeitoState,id:string,acao:string,data:string,hora:string,profissional:string,hoje:string,registroId=crypto.randomUUID()):LeitoState{
 if(s.bundleUtiP6?.acoesDispositivos?.some(a=>a.id===registroId))return s
 if(!['Reavaliação','Curativo','Troca','Retirada'].includes(acao)||!/^\d{4}-\d{2}-\d{2}$/.test(data)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)||!profissional.trim())throw Error('Informe ação, data, hora e responsável pela execução.')
 const t=Date.parse(data+'T12:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==data||data>hoje)throw Error('Confira a data da ação realizada.')
 const base=s.p6Integracoes?.dispositivos||[],antes=base.find(r=>r.id===id),leg=dispositivosLegadosBundle(s).find(r=>'legado-'+r.nome===id)
 const r=antes||leg&&{...leg,id,debito:'',aspecto:'',revisao:'',justificativa:''};if(!r||r.retirado)throw Error('O dispositivo mudou ou já foi retirado. Confira o card atual.')
 if(r.data&&/^\d{4}-\d{2}-\d{2}$/.test(r.data)&&data<r.data)throw Error('A ação não pode anteceder a inserção do dispositivo.')
 const depois={...r,...(acao==='Retirada'?{retirado:data}:{} )},campo=({CVC:'cvcSim',SVD:'svdSim',SNG:'sngSim'} as const)[r.nome as 'CVC'|'SVD'|'SNG']
 const outroAtivo=base.some(d=>d.id!==id&&d.nome===r.nome&&!d.retirado)
 const legado=acao==='Retirada'&&campo&&!outroAtivo?{campo,antes:!!s[campo],depois:false}:undefined
 const a:AcaoDispositivoBundle={id:registroId,dispositivoId:id,nome:r.nome,acao,data,hora,profissional,antes:antes?structuredClone(antes):undefined,depois:structuredClone(depois),legado}
 return {...s,...(legado?{[legado.campo]:false}:{}),p6Integracoes:{...s.p6Integracoes,dispositivos:[...base.filter(d=>d.id!==id),depois]},bundleUtiP6:{...s.bundleUtiP6,acoesDispositivos:[...(s.bundleUtiP6?.acoesDispositivos||[]),a].slice(-100)}}
}
export function desfazerAcaoDispositivo(s:LeitoState,id:string,em=new Date().toISOString()):LeitoState{
 const a=s.bundleUtiP6?.acoesDispositivos?.find(r=>r.id===id);if(!a||a.desfeitoEm)return s
 const base=s.p6Integracoes?.dispositivos||[],atual=base.find(r=>r.id===a.dispositivoId)
 if(JSON.stringify(atual)!==JSON.stringify(a.depois)||s.bundleUtiP6?.acoesDispositivos?.some(r=>r.dispositivoId===a.dispositivoId&&!r.desfeitoEm&&r.id!==id&&s.bundleUtiP6!.acoesDispositivos!.indexOf(r)>s.bundleUtiP6!.acoesDispositivos!.indexOf(a)))throw Error('O dispositivo recebeu outra alteração. Corrija o registro atual em Suportes intensivos.')
 if(a.legado&&(!!s[a.legado.campo]!==a.legado.depois||base.some(r=>r.id!==a.dispositivoId&&r.nome===a.nome&&!r.retirado)))throw Error('O suporte atual mudou. Confira os dispositivos antes de desfazer.')
 return {...s,...(a.legado?{[a.legado.campo]:a.legado.antes}:{}),p6Integracoes:{...s.p6Integracoes,dispositivos:[...base.filter(r=>r.id!==a.dispositivoId),...(a.antes?[structuredClone(a.antes)]:[])]},bundleUtiP6:{...s.bundleUtiP6,acoesDispositivos:s.bundleUtiP6?.acoesDispositivos?.map(r=>r.id===id?{...r,desfeitoEm:em}:r)}}
}
