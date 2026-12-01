import type {ParametrosVentilacaoP6,CondutaRevisaoVmP6} from './revisao-ventilatoria'
export const condutaVmVazia=():CondutaRevisaoVmP6=>({status:'',motivo:'',plano:'',bnm:'',neurocritico:'',restricaoSedacao:'',registrarParametros:false,parametrosConferidos:false,reavaliar:'',protocolo:'',passo:'',seguranca:false,frReferencia:'',valorAtual:''})
export type AlvoAjusteVm={campo:keyof ParametrosVentilacaoP6;direcao:1|-1;condicao:string}
export function alvoAjusteVm(tipo:string,modo:string):AlvoAjusteVm|null{
 if(!['PCV','PSV','VCV'].includes(modo))return null
 if(['duplo','ciclagem-precoce'].includes(tipo))return modo==='PCV'?{campo:'tempoInspiratorio',direcao:1,condicao:'Ti mecânico curto em relação ao esforço, sem empilhamento não esclarecido.'}:modo==='PSV'?{campo:'criterioCiclagem',direcao:-1,condicao:'Ciclagem mecânica anterior ao término do esforço.'}:{campo:'fluxoInspiratorio',direcao:-1,condicao:'Ti curto sem fome de fluxo; manter VC protetor e conferir tempo expiratório.'}
 if(tipo==='ciclagem-tardia')return modo==='PCV'?{campo:'tempoInspiratorio',direcao:-1,condicao:'Insuflação persiste após o esforço.'}:modo==='PSV'?{campo:'criterioCiclagem',direcao:1,condicao:'Ciclagem tardia confirmada nas curvas.'}:{campo:'fluxoInspiratorio',direcao:1,condicao:'Ti prolongado confirmado; rever também pausa e VC.'}
 if(modo==='VCV'&&['fluxo-insuficiente','fluxo-excessivo'].includes(tipo))return {campo:'fluxoInspiratorio',direcao:tipo==='fluxo-insuficiente'?1:-1,condicao:'Confirmar demanda de fluxo e excluir interferências do circuito.'}
 if(tipo==='ineficaz'&&modo==='PSV')return {campo:'pressaoSuporte',direcao:-1,condicao:'Sobreassistência confirmada, com avaliação de esforço e auto-PEEP.'}
 return null
}
export function camposRelevantesVm(tipo:string,modo:string):(keyof ParametrosVentilacaoP6)[]{
 const alvo=alvoAjusteVm(tipo,modo)
 const especificos=tipo==='reverso'?['frequenciaProgramada','tempoInspiratorio']:['ineficaz','atrasado','autodisparo'].includes(tipo)?['sensibilidadeDisparo','peep','pressaoSuporte']:tipo.startsWith('fluxo')?(modo==='VCV'?['fluxoInspiratorio','volumeCorrente']:['riseTime','pressaoInspiratoria','pressaoSuporte']):modo==='PSV'?['criterioCiclagem','pressaoSuporte','volumeCorrente']:['tempoInspiratorio','fluxoInspiratorio','frequenciaProgramada']
 return [...new Set([...(alvo?[alvo.campo]:[]),...especificos])] as (keyof ParametrosVentilacaoP6)[]
}
/** Protocol arithmetic only. Evidence guides direction, not a universal step. No device setting is applied. */
export function propostaAjusteVm(tipo:string,modo:string,atual:string,g:CondutaRevisaoVmP6){
 const alvo=alvoAjusteVm(tipo,modo),n=(v:string)=>v.trim()?Number(v.replace(',','.')):NaN
 const falha=(motivo:string)=>({valor:null as number|null,motivo,alvo})
 if(!alvo)return falha('Não há passo numérico universal para este tipo/modo; usar a orientação específica e o protocolo da unidade.')
 if(!g.bnm||!g.neurocritico)return falha('Informe BNM e contexto neurocrítico antes da proposta numérica.')
 if(g.neurocritico==='Sim'&&!g.restricaoSedacao.trim())return falha('Registre as restrições e metas neurológicas antes de propor ajuste.')
 if(g.bnm==='Sim')return falha('BNM em uso: não calcular com base em esforço mascarado; reavaliar com a equipe.')
 if(!g.seguranca||!g.protocolo.trim())return falha('Confirmar o mecanismo nas curvas, proteção pulmonar, hemodinâmica e protocolo utilizado.')
 const a=n(atual),p=n(g.passo);if(!Number.isFinite(a)||a<=0||!Number.isFinite(p)||p<=0)return falha('Informe valor atual e passo do protocolo local, na mesma unidade.')
 const novo=Math.round((a+alvo.direcao*p)*1000)/1000
 if(novo<=0||alvo.campo==='criterioCiclagem'&&novo>=100)return falha('O passo informado gera valor inválido; revisar o protocolo.')
 if(alvo.campo==='tempoInspiratorio'){const fr=n(g.frReferencia);if(!Number.isFinite(fr)||fr<=0)return falha('Informe FR programada para conferir a duração do ciclo.');if(novo>=60/fr)return falha('Ti proposto ocupa todo o ciclo respiratório; revisar o passo e o tempo expiratório.')}
 return {valor:novo,motivo:'Proposta aritmética a confirmar à beira-leito; não define dose de sedativo nem altera o ventilador.',alvo}
}
