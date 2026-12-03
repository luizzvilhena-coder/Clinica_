import type {LeitoState} from './uti'

export function datasHistoricoPrescricaoP6(s:LeitoState){
 return [...new Set([...(s.prescricaoHistorico||[]),...(s.prescricaoAcrescimosHistorico||[])].map(r=>r.data).filter(Boolean))].sort().reverse()
}
export function ultimaDataAcrescimosP6(s:LeitoState){
 const salvos=(s.prescricaoAcrescimosHistorico||[]).filter(r=>r.itens.some(item=>item.trim()))
 const registros=salvos.length?salvos:(s.prescricaoAcrescimos||[]).filter(r=>r.itens.some(item=>item.trim()))
 return [...new Set(registros.map(r=>r.data).filter(Boolean))].sort().at(-1)||''
}
export function historicoPrescricaoDaDataP6(s:LeitoState,data:string){
 const ultimas=<T extends {profissional?:string}>(registros:T[])=>{
  const vistos=new Set<string>()
  return registros.filter(r=>{const autor=(r.profissional||'Profissional não registrado').trim().toLocaleLowerCase('pt-BR');if(vistos.has(autor))return false;vistos.add(autor);return true})
 }
 return {
  prescricoes:ultimas((s.prescricaoHistorico||[]).filter(r=>r.data===data).slice().sort((a,b)=>(b.salvoEm||b.data).localeCompare(a.salvoEm||a.data))),
  acrescimos:ultimas((s.prescricaoAcrescimosHistorico||[]).filter(r=>r.data===data).slice().sort((a,b)=>b.geradoEm.localeCompare(a.geradoEm))),
 }
}

