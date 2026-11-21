export type PreparoInfusao={apresentacao:string;medicamentoMl:string;diluenteMl:string;unidade:'mg/mL'|'mcg/mL'|'UI/mL';diluente:string}
export const PREPAROS:Record<string,PreparoInfusao>={
 fentanil:{apresentacao:'50',medicamentoMl:'40',diluenteMl:'60',unidade:'mcg/mL',diluente:'Diluente conforme protocolo'},
 midazolam:{apresentacao:'5',medicamentoMl:'40',diluenteMl:'60',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 nipride:{apresentacao:'25',medicamentoMl:'2',diluenteMl:'248',unidade:'mg/mL',diluente:'SG 5% · proteger da luz · 50 mg reconstituídos em 2 mL'},
 dobutamina:{apresentacao:'12.5',medicamentoMl:'40',diluenteMl:'210',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 vasopressina:{apresentacao:'20',medicamentoMl:'1',diluenteMl:'99',unidade:'UI/mL',diluente:'Diluente conforme protocolo'},
 morfina:{apresentacao:'10',medicamentoMl:'1',diluenteMl:'99',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 precedex:{apresentacao:'100',medicamentoMl:'2',diluenteMl:'98',unidade:'mcg/mL',diluente:'Diluente conforme protocolo'},
 ketamina:{apresentacao:'50',medicamentoMl:'10',diluenteMl:'90',unidade:'mg/mL',diluente:'Confirmar cetamina ou escetamina e protocolo do produto'},
 propofol:{apresentacao:'10',medicamentoMl:'50',diluenteMl:'0',unidade:'mg/mL',diluente:'Propofol 1% puro; volume do frasco ajustável'},
}
export const numeroInfusao=(v:string)=>{const t=v.trim().replace(',','.');return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(t)?Number(t):NaN}
export function concentracaoPreparo(p:PreparoInfusao){const a=numeroInfusao(p.apresentacao),v=numeroInfusao(p.medicamentoMl),d=numeroInfusao(p.diluenteMl);return a>0&&v>0&&d>=0?a*v/(v+d):null}
// Existing records use mg/mL for midazolam and mcg/mL for the other sedoanalgesics.
export function concentracaoArmazenada(k:string,p:PreparoInfusao){const c=concentracaoPreparo(p);return c===null?'':String(p.unidade==='mg/mL'&&k!=='midazolam'?c*1000:c)}
export function padraoInfusao(k:string){if(k==='noradrenalina')return {conc:'64'};const p=PREPAROS[k];return p?{conc:concentracaoArmazenada(k,p),preparo:{...p}}:{conc:''}}
export function aplicarPadraoSeguro<T extends {conc?:string;vazao:string;textoImportado?:string}>(k:string,valor:T){return valor.conc||valor.vazao||valor.textoImportado?valor:{...valor,...padraoInfusao(k)}}
export const CALCULOS_SEDO:Record<string,{unit:string;factor:number;peso:boolean;min?:number;max?:number;fonte:string}>={
 propofol:{unit:'mcg/kg/min',factor:60,peso:true,min:5,max:4000/60,fonte:'Bula Fresenius · sedação UTI adulto: 0,3–4 mg/kg/h'},
 midazolam:{unit:'mg/kg/h',factor:1,peso:true,min:0.03,max:0.2,fonte:'Einstein · manutenção de sedação em UTI adulto'},
 fentanil:{unit:'mcg/kg/h',factor:1,peso:true,min:0.5,max:1.5,fonte:'HU-UFGD PRT.UTIAD.012/2026 · analgesia contínua adulto'},
 precedex:{unit:'mcg/kg/h',factor:1,peso:true,min:0.2,max:0.7,fonte:'Bula Precedex · manutenção UTI adulto'},
 morfina:{unit:'mg/h',factor:1000,peso:false,min:1,max:5,fonte:'HU-UFGD PRT.UTIAD.012/2026 · analgesia contínua adulto'},
 ketamina:{unit:'mg/kg/h',factor:1000,peso:true,fonte:'Defina faixa após confirmar produto e indicação: cetamina e escetamina não são intercambiáveis'},
}
export function doseSedo(k:string,conc:string,vazao:string,peso:string){const cfg=CALCULOS_SEDO[k],c=numeroInfusao(conc),v=numeroInfusao(vazao),p=cfg?.peso?numeroInfusao(peso):1;return cfg&&c>0&&v>=0&&p>0?c*v/(p*cfg.factor):null}
