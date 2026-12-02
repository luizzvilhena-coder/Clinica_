import {prescricaoVisualAtual,type LeitoState} from './uti'
import {antibioticoNoInicioP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
const nomeDaOrdem=(texto:string)=>{
 const limpa=texto.replace(/^\s*ANTIBI[ÓO]TICOS?\s*:\s*/i,'')
 const atb=antibioticoNoInicioP6(limpa)
 return atb&&!atb.abreviaturaAmbigua?atb.nome:''
}
export function antibioticosAusentesDaPrescricaoP6(s:LeitoState){
 if(!s.atbSim)return []
 const visiveis=new Set(prescricaoVisualAtual(s).filter(x=>x.texto.trim()).map(x=>nomeDaOrdem(x.texto)))
 return s.atbs.filter(a=>a.nome.trim()&&!visiveis.has(nomeAntibioticoCardP6(a.nome))).map(a=>({nome:nomeAntibioticoCardP6(a.nome),motivo:(s.prescOcultos||[]).some(x=>nomeDaOrdem(x)===nomeAntibioticoCardP6(a.nome))?'Ocultado anteriormente na prescrição':'Não está na lista atual da prescrição'}))
}
/** An explicit selection/re-inclusion restores visibility only for these
 * active drugs. Preserve every dose, date, route, interval, and other drug. */
export function reincluirAntibioticosPrescricaoP6(s:LeitoState,nomes:readonly string[]):LeitoState{
 if(!s.atbSim)return s
 const ativos=new Set(s.atbs.filter(a=>a.nome.trim()).map(a=>nomeAntibioticoCardP6(a.nome)))
 const selecionados=new Set(nomes.map(nomeAntibioticoCardP6).filter(n=>ativos.has(n)))
 if(!selecionados.size)return s
 const prescEditados={...s.prescEditados}
 for(const [fonte,valor] of Object.entries(prescEditados))if(!valor.trim()&&selecionados.has(nomeDaOrdem(fonte)))delete prescEditados[fonte]
 return {...s,prescOcultos:(s.prescOcultos||[]).filter(x=>!selecionados.has(nomeDaOrdem(x))),prescEditados}
}
