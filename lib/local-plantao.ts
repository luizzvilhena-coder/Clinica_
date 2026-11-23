export const CHAVE_LOCAL_PLANTAO='uti-painel:hospital'
type LeituraStorage=Pick<Storage,'getItem'>
/** The login belongs to this browser session, not shared ward metadata. */
export function lerLocalPlantao(local:LeituraStorage,sessao?:LeituraStorage){
 return (sessao?.getItem(CHAVE_LOCAL_PLANTAO)||local.getItem(CHAVE_LOCAL_PLANTAO)||'').trim()
}
