import type {LeitoState} from './uti'
import {currentLab} from './lab-history'
/** Conservative adult screening labels only; no inferred etiology or diagnosis. */
export function nomesAlteracoesLaboratoriaisP6(s:LeitoState,setor:string){
 if(setor==='Pediatria'||!Number.isFinite(Number(s.idade))||Number(s.idade)<18)return []
 const v={...s,...currentLab(s)}
 const out:string[]=[]
 const num=(x:unknown)=>typeof x==='string'&&/^[+-]?\d+(?:[.,]\d+)?$/.test(x.trim())?Number(x.trim().replace(',','.')):NaN
 const faixa=(x:unknown,lo:number,hi:number,baixo:string,alto:string)=>{const n=num(x);if(Number.isFinite(n)){if(n<lo&&baixo)out.push(baixo);else if(n>hi&&alto)out.push(alto)}}
 // Common screening intervals, not a replacement for the laboratory-specific reference.
 faixa(v.hb,s.sexo==='Masculino'?13:12,Infinity,'Anemia','')
 if(num(v.leuco)>=1000)faixa(v.leuco,4000,11000,'Leucopenia','Leucocitose')
 if(num(v.plaquetas)>=10000)faixa(v.plaquetas,150000,450000,'Trombocitopenia','Trombocitose')
 faixa(v.sodio,135,145,'Hiponatremia','Hipernatremia')
 faixa(v.potassio,3.5,5.1,'Hipocalemia','Hipercalemia')
 faixa(v.magnesio,1.7,2.4,'Hipomagnesemia','Hipermagnesemia')
 faixa(v.fosforo,2.5,4.5,'Hipofosfatemia','Hiperfosfatemia')
 faixa(v.cloro,98,107,'Hipocloremia','Hipercloremia')
 faixa(v.creat,0,1.3,'','Creatinina elevada')
 faixa(v.ureia,0,50,'','Ureia elevada')
 if(num(v.ureia)>50&&num(v.creat)>1.3){out.splice(out.indexOf('Creatinina elevada'),1);out.splice(out.indexOf('Ureia elevada'),1);out.push('Azotemia')}
 faixa(v.inr,0.8,1.2,'INR reduzido','INR elevado')
 // TP/TAP can be seconds or activity (%). Without a unit, do not infer the direction of clotting time.
 if(/\b(?:TP|TAP|TEMPO DE PROTROMBINA)\b\s*[:=]?\s*\d+(?:[.,]\d+)?\s*(?:s\b|segundos?\b)/i.test((s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.text||s.outrosLaboratorios||''))faixa(v.tp,10,14,'Tempo de protrombina encurtado','Tempo de protrombina prolongado')
 faixa(v.ttpa,25,40,'TTPA encurtado','TTPA prolongado')
 faixa(v.albumina,3.5,5.5,'Hipoalbuminemia','')
 faixa(v.bilirrubinaTotal,0,1.2,'','Hiperbilirrubinemia')
 faixa(v.glicose,70,Infinity,'Hipoglicemia','')
 if(s.gasometriaAtualP6?.tipo==='arterial'){
  faixa(s.gaso?.ph,7.35,7.45,'Acidemia','Alcalemia')
  faixa(s.gaso?.pco2,35,45,'Hipocapnia','Hipercapnia')
  faixa(s.gaso?.hco3,22,26,'Bicarbonato reduzido','Bicarbonato elevado')
 }
 return [...new Set(out)].filter(nome=>{if(s.probOverride?.dhel===false&&/^(?:Hipo|Hiper)(?:natremia|calemia|magnesemia|fosfatemia|cloremia)$/.test(nome))return false;if(s.probOverride?.dist_hemato===false&&nome==='Anemia')return false;if(s.probOverride?.leuco===false&&nome==='Leucocitose')return false;if(s.probOverride?.coagulacao===false&&/^(?:INR|TTPA|Tempo de protrombina)/.test(nome))return false;return true})
}
