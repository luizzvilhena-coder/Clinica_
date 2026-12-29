import {CNES_MACEDO_P6} from './hospitais-documentos-p6'
import type {UnidadeImagem} from './portal-imagem'

export const VERSAO_LEITOR_LAB_P6=4
export function rotuloUnidadeLaboratorioP6(unidade:UnidadeImagem){return unidade===CNES_MACEDO_P6?'HPS Roberto Macedo':unidade==='2694778'?'PSM Guamá':'HPSM Mário Pinotti'}
/** Outra conta só pode ser tentada quando a busca confirmou cadastro ausente.
 * Divergência de nome, nascimento ou hospital nunca autoriza importar o laudo. */
export function proximaUnidadeLaboratorioP6(estado:string,atual:UnidadeImagem,tentadas:UnidadeImagem[]=[]){
 const unidades=[...new Set([...tentadas,atual])]
 if(atual===CNES_MACEDO_P6)return {tentadas:unidades,proxima:null}
 const outra:UnidadeImagem=atual==='2694778'?'2337339':'2694778'
 return {tentadas:unidades,proxima:estado==='cadastro-ausente'&&!unidades.includes(outra)?outra:null}
}
