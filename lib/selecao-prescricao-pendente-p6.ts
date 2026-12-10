import type {LeitoState} from './uti'
import {identidadeCondutas} from './identidade-condutas'
import {mesmoConteudo} from './confirmar-salvamento'
import {mesclarAlteracoesLocais} from './mesclar-alteracoes-leito'

const mesmaPessoa=(a:LeitoState,b:LeitoState)=>identidadeCondutas(0,'',a)===identidadeCondutas(0,'',b)
const alterados=(base:LeitoState,next:LeitoState)=>[...new Set([...Object.keys(base),...Object.keys(next)])].filter(k=>!mesmoConteudo((base as any)[k],(next as any)[k]))
export function aplicarSelecaoPendenteP6(base:LeitoState,rascunho:LeitoState,atual:LeitoState){
 if(!mesmaPessoa(base,atual))throw Error('O paciente mudou. Reabra a seleção antes de confirmar.')
 for(const k of ['atbs','atbsPrev','tevSim','tevTxt','lamgSim','lamgTxt','dietaVia','dietaNptP6','hidroVia'] as const)if(!mesmoConteudo(base[k],rascunho[k])&&!mesmoConteudo(base[k],atual[k])&&!mesmoConteudo(rascunho[k],atual[k]))throw Error('Esta seleção foi alterada em outra tela. O rascunho foi mantido; confira os itens já confirmados antes de tentar novamente.')
 return mesclarAlteracoesLocais(base,rascunho,atual)
}
export function selecaoConfirmadaP6(base:LeitoState,esperado:LeitoState,banco:LeitoState){
 return mesmaPessoa(base,banco)&&alterados(base,esperado).every(k=>mesmoConteudo((esperado as any)[k],(banco as any)[k]))
}
/** Desfaz só o que esta inclusão escreveu e que não foi editado novamente. */
export function desfazerSelecaoPendenteP6(base:LeitoState,aplicado:LeitoState,atual:LeitoState){
 if(!mesmaPessoa(base,atual))return atual
 const next={...atual} as any
 for(const k of alterados(base,aplicado))if(mesmoConteudo((atual as any)[k],(aplicado as any)[k])){
  if(Object.prototype.hasOwnProperty.call(base,k))next[k]=(base as any)[k]
  else delete next[k]
 }
 return next as LeitoState
}
