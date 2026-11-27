export const ZOOM_APLICATIVO_PADRAO=70
export const ZOOM_RESUMO_PADRAO=50
export const CHAVES_ZOOM_SESSAO={aplicativo:'p6:zoom-sessao:aplicativo',resumo:'p6:zoom-sessao:resumo'} as const
export function limitarZoom(valor:number){return Math.round(Math.max(30,Math.min(150,valor)))}
export function limparZoomSessao(storage:Pick<Storage,'removeItem'>){for(const chave of Object.values(CHAVES_ZOOM_SESSAO))storage.removeItem(chave)}
