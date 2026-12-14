export const CHAVE_LOCAL_PLANTAO='uti-painel:hospital'
type LeituraStorage=Pick<Storage,'getItem'>
/** The login belongs to this browser session, not shared ward metadata. */
export function lerLocalPlantao(local:LeituraStorage,sessao?:LeituraStorage){
 return (sessao?.getItem(CHAVE_LOCAL_PLANTAO)??local.getItem(CHAVE_LOCAL_PLANTAO)??'').trim()
}

/** Um campo vazio também é uma escolha: não reutilizar o hospital anterior. */
export function gravarLocalPlantao(local:Pick<Storage,'setItem'>,sessao:Pick<Storage,'setItem'>,valor:string){
 const nome=valor.trim();sessao.setItem(CHAVE_LOCAL_PLANTAO,nome);local.setItem(CHAVE_LOCAL_PLANTAO,nome)
}
