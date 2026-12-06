import type {LeitoState} from './uti'
import {ultimosExamesDocumentoP6} from './exames-documentos-p6'
import {numeroFisicoLeito} from './setores-p6'
import {chavePacientePhm} from './phm-pdf'
import {volumeHemocomponenteP6} from './hemocomponentes-prescricao-p6'

// O impresso original instalado rotula estes quatro campos como "Hemocomponente (UN) / Qnt".
// Os volumes aproximados impressos não são equivalências e nunca são usados na integração.
const produtos=[
 {id:'hemacias',campo:'ch',nome:'Concentrado de hemácias',inicio:/^(?:CONCENTRADO DE HEMACIAS|HEMACIAS)\b/},
 {id:'plasma',campo:'pfc',nome:'Plasma fresco congelado',inicio:/^(?:PLASMA FRESCO CONGELADO|PFC)\b/},
 {id:'plaquetas',campo:'cp',nome:'Concentrado de plaquetas',inicio:/^(?:CONCENTRADO DE PLAQUETAS|PLAQUETAS)\b/},
 {id:'crio',campo:'crio',nome:'Crioprecipitado',inicio:/^CRIOPRECIPITADO\b/},
] as const
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
export type ConferenciaPhmP6={linha:string;produto:string;campo:string;quantidade:string;unidade:string;aviso:string}
export type PedidoPhmPrescricaoP6={identidade:string;campos:Record<string,string>;base:Record<string,string>;conferencia:ConferenciaPhmP6[]}
export function prepararPhmPrescricaoP6(s:LeitoState,linhas:string[],numero:number|undefined,setor:string,data:string):PedidoPhmPrescricaoP6|null{
 const registros=linhas.flatMap(linha=>{
  const texto=normal(linha.trim().replace(/^\d+[.)]\s*/,'')),produto=produtos.find(p=>p.inicio.test(texto))
  if(!produto)return []
  const resto=texto.replace(produto.inicio,'').replace(/^[\s·,:—-]+/,'').replace(/^DOSE\s*:\s*/,'')
  const m=resto.match(/^(\d+(?:[.,]\d+)?)\s*(ML|UNIDADE(?:\(S\)|S)?|U)(?=\s|[,;·—-]|$)/)
  const medidas=[...resto.matchAll(/\d+(?:[.,]\d+)?\s*(?:ML|UNIDADE(?:\(S\)|S)?|U)(?=\s|[,;·—-]|$)/g)]
  const valor=m&&medidas.length===1?volumeHemocomponenteP6(m[1]):null
  return [{linha,produto,campo:produto.campo,valor,unidade:m?.[2]==='ML'?'mL':m?'unidade(s)':'',apresentacaoAmbigua:/\b(?:POOL|AFERESE)\b/.test(texto)}]
 })
 if(!registros.length)return null
 const identidade=chavePacientePhm(s),manual=s.phmP6?.pacienteChave===identidade?{...s.phmP6.campos}:{},campos={...manual}
 const conferencia:ConferenciaPhmP6[]=registros.map(r=>{
  let aviso='Quantidade em unidades copiada para o campo correspondente do PHM; confira antes de emitir.'
  const duplicado=registros.filter(v=>v.campo===r.campo).length>1
  if(duplicado)aviso='Há mais de uma linha deste produto. Não foram somadas nem escolhidas quantidades; revise o campo do PHM.'
  else if(!r.valor||r.apresentacaoAmbigua)aviso='Quantidade, unidade ou apresentação sem destino inequívoco no impresso. Confira e preencha manualmente o PHM.'
  else if(r.unidade==='mL')aviso='A prescrição está em mL e o campo do impresso aceita unidades (UN). Campo não preenchido por esta integração; confira com a agência, sem converter pelo volume aproximado impresso.'
  else if(!Object.prototype.hasOwnProperty.call(manual,r.campo))campos[r.campo]=r.valor
  if(Object.prototype.hasOwnProperty.call(manual,r.campo))aviso+=' O rascunho existente foi preservado: '+(manual[r.campo]||'(em branco)')+'. Compare com a prescrição atual; nenhum valor manual foi substituído.'
  return {linha:r.linha,produto:r.produto.nome,campo:r.campo,quantidade:r.valor||'',unidade:r.unidade,aviso}
 })
 const br=(v:string)=>(v||'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3/$2/$1')
 // Exames são dados já registrados, sem regra de obrigatoriedade/indicação; não calcular dose.
 const lab=ultimosExamesDocumentoP6(s).valores
 const base={ht:lab.ht||'',hb:lab.hb||'',plaquetas:lab.plaquetas||'',tpttpa:[lab.tp&&'TP '+lab.tp,lab.ttpa&&'TTPA '+lab.ttpa].filter(Boolean).join(' / '),nome:s.nomeCompleto||s.iniciais||'',mae:s.nomeMae||'',cns:s.cartaoSus||'',nascimento:br(s.dataNascimento||''),idade:s.idade||'',sexo:s.sexo==='Masculino'?'M':s.sexo==='Feminino'?'F':'',pep:s.prontuario||'',dih:br(s.admissaoHospital||''),setor,leito:numero===undefined?'':String(numeroFisicoLeito(setor,numero)),data:br(data)}
 return {identidade,campos,base,conferencia}
}
