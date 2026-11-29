import type {LeitoState} from './uti'
import {FORMULAS_NUTRICIONAIS} from './formulas-nutricionais'
import {PERFIS_NUTRICIONAIS,numeroNutri} from './metas-nutricionais'
export type OfertaNutricional={id:string;via:'enteral'|'oral'|'parenteral';tipo?:string;digestao?:string;caracteristicas?:string[];formula:string;modo:'volume'|'vazao';valor:string;horas:string;kcal?:string;proteina?:string;artesanalBase?:'bolsa'|'total';bolsas?:string}
export const dietaZeroExclusiva=(via:string)=>/^(?:zero|jejum|npo|dieta\s+zero)$/i.test(via.trim())
export function viaNutricional(via:string):OfertaNutricional['via']{return /parenteral|npt/i.test(via)?'parenteral':/oral|\bvo\b/i.test(via)&&!/mista|enteral|sonda/i.test(via)?'oral':'enteral'}
export function ofertaInicial(s:LeitoState):OfertaNutricional{
 const via=viaNutricional(s.dietaVia)
 return {id:'principal',via,formula:via==='enteral'&&/artesanal/i.test(s.dietaVia)?'artesanal':'',artesanalBase:'bolsa',modo:via==='enteral'?'vazao':'volume',valor:via==='enteral'?s.dietaVazao||'':'',horas:'24'}
}
export function lerOfertas(s:LeitoState,d:Record<string,string>):OfertaNutricional[]{
 try{const xs=JSON.parse(d.nutriOfertasV2||'null');if(Array.isArray(xs)&&xs.length&&(!d.nutriViaReferencia||d.nutriViaReferencia===s.dietaVia)&&xs.every(x=>x&&typeof x.id==='string'&&typeof x.formula==='string'&&typeof x.valor==='string'&&typeof x.horas==='string'&&['volume','vazao'].includes(x.modo)&&['oral','enteral','parenteral'].includes(x.via)))return xs}catch{}
 const primeira=ofertaInicial(s)
 return /mista/i.test(s.dietaVia)?[primeira,{...primeira,id:'oral',via:'oral',modo:'volume',valor:''}]:[primeira]
}
export function alvosNutricionais(s:LeitoState,d:Record<string,string>){
 const perfil=PERFIS_NUTRICIONAIS.find(x=>x.id===d.nutriPerfil)
 const peso=numeroNutri(d.nutriPeso??(perfil?.peso==='atual'?s.peso:''))
 const meta=numeroNutri(d.nutriProteinaKg??(perfil?String(perfil.padrao):''))
 const faixa=perfil?.energia|| (d.nutriFase==='recuperacao'?[25,30]:[15,20])
 const pesoEnergia=perfil?.pesoEnergia==='atual'?numeroNutri(s.peso):peso
 const kcalKg=numeroNutri(d.nutriKcalKg||String(faixa[0]))
 const ci=numeroNutri(d.nutriCalorimetria)
 const inicial=perfil?.id==='uti-inicial'||(!perfil?.energia&&d.nutriFase!=='recuperacao')
 const fracao=numeroNutri(d.nutriPercentualMeta?String(numeroNutri(d.nutriPercentualMeta)/100):d.nutriFracaoCI||(inicial||perfil?.id.startsWith('obeso')?'0.7':'1'))
 const calculado=perfil?(ci>0?(fracao>0&&fracao<=1?ci*fracao:null):pesoEnergia>0&&kcalKg>0?pesoEnergia*kcalKg*(d.nutriPercentualMeta?numeroNutri(d.nutriPercentualMeta)/100:1):null):null
 const teto=numeroNutri(d.nutriTetoKcal),vet=calculado!==null&&teto>0?Math.min(calculado,teto):calculado
 return {perfil,peso,pesoEnergia,faixa,kcalKg,vet:vet!==null&&Number.isFinite(vet)&&vet>0&&(!d.nutriPercentualMeta||numeroNutri(d.nutriPercentualMeta)>0&&numeroNutri(d.nutriPercentualMeta)<=100)?vet:null,proteina:peso>0&&meta>0&&Number.isFinite(peso*meta)?peso*meta:null,meta,ci,fracao}
}
export function calcularOferta(x:OfertaNutricional,periferica=false){
 const f=FORMULAS_NUTRICIONAIS.find(f=>f.id===x.formula&&f.via===x.via)
 const n=(v?:string)=>{const a=numeroNutri(v);return Number.isFinite(a)&&a>=0?a:null}
 if(x.via==='enteral'&&x.formula==='artesanal'){
  const quantidade=x.artesanalBase==='total'?1:n(x.bolsas),kcal=n(x.kcal),proteina=n(x.proteina)
  const multiplicar=(v:number|null)=>v!==null&&quantidade!==null&&Number.isFinite(v*quantidade)?v*quantidade:null
  return {formula:null,volume:null,kcal:multiplicar(kcal),proteina:multiplicar(proteina),motivo:quantidade===null?'Informar quantas bolsas foram recebidas no dia.':kcal===null?'Informar a energia declarada pelo hospital.':proteina===null?'Proteína não quantificada pelo hospital.':''}
 }
 if(x.via==='oral'&&x.formula==='refeicao')return {formula:null,volume:null,kcal:n(x.kcal),proteina:n(x.proteina),motivo:n(x.kcal)===null?'Quantificar a refeição ingerida com a nutrição.':''}
 if(!f)return {formula:null,volume:null,kcal:null,proteina:null,motivo:'Selecionar a formulação.'}
 if(periferica&&f.acesso==='central')return {formula:f,volume:null,kcal:null,proteina:null,motivo:'Formulação central incompatível com a via periférica selecionada.'}
 const valor=n(x.valor),h=n(x.horas)
 const volume=valor===null||x.modo==='vazao'&&(h===null||h<=0||h>24)?null:x.modo==='vazao'?valor*(h as number):valor
 if(volume===null||!Number.isFinite(volume)||!Number.isFinite(volume*f.kcalMl))return {formula:f,volume:null,kcal:null,proteina:null,motivo:'Informar volume ou vazão e horas válidos.'}
 return {formula:f,volume,kcal:volume*f.kcalMl,proteina:volume*f.proteinaGL/1000,motivo:''}
}
export function avaliarOfertas(xs:OfertaNutricional[],vet:number|null,proteina:number|null,periferica=false,extras=''){
 const itens=xs.map(x=>({entrada:x,...calcularOferta(x,periferica&&x.via==='parenteral')}))
 const kcalDieta=itens.reduce((n,x)=>n+(x.kcal??0),0),ptn=itens.reduce((n,x)=>n+(x.proteina??0),0)
 const extra=numeroNutri(extras),extraValido=!extras.trim()||Number.isFinite(extra)&&extra>=0
 const kcal=kcalDieta+(extraValido&&extra>0?extra:0)
 const energiaCompleta=itens.every(x=>x.kcal!==null)&&extraValido,proteinaCompleta=itens.every(x=>x.proteina!==null)
 return {itens,kcal,ptn,energiaCompleta,proteinaCompleta,percentual:vet!==null&&vet>0?kcal/vet*100:null,alcanca:vet===null||!energiaCompleta?null:kcal>=vet,alcancaProteina:proteina===null||!proteinaCompleta?null:ptn>=proteina}
}
