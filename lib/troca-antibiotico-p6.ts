import {emptyAtb,prescricaoAuto,prescricaoItemOculto,type Atb,type LeitoState} from './uti'
import {antibioticoNoInicioP6,encontrarAntibioticosP6,somenteNomeAntibioticoP6,nomeAntibioticoCardP6} from './antibioticos-alias-p6'
import {lerProfilaxiaPrescrita} from './profilaxias-prescricao'
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
export const nomeAtbTrocaP6=(s:string)=>somenteNomeAntibioticoP6(s)||''
const nomeOrdem=(s:string)=>{const a=antibioticoNoInicioP6(s);return a&&!a.abreviaturaAmbigua?a.nome:''}
export function dataTrocaAtbP6(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=(k:string)=>p.find(x=>x.type===k)?.value||'';return v('year')+'-'+v('month')+'-'+v('day')}
type Troca={indice:number;anterior:Atb;novo:string;data:string}
export function trocarAntibioticoP6(s:LeitoState,t:Troca):{estado:LeitoState;erro?:string}{
 const falha=(erro:string)=>({estado:s,erro})
 const ativos=s.atbSim?s.atbs.filter(a=>a.nome.trim()):[]
 const atual=ativos[t.indice],novo=nomeAtbTrocaP6(t.novo)
 if(!atual||atual.nome!==t.anterior.nome||atual.data!==t.anterior.data)return falha('Antimicrobiano atual alterado. Abra novamente a revisão.')
 const antigo=nomeAntibioticoCardP6(atual.nome)
 if(!nomeAtbTrocaP6(antigo)||!novo)return falha('Selecione o nome completo de um antimicrobiano reconhecido.')
 if(norm(antigo)===norm(novo)||ativos.some((a,i)=>i!==t.indice&&norm(nomeAntibioticoCardP6(a.nome))===norm(novo)))return falha('O novo antimicrobiano já está no esquema atual.')
 if(ativos.filter(a=>norm(nomeAntibioticoCardP6(a.nome))===norm(antigo)).length!==1)return falha('Há registros duplicados do antimicrobiano atual. Confira na prescrição antes de trocar.')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(t.data)||atual.data&&atual.data>t.data)return falha('Confira as datas do esquema.')
 const removidos=new Set<number>()
 for(let i=0;i<s.prescManual.length;i++){
  const linha=s.prescManual[i],hits=encontrarAntibioticosP6(linha).filter(a=>!a.abreviaturaAmbigua)
  const temAntigo=hits.some(a=>norm(a.nome)===norm(antigo))
  if(!temAntigo)continue
  if(norm(nomeOrdem(linha))!==norm(antigo)||hits.some(a=>norm(a.nome)!==norm(antigo)))return falha('Existe uma ordem combinada ou ambígua com o antimicrobiano anterior. Separe ou revise a ordem na prescrição antes de trocar.')
  removidos.add(i)
 }
 // An already-prescribed replacement may have a different indication/dose.
 if(s.prescManual.some((v,i)=>!removidos.has(i)&&norm(nomeOrdem(v))===norm(novo)))return falha('O novo antimicrobiano já está na prescrição. Revise a ordem antes de trocar.')
 const remap=<T,>(m:Record<string,T>|undefined)=>Object.fromEntries(Object.entries(m||{}).flatMap(([k,v])=>{const i=Number(k);return removidos.has(i)?[]:[[String(i-[...removidos].filter(j=>j<i).length),v]]}))
 const autoAntigo=prescricaoAuto(s).filter(v=>/^Antibi[oó]tico\s*:/i.test(v)&&norm(nomeOrdem(v))===norm(antigo))
 const chavesAntigas=new Set([...autoAntigo,...Object.keys(s.prescEditados||{}),...Object.keys(s.prescEditadosDetalhes||{}),...Object.keys(s.prescEditadosMarcadores||{})].filter(k=>/^Antibi[oó]tico\s*:/i.test(k)&&[norm(antigo),norm(novo)].includes(norm(nomeOrdem(k)))))
 // Do not silently stop a different edited drug or transfer its dosage.
 if(autoAntigo.some(k=>s.prescEditados?.[k]&&norm(nomeOrdem(s.prescEditados[k]))!==norm(antigo)))return falha('O item automático foi editado para outro medicamento. Confira a prescrição antes de trocar.')
 const limpar=<T,>(m:Record<string,T>|undefined)=>Object.fromEntries(Object.entries(m||{}).filter(([k])=>!chavesAntigas.has(k)))
 const prescManual=s.prescManual.filter((_,i)=>!removidos.has(i));if(!prescManual.length||prescManual[prescManual.length-1]!=='')prescManual.push('')
 const atbs=ativos.map((a,i)=>i===t.indice?{...emptyAtb(),nome:novo,data:t.data}:a)
 const previos=[...s.atbsPrev.filter(a=>a.nome.trim()),{...atual,fim:t.data}]
 const revs={...s.p6Integracoes?.atbRevisoes}
 const chave=atual.nome+'-'+atual.data+'-'+t.indice
 const rev=revs[chave]
 if(rev){revs['encerrado|'+chave+'|'+t.data]={...rev,justificativa:[rev.justificativa,'Troca confirmada: '+novo+' em '+t.data].filter(Boolean).join(' · ')};delete revs[chave]}
 const novaChave=novo+'-'+t.data+'-'+t.indice;delete revs[novaChave]
 const linhaNova='Antimicrobiano: '+novo+' (Início: '+t.data.split('-').reverse().join('/')+')'
 const prescOcultos=(s.prescOcultos||[]).filter(v=>!prescricaoItemOculto(linhaNova,[v])&&norm(nomeOrdem(v))!==norm(novo))
 const estado:LeitoState={...s,atbs,atbSim:true,atbsPrev:previos,atbPrevSim:true,confirmacoes:{...s.confirmacoes,atb:true,atbPrev:true},prescManual,prescManualDetalhes:remap(s.prescManualDetalhes),prescManualMarcadores:remap(s.prescManualMarcadores),prescEditados:limpar(s.prescEditados),prescEditadosDetalhes:limpar(s.prescEditadosDetalhes),prescEditadosMarcadores:limpar(s.prescEditadosMarcadores),prescOcultos,prescEscolhas:{},p6Integracoes:{...s.p6Integracoes,atbRevisoes:revs}}
 const automaticos=(st:LeitoState)=>{const perfis=new Set(st.prescManual.flatMap(v=>{const p=lerProfilaxiaPrescrita(v);return p?[p.nome]:[]}));return prescricaoAuto(st).filter(v=>!!v&&!perfis.has(v))}
 const antes=automaticos(s),depois=automaticos(estado),escolhas:NonNullable<LeitoState['prescEscolhas']>={}
 for(const [par,valor] of Object.entries(s.prescEscolhas||{})){const m=/^(\d+)-(\d+)$/.exec(par);if(!m)continue;const i=Number(m[1]),j=Number(m[2]);if(removidos.has(j)||!antes[i]||chavesAntigas.has(antes[i]))continue;const novoI=depois.indexOf(antes[i]);if(novoI>=0)escolhas[novoI+'-'+(j-[...removidos].filter(k=>k<j).length)]=valor}
 estado.prescEscolhas=escolhas
 return {estado}
}


