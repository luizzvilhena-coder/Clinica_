/** Only clinical fields: no photos, archived imports, PDFs, or UI configuration. */
const mapa:Record<string,string[]>={
 nomeCompleto:['nomeCompleto'],prontuario:['prontuario'],dataNascimento:['dataNascimento'],sexo:['sexo'],idade:['idade'],peso:['peso'],admissaoHospital:['admissaoHospital'],admissaoSetor:['admissaoSetor'],diag:['diag'],diagSecundaria:['diagSecundaria'],cid:['cid'],antecedentes:['antecedentes'],alergias:['alergias'],procedencia:['procedencia'],reconciliacaoMedicamentosa:['reconciliacaoMedicamentosa'],
 hdaP6:['hdaP6'],admissaoRascunhoP6:['admissaoRascunhoP6','admissoesP6'],evolucaoRascunhoP6:['evolucaoRascunhoP6','evolucaoDiariaP6'],exameFisicoP6:['examesFisicosP6'],outrosLaboratorios:['outrosLaboratorios','outrosLabs','labTexto','labHistory','hb','ht','leuco','plaquetas','creat','ureia','sodio','potassio','magnesio','tp','ttpa','inr'],laboratorioDatadoP6:['labHistory'],gasometriaP6:['gasometriasP6','gaso'],exameImagemP6:['examesImagem'],culturasP6:['culturas','outrasCulturas'],avaliacaoEspecialistaP6:['avaliacoesEspecialistasP6'],
 atbAtualP6:['atbSim','atbs'],atbPrevioP6:['atbPrevSim','atbsPrev'],dispositivoAtivoP6:['p6Integracoes'],dispositivoRetiradoP6:['p6Integracoes'],prescManualP6:['prescManual','prescManualDetalhes'],condutasP6:['condutas'],metasP6:['metas'],problemasAtivosP6:['p6Problemas'],pendenciasP6:['p6Pendencias'],pendOutrasTexto:['pendOutrasTexto'],
 dietaVia:['dietaVia'],dietaTipo:['dietaTipo'],dietaVazao:['dietaVazao'],hidroVia:['hidroVia'],hidroSol:['hidroSol'],tevTxt:['tevSim','tevTxt'],lamgTxt:['lamgSim','lamgTxt'],
 sedativoP6:['sedoSim','sedo'],vasoativoP6:['dvaSim','dva'],sedacaoSituacaoP6:['sedoSim','sedoStop','sedoStopData','sedoStopHora'],dvaSituacaoP6:['dvaSim','dvaStop','dvaStopData','dvaStopHora'],suporteRespiratorioP6:['o2Sim','o2Interface','o2Litros','o2FiO2','vmModo','vmParams','vmParametrosP6'],neurologiaP6:['rass','bps','glasgowOcular','glasgowVerbal','glasgowMotora','pupilas','neuroDescricao'],
 fc:['fc'],pa:['pa'],fr:['fr'],spo2:['spo2'],temp:['temp'],glicemiaValor:['glicemiaValor'],balanco:['balanco'],diureseP6:['p6Integracoes'],evacuacaoP6:['evac','evacAspecto','evacUltima','p6Integracoes'],hemodialiseP6:['hdSim','hdTxt','p6Integracoes'],estadoGeralP6:['estadoGeralP6'],tec:['tec'],lactato:['lactato']
}
function limpar(v:unknown):unknown{
 if(typeof v==='string')return /^(?:data:|https?:\/\/)/i.test(v)?undefined:v
 if(typeof v==='number'||typeof v==='boolean')return v
 if(Array.isArray(v))return v.map(limpar).filter(x=>x!==undefined)
 if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>!/(?:foto|photo|imagemUrl|arquivo|storage|base64|snapshot|^id$)/i.test(k)).map(([k,x])=>[k,limpar(x)]).filter(([,x])=>x!==undefined))
 return undefined
}
export const camposAtualizacaoIAP6=Object.keys(mapa)
export const listasAtuaisIAP6=new Set(['atbAtualP6','atbPrevioP6','prescManualP6','condutasP6','metasP6','problemasAtivosP6','pendenciasP6'])
export function resumoAtualizacaoIAP6(s:object){
 const atual=s as Record<string,unknown>
 return Object.fromEntries(Object.entries(mapa).map(([destino,keys])=>[destino,Object.fromEntries(keys.map(k=>[k,limpar(atual[k])]).filter(([,v])=>v!==undefined&&v!==''))]).filter(([,v])=>Object.keys(v as object).length))
}
/** Normalize only whitespace and canonical Unicode; keep numbers, signs,
 * punctuation, case, accents, and units clinically distinct. Keep offsets so
 * the returned evidence is always copied from the original document. */
