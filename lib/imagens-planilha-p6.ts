export type ImagemPlanilhaP6={id:string;tipo:string;data:string;hora?:string;laudo?:string}
export type ExclusaoImagemPlanilhaP6=Pick<ImagemPlanilhaP6,'id'|'tipo'|'data'|'hora'>
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
function tipoComparavel(tipo:string){
 let t=normal(tipo)
 const contraste=/\b(?:SEM CONTRASTE|SIMPLES)\b/.test(t)?'sem':/\bCOM CONTRASTE\b/.test(t)?'com':''
 const projecao=t.match(/\b(AP|PA)\b/)?.[1]||''
 t=t.replace(/\b(?:SEM CONTRASTE|COM CONTRASTE|CONTRASTE NAO INFORMADO|CONFERIR CONTRASTE|SIMPLES)\b/g,' ')
  .replace(/^(?:TOMOGRAFIA(?: COMPUTADORIZADA)?|CT)\b/,'TC')
  .replace(/^(?:RAIOS?[- ]?X|RADIOGRAFIA|DX|CR|XR)\b/,'RX')
  .replace(/^(?:RESSONANCIA(?: MAGNETICA)?|RNM|MRI|MR)\b/,'RM')
  .replace(/^(?:ULTRASSONOGRAFIA|ULTRASSOM|US)\b/,'USG')
  .replace(/\(D\)/g,' DIREITO ').replace(/\(E\)/g,' ESQUERDO ')
  .replace(/\b(?:DIR|DIREITA)\b/g,'DIREITO').replace(/\b(?:ESQ|ESQUERDA)\b/g,'ESQUERDO')
  .replace(/\bABDOMEN\b/g,'ABDOME')
  .replace(/\b(?:DE|DO|DA|DOS|DAS|AP|PA)\b/g,' ').replace(/[^A-Z0-9]+/g,' ').trim().replace(/\s+/g,' ')
 return {tipo:t,contraste,projecao}
}
/** Falta de horário na planilha não duplica um exame já datado no portal.
 * Datas, regiões, lados, horários e contrastes explicitamente diferentes são preservados. */
export function mesmaImagemPlanilhaP6(a:ImagemPlanilhaP6,b:ImagemPlanilhaP6){
 if(a.id&&a.id===b.id)return true
 if(!a.data||a.data!==b.data)return false
 if(a.hora&&b.hora&&a.hora!==b.hora)return false
 const x=tipoComparavel(a.tipo),y=tipoComparavel(b.tipo)
 return !!x.tipo&&x.tipo===y.tipo&&(!x.contraste||!y.contraste||x.contraste===y.contraste)&&(!x.projecao||!y.projecao||x.projecao===y.projecao)
}
export function imagemExcluidaPlanilhaP6(excluidos:ExclusaoImagemPlanilhaP6[]|undefined,item:ImagemPlanilhaP6){
 return (excluidos||[]).some(e=>mesmaImagemPlanilhaP6(e,item))
}
export function lembrarExclusaoImagemPlanilhaP6(excluidos:ExclusaoImagemPlanilhaP6[]|undefined,item:ImagemPlanilhaP6){
 const {id,tipo,data,hora}=item
 return [...(excluidos||[]).filter(e=>e.id!==id),{id,tipo,data,...(hora?{hora}:{})}]
}
