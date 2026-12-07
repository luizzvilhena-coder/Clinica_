import {prescricaoAuto,prescricaoVisualAtual,removerItemPrescricao,emptyAtb,type LeitoState} from './uti'
import {antibioticoNoInicioP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
const nomeDaOrdem=(texto:string)=>{
 const limpa=texto.replace(/^\s*ANTIBI[ÓO]TICOS?\s*:\s*/i,'')
 const atb=antibioticoNoInicioP6(limpa)
 return nomeAntibioticoCardP6(atb&&!atb.abreviaturaAmbigua?atb.nome:limpa).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR')
}
export function antibioticosAusentesDaPrescricaoP6(s:LeitoState){
 if(!s.atbSim)return []
 const visiveis=new Set(prescricaoVisualAtual(s).filter(x=>x.texto.trim()).map(x=>nomeDaOrdem(x.texto)))
 return s.atbs.filter(a=>a.nome.trim()&&!visiveis.has(nomeDaOrdem(a.nome))).map(a=>({nome:nomeAntibioticoCardP6(a.nome),motivo:(s.prescOcultos||[]).some(x=>nomeDaOrdem(x)===nomeDaOrdem(a.nome))?'Ocultado anteriormente na prescrição':'Não está na lista atual da prescrição'}))
}
/** An explicit selection/re-inclusion restores visibility only for these
 * active drugs. Preserve every dose, date, route, interval, and other drug. */
export function reincluirAntibioticosPrescricaoP6(s:LeitoState,nomes:readonly string[]):LeitoState{
 if(!s.atbSim)return s
 const ativos=new Set(s.atbs.filter(a=>a.nome.trim()).map(a=>nomeDaOrdem(a.nome)))
 const selecionados=new Set(nomes.map(nomeDaOrdem).filter(n=>ativos.has(n)))
 if(!selecionados.size)return s
 const prescEditados={...s.prescEditados}
 for(const [fonte,valor] of Object.entries(prescEditados))if(!valor.trim()&&selecionados.has(nomeDaOrdem(fonte)))delete prescEditados[fonte]
 const next={...s,prescOcultos:(s.prescOcultos||[]).filter(x=>!selecionados.has(nomeDaOrdem(x))),prescEditados}
 // Escolhas antigas entre tópico/importação não podem continuar ocultando o ATB reincluído.
 const automaticos=prescricaoAuto(next),prescEscolhas={...s.prescEscolhas}
 for(const par of Object.keys(prescEscolhas)){
  const [i,j]=par.split('-').map(Number)
  if(selecionados.has(nomeDaOrdem(automaticos[i]||''))||selecionados.has(nomeDaOrdem(s.prescManual[j]||'')))delete prescEscolhas[par]
 }
 return {...next,prescEscolhas}
}

/** Exclusão explícita do ATB atual e suas ordens; preserva prévios e históricos. */
export function removerAntibioticoAtualP6(s:LeitoState,index:number):LeitoState{
 const alvo=s.atbs[index];if(!alvo?.nome.trim())return s
 const nome=nomeDaOrdem(alvo.nome),restantes=s.atbs.filter((_,i)=>i!==index)
 let next=s
 if(!restantes.some(a=>nomeDaOrdem(a.nome)===nome)){
  const itens=prescricaoVisualAtual(s).filter(i=>nomeDaOrdem(i.texto)===nome||!!i.sourceText&&nomeDaOrdem(i.sourceText)===nome).sort((a,b)=>(b.index??-1)-(a.index??-1))
  for(const item of itens)next=removerItemPrescricao(next,item)
 }
 return {...next,atbs:restantes.length?restantes:[emptyAtb()],atbSim:restantes.some(a=>!!a.nome.trim()),confirmacoes:{...next.confirmacoes,atb:true}}
}

/** Edita o registro atual, inclusive importado, sem criar um segundo ATB. */
export function editarNomeAntibioticoAtualP6(s:LeitoState,index:number,nome:string):LeitoState{
 const atual=s.atbs[index],novo=nome.trim();if(!atual||!novo||novo===atual.nome)return s
 const antes=nomeDaOrdem(atual.nome),mesmoFarmaco=antes===nomeDaOrdem(novo)
 if(s.atbs.some((a,i)=>i!==index&&nomeDaOrdem(a.nome)===nomeDaOrdem(novo)))return s
 const fonte='Antibiótico: '+novo+(atual.data?' (Início: '+atual.data.split('-').reverse().join('/')+')':'')
 const mover=<T,>(reg:Record<string,T>|undefined,manter:boolean)=>{const out={...reg};for(const k of Object.keys(out))if(nomeDaOrdem(k)===antes){const v=out[k];delete out[k];if(manter)out[fonte]=v}return out}
 const detalhes={...s.prescManualDetalhes},marcadores={...s.prescManualMarcadores}
 const prescManual=s.prescManual.map((v,i)=>{if(nomeDaOrdem(v)!==antes)return v;if(mesmoFarmaco){const prefixo=/^\s*ANTIBI[ÓO]TICOS?\s*:\s*/i.exec(v)?.[0]||'',corpo=v.slice(prefixo.length),hit=antibioticoNoInicioP6(corpo);return hit?prefixo+novo.toLocaleUpperCase('pt-BR')+corpo.slice(hit.fim):v}delete detalhes[String(i)];delete marcadores[String(i)];return novo.toLocaleUpperCase('pt-BR')})
 return {...s,atbs:s.atbs.map((a,i)=>i===index?{...a,nome:novo}:a),prescManual,prescManualDetalhes:detalhes,prescManualMarcadores:marcadores,prescEditados:mover(s.prescEditados,mesmoFarmaco),prescEditadosDetalhes:mover(s.prescEditadosDetalhes,mesmoFarmaco),prescEditadosMarcadores:mover(s.prescEditadosMarcadores,mesmoFarmaco),prescOcultos:(s.prescOcultos||[]).map(x=>nomeDaOrdem(x)===antes?fonte:x),prescEscolhas:s.prescEscolhas}
}
