import {numeroNutri} from './metas-nutricionais'
import type {FormulaNutricional} from './formulas-nutricionais'
export const FONTES_CALORICAS=[
 {id:'propofol',nome:'PROPOFOL 1% — EMULSÃO LIPÍDICA 10%',kcalMl:1.1,fonte:'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5ec25932-6c21-4cd5-8f60-80761f2e20a6'},
 ...[5,10,25,50].map(c=>({id:'sg'+c,nome:'SG '+c+'% — DEXTROSE HIDRATADA',kcalMl:c/100*3.4,fonte:'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/016673s177lbl.pdf'})),
 {id:'smoflipid',nome:'SMOFLIPID 20%',kcalMl:2,fonte:'https://www.fresenius-kabi.com/br/documents/Smoflipid20__fev21PA.pdf'},
]
export type OutraCaloria={id:string;fonte:string;ml:string;nome?:string;coeficiente?:string}
export function lerOutrasCalorias(d:Record<string,string>):OutraCaloria[]{try{const xs=JSON.parse(d.nutriFontesCaloricas||'[]');return Array.isArray(xs)&&xs.every(x=>x&&typeof x.id==='string'&&typeof x.fonte==='string'&&typeof x.ml==='string')?xs:[]}catch{return []}}
export function calcularOutraCaloria(x:OutraCaloria){const f=FONTES_CALORICAS.find(f=>f.id===x.fonte),c=x.fonte==='outra'?numeroNutri(typeof x.coeficiente==='string'?x.coeficiente:''):f?.kcalMl,ml=numeroNutri(x.ml);return c!==undefined&&Number.isFinite(c)&&c>=0&&Number.isFinite(ml)&&ml>=0&&Number.isFinite(c*ml)?c*ml:null}
export function totalOutrasCalorias(d:Record<string,string>){const valores=lerOutrasCalorias(d).map(calcularOutraCaloria),legado=numeroNutri(d.nutriOutrasKcal);return valores.some(x=>x===null)||(d.nutriOutrasKcal?.trim()&&(!Number.isFinite(legado)||legado<0))?'INVÁLIDO':String(valores.reduce<number>((a,b)=>a+(b||0),0)+(Number.isFinite(legado)&&legado>=0?legado:0))}
export function filtrarParenteral(f:FormulaNutricional,filtro:string,objetivo:string){
 if(f.via!=='parenteral'||!filtro||filtro==='todos')return true
 const ptnEnergia=f.proteinaGL/f.kcalMl
 if(filtro==='renal')return objetivo==='proteina'?ptnEnergia>=60:objetivo==='volume'?f.kcalMl>=1:objetivo==='sem-eletrolitos'?!!f.semEletrolitosAdicionados:false
 if(filtro==='volume')return f.kcalMl>=1
 if(filtro==='proteina')return ptnEnergia>=60
 if(filtro==='periferica')return f.acesso==='periferico'
 return false
}
