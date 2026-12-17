import {CATALOGO_IMPORTACAO_LABORATORIO_P6} from './catalogo-importacao-laboratorio-p6'
import {ANTIMICROBIANOS,DVAS} from './uti'
import {antibioticoNoInicioP6} from './antibioticos-alias-p6'
import {lerCulturaImportada} from './culturas-importacao'
import {lerInfusaoImportada} from './importacao-clinica'
import {LAB_FIELDS} from './lab-history'
export type AliasClinicoP6={topico:string;termo:string;canonico:string;status?:string}
export const normalAliasP6=(v:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
const catalogos:Record<string,readonly string[]>={
 'EXAMES DE IMAGEM':['TC de tórax','TC de crânio','TC de abdome','TC de abdome e pelve','TC de coluna','TC de pescoço','AngioTC de tórax','AngioTC de crânio','RX de tórax','RX de abdome','RX de coluna','USG de abdome','USG de rins e vias urinárias','USG de tórax','USG de partes moles','RM de crânio','RM de coluna','RM de abdome','Ecocardiograma','Doppler venoso','Doppler arterial'],
 ANTIBIOTICOS:ANTIMICROBIANOS,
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
 if(t==='ANTIMICROBIANOS'||t==='ANTIMICROBIANOS ATUAIS'||t==='ANTIMICROBIANOS PREVIOS'||t==='ANTIBIOTICOS ATUAIS'||t==='ANTIBIOTICOS PREVIOS')return 'ANTIBIOTICOS'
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
 const manual=prefixoCadastroP6(topico,linha,aliases)
 if(manual)return manual.prefixo+manual.alias.canonico+linha.slice(manual.fim)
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


// Manual vocabulary is explicitly confirmed by the professional. No patient
// narrative, date, dose or measurement is ever sent to the shared vocabulary.
const outrosCatalogosP6:Record<string,readonly string[]>={
 'TOPICOS EVOLUCAO':["HIPÓTESE DIAGNÓSTICA","DIAGNÓSTICO SECUNDÁRIO","ANTECEDENTES PESSOAIS","ANTECEDENTES FAMILIARES","PROCEDÊNCIA","ALERGIAS","RECONCILIAÇÃO MEDICAMENTOSA","ANTIMICROBIANOS ATUAIS","ANTIMICROBIANOS PRÉVIOS","CULTURAS","DISPOSITIVOS","DISPOSITIVOS PRÉVIOS","SEDAÇÃO","DROGAS VASOATIVAS","PROFILAXIAS","PARÂMETROS VENTILATÓRIOS","SINAIS VITAIS","DIETA","HIDRATAÇÃO","HDA","ADMISSÕES","EVOLUÇÃO","EXAME FÍSICO","LABORATÓRIO","EXAMES DE IMAGEM","AVALIAÇÃO DE ESPECIALISTAS","PROBLEMAS ATIVOS","PENDÊNCIAS","CONDUTA","METAS","GASOMETRIA","AVALIAÇÃO NEUROLÓGICA"],
 'HIDRATACAO':['HIDRATACAO VENOSA','HIDRATACAO ORAL','Ringer Lactato','Soro fisiológico','Água livre','Água filtrada'],
 'PROFILAXIAS':['TEV','LAMG'],
 'SINAIS VITAIS':['FC','PA','FR','SPO2','TEMP','GLICEMIA','GC'],
 'AVALIACAO NEUROLOGICA':['RASS','BPS'],
 'EXAME FISICO':['GERAL','NEURO','AC','AP','ABD','GU','EXT'],
 'AVALIACAO DE ESPECIALISTAS':['Neurologia','Cardiologia','Nefrologia','Infectologia','Cirurgia geral','Nutrição','Fisioterapia'],
 'HIPOTESE DIAGNOSTICA':[],'DIAGNOSTICO SECUNDARIO':[],'ANTECEDENTES PESSOAIS':[],'ANTECEDENTES FAMILIARES':[],'PROCEDENCIA':[],'ALERGIAS':[],'RECONCILIACAO MEDICAMENTOSA':[],'HDA':[],'ADMISSOES':[],'EVOLUCAO':[],'LABORATORIO':[...CATALOGO_IMPORTACAO_LABORATORIO_P6.map(e=>e.nome),...LAB_FIELDS.map(([,label])=>label),'Gasometria arterial','Gasometria venosa','Gasometria capilar'],'GASOMETRIA':['Gasometria arterial','Gasometria venosa','Gasometria capilar','pH','PCO2','PO2','HCO3','BE','TCO2','SAT O2'],'PROBLEMAS ATIVOS':[],'PENDENCIAS':[],'CONDUTA':[],'METAS':[]
}
export function categoriaCadastroP6(topico:string){
 const t=normalAliasP6(topico)
 return categoriaDicionarioP6(t)||(Object.prototype.hasOwnProperty.call(outrosCatalogosP6,t)?t:'')
}
const livresP6=new Set(['DISPOSITIVOS','ANTIBIOTICOS','EXAMES DE IMAGEM','AVALIACAO DE ESPECIALISTAS','DIETA','HIPOTESE DIAGNOSTICA','DIAGNOSTICO SECUNDARIO','ANTECEDENTES PESSOAIS','ANTECEDENTES FAMILIARES','PROCEDENCIA','ALERGIAS','RECONCILIACAO MEDICAMENTOSA','PROBLEMAS ATIVOS','PENDENCIAS','CONDUTA','METAS','LABORATORIO','ADMISSOES'])
export function catalogoCadastroP6(topico:string){const t=categoriaCadastroP6(topico);return catalogos[t]||outrosCatalogosP6[t]||[]}
export function permiteNomeNovoP6(topico:string){return livresP6.has(categoriaCadastroP6(topico))}
export function nomeIsoladoCadastroP6(v:string){
 const nome=v.trim().replace(/\s+/g,' ')
 // Only a short catalog label; never complete clinical lines, dates, values or notes.
 return nome.length>=2&&nome.length<=64&&/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9 /()-]*$/.test(nome)&&!/\d+\s*\/\s*\d+|\b\d+\s*(?:mg|mcg|ml|ui|kg|g|h|horas?)\b|\b(?:paciente|prontuario|cpf|cns|nascimento)\b/i.test(normalAliasP6(nome))?nome:''
}
export function chaveCadastroP6(v:string){
 const n=nomeIsoladoCadastroP6(v)
 if(!n)return ''
 const normal=normalAliasP6(n)
 if(normal==='CEFMET')return ''
 const hashes=[2166136261,2246822507,3266489909]
 for(let j=0;j<normal.length;j++)for(let i=0;i<hashes.length;i++)hashes[i]=Math.imul(hashes[i]^normal.charCodeAt(j),[16777619,2246822519,3266489917][i])>>>0
 const enc=(v:number)=>{let out='';for(let i=0;i<7;i++){out=String.fromCharCode(65+v%26)+out;v=Math.floor(v/26)}return out}
 return 'ZXQ'+hashes.map(enc).join('')
}
export function canonicoCadastroP6(topico:string,valor:string){
 const t=categoriaCadastroP6(topico),nome=nomeIsoladoCadastroP6(valor)
 if(!t||!nome)return ''
 const conhecido=catalogoCadastroP6(t).find(c=>normalAliasP6(c)===normalAliasP6(nome))
 if(conhecido)return conhecido
 if(!permiteNomeNovoP6(t))return ''
 if(t==='ANTIBIOTICOS'&&(/\b(?:SEM|NAO|SUSPENDER|STOP|ALERGIA)\b/.test(normalAliasP6(nome))||antibioticoNoInicioP6(nome)?.abreviaturaAmbigua))return ''
 if(t==='DIETA'&&!/^(VIA ORAL|ENTERAL|PARENTERAL|MISTA)(?: |$)/i.test(normalAliasP6(nome)))return ''
 return nome
}
export function nomesCadastradosP6(topico:string,aliases:readonly AliasClinicoP6[]){
 const t=categoriaCadastroP6(topico)
 return [...new Set(aliases.filter(a=>a.topico===t&&a.status==='confirmado'&&canonicoCadastroP6(t,a.canonico)).map(a=>a.canonico))]
}
export function nomeCadastradoP6(topico:string,nome:string,aliases:readonly AliasClinicoP6[]){
 return nomesCadastradosP6(topico,aliases).find(v=>normalAliasP6(v)===normalAliasP6(nome))||''
}
export function prefixoCadastroP6(topico:string,linha:string,aliases:readonly AliasClinicoP6[]){
 const t=categoriaCadastroP6(topico),m=partesCadastroP6(linha,t)
 if(!t||!m)return null
 const corpo=m[2],candidatos=aliases.filter(a=>a.topico===t&&a.termo.startsWith('ZXQ')&&a.status==='confirmado'&&canonicoCadastroP6(t,a.canonico))
 if(!candidatos.length)return null
 // Match only a complete initial name, longest first; retain the entire suffix.
 for(let i=Math.min(64,corpo.length);i>=2;i--){
  if(i<corpo.length&&/[A-Za-zÀ-ÿ0-9]/.test(corpo[i]))continue
  const parte=corpo.slice(0,i)
  if(parte!==parte.trim())continue
  const k=chaveCadastroP6(parte)
  const a=k&&candidatos.find(x=>x.termo===k||normalAliasP6(x.canonico)===normalAliasP6(parte))
  if(a)return {alias:a,prefixo:m[1],fim:m[1].length+i}
 }
 return null
}
export function substituirTermoCadastroP6(linha:string,termo:string,canonico:string,topico=''){
 const m=partesCadastroP6(linha,categoriaCadastroP6(topico))
 if(!m)return null
 const corpo=m[2],k=chaveCadastroP6(termo)
 if(!k)return null
 for(let i=Math.min(64,corpo.length);i>=2;i--){
  if(i<corpo.length&&/[A-Za-zÀ-ÿ0-9]/.test(corpo[i]))continue
  const parte=corpo.slice(0,i)
  if(parte===parte.trim()&&chaveCadastroP6(parte)===k)return m[1]+canonico+corpo.slice(i)
 }
 return null
}
export function sugerirTermoCadastroP6(linha:string,topico=''){
 const corpo=partesCadastroP6(linha,categoriaCadastroP6(topico))?.[2]?.trim()||''
 const nome=corpo.split(categoriaCadastroP6(topico)==='LABORATORIO'?/\s*[=:]\s*|\s+[<>≤≥]?[+-]?\d+(?:[.,]\d+)?(?=\s|$|[;|%])/i:/\s+[—–|]\s+|\s+\(?\d{1,2}[/.-]\d{1,2}|:|\s+\d+(?:[.,]\d+)?\s*(?:mg|mcg|ml|ui|g|h)\b/i)[0].trim()
 return chaveCadastroP6(nome)?nome:corpo.match(/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9-]*/)?.[0]||''
}

function partesCadastroP6(linha:string,topico:string){
 if(topico==='LABORATORIO'||topico==='GASOMETRIA')return /^(\s*(?:[-•*]\s*)?(?:\d+[.)]\s*)?(?:\(?\s*\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?\s*\)?\s*[:;|—–-]?\s*)?)(.*)$/.exec(linha)
 return /^(\s*(?:[-•*]\s*)?(?:\d+[.)]\s*)?)(.*)$/.exec(linha)
}
/** Apply only confirmed laboratory names at result boundaries; never rewrite values or units. */
export function aplicarAliasesLaboratorioP6(texto:string,aliases:readonly AliasClinicoP6[]){
 if(!aliases.some(a=>a.topico==='LABORATORIO'&&a.status==='confirmado'))return texto
 return texto.split(/(\r?\n|[;|]|\s+\/\s+)/).map((parte,i)=>i%2?parte:aplicarAliasDicionarioP6('LABORATORIO',parte,aliases)).join('')
}
