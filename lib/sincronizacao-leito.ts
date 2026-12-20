import { mesmoConteudo } from './confirmar-salvamento'
import { mesclarAlteracoesLocais,preservarCondutasRecentesP6 } from './mesclar-alteracoes-leito'

type Identidade = { nomeCompleto?:string; iniciais?:string; diag?:string; dataNascimento?:string; prontuario?:string; admissaoHospital?:string }
export const leitoOcupado = (dados?:Identidade|null) => Boolean(dados && [dados.nomeCompleto,dados.iniciais,dados.diag,dados.prontuario].some(v=>v?.trim()))
export function mudouPaciente(base?:Identidade|null, atual?:Identidade|null) {
  if (!leitoOcupado(base)) return leitoOcupado(atual)
  if (!leitoOcupado(atual)) return true
  const texto=(v?:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim().replace(/\s+/g,' ')
  const nomeA=texto(base?.nomeCompleto),nomeB=texto(atual?.nomeCompleto)
  if(nomeA!==nomeB || (!nomeA && (texto(base?.iniciais)!==texto(atual?.iniciais)||texto(base?.diag)!==texto(atual?.diag))))return true
  return Boolean(base?.dataNascimento&&atual?.dataNascimento&&base.dataNascimento!==atual.dataNascimento ||
    base?.prontuario&&atual?.prontuario&&texto(base.prontuario)!==texto(atual.prontuario) ||
    base?.admissaoHospital&&atual?.admissaoHospital&&base.admissaoHospital!==atual.admissaoHospital)
}

export function geracaoInvalidaEdicoesLeitoP6(
  setor:string, geracaoAnterior:number|null, versaoAnterior:number, base:Identidade|null,
  geracaoAtual:number, versaoAtual:number, remoto:Identidade,
) {
  if(geracaoAnterior===null||geracaoAnterior===geracaoAtual)return false
  // A geração da UTI principal é compartilhada com os demais setores.
  // Um leito inalterado de outra unidade continua sendo uma base válida.
  return !(setor!=='UTI'&&versaoAnterior>0&&versaoAnterior===versaoAtual
    &&leitoOcupado(base)&&mesmoConteudo(base,remoto))
}

// No recarregamento o disco pode conter a ficha anterior e a base do novo ocupante.
// Uma admissão iniciada em leito vazio ainda pode ser retomada se o banco continuar vazio.
export function cacheIncompativelP6(base:Identidade|null,local:Identidade) {
  return !base || leitoOcupado(base)&&mudouPaciente(base,local)
}

/** O servidor decide ocupação/geração; só mescla edições do mesmo paciente. */
export function reconciliarSnapshot<T extends Identidade>(base:T|null, local:T, remoto:T, pendente:boolean, geracaoMudou:boolean, cacheAntigo=false) {
  const substituiu=geracaoMudou || cacheAntigo&&cacheIncompativelP6(base,local) || (base ? mudouPaciente(base,remoto) : pendente && leitoOcupado(remoto))
  if(substituiu)return {dados:remoto,pendente:false,resgatar:true}
  if(!pendente){
   const dados=!mudouPaciente(local,remoto)?preservarCondutasRecentesP6(local,remoto):remoto
   return {dados,pendente:!mesmoConteudo(dados,remoto),resgatar:leitoOcupado(local)&&!leitoOcupado(remoto)}
  }
  const dados=base ? mesclarAlteracoesLocais(base,local,remoto,cacheAntigo) : local
  return {dados,pendente:!mesmoConteudo(dados,remoto),resgatar:cacheAntigo}
}
