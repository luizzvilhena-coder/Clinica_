import {calcularAporteParenteralP6,volumesEtapasParenteralP6,type CampoParenteralP6} from './aporte-parenteral-p6'
import {alterarValorDocumentoP6} from './documentos-adicionados-p6'
import {PADROES_PARENTERAL_P6,VOLUMES_PARENTERAL_P6,type ComposicaoParenteralP6} from './padroes-parenteral-p6'
import {KABIVEN_1026,campoFixoKabivenP6,fichaKabivenP6,sairDaKabivenP6} from './kabiven-1026-p6'

// Rows and mL quantities transcribed from the original Mário Pinotti form.
const linhas=['amino10','glicose50','glicose10','glicose5','nacl10','kcl10','fosfato2','mg10','calcio10','oligo','complexob','vitc','lip20','insulina'] as const
export const CAMPOS_CALCULO_PINOTTI_P6:CampoParenteralP6[]=linhas.flatMap(item=>[1,2].map(etapa=>({name:`np-${item}-${etapa}`,label:`${item} — ${etapa}ª etapa (${item==='insulina'?'UI':'mL'})`})))
const formatar=(n:number)=>Number(n.toFixed(2)).toLocaleString('pt-BR',{useGrouping:false,maximumFractionDigits:2})
export function valoresCalculoPinottiP6(valores:Record<string,string>){
 if(valores.padraoParenteral===KABIVEN_1026.id)return valores
 const calculo:Record<string,string>={gotejamento:valores.gotejamento||'','npt-kcal-lip20':valores['npt-kcal-lip20']||''}
 linhas.forEach((item,i)=>{for(const etapa of [1,2])calculo[`np-${item}-${etapa}`]=valores[`componente-${i}-${etapa}`]||''})
 for(const v of volumesEtapasParenteralP6(calculo,CAMPOS_CALCULO_PINOTTI_P6))if(v.preenchido&&!v.erro&&v.soma>0)calculo[`volumeTotal-${v.etapa}`]=String(v.soma)
 return calculo
}
export function aplicarPadraoPinottiP6(valores:Record<string,string>,padrao:ComposicaoParenteralP6|''){
 if(padrao===KABIVEN_1026.id)return recalcularFichaPinottiP6(fichaKabivenP6(valores,true))
 const proximo:Record<string,string>={...sairDaKabivenP6(valores),padraoParenteral:padrao}
 for(const {id} of PADROES_PARENTERAL_P6)proximo[id]=id===padrao?'Yes':''
 if(!padrao||padrao==='individual')return recalcularFichaPinottiP6(proximo)
 delete proximo['npt-kcal-lip20']
 const volumes:Record<string,readonly string[]>={...VOLUMES_PARENTERAL_P6[padrao],oligo:['','2'],complexob:['2',''],vitc:['5','']}
 linhas.forEach((item,i)=>{for(const etapa of [1,2])proximo[`componente-${i}-${etapa}`]=volumes[item]?.[etapa-1]||''})
 return recalcularFichaPinottiP6(proximo)
}
export function recalcularFichaPinottiP6(valores:Record<string,string>){
 const aporte=calcularAporteParenteralP6(valoresCalculoPinottiP6(valores),CAMPOS_CALCULO_PINOTTI_P6)
 // With a rate, the two fields describe the actual 24 h infusion. Without
 // a rate, they describe the whole composition, explicitly labelled in UI.
 const resumo=valores.gotejamento?.trim()?aporte.dia:aporte.total
 const periodo=valores.padraoParenteral===KABIVEN_1026.id?(valores.gotejamento?.trim()?'/24 h':'/bolsa'):''
 return {...valores,calorias:resumo?formatar(resumo.kcal)+periodo:'',proteinas:resumo?formatar(resumo.proteina)+periodo:''}
}
export function recuperarFichaPinottiP6(valores:Record<string,string>){
 const padrao=PADROES_PARENTERAL_P6.find(p=>valores[p.id])?.id
 const temComponente=Object.entries(valores).some(([k,v])=>k.startsWith('componente-')&&v.trim())
 return padrao&&!temComponente?aplicarPadraoPinottiP6(valores,padrao):recalcularFichaPinottiP6({...valores,padraoParenteral:valores.padraoParenteral||padrao||'individual'})
}
export function alterarFichaPinottiP6(valores:Record<string,string>,nome:string,valor:string){
 if(valores.padraoParenteral===KABIVEN_1026.id&&campoFixoKabivenP6(nome))return valores
 const padrao=PADROES_PARENTERAL_P6.find(p=>p.id===nome)
 if(padrao)return aplicarPadraoPinottiP6(valores,valor?padrao.id:'individual')
 let proximo=alterarValorDocumentoP6(valores,nome,valor)
 if(nome.startsWith('componente-')){
  proximo={...proximo,padraoParenteral:'individual'}
  for(const {id}of PADROES_PARENTERAL_P6)proximo[id]=''
 }
 return recalcularFichaPinottiP6(proximo)
}
