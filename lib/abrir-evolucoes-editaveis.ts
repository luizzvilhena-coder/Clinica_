'use client'
import {documentoEvolucoesValido,setorDocumentoEvolucoes,type DocumentoEvolucoesEditaveis} from './documento-evolucoes'
export type {DocumentoEvolucoesEditaveis} from './documento-evolucoes'
export type EvolucoesSalvas={documento:DocumentoEvolucoesEditaveis|null;revisao:number;atualizado_em:string|null}
const url=(setor:string)=>'/api/evolucoes-editaveis?setor='+encodeURIComponent(setor)
const chaveUltima=(setor:string)=>'p6-evolucoes-ultima-salva:'+setor

export function abrirEvolucoesEditaveis(arquivo:string,titulo:string,secoes:{heading:string;lines:string[]}[],setor='UTI'){
 const aba=window.open('','_blank')
 if(!aba){window.alert('Permita abrir uma nova aba para editar as evoluções.');return}
 try{
  const chave='p6-evolucoes-editaveis-'+crypto.randomUUID()
  const documento:DocumentoEvolucoesEditaveis={titulo,arquivo,setor,secoes:secoes.map(s=>({titulo:s.heading,texto:s.lines.join('\n')}))}
  localStorage.setItem(chave,JSON.stringify(documento))
  aba.location.href='/evolucoes-editaveis?chave='+encodeURIComponent(chave)+'&setor='+encodeURIComponent(setor)
 }catch{aba.close();window.alert('Não foi possível preparar a cópia editável. Confira o armazenamento deste navegador.')}
}
export function abrirUltimaEvolucaoEditavel(setor='UTI'){
 if(!window.open('/evolucoes-editaveis?ultima=1&setor='+encodeURIComponent(setor),'_blank'))window.alert('Permita abrir uma nova aba para recuperar a última edição salva.')
}
export async function consultarUltimasEvolucoes(setor:string):Promise<EvolucoesSalvas>{
 const response=await fetch(url(setor),{cache:'no-store'})
 const json=await response.json().catch(()=>({}))
 if(!response.ok)throw Error(json.error||'Não foi possível consultar a última edição salva.')
 if(!Number.isSafeInteger(json.revisao)||json.revisao<0||json.documento!==null&&!documentoEvolucoesValido(json.documento))throw Error('O banco retornou uma edição inválida.')
 return json
}
export async function salvarUltimasEvolucoes(setor:string,documento:DocumentoEvolucoesEditaveis,revisao:number){
 const response=await fetch(url(setor),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({documento,revisao}),cache:'no-store'})
 const json=await response.json().catch(()=>({}))
 if(!response.ok)throw Error(json.error||'Não foi possível confirmar o salvamento da edição.')
 if(json.ok!==true||!Number.isSafeInteger(json.revisao)||json.revisao<=revisao)throw Error('O banco não confirmou a edição salva.')
 try{localStorage.setItem(chaveUltima(setor),JSON.stringify({documento,revisao:json.revisao,atualizado_em:json.atualizado_em}))}catch{}
 return json as {ok:true;revisao:number;atualizado_em:string}
}
export function buscarCopiasLocaisEvolucoes(setor:string){
 const copias:{chave:string;documento:DocumentoEvolucoesEditaveis}[]=[]
 try{
  for(const chave of Object.keys(localStorage).filter(k=>k.startsWith('p6-evolucoes-editaveis-'))){
   try{const documento=JSON.parse(localStorage.getItem(chave)||'null');if(documentoEvolucoesValido(documento)&&setorDocumentoEvolucoes(documento)===setor)copias.push({chave,documento})}catch{}
  }
 }catch{}
 return copias
}