/** Acréscimo deliberado ao esquema atual, sem finalizar os ATBs em uso. */
export function escalonarAntibioticoP6(s:LeitoState,novoTexto:string,data:string):{estado:LeitoState;erro?:string}{
 const falha=(erro:string)=>({estado:s,erro})
 const novo=nomeAtbTrocaP6(novoTexto)
 if(!novo)return falha('Selecione um antimicrobiano reconhecido.')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(data))return falha('Confira a data de início.')
 const ativos=s.atbSim?s.atbs.filter(a=>a.nome.trim()):[]
 if(!ativos.length)return falha('Não há esquema atual para escalonar. Inicie o tratamento pela prescrição.')
 const jaTem=(v:string)=>encontrarAntibioticosP6(v).some(a=>norm(a.nome)===norm(novo))
 if(ativos.some(a=>jaTem(a.nome)))return falha('Este antimicrobiano já está no esquema atual.')
 if(s.prescManual.some(jaTem)||prescricaoAuto(s).some(v=>jaTem(s.prescEditados?.[v]||v)))return falha('Este antimicrobiano já está na prescrição. Confira a ordem existente antes de acrescentar.')
 const linhaNova='Antimicrobiano: '+novo+' (Início: '+data.split('-').reverse().join('/')+')'
 const chavesNovas=new Set([...Object.keys(s.prescEditados||{}),...Object.keys(s.prescEditadosDetalhes||{}),...Object.keys(s.prescEditadosMarcadores||{})].filter(k=>/^Antibi[oó]tico\s*:/i.test(k)&&norm(nomeOrdem(k))===norm(novo)))
 const limpar=<T,>(m:Record<string,T>|undefined)=>Object.fromEntries(Object.entries(m||{}).filter(([k])=>!chavesNovas.has(k)))
 const registros=s.p6Integracoes?.atbEscalonamentos||{}
 const anterior=registros[data]?.adicionados||[]
 const estado:LeitoState={...s,atbSim:true,atbs:[...ativos,{...emptyAtb(),nome:novo,data}],confirmacoes:{...s.confirmacoes,atb:true},prescOcultos:(s.prescOcultos||[]).filter(v=>!prescricaoItemOculto(linhaNova,[v])&&norm(nomeOrdem(v))!==norm(novo)),prescEditados:limpar(s.prescEditados),prescEditadosDetalhes:limpar(s.prescEditadosDetalhes),prescEditadosMarcadores:limpar(s.prescEditadosMarcadores),p6Integracoes:{...s.p6Integracoes,atbEscalonamentos:{...registros,[data]:{decisao:'Sim',adicionados:[...anterior,novo]}}}}
 // Preserve the visual duplicate choices for all other orders, even if the new
 // automatic antibiotic shifts the indexes of subsequent sedatives/DVA/etc.
 const automaticos=(st:LeitoState)=>{const perfis=new Set(st.prescManual.flatMap(v=>{const p=lerProfilaxiaPrescrita(v);return p?[p.nome]:[]}));return prescricaoAuto(st).filter(v=>!!v&&!perfis.has(v))}
 const antes=automaticos(s),depois=automaticos(estado),escolhas:NonNullable<LeitoState['prescEscolhas']>={}
 for(const [par,valor] of Object.entries(s.prescEscolhas||{})){const m=/^(\d+)-(\d+)$/.exec(par);if(!m)continue;const i=depois.indexOf(antes[Number(m[1])]);if(i>=0)escolhas[i+'-'+m[2]]=valor}
 estado.prescEscolhas=escolhas
 return {estado}
}
