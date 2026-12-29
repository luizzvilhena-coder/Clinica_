export const CHAVE_LOCAL_PLANTAO='uti-painel:hospital'
const CHAVE_SALA=CHAVE_LOCAL_PLANTAO+':sala-vermelha'
type LeituraStorage=Pick<Storage,'getItem'>
/** The login belongs to this browser session, not shared ward metadata. */
export function lerLocalPlantao(local:LeituraStorage,sessao?:LeituraStorage,setor?:string){
 if(setor==='Sala Vermelha')return sessao?.getItem(CHAVE_SALA)?.trim()||'HPS Roberto Macedo'
 return (sessao?.getItem(CHAVE_LOCAL_PLANTAO)??local.getItem(CHAVE_LOCAL_PLANTAO)??'').trim()
}

/** Um campo vazio também é uma escolha: não reutilizar o hospital anterior. */
export function gravarLocalPlantao(local:Pick<Storage,'setItem'>,sessao:Pick<Storage,'setItem'>,valor:string,setor?:string,escolhido=false){
 if(setor==='Sala Vermelha'){sessao.setItem(CHAVE_SALA,valor.trim());return}
 if(setor==='login')sessao.setItem(CHAVE_SALA,escolhido?valor.trim():'')
 const nome=valor.trim();sessao.setItem(CHAVE_LOCAL_PLANTAO,nome);local.setItem(CHAVE_LOCAL_PLANTAO,nome)
}
