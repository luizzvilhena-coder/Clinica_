import type {LeitoState} from './uti'
import {identidadeCondutas} from './identidade-condutas'
import {mesmoConteudo} from './confirmar-salvamento'
import {mesclarAlteracoesLocais} from './mesclar-alteracoes-leito'

const mesmaPessoa=(a:LeitoState,b:LeitoState)=>identidadeCondutas(0,'',a)===identidadeCondutas(0,'',b)
export function aplicarSelecaoPendenteP6(base:LeitoState,rascunho:LeitoState,atual:LeitoState){
 if(!mesmaPessoa(base,atual))throw Error('O paciente mudou. Reabra a seleção antes de confirmar.')
 for(const k of ['atbs','atbsPrev','tevSim','tevTxt','lamgSim','lamgTxt','dietaVia','dietaNptP6','hidroVia'] as const)if(!mesmoConteudo(base[k],rascunho[k])&&!mesmoConteudo(base[k],atual[k])&&!mesmoConteudo(rascunho[k],atual[k]))throw Error('Esta seleção foi alterada em outra tela. O rascunho foi mantido; confira os itens já confirmados antes de tentar novamente.')
 return mesclarAlteracoesLocais(base,rascunho,atual)
}
// Cada seleção pode escrever em chaves diferentes do mesmo mapa. Uma nova
// confirmação de dieta, por exemplo, não invalida a profilaxia em andamento.
const mapasIndependentes=new Set(['confirmacoes','prescEditados','prescEditadosDetalhes','prescEditadosMarcadores'])
type Dados=Record<string,unknown>
function mapa(valor:unknown):Dados{
 return valor&&typeof valor==='object'&&!Array.isArray(valor)?valor as Dados:{}
}
function chavesAlteradas(a:Dados,b:Dados){
 return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!mesmoConteudo(a[k],b[k]))
}

export function selecaoConfirmadaP6(base:LeitoState,esperado:LeitoState,banco:LeitoState){
 if(!mesmaPessoa(base,banco))return false
 const antes=mapa(base),depois=mapa(esperado),gravado=mapa(banco)
 return chavesAlteradas(antes,depois).every(k=>{
  if(!mapasIndependentes.has(k))return mesmoConteudo(depois[k],gravado[k])
  const dados=mapa(depois[k]),remoto=mapa(gravado[k])
  return chavesAlteradas(mapa(antes[k]),dados).every(c=>mesmoConteudo(dados[c],remoto[c]))
 })
}

function reverterChave(antes:Dados,aplicado:Dados,atual:Dados,k:string){
 if(!mesmoConteudo(atual[k],aplicado[k]))return
 if(Object.prototype.hasOwnProperty.call(antes,k))atual[k]=antes[k]
 else delete atual[k]
}

/** Nunca desfaz alterações de outra linha, aba ou paciente. */
export function desfazerSelecaoPendenteP6(base:LeitoState,aplicado:LeitoState,atual:LeitoState){
 if(!mesmaPessoa(base,atual))return atual
 const antes=mapa(base),depois=mapa(aplicado),next={...mapa(atual)}
 for(const k of chavesAlteradas(antes,depois)){
  if(!mapasIndependentes.has(k)||mesmoConteudo(next[k],depois[k])){
   reverterChave(antes,depois,next,k)
   continue
  }
  const a=mapa(antes[k]),b=mapa(depois[k]),campos={...mapa(next[k])}
  for(const c of chavesAlteradas(a,b))reverterChave(a,b,campos,c)
  if(Object.keys(campos).length||k in antes)next[k]=campos
  else delete next[k]
 }
 return next as LeitoState
}
