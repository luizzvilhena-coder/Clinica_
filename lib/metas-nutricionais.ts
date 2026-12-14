export type PerfilNutricional={id:string;nome:string;min:number|null;max:number;padrao:number;peso:'atual'|'ideal'|'habitual';energia?:[number,number];pesoEnergia?:'atual'|'ideal';fonte:string}
export const PERFIS_NUTRICIONAIS:PerfilNutricional[]=[
 {id:'uti-inicial',nome:'UTI — fase inicial, até aproximadamente D4',min:null,max:1.2,padrao:1.2,peso:'atual',energia:[15,20],fonte:'BRASPEN 2023, 3.2–3.3'},
 {id:'uti-recuperacao',nome:'UTI — após D4, fora da fase aguda inicial',min:1.3,max:2,padrao:1.3,peso:'atual',energia:[25,30],fonte:'BRASPEN 2023, 3.2–3.3'},
 {id:'enfermaria',nome:'Enfermaria — estável, sem condição específica',min:1.2,max:1.5,padrao:1.2,peso:'atual',energia:[25,35],fonte:'ESPEN Hospital Nutrition 2021'},
 {id:'ira',nome:'IRA hipercatabólica — sem TRS',min:1.3,max:1.5,padrao:1.3,peso:'habitual',fonte:'BRASPEN 2023, 9.2'},
 {id:'hd',nome:'TRS intermitente — paciente crítico',min:1.5,max:1.5,padrao:1.5,peso:'habitual',fonte:'BRASPEN 2023, 9.2'},
 {id:'trrc',nome:'TRS contínua — paciente crítico',min:1.7,max:2.5,padrao:1.7,peso:'habitual',fonte:'BRASPEN 2023, 9.2'},
 {id:'obeso30',nome:'Obesidade — IMC 30–40',min:2,max:2,padrao:2,peso:'ideal',energia:[11,14],pesoEnergia:'atual',fonte:'BRASPEN 2023, 12.4'},
 {id:'obeso40',nome:'Obesidade — IMC >40 até 50',min:null,max:2.5,padrao:2,peso:'ideal',energia:[11,14],pesoEnergia:'atual',fonte:'BRASPEN 2023, 12.4'},
 {id:'obeso50',nome:'Obesidade — IMC >50',min:null,max:2.5,padrao:2,peso:'ideal',energia:[22,25],pesoEnergia:'ideal',fonte:'BRASPEN 2023, 12.4'},
]
export function numeroNutri(v?:string){return v?.trim()?Number(v.replace(',','.')):NaN}
export function glicosePorPeso(peso:string,meta:string){
 const p=numeroNutri(peso),m=numeroNutri(meta)
 return p>0&&m>=1.5&&m<=2&&Number.isFinite(p*m)?p*m:null
}
export function calcularMetaNutricional({peso,meta,proteinaGL,horas,kcalMl,volumeBolsa,vazaoAtual}:{peso:string;meta:string;proteinaGL:string;horas:string;kcalMl?:string;volumeBolsa?:string;vazaoAtual?:string}){
 const p=numeroNutri(peso),m=numeroNutri(meta),c=numeroNutri(proteinaGL),h=numeroNutri(horas),k=numeroNutri(kcalMl)
 if(![p,m,c,h].every(Number.isFinite)||p<=0||m<=0||c<=0||h<=0||h>24)return null
 const gramas=p*m,volume=gramas*1000/c,vazao=volume/h
 if(![gramas,volume,vazao].every(Number.isFinite))return null
 const oferta=(ml:number)=>Number.isFinite(ml)&&ml>0?{volume:ml,proteina:ml*c/1000,kcal:Number.isFinite(k)&&k>0?ml*k:null,vazao:ml/h}:null
 return {gramas,volume,vazao,kcal:Number.isFinite(k)&&k>0?volume*k:null,bolsa:oferta(numeroNutri(volumeBolsa)),atual:oferta(numeroNutri(vazaoAtual)*h)}
}
