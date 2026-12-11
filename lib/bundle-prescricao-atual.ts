import {antibioticoNoInicioP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
import {lerProfilaxiaPrescrita} from './profilaxias-prescricao'
import {emptyAtb,nomeProfilaxiaAtual,prescricaoVisualAtual,type Atb,type LeitoState} from './uti'

const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const semPrefixo=(v:string)=>v.trim().replace(/^ANTIBI[ÓO]TICOS?\s*:\s*/i,'')
const prescrito=(v:string)=>v.trim()&&!/\b(?:suspenso|suspensa|suspender|stop|nao administrar|nao usar)\b/.test(normal(v))
const chaveNome=(v:string)=>normal(nomeAntibioticoCardP6(semPrefixo(v)))
type AtbRevisavel={a:Atb;chave:string;indice:number|null}
export function antibioticosAtuaisBundleP6(s:LeitoState):AtbRevisavel[]{
 const atuais=(s.atbSim?s.atbs.filter(a=>a.nome.trim()):[]).map((a,indice)=>({a,indice,chave:a.nome+'-'+a.data+'-'+indice}))
 const lista=prescricaoVisualAtual(s).filter(i=>prescrito(i.texto)).map(i=>{
  const texto=semPrefixo(i.texto),hit=antibioticoNoInicioP6(texto)
  if(hit&&!hit.abreviaturaAmbigua)return {item:i,nome:hit.nome,chave:chaveNome(hit.nome),reconhecido:true}
  return {item:i,nome:'',chave:chaveNome(texto),reconhecido:false}
 })
 const visiveis=new Set(lista.map(i=>i.chave))
 const revisaveis:AtbRevisavel[]=atuais.filter(({a})=>visiveis.has(chaveNome(a.nome)))
 const mostrados=new Set(revisaveis.map(({a})=>chaveNome(a.nome)))
 for(const {item,nome,chave,reconhecido} of lista){
  if(!reconhecido||mostrados.has(chave))continue
  const dataTexto=item.texto.match(/\bIn[íi]cio:\s*(\d{2})\/(\d{2})\/(\d{4})/i)
  const data=dataTexto?dataTexto.slice(1).reverse().join('-'):''
  revisaveis.push({a:{...emptyAtb(),nome,data},indice:null,chave:'prescricao|'+chave+'|'+data})
  mostrados.add(chave)
 }
 return revisaveis
}

/** Espelho de leitura da ordem ativa, sem deduzir indicação de uma medicação avulsa. */
export function profilaxiasPrescritasBundleP6(s:LeitoState){
 const atuais=prescricaoVisualAtual(s)
 const obter=(tipo:'tev'|'lamg')=>{
  const ativa=tipo==='tev'?s.tevSim:s.lamgSim,txt=tipo==='tev'?s.tevTxt:s.lamgTxt
  if(!ativa)return {texto:s.confirmacoes?.[tipo]?'Não':'Não informado',prescrita:false}
  const nome=nomeProfilaxiaAtual(txt,tipo)
  const ordem=atuais.find(i=>prescrito(i.texto)&&(normal(i.texto)===normal(nome)||lerProfilaxiaPrescrita(i.texto)?.nome===nome))
  return ordem?{texto:ordem.texto,prescrita:true}:{texto:'Sem ordem na prescrição atual',prescrita:false}
 }
 return {tev:obter('tev'),lamg:obter('lamg')}
}
