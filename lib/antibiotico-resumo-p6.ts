import type {Atb,LeitoState} from './uti'
import {antibioticoNoInicioP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
import {seccionarPrescricao,unidadeApresentacao} from './seccionar-prescricao'
export const hojeAntibioticoP6=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
export function diaAntibioticoP6(inicio:string,hoje=hojeAntibioticoP6()):number|null{
 const parse=(v:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v?d.getTime():null}
 const a=parse(inicio),b=parse(hoje)
 return a===null||b===null||a>b?null:Math.round((b-a)/86400000)+1
}
export function doseAntibioticoP6(s:LeitoState,a:Atb){
 const nome=nomeAntibioticoCardP6(a.nome),fonte='Antibiótico: '+a.nome.split(' — ')[0].trim()+(a.data?' (Início: '+a.data.split('-').reverse().join('/')+')':'')
 const auto=s.prescEditadosDetalhes?.[fonte]
 const manual=(s.prescManual||[]).findIndex(t=>{const x=antibioticoNoInicioP6(t);return x&&!x.abreviaturaAmbigua&&x.nome===nome})
 const texto=manual>=0?s.prescManual[manual]:s.prescEditados?.[fonte]||''
 const detalhe=manual>=0?s.prescManualDetalhes?.[String(manual)]:auto
 const d={...seccionarPrescricao(texto||'').detalhes,...(detalhe||{})}
 // A selected vial strength alone is not an administered dose.
 const quantidade=String(d.quantidade||'').trim(),unidade=d.unidade||unidadeApresentacao(d.apresentacao||'')
 const dose=String(d.dose||'').trim()||(quantidade?[quantidade,unidade,d.apresentacao?'('+d.apresentacao+')':''].filter(Boolean).join(' '):'')
 return {dose,aprazamento:String(d.aprazamento||'').trim()}
}
export function resumoAntibioticoP6(s:LeitoState,a:Atb,hoje=hojeAntibioticoP6()){
 const d=doseAntibioticoP6(s,a),dia=diaAntibioticoP6(a.data,hoje)
 return [nomeAntibioticoCardP6(a.nome),d.dose,d.aprazamento,dia===null?'':'D'+dia,a.data?a.data.split('-').reverse().join('/'):'' ].filter(Boolean).join(' · ')
}
