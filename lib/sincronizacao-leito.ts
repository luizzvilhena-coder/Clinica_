import { mesmoConteudo } from './confirmar-salvamento'
import { mesclarAlteracoesLocais } from './mesclar-alteracoes-leito'

type Identidade = { nomeCompleto?:string; iniciais?:string; diag?:string; dataNascimento?:string; prontuario?:string }
export const leitoOcupado = (dados?:Identidade|null) => Boolean(dados && [dados.nomeCompleto,dados.iniciais,dados.diag].some(v=>v?.trim()))
export function mudouPaciente(base?:Identidade|null, atual?:Identidade|null) {
  if (!leitoOcupado(base)) return leitoOcupado(atual)
  if (!leitoOcupado(atual)) return true
  const texto=(v?:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
  const nomeA=texto(base?.nomeCompleto),nomeB=texto(atual?.nomeCompleto)
  if(nomeA!==nomeB || (!nomeA && (texto(base?.iniciais)!==texto(atual?.iniciais)||texto(base?.diag)!==texto(atual?.diag))))return true
  return Boolean(base?.dataNascimento&&atual?.dataNascimento&&base.dataNascimento!==atual.dataNascimento ||
    base?.prontuario&&atual?.prontuario&&base.prontuario!==atual.prontuario)
}

/** O servidor decide ocupação/geração; só mescla edições do mesmo paciente. */
export function reconciliarSnapshot<T extends Identidade>(base:T|null, local:T, remoto:T, pendente:boolean, geracaoMudou:boolean, cacheAntigo=false) {
  const substituiu=geracaoMudou || cacheAntigo&&!base || (base ? mudouPaciente(base,remoto) : pendente && leitoOcupado(remoto))
  if(!pendente || substituiu)return {dados:remoto,pendente:false,resgatar:substituiu || leitoOcupado(local)&&!leitoOcupado(remoto)}
  const dados=base ? mesclarAlteracoesLocais(base,local,remoto,cacheAntigo) : local
  return {dados,pendente:!mesmoConteudo(dados,remoto),resgatar:cacheAntigo}
}
