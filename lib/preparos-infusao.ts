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
 fentanil:{unit:'mcg/kg/h',factor:1,peso:true,min:0.7,max:5,fonte:'CEC NSW 2026 · infusão em cuidados críticos adultos'},
 precedex:{unit:'mcg/kg/h',factor:1,peso:true,min:0.2,max:0.7,fonte:'Bula Precedex · manutenção UTI adulto'},
 morfina:{unit:'mg/h',factor:1000,peso:false,min:1,max:5,fonte:'HU-UFGD PRT.UTIAD.012/2026 · analgesia contínua adulto'},
 ketamina:{unit:'mg/kg/h',factor:1000,peso:true,fonte:'Defina faixa após confirmar produto e indicação: cetamina e escetamina não são intercambiáveis'},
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
export function referenciaSedo(k:string,id?:string){
 const base=CALCULOS_SEDO[k],r=selecionarReferencia(PERFIS_SEDO[k]||[],id)
 return base&&r?{...base,id:r.id,min:r.min,max:r.max,fonte:r.nome,url:r.url,nota:r.nota}:undefined
}
export function unidadeDoseDva(k:string){return k==='vasopressina'?'UI/min':k==='nitroglicerina'?'mcg/min':'mcg/kg/min'}
const CEC='https://cec.health.nsw.gov.au/therapeutics-safety/continuous-infusions/adult/'
const ENLS='https://www.neurocriticalcare.org/Portals/0/ENLS%205.0/ENLS%206.0/Protocol%20V6_0_Pharmacotherapy.pdf'
export type ReferenciaInfusao={id:string;nome:string;min?:number;max?:number;url:string;nota?:string}
const ref=(id:string,nome:string,min:number|undefined,max:number|undefined,url:string,nota?:string):ReferenciaInfusao=>({id,nome,min,max,url,nota})
export const PERFIS_SEDO:Record<string,ReferenciaInfusao[]>={
 fentanil:[ref('cec','CEC NSW 2026 · cuidados críticos adultos',.7,5,CEC+'fentanyl'),ref('enls','ENLS 6.0 · neurocríticos adultos',.7,10,ENLS,'Faixa de manutenção em neurocríticos; não é teto universal.')],
 midazolam:[ref('cec','CEC NSW 2026 · UTI adulto',.02,.2,CEC+'midazolam'),ref('bula','Bula FDA · faixa inicial de manutenção',.02,.1,'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=880cac48-5c0f-49a9-8aef-3c9770bf5d84','Faixa inicial; manutenção individualizada pode diferir.')],
 propofol:[ref('bula','Bula Fresenius · sedação UTI adulto',5,4000/60,'https://www.fresenius-kabi.com/content/dam/fresenius-kabi/br/documents/bulas/medicamentos/Propofol%20-%20Bula%20Profissional%20de%20Sa%C3%BAde%20%28325%20KB%29.pdf.coredownload.inline.pdf','Faixa para sedação em UTI, não anestesia ou estado de mal epiléptico.')],
 precedex:[ref('bula','Bula Precedex · manutenção UTI adulto',.2,.7,'https://www.pfizer.com.br/files/Precedex_Profissional_de_Saude.pdf'),ref('enls','ENLS 6.0 · neurocríticos adultos',.2,1.4,ENLS,'Contexto e protocolo específicos; monitorar resposta hemodinâmica.')],
 morfina:[ref('hu','HU-UFGD 2026 · analgesia contínua adulto',1,5,'https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-centro-oeste/hu-ufgd/acesso-a-informacao/pops-protocolos-e-processos/gad/prt-utiad-012-sedoanalgesia-em-adultos-criticos/@@download/file'),ref('cec','CEC NSW 2026 · cuidados críticos adultos',1,20,CEC+'morphine','Faixa absoluta em mg/h; ajustar à função renal e resposta clínica.')],
 ketamina:[ref('manual','Definir produto e indicação',undefined,undefined,'','Confirme cetamina ou escetamina antes de definir a faixa.'),ref('cetamina-analgesia','Cetamina · analgesia adjuvante adulto (HU-UFGD)',.06,.3,'https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-centro-oeste/hu-ufgd/acesso-a-informacao/pops-protocolos-e-processos/gad/prt-utiad-012-sedoanalgesia-em-adultos-criticos/@@download/file','Somente após confirmar cetamina. Não aplicar automaticamente à escetamina, anestesia ou estado de mal epiléptico.')],
}
export const PERFIS_DVA:Record<string,ReferenciaInfusao[]>={
 noradrenalina:[ref('central','CEC NSW · via central adulto',.05,1,CEC+'noradrenaline','Faixa usual; não há teto universal, nem regra automática de titulação.'),ref('periferica','CEC NSW · via periférica adulto',.05,.3,CEC+'noradrenaline','Conferir acesso, concentração e protocolo de administração periférica.')],
 adrenalina:[ref('central','CEC NSW · via central adulto',.05,1,CEC+'adrenaline'),ref('periferica','CEC NSW · via periférica adulto',.05,.3,CEC+'adrenaline')],
 dobutamina:[ref('cec','CEC NSW · adulto',2.5,20,CEC+'dobutamine'),ref('enls','ENLS 6.0 · adulto',2.5,10,ENLS)],
 dopamina:[ref('cec','CEC NSW · adulto',2.5,20,CEC+'dopamine')],
 vasopressina:[ref('victoria','Safer Care Victoria · choque vasodilatador adulto',.01,.04,'https://www.safercare.vic.gov.au/best-practice-improvement/clinical-guidance/critical/vasopressin-argipressin','Não depende do peso. Faixa usual; em sepse frequentemente se usa dose fixa, conforme protocolo.'),ref('cec','CEC NSW 2026 · adulto',.01,.06,CEC+'argipressin','Faixa da fonte selecionada, não regra universal para sepse.')],
 nipride:[ref('cec','CEC NSW · adulto',.3,10,CEC+'sodium-nitroprusside','10 mcg/kg/min é dose extrema de curta duração: não manter por mais de 10 minutos. Monitorar toxicidade, função renal/hepática e proteger da luz.')],
 nitroglicerina:[ref('cec','CEC NSW · adulto',5,100,CEC+'glyceryl-trinitrate','Dose em mcg/min, sem divisão pelo peso. Doses superiores dependem de indicação e protocolo próprios.')],
}
export function selecionarReferencia(perfis:ReferenciaInfusao[],id?:string){return perfis.find(p=>p.id===id)||perfis[0]}
export function referenciaDva(k:string,id?:string){return selecionarReferencia(PERFIS_DVA[k]||[],id)}
