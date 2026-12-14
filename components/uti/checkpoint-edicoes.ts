import {sincronizarCamposTexto} from './campo-texto-fluido'
/** Commit visible drafts before any close/navigation can unmount their editors. */
export function checkpointAntesDeSair(setor:string,numero:number|null|undefined){
 if(!window.dispatchEvent(new CustomEvent('uti:antes-sair-evolucao',{cancelable:true,detail:{setor,numero}})))return false
 sincronizarCamposTexto()
 window.dispatchEvent(new Event('uti:flush-evolucao-completa'))
 window.dispatchEvent(new Event('uti:flush-condutas-resumo'))
 if(numero!=null)window.dispatchEvent(new CustomEvent('uti:checkpoint-edicoes',{detail:{setor,numero}}))
 return true
}
