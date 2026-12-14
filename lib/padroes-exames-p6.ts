import type {ExameCatalogoP6} from './solicitacoes-medicas-p6'
import {normalizarBuscaExameP6} from './solicitacoes-medicas-p6'
export const CHAVE_PADROES_EXAMES_P6='p6_padroes_exames_v1'
export type PadraoExamesP6={id:string;nome:string;exames:ExameCatalogoP6[];atualizadoEm:string}
export function validarPadraoExamesP6(v:unknown):Omit<PadraoExamesP6,'id'|'atualizadoEm'>|null{
 if(!v||typeof v!=='object')return null
 const d=v as Record<string,unknown>,nome=typeof d.nome==='string'?d.nome.trim():''
 if(!nome||nome.length>80||!Array.isArray(d.exames)||!d.exames.length||d.exames.length>200)return null
 const exames:ExameCatalogoP6[]=[],vistos=new Set<string>()
 for(const item of d.exames){
  if(!item||typeof item!=='object')return null
  const e=item as Record<string,unknown>
  if(typeof e.id!=='string'||!e.id||e.id.length>100||typeof e.nome!=='string'||!e.nome.trim()||e.nome.length>240||typeof e.grupo!=='string'||!e.grupo||e.grupo.length>100)return null
  const chave=normalizarBuscaExameP6(e.nome);if(vistos.has(chave))continue;vistos.add(chave)
  // Um padrão guarda apenas nomes/códigos de exames. Sem dados de paciente ou chaves.
  exames.push({id:e.id,nome:e.nome.trim(),grupo:e.grupo,...(typeof e.subgrupo==='string'?{subgrupo:e.subgrupo.slice(0,100)}:{}),...(typeof e.codigo==='string'?{codigo:e.codigo.slice(0,20)}:{})})
 }
 return {nome,exames}
}
export function lerPadroesExamesP6(v:unknown):PadraoExamesP6[]{
 if(!Array.isArray(v))return []
 return v.flatMap(item=>{const p=validarPadraoExamesP6(item);return p&&typeof item.id==='string'&&typeof item.atualizadoEm==='string'?[{...p,id:item.id,atualizadoEm:item.atualizadoEm}]:[]}).slice(0,50)
}
/** JSONB pode devolver as propriedades em outra ordem; comparar o conteúdo normalizado. */
export const mesmosPadroesExamesP6=(a:unknown,b:unknown)=>JSON.stringify(lerPadroesExamesP6(a))===JSON.stringify(lerPadroesExamesP6(b))
export function acrescentarPadraoExamesP6(anteriores:PadraoExamesP6[],entrada:unknown){
 const validado=validarPadraoExamesP6(entrada);if(!validado)throw Error('Informe um nome e selecione os exames do padrão.')
 const anterior=anteriores.find(p=>normalizarBuscaExameP6(p.nome)===normalizarBuscaExameP6(validado.nome))
 if(!anterior&&anteriores.length>=50)throw Error('Você já possui 50 padrões salvos.')
 const padrao={...validado,id:anterior?.id||crypto.randomUUID(),atualizadoEm:new Date().toISOString()}
 return [...anteriores.filter(p=>p.id!==padrao.id),padrao].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'))
}
export function aplicarPadraoExamesP6(atuais:Record<string,ExameCatalogoP6&{complemento?:string}>,padrao:PadraoExamesP6){
 const saida={...atuais},nomes=new Set(Object.values(atuais).map(e=>normalizarBuscaExameP6(e.nome)))
 for(const exame of padrao.exames){if(nomes.has(normalizarBuscaExameP6(exame.nome)))continue;saida[exame.id]={...exame};nomes.add(normalizarBuscaExameP6(exame.nome))}
 return saida
}