function mapearOrigem(texto:string){
 let normalizado=''
 const inicios:number[]=[],fins:number[]=[]
 for(const m of texto.matchAll(/\s+|[^\s]\p{M}*/gu)){
  const valor=/^\s/u.test(m[0])?' ':m[0].normalize('NFC')
  normalizado+=valor
  for(let i=0;i<valor.length;i++){inicios.push(m.index!);fins.push(m.index!+m[0].length)}
 }
 return {normalizado,inicios,fins}
}
export function localizarOrigemAtualizacaoIAP6(texto:string,evidencia:string):string|null{
 const trecho=evidencia.trim()
 if(!trecho)return null
 if(texto.includes(trecho))return trecho
 const fonte=mapearOrigem(texto),busca=mapearOrigem(trecho).normalizado
 const inicio=fonte.normalizado.indexOf(busca)
 if(inicio<0)return null
 const original=texto.slice(fonte.inicios[inicio],fonte.fins[inicio+busca.length-1])
 return mapearOrigem(original).normalizado===busca?original:null
}
const gruposVinculadosIAP6=[['atbAtualP6','atbPrevioP6'],['dispositivoAtivoP6','dispositivoRetiradoP6'],['sedativoP6','sedacaoSituacaoP6'],['vasoativoP6','dvaSituacaoP6']]
export function validarSugestoesAtualizacaoIAP6(json:any,texto:string,pendencias:string[]=[]){
 if(!Array.isArray(json?.sugestoes))throw Error('A IA não retornou uma revisão válida. Tente novamente.')
 const seen=new Set<string>(),bloqueados=new Set<string>()
 const entradas:unknown[]=json.sugestoes
 const sugestoes=entradas.map(entrada=>{
  const x:any=entrada
  const campoValido=typeof x?.campo==='string'&&camposAtualizacaoIAP6.includes(x.campo)
  const valor=typeof x?.valor==='string'?x.valor.trim():''
  const evidencia=typeof x?.evidencia==='string'?localizarOrigemAtualizacaoIAP6(texto,x.evidencia):null
  if(!campoValido||!valor||!evidencia){
   if(campoValido){bloqueados.add(x.campo);for(const grupo of gruposVinculadosIAP6)if(grupo.includes(x.campo))for(const campo of grupo)bloqueados.add(campo)}
   pendencias.push('Proposta não aplicada: '+(valor||'Sugestão sem conteúdo válido')+'\n'+(!campoValido?'Destino não reconhecido.':!valor?'Conteúdo vazio.':'Não foi possível localizar a origem no texto novo.')+(typeof x?.evidencia==='string'?'\nTrecho informado pela IA: '+x.evidencia:'')+' Confira no original antes de preencher manualmente.')
   return null
  }
  const chave=[x.campo,valor,x.data||'',x.especialidade||''].join('|')
  if(seen.has(chave))return null
  seen.add(chave)
  return {campo:x.campo,valor,evidencia,confianca:'media',data:typeof x.data==='string'?x.data:'',local:typeof x.local==='string'?x.local:'',especialidade:typeof x.especialidade==='string'?x.especialidade:'',dataRetirada:typeof x.dataRetirada==='string'?x.dataRetirada:'',motivo:typeof x.motivo==='string'?x.motivo:'Atualização identificada no novo texto',modo:listasAtuaisIAP6.has(x.campo)?'substituir':x.modo==='acrescentar'?'acrescentar':'substituir'}
 }).filter((x):x is NonNullable<typeof x>=>x!==null)
 return sugestoes.filter(x=>{
  if(!bloqueados.has(x.campo))return true
  pendencias.push('Proposta vinculada não aplicada: '+x.valor+'\nHá outra proposta incompleta ou sem origem confirmada para este tópico. Revise o conjunto no texto original antes de alterar.')
  return false
 })
}

export function dadosComparacaoIAP6(s:object){const v=s as Record<string,unknown>;return Object.fromEntries([...new Set(Object.values(mapa).flat())].map(k=>[k,limpar(v[k])]).filter(([,v])=>v!==undefined))}
export function textoAnteriorAtualizacaoIAP6(v:unknown):string{
 if(v===true)return 'Sim';if(v===false)return 'Não'
 if(v===null||v===undefined||v==='')return ''
 if(Array.isArray(v))return v.map(textoAnteriorAtualizacaoIAP6).filter(Boolean).join('\n')
 if(typeof v==='object')return Object.entries(v).map(([k,x])=>{const t=textoAnteriorAtualizacaoIAP6(x);return t?k.replace(/([a-z])([A-Z])/g,'$1 $2')+': '+t:''}).filter(Boolean).join('\n')
 return String(v)
}
