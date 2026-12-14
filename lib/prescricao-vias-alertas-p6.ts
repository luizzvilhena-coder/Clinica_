import {APRESENTACOES_INJETAVEIS,apresentacoesParaMedicamento,GUIA_INJETAVEIS} from './medication-presentations'
import {calcTfg,type LeitoState} from './uti'

type Detalhe=NonNullable<LeitoState['prescManualDetalhes']>[string]
const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9/.,]+/g,' ').trim()
const temHnf=(v:string)=>/\b(?:HEPARINA|HNF)\b/.test(normal(v))&&!/BAIXO PESO|FRACIONADA(?!.*NAO)/.test(normal(v).replace(/NAO FRACIONADA/g,''))
const viaExplicita=(v:string)=>{
 const t=normal(v)
 const m=t.match(/\b(EV|IV|VO|IM|SC|SL|SNG|SNE|INAL|INTRAVENOSA|ENDOVENOSA|SUBCUTANEA|INTRAMUSCULAR|ORAL)\b/)?.[1]||''
 return ({IV:'EV',INTRAVENOSA:'EV',ENDOVENOSA:'EV',SUBCUTANEA:'SC',INTRAMUSCULAR:'IM',ORAL:'VO'} as Record<string,string>)[m]||m
}
// Vias dependentes da formulação/indicação não recebem EV por serem apenas injetáveis.
const semPadraoEV=new Set(['Heparina não fracionada','Insulina regular','Insulina NPH','Bupivacaína','Lidocaína sem vasoconstrictor','Lidocaína sem vasoconstritor','Fitomenadiona','Diclofenaco','Prometazina','Clorpromazina','Haloperidol','Codeína','Salbutamol','Ocitocina','Metilergometrina'])

export function sugerirViaPrescricaoP6(texto:string,apresentacao='',contexto=''):string{
 const explicita=viaExplicita(texto)
 if(explicita)return explicita
 const p=normal(apresentacao),n=normal(texto)
 if(/\b(?:COMPRIMIDOS?|CAPSULAS?|SOLUCAO ORAL|SUSPENSAO ORAL)\b/.test(n+' '+p))return 'VO'
 if(temHnf(texto)&&contexto.startsWith('tev'))return 'SC'
 const viaApresentacao=viaExplicita(apresentacao)
 if(viaApresentacao)return viaApresentacao
 const catalogo=apresentacoesParaMedicamento(texto)
 const nome=Object.keys(APRESENTACOES_INJETAVEIS).find(k=>APRESENTACOES_INJETAVEIS[k]===catalogo)
 if(nome==='Enoxaparina')return 'SC'
 if(nome==='Insulina NPH')return 'SC'
 if(temHnf(texto))return /0[.,]25\s*ML/.test(p)?'SC':p?'EV':''
 if(!nome||semPadraoEV.has(nome))return ''
 // Exige apresentação escolhida ou única no catálogo; nomes com várias formas ficam editáveis.
 return apresentacao||catalogo?.opcoes.length===1?'EV':''
}

/** Une sugestões e campos salvos sem sobrescrever a via escolhida pelo prescritor. */
export function completarViaPrescricaoP6(texto:string,detalhe:Detalhe,contexto=''):Detalhe{
 const p=detalhe.apresentacao||''
 const via=detalhe.via!==undefined?detalhe.via:(sugerirViaPrescricaoP6(texto,p,contexto)||(['Comprimido','Cápsula'].includes(detalhe.unidade||'')?'VO':''))
 const next={...detalhe,via}
 if(temHnf(texto)){
  const textual=(detalhe.dose||texto).match(/([\d.,]+)\s*UI\b/i)
  const doseQtd=doseHeparinaDaQuantidadeP6(detalhe)
  const dose=textual?numero(textual[1]):doseQtd??(contexto==='tev'&&via==='SC'&&detalhe.quantidade===undefined?5000:null)
  if(dose&&dose>0){
   next.dose=String(dose)+' UI'
   if(detalhe.quantidade===undefined){const eq=equivalenciaHeparinaP6(dose,p);if(eq){next.quantidade=eq.quantidade;next.unidade=eq.unidade}}
  }
 }
 return next
}

const numero=(v:string)=>Number(v.replace(/\./g,'').replace(',','.'))
export function equivalenciaHeparinaP6(doseUI:number,apresentacao:string):{quantidade:string;unidade:string;volumeMl:number}|null{
 if(!Number.isFinite(doseUI)||doseUI<=0)return null
 const m=apresentacao.match(/([\d.,]+)\s*UI\s*\/\s*([\d.,]+)?\s*mL/i)
 if(!m)return null
 const conteudo=numero(m[1]),volume=m[2]?Number(m[2].replace(',','.')):1
 if(!(conteudo>0&&volume>0))return null
 const volumeMl=doseUI/conteudo*volume
 const ampola=/^Ampola\b/i.test(apresentacao)&&doseUI===conteudo
 return {quantidade:ampola?'1':String(Number(volumeMl.toFixed(4))).replace('.',','),unidade:ampola?'Ampola':'mL',volumeMl}
}
function doseHeparinaDaQuantidadeP6(d:Detalhe):number|null{
 const match=(d.apresentacao||'').match(/([\d.,]+)\s*UI\s*\/\s*([\d.,]+)?\s*mL/i)
 const quantidade=String(d.quantidade||'').replace(',','.')
 if(!match||!/^\d+(?:\.\d+)?$/.test(quantidade))return null
 const qtd=Number(quantidade),total=numero(match[1]),vol=match[2]?Number(match[2].replace(',','.')):1
 if(!(qtd>0&&total>0&&vol>0))return null
 if(d.unidade==='mL')return qtd*total/vol
 if(['Ampola','Frasco-ampola','Frasco'].includes(d.unidade||''))return qtd*total
 return null
}

