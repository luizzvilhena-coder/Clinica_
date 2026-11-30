import {ANTIBIOTICOS,DVAS} from './uti'
import {antibioticoNoInicioP6} from './antibioticos-alias-p6'
import {lerCulturaImportada} from './culturas-importacao'
import {lerInfusaoImportada} from './importacao-clinica'
export type AliasClinicoP6={topico:string;termo:string;canonico:string;status?:string}
export const normalAliasP6=(v:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
const catalogos:Record<string,readonly string[]>={
 'EXAMES DE IMAGEM':['TC de tórax','TC de crânio','TC de abdome','TC de abdome e pelve','TC de coluna','TC de pescoço','AngioTC de tórax','AngioTC de crânio','RX de tórax','RX de abdome','RX de coluna','USG de abdome','USG de rins e vias urinárias','USG de tórax','USG de partes moles','RM de crânio','RM de coluna','RM de abdome','Ecocardiograma','Doppler venoso','Doppler arterial'],
 ANTIBIOTICOS:ANTIBIOTICOS,
 CULTURAS:['Urocultura','Hemocultura','Secreção traqueal','LCR','Baciloscopia'],
 'DROGAS VASOATIVAS':DVAS.map(d=>d.k==='nipride'?'Nipride':d.n),
 SEDACAO:['Propofol','Midazolam','Fentanil','Dexmedetomidina','Cetamina','Morfina','Dipirona','Tramadol'],
 DISPOSITIVOS:['CVC','CDL','PICC','AVP','SVD','SNG','SNE','TOT','TQT','PAI','GTT','Gastrostomia','Jejunostomia','Dreno'],
 'PARAMETROS VENTILATORIOS':['AR AMBIENTE','CATETER NASAL','MNR','IOT','TQT','VM','PCV','PSV','VCV','CPAP','BIPAP'],
 DIETA:['VIA ORAL','ENTERAL','SNE','SNG','NPT','ZERO','MISTA']
}
const prefixos:Record<string,RegExp>={
 'EXAMES DE IMAGEM':/^(?:TC|TOMO|ANGIOTC|RX|RADIOG|USG|ULTRASS|RM|RESSON|ECO|DOPPLER)[A-Z]{2,18}$/,
 ANTIBIOTICOS:/^(?:CEF|CEFT|TAZO|PIP|MERO|VANCO|AMOX|AMPI|AMICA|GENTA|CLINDA|METRO|AZITRO|CLARI|TEICO|LINEZO|DAPT|ERTAP|IMIP|POLIM|FLUCO|ANFO|SULFA|TRIME|CIPRO|LEVO|OXA)[A-Z]{1,18}$/,
 CULTURAS:/^(?:URO|HEMO|BACILO|CULTURA|SECRECAO|ASPIRADO)[A-Z]{2,18}$/,
 'DROGAS VASOATIVAS':/^(?:NORA|NOREPI|ADRE|DOBUTA|DOPA|VASOP|NITRO|NIPRI)[A-Z]{1,18}$/,
 SEDACAO:/^(?:MIDA|DORM|FENTA|PROPO|PRECE|DEXME|CETA|KETA|MORFI|TRAMA)[A-Z]{1,18}$/,
 DISPOSITIVOS:/^(?:CATETER|INTRACAT|SONDA|TRAQUEO|TUBO|SHALDON|FOLEY|GASTRO|JEJUNO)[A-Z]{1,18}$/,
 'PARAMETROS VENTILATORIOS':/^(?:VENTILA|CATETER|CANULA|MASCARA|TRAQUEO|INTUBA)[A-Z]{1,18}$/,
 DIETA:/^(?:DIETA|VIAOR|ENTER|PARENTER|GAVAGEM)[A-Z]{1,18}$/
}
export function categoriaDicionarioP6(topico:string){
 const t=normalAliasP6(topico)
 if(t==='ANTIBIOTICOS ATUAIS'||t==='ANTIBIOTICOS PREVIOS')return 'ANTIBIOTICOS'
 if(t==='DISPOSITIVOS PREVIOS')return 'DISPOSITIVOS'
 if(t==='SEDACAO E ANALGESIA')return 'SEDACAO'
 return Object.prototype.hasOwnProperty.call(catalogos,t)?t:''
}
export function catalogoDicionarioP6(topico:string){return catalogos[categoriaDicionarioP6(topico)]||[]}
export function canonicoDicionarioP6(topico:string,valor:string){return catalogoDicionarioP6(topico).find(c=>normalAliasP6(c)===normalAliasP6(valor))||''}
export const aliasesIniciaisP6:AliasClinicoP6[]=[
 ...[['TCTORAX','TC de tórax'],['TCCRANIO','TC de crânio'],['TCABDOME','TC de abdome'],['TCABDOMEN','TC de abdome'],['TCABD','TC de abdome'],['TCDETORAX','TC de tórax'],['TCDECRANIO','TC de crânio'],['RXTORAX','RX de tórax'],['RXDETORAX','RX de tórax'],['TCDEABDOME','TC de abdome'],['TCDEABDOMEN','TC de abdome'],['TCDEABD','TC de abdome'],['TCDECOLUNA','TC de coluna'],['TCDEPESCOCO','TC de pescoço'],['USGDEABDOME','USG de abdome'],['RMDECRANIO','RM de crânio'],['USGABDOME','USG de abdome'],['RMCRANIO','RM de crânio']].map(([termo,canonico])=>({topico:'EXAMES DE IMAGEM',termo,canonico})),
 {topico:'ANTIBIOTICOS',termo:'TAZOCIM',canonico:'Piperacilina/Tazobactam'},
 {topico:'DROGAS VASOATIVAS',termo:'NORA',canonico:'Noradrenalina'},
 {topico:'PARAMETROS VENTILATORIOS',termo:'AA',canonico:'AR AMBIENTE'},
 {topico:'DIETA',termo:'VO',canonico:'VIA ORAL'},
 {topico:'DIETA',termo:'DIETAVO',canonico:'VIA ORAL'},
 {topico:'CULTURAS',termo:'UROC',canonico:'Urocultura'},
 {topico:'CULTURAS',termo:'HEMOC',canonico:'Hemocultura'}
]
// Only match explicit clinical headwords. Do not combine arbitrary prose or alter dates/doses.
const cabeca=(linha:string)=>/^([ \t]*(?:[-•*][ \t]*)?(?:\d+[.)][ \t]*)?)([A-Za-zÀ-ÿ]{2,24})(?=$|[^A-Za-zÀ-ÿ])/.exec(linha)
const chave=(v:string)=>normalAliasP6(v).replace(/[ .:_-]/g,'')
function cabecasClinicas(topico:string,linha:string){
 const t=categoriaDicionarioP6(topico),m=cabeca(linha)
 if(!m)return []
 const out=[{prefixo:m[1],termo:normalAliasP6(m[2]),fim:m[0].length}]
 // Join only modality/body-region names, diet/route and explicitly recognized multiword aliases.
 const prefixo=m[1],resto=linha.slice(prefixo.length)
 const candidatos=t==='EXAMES DE IMAGEM'
 ? /^(?:ANGIO[ ._-]*TC|TC|RX|USG|RM)[ .:_-]+(?:DE[ ._-]+)?(?:TOR[AÁ]X|CR[AÂ]NIO|ABD[OÔ]ME(?:N)?|ABD|COLUNA|PESCO[CÇ]O)(?=$|[^A-Za-zÀ-ÿ])/i.exec(resto)
 :t==='DIETA'?/^DIETA[ .:_-]+(?:VO|VIA[ ._-]+ORAL)(?=$|[^A-Za-zÀ-ÿ])/i.exec(resto)
 :t==='PARAMETROS VENTILATORIOS'?/^A[ ._-]+A(?=$|[^A-Za-zÀ-ÿ])/i.exec(resto):null
 if(candidatos){const termo=chave(candidatos[0]).replace(/^DIETAVIAORAL$/,'DIETAVO');out.unshift({prefixo,termo,fim:prefixo.length+candidatos[0].length})}
 return out
}
export function aplicarAliasDicionarioP6(topico:string,linha:string,aliases:readonly AliasClinicoP6[]=[]){
 const categoria=categoriaDicionarioP6(topico)
 if(!categoria)return linha
 for(const m of cabecasClinicas(categoria,linha)){
  const alias=[...aliases,...aliasesIniciaisP6].find(a=>a.topico===categoria&&a.termo===m.termo&&canonicoDicionarioP6(categoria,a.canonico))
  const canonico=alias?.canonico||catalogoDicionarioP6(categoria).find(c=>chave(c)===m.termo)
  if(canonico)return m.prefixo+canonico+linha.slice(m.fim)
 }
 return linha
}
// Learn an explicit correction only if the changed part is a valid catalog name
// and all following clinical data (dates, values, prose) remains identical.
export function correcaoDicionarioP6(topico:string,original:string,corrigido:string):AliasClinicoP6|null{
 const t=categoriaDicionarioP6(topico),termo=termoDesconhecidoDicionarioP6(t,original)
 if(!termo)return null
 const m=cabeca(original)
 if(!m)return null
 const fim=original.slice(m[0].length).trim()
 for(const canonico of catalogoDicionarioP6(t)){
  if(normalAliasP6(corrigido)===normalAliasP6(m[1]+canonico+(fim?' '+fim:''))||normalAliasP6(corrigido)===normalAliasP6(m[1]+canonico+original.slice(m[0].length)))return {topico:t,termo,canonico,status:'confirmado'}
 }
 return null
}
export function termoSeguroDicionarioP6(topico:string,termo:string){
 const t=categoriaDicionarioP6(topico)
 // Strict single-token input, no raw clinical prose or identifying fields.
 return !!t&&/^[A-Z]{2,24}$/.test(termo)&&termo!=='CEFMET'&&!!prefixos[t]?.test(termo)
}
export function termoDesconhecidoDicionarioP6(topico:string,linha:string){
 const t=categoriaDicionarioP6(topico),m=cabeca(linha)
 if(!t||!m)return ''
 const termo=normalAliasP6(m[2]),conteudo=linha.slice(m[1].length)
 if(!termoSeguroDicionarioP6(t,termo)||aplicarAliasDicionarioP6(t,linha)!==linha||canonicoDicionarioP6(t,termo))return ''
 if(t==='ANTIBIOTICOS'&&antibioticoNoInicioP6(conteudo))return ''
 if(t==='CULTURAS'&&lerCulturaImportada(conteudo).tipo)return ''
 if((t==='DROGAS VASOATIVAS'||t==='SEDACAO')&&lerInfusaoImportada(t==='SEDACAO'?'sedativoP6':'vasoativoP6',conteudo).key)return ''
 return termo
}
export const destinosDicionarioP6:Record<string,string>={atbAtualP6:'ANTIBIOTICOS',atbPrevioP6:'ANTIBIOTICOS',culturasP6:'CULTURAS',dispositivoAtivoP6:'DISPOSITIVOS',dispositivoRetiradoP6:'DISPOSITIVOS',sedativoP6:'SEDACAO',vasoativoP6:'DROGAS VASOATIVAS',suporteRespiratorioP6:'PARAMETROS VENTILATORIOS',dietaVia:'DIETA',exameImagemP6:'EXAMES DE IMAGEM'}
