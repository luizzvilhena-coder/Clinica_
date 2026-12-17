import {prescricaoAuto,prescricaoVisualAtual,removerItemPrescricao,emptyAtb,type LeitoState} from './uti'
import {antibioticoNoInicioP6,encontrarAntibioticosP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
import {mesmoConteudo} from './confirmar-salvamento'
const nomeDaOrdem=(texto:string)=>{
 const limpa=texto.replace(/^\s*(?:ANTIBI[ÓO]TICOS?|ANTIMICROBIANOS?)\s*:\s*/i,'')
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

export function moverAntibioticoParaPreviosP6(s:LeitoState,index:number):{estado:LeitoState;erro?:string}{
 const alvo=s.atbs[index]
 if(!alvo?.nome.trim())return {estado:s}
 const nome=nomeDaOrdem(alvo.nome)
 const permanece=s.atbs.some((a,i)=>i!==index&&nomeDaOrdem(a.nome)===nome)
 if(!permanece){
  const modificado=prescricaoAuto(s).some(fonte=>nomeDaOrdem(fonte)===nome
   &&s.prescEditados?.[fonte]?.trim()&&nomeDaOrdem(s.prescEditados[fonte])!==nome)
  const combinada=[...s.prescManual,...prescricaoVisualAtual(s).map(item=>item.texto)].some(linha=>{
   const reconhecidos=encontrarAntibioticosP6(linha).filter(a=>!a.abreviaturaAmbigua).map(a=>nomeDaOrdem(a.nome))
   return reconhecidos.includes(nome)&&(nomeDaOrdem(linha)!==nome||reconhecidos.some(a=>a!==nome))
  })
  if(modificado||combinada)return {estado:s,erro:'Revise a ordem combinada ou editada na prescrição antes de mover o antimicrobiano.'}
 }
 let estado=removerAntibioticoAtualP6(s,index)
 if(!permanece){
  // Uma linha manual idêntica à automática pode estar oculta por duplicidade.
  for(let i=estado.prescManual.length-1;i>=0;i--){
   const texto=estado.prescManual[i]
   if(nomeDaOrdem(texto)===nome)estado=removerItemPrescricao(estado,{texto,origem:'adicionada',index:i})
  }
 }
 const atbsPrev=[...s.atbsPrev]
 if(!atbsPrev.some(a=>mesmoConteudo(a,alvo))){
  const livre=atbsPrev.findIndex(a=>!a.nome.trim())
  if(livre<0)atbsPrev.push({...alvo})
  else atbsPrev[livre]={...alvo}
 }
 const revisoes=s.p6Integracoes?.atbRevisoes
 if(revisoes){
  const ativos=s.atbs.filter(a=>a.nome.trim())
  const posicao=s.atbs.slice(0,index).filter(a=>a.nome.trim()).length
  const chaves=ativos.map((a,i)=>a.nome+'-'+a.data+'-'+i)
  const novas={...revisoes}
  for(const chave of chaves)delete novas[chave]
  ativos.forEach((atb,i)=>{
   const revisao=revisoes[chaves[i]]
   if(!revisao)return
   const chave=i===posicao?'encerrado|'+chaves[i]+'|'+(alvo.fim||''):
    atb.nome+'-'+atb.data+'-'+(i>posicao?i-1:i)
   novas[chave]=revisao
  })
  estado={...estado,p6Integracoes:{...estado.p6Integracoes,atbRevisoes:novas}}
 }
 return {estado:{...estado,atbsPrev,atbPrevSim:true,confirmacoes:{...estado.confirmacoes,atbPrev:true}}}
}

/** Edita o registro atual, inclusive importado, sem criar um segundo ATB. */
export function editarNomeAntibioticoAtualP6(s:LeitoState,index:number,nome:string):LeitoState{
 const atual=s.atbs[index],novo=nome.trim();if(!atual||!novo||novo===atual.nome)return s
 const antes=nomeDaOrdem(atual.nome),mesmoFarmaco=antes===nomeDaOrdem(novo)
 if(s.atbs.some((a,i)=>i!==index&&nomeDaOrdem(a.nome)===nomeDaOrdem(novo)))return s
 const fonte='Antibiótico: '+novo+(atual.data?' (Início: '+atual.data.split('-').reverse().join('/')+')':'')
 const mover=<T,>(reg:Record<string,T>|undefined,manter:boolean)=>{const out={...reg};for(const k of Object.keys(out))if(nomeDaOrdem(k)===antes){const v=out[k];delete out[k];if(manter)out[fonte]=v}return out}
 const detalhes={...s.prescManualDetalhes},marcadores={...s.prescManualMarcadores}
 const prescManual=s.prescManual.map((v,i)=>{if(nomeDaOrdem(v)!==antes)return v;if(mesmoFarmaco){const prefixo=/^\s*(?:ANTIBI[ÓO]TICOS?|ANTIMICROBIANOS?)\s*:\s*/i.exec(v)?.[0]||'',corpo=v.slice(prefixo.length),hit=antibioticoNoInicioP6(corpo);return hit?prefixo+novo.toLocaleUpperCase('pt-BR')+corpo.slice(hit.fim):v}delete detalhes[String(i)];delete marcadores[String(i)];return novo.toLocaleUpperCase('pt-BR')})
 return {...s,atbs:s.atbs.map((a,i)=>i===index?{...a,nome:novo}:a),prescManual,prescManualDetalhes:detalhes,prescManualMarcadores:marcadores,prescEditados:mover(s.prescEditados,mesmoFarmaco),prescEditadosDetalhes:mover(s.prescEditadosDetalhes,mesmoFarmaco),prescEditadosMarcadores:mover(s.prescEditadosMarcadores,mesmoFarmaco),prescOcultos:(s.prescOcultos||[]).map(x=>nomeDaOrdem(x)===antes?fonte:x),prescEscolhas:s.prescEscolhas}
}

// Changing the start date changes the generated prescription source key.
export function alterarDataAtbPrescricaoP6(st:LeitoState,i:number,data:string):LeitoState{
 const a=st.atbs[i];if(!a||a.data===data)return st
 const nome=a.nome.split(' — ')[0].trim()
 const fonte=(d:string)=>'Antibiótico: '+nome+(d?' (Início: '+d.split('-').reverse().join('/')+')':'')
 const antes=fonte(a.data),depois=fonte(data)
 const mover=<T,>(reg:Record<string,T>|undefined)=>{const n={...reg};if(Object.prototype.hasOwnProperty.call(n,antes)){n[depois]=n[antes];delete n[antes]}return n}
 const atbs=st.atbs.map((x,j)=>i===j?{...x,data}:x)
 const indice=st.atbs.slice(0,i).filter(x=>x.nome.trim()).length,rev={...st.p6Integracoes?.atbRevisoes},orig=a.nome+'-'+a.data+'-'+indice,dest=a.nome+'-'+data+'-'+indice
 if(rev[orig]){rev[dest]=rev[orig];delete rev[orig]}
 return {...st,atbs,prescEditados:mover(st.prescEditados),prescEditadosDetalhes:mover(st.prescEditadosDetalhes),prescEditadosMarcadores:mover(st.prescEditadosMarcadores),prescOcultos:(st.prescOcultos||[]).map(v=>v===antes?depois:v),p6Integracoes:{...st.p6Integracoes,atbRevisoes:rev}}
}

export function salvarAntibioticoAtualP6(s:LeitoState,index:number,patch:{nome:string;data:string}):LeitoState{
 const atual=s.atbs[index];if(!atual||!patch.nome.trim())return s
 // Um cartão em branco nunca deve transformar rascunhos vazios de medicação em ordens.
 if(!atual.nome.trim()){
  const nome=patch.nome.trim()
  if(s.atbs.some((a,i)=>i!==index&&a.nome.trim()&&nomeDaOrdem(a.nome)===nomeDaOrdem(nome)))return s
  return reincluirAntibioticosPrescricaoP6({...s,atbSim:true,atbs:s.atbs.map((a,i)=>i===index?{...a,nome,data:patch.data}:a)},[nome])
 }
 const next=editarNomeAntibioticoAtualP6(s,index,patch.nome)
 if(next.atbs[index]?.nome!==patch.nome.trim())return s
 return alterarDataAtbPrescricaoP6(next,index,patch.data)
}

export function ajustarQuantidadeAntibioticosPrescricaoP6(s:LeitoState,quantidade:number){
 const preenchidos=s.atbs.filter(a=>a.nome.trim()).length
 if(!Number.isSafeInteger(quantidade)||quantidade<0||quantidade>Math.max(16,s.atbs.length))return {estado:s,erro:'Quantidade inválida.'}
 if(!s.atbSim&&quantidade===0)return {estado:{...s,confirmacoes:{...s.confirmacoes,atb:true}}}
 if(!s.atbSim&&preenchidos)return {estado:s,erro:'Há antimicrobianos desativados já registrados. Revise os registros atuais antes de iniciar outra seleção.'}
 if(quantidade<preenchidos)return {estado:s,erro:'Para retirar um antimicrobiano já registrado, mova-o para prévios ou exclua-o explicitamente.'}
 let vagas=quantidade-preenchidos
 const atbs=quantidade?s.atbs.filter(a=>a.nome.trim()||vagas-->0):[]
 while(atbs.length<quantidade)atbs.push(emptyAtb())
 return {estado:{...s,atbs:atbs.length?atbs:[emptyAtb()],atbSim:quantidade>0,confirmacoes:{...s.confirmacoes,atb:true}}}
}

export function moverAntibioticosParaPreviosEmLoteP6(s:LeitoState,selecionados:readonly {indice:number;original:LeitoState['atbs'][number]}[]){
 const indices=new Set(selecionados.map(x=>x.indice))
 if(!s.atbSim||!indices.size||indices.size!==selecionados.length||selecionados.some(x=>!x.original?.nome?.trim()||!mesmoConteudo(s.atbs[x.indice],x.original))){
  return {estado:s,erro:'A lista foi alterada. Confira os antimicrobianos e selecione novamente.'}
 }
 let estado=s
 for(const indice of [...indices].sort((a,b)=>b-a)){
  const mov=moverAntibioticoParaPreviosP6(estado,indice)
  if(mov.estado===estado)return {estado:s,erro:mov.erro||'Não foi possível mover todos os itens selecionados.'}
  estado=mov.estado
 }
 return {estado}
}

// As alterações existem apenas durante a edição da seleção. A referência
// da linha acompanha a redução de quantidade e a remoção de outras linhas.
export type EdicoesAtbP6=Map<LeitoState['atbs'][number],{nome:string;data:string;fim?:string}>
export function prepararEdicoesAtbP6(s:LeitoState,edicoes:EdicoesAtbP6){
 let estado=s
 if(s.atbSim)for(const [i,a] of s.atbs.entries()){
  const p=edicoes.get(a)
  if(!p)continue
  const nome=p.nome===nomeAntibioticoCardP6(a.nome)?a.nome:nomeAntibioticoCardP6(p.nome)
  if(!nome.trim())return {estado:s,erro:'Preencha o nome do antimicrobiano '+(i+1)+' ou reduza a quantidade.'}
  if(estado.atbs.some((outro,j)=>i!==j&&outro.nome.trim()&&nomeDaOrdem(outro.nome)===nomeDaOrdem(nome)))return {estado:s,erro:'Este antimicrobiano já está na lista. Confira a linha '+(i+1)+'.'}
  estado=salvarAntibioticoAtualP6(estado,i,{nome,data:p.data})
  if(estado.atbs[i]?.nome!==nome||estado.atbs[i]?.data!==p.data)return {estado:s,erro:'Confira o nome e a data do antimicrobiano '+(i+1)+'.'}
 }
 if(s.atbPrevSim&&s.atbsPrev.some(a=>edicoes.has(a))){
  const atbsPrev=s.atbsPrev.map(a=>{
   const p=edicoes.get(a)
   if(!p)return a
   const nome=p.nome===nomeAntibioticoCardP6(a.nome)?a.nome:nomeAntibioticoCardP6(p.nome)
   return {...a,...p,nome}
  })
  estado={...estado,atbsPrev}
 }
 return {estado,erro:''}
}