/** Ao trocar a embalagem, preserva a dose explícita e recalcula a quantidade de HNF. */
export function detalhesApresentacaoP6(texto:string,atual:Detalhe,apresentacao:string,contexto=''):Detalhe{
 const via=sugerirViaPrescricaoP6(texto,apresentacao,contexto)
 const next:Detalhe={...atual,apresentacao,via:via||atual.via||''}
 if(temHnf(texto)){
  const dose=(atual.dose||texto).match(/([\d.,]+)\s*UI\b/i)
  const eq=dose?equivalenciaHeparinaP6(numero(dose[1]),apresentacao):null
  if(eq){next.quantidade=eq.quantidade;next.unidade=eq.unidade}
 }
 return completarViaPrescricaoP6(texto,next,contexto)
}

export type AlertaPrescricaoP6={id:string;texto:string;fonte:string}
export function alertaRenalEnoxaparinaP6(s:LeitoState,texto:string,pediatria=false):AlertaPrescricaoP6|null{
 if(!/\b(?:ENOXAPARINA|ENOXA|CLEXANE)\b/.test(normal(texto)))return null
 const fonte='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5017a927-2a24-4f27-89f9-27c805bf7d59'
 const idade=Number(String(s.idade||'').replace(',','.'))
 if(pediatria||idade>0&&idade<18)return {id:'enoxaparina-renal',texto:'Enoxaparina: conferir função renal e protocolo pediátrico; não aplicar Cockcroft–Gault ou doses adultas.',fonte}
 if(s.hdSim)return {id:'enoxaparina-renal',texto:'Enoxaparina em diálise/TRS: revisar indicação, dose e risco de sangramento pelo protocolo do método. Não aplicar automaticamente a faixa de ClCr.',fonte}
 const cl=(s.sexo==='Masculino'||s.sexo==='Feminino')?calcTfg(s):null
 if(cl===null||!Number.isFinite(cl)||cl<=0)return {id:'enoxaparina-renal',texto:'Enoxaparina: ClCr não disponível. Conferir idade, peso, sexo e creatinina recente antes de definir dose; ClCr <30 mL/min exige revisão/ajuste.',fonte}
 if(cl>=30)return null
 return {id:'enoxaparina-renal',texto:`Enoxaparina: ClCr estimado ${cl.toFixed(1)} mL/min (<30). Risco de acúmulo e sangramento: revisar/ajustar dose conforme indicação e bula local; considerar HNF conforme avaliação clínica. Não é contraindicação absoluta por esse valor isolado. Na IRA/creatinina instável, a estimativa pode ser inadequada.`,fonte}
}

export function alertaInteracaoClopidogrelP6(itens:string[]):AlertaPrescricaoP6|null{
 const ativos=itens.map(normal)
 if(!ativos.some(t=>/\bCLOPIDOGREL\b/.test(t))||!ativos.some(t=>/\b(?:OMEPRAZOL|ESOMEPRAZOL)\b/.test(t)))return null
 return {id:'clopidogrel-ibp',texto:'Clopidogrel + omeprazol/esomeprazol: evitar associação, pois pode reduzir o efeito antiagregante. Se houver indicação de IBP, considerar pantoprazol ou outra alternativa apropriada; separar horários não elimina a interação.',fonte:'https://sps.nhs.uk/articles/using-clopidogrel-with-proton-pump-inhibitors-ppis/'}
}

export function alertaViaHeparinaP6(texto:string,apresentacao:string,via:string):AlertaPrescricaoP6|null{
 if(!temHnf(texto)||!apresentacao)return null
 const p=normal(apresentacao),sc=normal(via).includes('SC')||normal(via).includes('SUBCUTANEA')
 if(sc&&!/0[.,]25\s*ML/.test(p))return {id:'heparina-formulacao',texto:'HNF SC: 5.000 UI correspondem a 1 mL na concentração de 5.000 UI/mL. Confira a bula da marca: há frascos de 5 mL exclusivos para EV. Para profilaxia SC, selecione formulação autorizada (ex.: ampola 5.000 UI/0,25 mL); não tratar um frasco inteiro como uma dose.',fonte:GUIA_INJETAVEIS}
 if(!sc&&/0[.,]25\s*ML/.test(p))return {id:'heparina-formulacao',texto:'Esta ampola de HNF 5.000 UI/0,25 mL é de uso SC. Confira a via e a formulação antes de administrar.',fonte:GUIA_INJETAVEIS}
 return null
}
