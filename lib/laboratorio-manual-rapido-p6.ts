import type {LabField,LabValues} from './lab-history'
import type {BlocoLabGasoP6} from './laboratorio-gasometria-p6'
export const EXAMES_MANUAIS_RAPIDOS_P6:ReadonlyArray<{key:LabField;label:string}>=[
 {key:'hb',label:'Hb'},{key:'ht',label:'HT'},{key:'leuco',label:'Leucócitos'},{key:'plaquetas',label:'Plaquetas'},
 {key:'tp',label:'Coagulograma · TP'},{key:'inr',label:'Coagulograma · INR'},{key:'ttpa',label:'Coagulograma · TTPA'},
 {key:'ureia',label:'Ureia'},{key:'creat',label:'Creatinina'},{key:'calcio',label:'Cálcio'},
 {key:'magnesio',label:'Magnésio'},{key:'lactato',label:'Lactato'},{key:'sodio',label:'Sódio'},{key:'potassio',label:'Potássio'}
]
export function blocoLaboratorioManualP6(date:string,rascunho:LabValues,id:string=crypto.randomUUID(),horaColeta=''):BlocoLabGasoP6{
 const values:LabValues={}
 const texto:string[]=[]
 for(const campo of EXAMES_MANUAIS_RAPIDOS_P6){const valor=String(rascunho[campo.key]||'').trim();if(!valor)continue;values[campo.key]=valor;texto.push(campo.label.replace('Coagulograma · ','')+' '+valor)}
 return {id,date,horaColeta,values,text:texto.join('; ')}
}
