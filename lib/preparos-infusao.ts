export type PreparoInfusao={apresentacao:string;medicamentoMl:string;diluenteMl:string;unidade:'mg/mL'|'mcg/mL'|'UI/mL';diluente:string;embalagem?:string;volumeFinalMl?:string}
export const PREPAROS:Record<string,PreparoInfusao>={
 noradrenalina:{apresentacao:'1000',medicamentoMl:'16',diluenteMl:'234',unidade:'mcg/mL',diluente:'SG 5%',embalagem:'Ampola 4 mg/4 mL (1 mg/mL de base; 2 mg/mL de hemitartarato)'},
 adrenalina:{apresentacao:'1000',medicamentoMl:'4',diluenteMl:'246',unidade:'mcg/mL',diluente:'SG 5%',embalagem:'Ampola 1 mg/1 mL (1 mg/mL)'},
 fentanil:{apresentacao:'50',medicamentoMl:'40',diluenteMl:'60',unidade:'mcg/mL',diluente:'Diluente conforme protocolo'},
 midazolam:{apresentacao:'5',medicamentoMl:'40',diluenteMl:'60',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 nipride:{apresentacao:'25',medicamentoMl:'2',diluenteMl:'248',unidade:'mg/mL',diluente:'SG 5% · proteger da luz · 50 mg reconstituídos em 2 mL',embalagem:'Frasco-ampola 50 mg, pó + diluente 2 mL'},
 dopamina:{apresentacao:'5',medicamentoMl:'50',diluenteMl:'200',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 nitroglicerina:{apresentacao:'5',medicamentoMl:'10',diluenteMl:'240',unidade:'mg/mL',diluente:'SF 0,9% ou SG 5% · conferir recipiente e equipo compatíveis'},
 dobutamina:{apresentacao:'12.5',medicamentoMl:'40',diluenteMl:'210',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 vasopressina:{apresentacao:'20',medicamentoMl:'1',diluenteMl:'99',unidade:'UI/mL',diluente:'Diluente conforme protocolo'},
 morfina:{apresentacao:'10',medicamentoMl:'1',diluenteMl:'99',unidade:'mg/mL',diluente:'Diluente conforme protocolo'},
 precedex:{apresentacao:'100',medicamentoMl:'2',diluenteMl:'98',unidade:'mcg/mL',diluente:'Diluente conforme protocolo'},
 ketamina:{apresentacao:'50',medicamentoMl:'10',diluenteMl:'90',unidade:'mg/mL',diluente:'Ketamin/Cristália · escetamina · diluente conforme protocolo'},
 propofol:{apresentacao:'10',medicamentoMl:'50',diluenteMl:'0',unidade:'mg/mL',diluente:'Propofol 1% puro; volume do frasco ajustável'},
}
export const numeroInfusao=(v:string)=>{const t=v.trim().replace(',','.');return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(t)?Number(t):NaN}
/** Conversão explícita para as unidades usadas internamente pelo cálculo da dose.
 * Um valor incompleto nunca deve alterar a concentração armazenada. */
export function concentracaoDigitadaArmazenada(k:string,entrada:string,unidade:PreparoInfusao['unidade']):string|null{
 const texto=entrada.trim()
 if(!texto)return ''
 const numero=numeroInfusao(texto)
 if(!Number.isFinite(numero)||numero<0)return null
 return String(unidade==='mg/mL'&&k!=='midazolam'?numero*1000:numero)
}
export function concentracaoPreparo(p:PreparoInfusao){const a=numeroInfusao(p.apresentacao),v=numeroInfusao(p.medicamentoMl),d=numeroInfusao(p.diluenteMl),total=p.volumeFinalMl?numeroInfusao(p.volumeFinalMl):v+d;if(d>0&&/sem dilui|propofol.*puro/i.test(p.diluente))return null;return a>0&&v>0&&d>=0&&Number.isFinite(total)&&Math.abs(total-v-d)<.001?a*v/(v+d):null}
// Existing records use mg/mL for midazolam and mcg/mL for the other sedoanalgesics.
export function concentracaoArmazenada(k:string,p:PreparoInfusao){const c=concentracaoPreparo(p);return c===null?'':String(p.unidade==='mg/mL'&&k!=='midazolam'?c*1000:c)}
export function padraoInfusao(k:string){const p=PREPAROS[k];return p?{conc:concentracaoArmazenada(k,p),preparo:{...p,diluente:diluentePadraoInfusao(k)}}:{conc:''}}
export function diluentePadraoInfusao(k:string){
 return ({noradrenalina:'SG 5%',adrenalina:'SG 5%',fentanil:'SF 0,9%',midazolam:'SF 0,9%',nipride:'SG 5%',dopamina:'SG 5%',nitroglicerina:'SG 5%',dobutamina:'SG 5%',vasopressina:'SF 0,9%',morfina:'SF 0,9%',precedex:'SF 0,9%',ketamina:'SF 0,9%',propofol:'Sem diluição'} as Record<string,string>)[k]||''
}
export function aplicarPadraoSeguro<T extends {conc?:string;vazao:string;textoImportado?:string}>(k:string,valor:T){return valor.conc||valor.vazao||valor.textoImportado?valor:{...valor,...padraoInfusao(k)}}
// AMIB, Analgesia e sedação em COVID (2020), tabela 1, p. 15.
// Use published maintenance doses, NOT the source's dilution-specific mL/h table.
export const CALCULOS_SEDO:Record<string,{unit:string;factor:number;peso:boolean;min?:number;max?:number;fonte:string}>={
 propofol:{unit:'mcg/kg/min',factor:60,peso:true,min:5,max:50,fonte:'AMIB 2020 · adulto em VM / COVID-19'},
 midazolam:{unit:'mg/kg/h',factor:1,peso:true,min:.02,max:.1,fonte:'AMIB 2020 · adulto em VM / COVID-19'},
 fentanil:{unit:'mcg/kg/h',factor:1,peso:true,min:.7,max:10,fonte:'AMIB 2020 · adulto em VM / COVID-19'},
 precedex:{unit:'mcg/kg/h',factor:1,peso:true,min:.2,max:.7,fonte:'AMIB 2020 · adulto em VM / COVID-19'},
 morfina:{unit:'mg/h',factor:1000,peso:false,min:2,max:30,fonte:'AMIB 2020 · adulto em VM / COVID-19'},
 ketamina:{unit:'mg/kg/h',factor:1000,peso:true,min:.3,max:1,fonte:'AMIB 2020 · dextrocetamina / escetamina · adulto em VM / COVID-19'},
}
export function doseSedo(k:string,conc:string,vazao:string,peso:string){const cfg=CALCULOS_SEDO[k],c=numeroInfusao(conc),v=numeroInfusao(vazao),p=cfg?.peso?numeroInfusao(peso):1;return cfg&&c>0&&v>=0&&p>0?c*v/(p*cfg.factor):null}
export function vazaoReferencia(dose:number|undefined,conc:string,peso:string,fator:number,porPeso:boolean){
 const c=numeroInfusao(conc),p=porPeso?numeroInfusao(peso):1
 return dose!==undefined&&Number.isFinite(dose)&&dose>=0&&c>0&&p>0?dose*p*fator/c:null
}
export function dosePorVazao(vazao:string,conc:string,peso:string,fator:number,porPeso:boolean){
 const v=numeroInfusao(vazao),c=numeroInfusao(conc),p=porPeso?numeroInfusao(peso):1
 return v>=0&&c>0&&p>0?v*c/(p*fator):null
}
const AMIB_SEDO='https://d1xe7tfg0uwul9.cloudfront.net/amib-portal/wp-content/uploads/2021/09/Analgesia_e_sedacao_AMIB_070720_VV_VJS.pdf#page=15'
const AMIB_DVA='https://www.gov.br/saude/pt-br/assuntos/saude-de-a-a-z/c/covid-19/publicacoes-tecnicas/recomendacoes/orientacoes-sobre-assistencia-hemodinamica-e-medicamentos-vasoativos-para-pacientes-com-covid-19/@@download/file#page=13'
export type ReferenciaInfusao={id:string;nome:string;min?:number;max?:number;url:string;nota?:string}
export function referenciaSedo(k:string,_id?:string){
 const base=CALCULOS_SEDO[k]
 if(!base)return undefined
 return {...base,id:'amib-2020',url:AMIB_SEDO}
}
export function unidadeDoseDva(k:string){return k==='vasopressina'?'UI/min':k==='nitroglicerina'?'mcg/min':'mcg/kg/min'}
// MS 2021, elaborado com representantes da AMIB; quadro 2, p. 13.
// Context: adults with COVID-19. Published suggested doses are not universal safety limits.
const AMIB_VASOATIVOS:Record<string,[number,number]>={noradrenalina:[.01,3],adrenalina:[.01,.1],vasopressina:[.01,.06],dopamina:[1,50],dobutamina:[2,40]}
export function referenciaDva(k:string,_id?:string):ReferenciaInfusao|undefined{
 if(k==='nipride')return {id:'cec-2026',nome:'CEC NSW 2026 · adulto',min:.3,max:10,url:'https://cec.health.nsw.gov.au/therapeutics-safety/continuous-infusions/adult/sodium-nitroprusside',nota:'10 mcg/kg/min: dose extrema, por no máximo 10 minutos; monitorar pressão e toxicidade.'}
 if(k==='nitroglicerina')return {id:'cec-2026',nome:'CEC NSW 2026 · adulto',min:5,max:100,url:'https://cec.health.nsw.gov.au/therapeutics-safety/continuous-infusions/adult/glyceryl-trinitrate',nota:'Faixa usual. Doses superiores dependem de indicação e protocolo específicos.'}
 const faixa=AMIB_VASOATIVOS[k]
 return faixa?{id:'amib-ms-2021',nome:'MS / participação AMIB 2021 · COVID-19 adulto',min:faixa[0],max:faixa[1],url:AMIB_DVA}:undefined
}

