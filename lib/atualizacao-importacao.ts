import {createLeito,type LeitoState} from './uti'
export type ModoAtualizacaoImportacao='campos'|'tudo'
type CampoImportado={destino:string;valor:string;incluir:boolean;modo?:string}
const listas:Record<string,(keyof LeitoState)[]>={
 atbAtualP6:['atbs','atbSim'],atbPrevioP6:['atbsPrev','atbPrevSim'],
 prescManualP6:['prescManual','prescManualMarcadores','prescManualDetalhes','prescEscolhas'],
 problemasAtivosP6:['p6Problemas'],pendenciasP6:['p6Pendencias'],condutasP6:['condutas'],
 metasP6:['metas'],exameImagemP6:['examesImagem'],avaliacaoEspecialistaP6:['avaliacoesEspecialistasP6'],
}
/** Reset only the current list explicitly supplied by this import, once per
 * destination. Dated clinical histories and unrelated fields remain intact. */
export function prepararAtualizacaoImportacao(atual:LeitoState,campos:CampoImportado[],modo:ModoAtualizacaoImportacao,jaAplicados:ReadonlySet<string>=new Set()):LeitoState{
 const selecionados=campos.filter(c=>c.incluir&&c.destino!=='semDestino'&&c.valor.trim())
 if(!selecionados.length)return atual
 const vazio=createLeito()
 if(modo==='tudo')return vazio
 const base={...atual} as LeitoState&Record<string,unknown>
 for(const destino of new Set(selecionados.filter(c=>c.modo!=='acrescentar').map(c=>c.destino))){
  if(jaAplicados.has(destino))continue
  for(const key of listas[destino]||[])base[key]=vazio[key] as never
  if(destino==='dispositivoAtivoP6'||destino==='dispositivoRetiradoP6'){
   const x=base.p6Integracoes||{}
   base.p6Integracoes={...x,dispositivos:(x.dispositivos||[]).filter(d=>destino==='dispositivoAtivoP6'?Boolean(d.retirado):!d.retirado)}
  }
 }
 return base
}
