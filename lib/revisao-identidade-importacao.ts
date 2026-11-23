import {camposIdentificacaoProntuario,type IdentidadeProntuario} from './identidade-prontuario'
type Entrada={destino:string;valor:string;incluir?:boolean;descartada?:boolean}
export type DivergenciaImportacao={campo:typeof camposIdentificacaoProntuario[number];atual:string;importado:string;chave:string}
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
function comparar(campo:string,valor:string){
 if(campo==='prontuario')return normal(valor).replace(/[.\s/\-]/g,'')
 if(campo==='dataNascimento'){
  const br=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor.trim())
  if(br)return br[3]+'-'+br[2]+'-'+br[1]
 }
 return normal(valor)
}
export function divergenciasIdentidadeImportacao(atual:IdentidadeProntuario,entradas:Entrada[]):DivergenciaImportacao[]{
 const out:DivergenciaImportacao[]=[]
 for(const campo of camposIdentificacaoProntuario)for(const row of entradas){
  if(row.destino!==campo||row.incluir===false||row.descartada)continue
  const existente=atual[campo]?.trim()||'',recebido=row.valor.trim()
  if(!existente||!recebido||comparar(campo,existente)===comparar(campo,recebido))continue
  const chave=JSON.stringify([campo,normal(existente),normal(recebido)])
  if(!out.some(d=>d.chave===chave))out.push({campo,atual:existente,importado:recebido,chave})
 }
 return out
}
export function conferirRevisaoIdentidade(atual:IdentidadeProntuario,entradas:Entrada[],confirmadas:ReadonlySet<string>=new Set()){
 if(divergenciasIdentidadeImportacao(atual,entradas).some(d=>!confirmadas.has(d.chave)))throw Error('Há diferenças na identificação. Confira a comparação e marque “Confirmo substituir os dados de identificação selecionados” para continuar.')
}
