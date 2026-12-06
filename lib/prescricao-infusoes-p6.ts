import {numeroClinicoP6} from './numero-clinico-p6'
import type {LeitoState} from './uti'
import {PREPAROS,concentracaoPreparo,concentracaoArmazenada,numeroInfusao,diluentePadraoInfusao,type PreparoInfusao} from './preparos-infusao'
import {apresentacoesParaMedicamento} from './medication-presentations'

type Detalhe=NonNullable<LeitoState['prescManualDetalhes']>[string]
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
const numero=(s:string)=>numeroClinicoP6(s)
const fmt=(n:number)=>String(Number(n.toFixed(6))).replace('.',',')
export const NOMES_INFUSAO_P6:Record<string,string>={noradrenalina:'Noradrenalina',adrenalina:'Adrenalina',dobutamina:'Dobutamina',dopamina:'Dopamina',vasopressina:'Vasopressina',nipride:'Nitroprussiato de sódio',nitroglicerina:'Nitroglicerina',fentanil:'Fentanil',midazolam:'Midazolam',propofol:'Propofol',precedex:'Dexmedetomidina',morfina:'Morfina',ketamina:'Cetamina'}

export function lerEmbalagemInfusaoP6(embalagem:string):{quantidade:number;unidade:'mg'|'mcg'|'UI';volumeMl:number|null}|null{
 const m=embalagem.match(/(\d+(?:[.,]\d+)?)\s*(mcg|mg|g|UI)\s*(?:\/\s*(\d+(?:[.,]\d+)?)?\s*mL)?/i)
 if(!m)return null
 const unidade=m[2].toLowerCase(),quantidade=numero(m[1])*(unidade==='g'?1000:1)
 const volumeMl=m[0].includes('/')?(m[3]?numero(m[3]):1):null
 return quantidade>0?{quantidade,unidade:unidade==='ui'?'UI':unidade==='mcg'?'mcg':'mg',volumeMl}:null
}
function converter(valor:number,de:string,para:string):number|null{
 if(de===para)return valor
 if(de==='mg'&&para==='mcg')return valor*1000
 if(de==='mcg'&&para==='mg')return valor/1000
 return null
}
export function embalagemCompativelInfusaoP6(p:PreparoInfusao,embalagem:string){
 const e=lerEmbalagemInfusaoP6(embalagem),a=numeroInfusao(p.apresentacao),v=numeroInfusao(p.medicamentoMl)
 if(!e||!(a>0&&v>0))return false
 const conteudo=converter(e.quantidade,e.unidade,p.unidade.split('/')[0])
 if(conteudo===null)return false
 return e.volumeMl===null||Math.abs(conteudo/e.volumeMl-a)<Math.max(1e-6,a*.0001)
}
export function editarVolumePreparoP6(p:PreparoInfusao,campo:'medicamentoMl'|'diluenteMl'|'volumeFinalMl',valor:string):PreparoInfusao{
 const med=numeroInfusao(p.medicamentoMl),dil=numeroInfusao(p.diluenteMl),n=numeroInfusao(valor)
 const final=p.volumeFinalMl?numeroInfusao(p.volumeFinalMl):med+dil
 if(campo==='medicamentoMl'&&dil===0&&/sem dilui|propofol.*puro/i.test(p.diluente))return {...p,medicamentoMl:valor,diluenteMl:'0',volumeFinalMl:valor}
 if(campo==='volumeFinalMl')return {...p,volumeFinalMl:valor,diluenteMl:Number.isFinite(n)&&n>=med?fmt(n-med):''}
 if(campo==='medicamentoMl')return {...p,medicamentoMl:valor,volumeFinalMl:Number.isFinite(final)?fmt(final):p.volumeFinalMl,diluenteMl:Number.isFinite(n)&&Number.isFinite(final)&&final>=n?fmt(final-n):''}
 return {...p,diluenteMl:valor,volumeFinalMl:Number.isFinite(med+n)?fmt(med+n):''}
}
export function selecionarEmbalagemInfusaoP6(p:PreparoInfusao,embalagem:string):PreparoInfusao{
 const e=lerEmbalagemInfusaoP6(embalagem)
 if(!e||e.volumeMl===null)return {...p,embalagem}
 const conc=converter(e.quantidade/e.volumeMl,e.unidade,p.unidade.split('/')[0])
 return {...p,embalagem,...(conc!==null?{apresentacao:fmt(conc)}:{})}
}
function chaveInfusao(texto:string){
 const t=normal(texto).replace(/^\s*(?:\d+[.)]\s*)?/,'')
 if(/^(?:NIPRIDE|NITROPRUSSIATO)\b/.test(t))return 'nipride'
 if(/^(?:PRECEDEX|DEXMEDETOMIDINA)\b/.test(t))return 'precedex'
 if(/^(?:CETAMINA|KETAMINA|ESCETAMINA|DEXTROCETAMINA|KETAMIN)\b/.test(t))return 'ketamina'
 if(/^FENTANILA?\b/.test(t))return 'fentanil'
 return Object.keys(NOMES_INFUSAO_P6).find(k=>normal(NOMES_INFUSAO_P6[k])===t||t.startsWith(normal(NOMES_INFUSAO_P6[k])+' '))||''
}
export function preparoInfusaoDaPrescricaoP6(s:LeitoState,texto:string,sourceText?:string){
 if(!sourceText)return null // Ordens manuais em bolus não herdam o preparo de uma infusão.
 const k=chaveInfusao(texto)
 if(!k)return null
 const sedo=['fentanil','midazolam','propofol','precedex','morfina','ketamina'].includes(k)
 const inf=sedo?s.sedo?.[k]:s.dva?.[k]
 const ativo=sedo?s.sedoSim&&inf?.on:s.dvaSim&&inf&&inf.on!==false&&(inf.on||inf.conc||inf.vazao)
 if(!ativo||!inf)return null
 const padrao=PREPAROS[k]
 const conc=numeroInfusao(inf.conc||'')
 const batePadrao=padrao&&Number.isFinite(conc)&&Math.abs(conc-Number(concentracaoArmazenada(k,padrao)))<Math.max(1e-6,conc*.0001)
 const preparo=inf.preparo?{...inf.preparo}:batePadrao?{...padrao}:null
 return {chave:k,inf,preparo,origem:inf.preparo?'registrado':'padrao'}
}
export function detalhesInfusaoPrescricaoP6(s:LeitoState,texto:string,sourceText?:string,embalagemEscolhida?:string):Detalhe|null{
 const r=preparoInfusaoDaPrescricaoP6(s,texto,sourceText)
 if(!r)return null
 const modo=['BIC',r.inf.vazao?fmt(numeroInfusao(r.inf.vazao))+' mL/h':'vazão a definir','titular ACM'].join(' - ')
 const base:Detalhe={via:'EV',aprazamento:'Contínuo',modoAdministracao:modo}
 const p=r.preparo
 if(!p||concentracaoPreparo(p)===null)return {...base,modoAdministracao:modo+'; confirmar volumes e diluente do preparo'}
 const atual=numeroInfusao(r.inf.conc||''),calculada=Number(concentracaoArmazenada(r.chave,p))
 if(Number.isFinite(atual)&&Math.abs(atual-calculada)>Math.max(1e-6,atual*.0001))return {...base,modoAdministracao:modo+'; concentração e preparo divergentes: conferir antes de prescrever'}
 const v=numeroInfusao(p.medicamentoMl),d=numeroInfusao(p.diluenteMl),a=numeroInfusao(p.apresentacao)
 const unit=p.unidade.split('/')[0]
 const quantidadeDroga=a*v,emMg=unit==='mcg'&&quantidadeDroga>=1000
 const dose=fmt(emMg?quantidadeDroga/1000:quantidadeDroga)+' '+(emMg?'mg':unit)
 const opcoes=apresentacoesParaMedicamento(NOMES_INFUSAO_P6[r.chave])?.opcoes||[]
 const candidatas=opcoes.filter(e=>embalagemCompativelInfusaoP6(p,e))
 const embalagem=embalagemEscolhida||p.embalagem||(candidatas.length===1?candidatas[0]:'')
 const e=embalagem?lerEmbalagemInfusaoP6(embalagem):null
 const compativel=embalagem&&embalagemCompativelInfusaoP6(p,embalagem)
 if(embalagem&&!compativel)return {...base,apresentacao:embalagem,quantidade:'',unidade:'',modoAdministracao:modo+'; embalagem e concentração de estoque divergentes: conferir o preparo no suporte intensivo'}
 let quantidade=fmt(v),unidade='mL'
 if(e&&compativel){
  const total=converter(quantidadeDroga,unit,e.unidade)
  if(total!==null){quantidade=fmt(e.volumeMl!==null?v/e.volumeMl:total/e.quantidade);unidade=/^Frasco-ampola/i.test(embalagem)?'Frasco-ampola':/^Frasco\b/i.test(embalagem)?'Frasco':'Ampola'}
 }
 const diluente=/conforme protocolo|\bou\b/i.test(p.diluente)?diluentePadraoInfusao(r.chave):p.diluente.split(' · ')[0].trim()
 const diluicao=d===0?'Sem diluição':fmt(d)+' mL de '+(diluente||'diluente a confirmar')
 const avisos=[r.chave==='nipride'?'Proteger da luz':'',embalagem&&!compativel?'Embalagem e concentração de estoque divergentes: conferir':''].filter(Boolean)
 return {...base,dose,quantidade,unidade,apresentacao:compativel?embalagem:'',diluicao,modoAdministracao:[modo,'volume final '+fmt(v+d)+' mL','concentração final '+fmt(concentracaoPreparo(p)!)+' '+p.unidade,...avisos].join('; ')}
}

