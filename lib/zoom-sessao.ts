export const ZOOM_APLICATIVO_PADRAO=85
export const ZOOM_RESUMO_PADRAO=55
export const CHAVES_ZOOM_SESSAO={aplicativo:'p6:zoom-sessao:aplicativo',resumo:'p6:zoom-sessao:resumo',bundle:'p6:zoom-sessao:bundle'} as const
export function limitarZoom(valor:number){return Math.round(Math.max(1,Math.min(150,valor)))}
export function limparZoomSessao(storage:Pick<Storage,'removeItem'>){for(const chave of Object.values(CHAVES_ZOOM_SESSAO)){storage.removeItem(chave);storage.removeItem(chave+':tablet-v2');storage.removeItem(chave+':pc-85')}}

export function zoomResumoPorDispositivo(largura:number,agente='',plataforma='',toques=0){
 const ipad=/iPad/i.test(agente)||(plataforma==='MacIntel'&&toques>1)
 const android=/Android/i.test(agente)
 const celular=/iPhone|iPod|Windows Phone/i.test(agente)||(android&&/Mobile/i.test(agente)&&!/Tablet/i.test(agente))
 return celular?50:ipad||android?60:largura>=640?65:55
}

// Tablet: resumo e bundle em 60%; aplicativo mantém 75%.
export function zoomPadraoPorDispositivo(area:keyof typeof CHAVES_ZOOM_SESSAO,padrao:number,largura:number,agente='',plataforma='',toques=0,ponteiroGrosso=false){
 const ipad=/iPad/i.test(agente)||(plataforma==='MacIntel'&&toques>1)
 const android=/Android/i.test(agente)
 const celular=/iPhone|iPod|Windows Phone/i.test(agente)||(android&&/Mobile/i.test(agente)&&!/Tablet/i.test(agente))
 const tablet=ipad||(android&&!celular)||(!celular&&largura>=640&&ponteiroGrosso)
 if(celular)return area==='aplicativo'?60:area==='resumo'?50:55
 if(tablet)return area==='aplicativo'?75:60
 return area==='aplicativo'?padrao:zoomResumoPorDispositivo(largura,agente,plataforma,toques)
}


export function fonteEvolucaoPadraoPorDispositivo(largura:number,agente='',plataforma='',toques=0,ponteiroGrosso=false){
 return 70
}

// Preserve as chaves antigas de tablet sem tratar o novo padrão móvel de 60% como tablet.
export function chaveZoomSessao(area:keyof typeof CHAVES_ZOOM_SESSAO,inicial:number,agente='',plataforma='',toques=0){
 const celular=/iPhone|iPod|Windows Phone/i.test(agente)||(/Android/i.test(agente)&&/Mobile/i.test(agente)&&!/Tablet/i.test(agente))
 if(area==='aplicativo'&&inicial===85&&!celular)return CHAVES_ZOOM_SESSAO[area]+':pc-85'
 return CHAVES_ZOOM_SESSAO[area]+(!celular&&inicial===60?':tablet-v2':'')
}

