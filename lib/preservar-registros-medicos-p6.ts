const CAMPOS=['prescricaoHistorico','prescricaoAcrescimosHistorico','evolucoesEstruturadasP6','evolucoesClinicasP6','evolucoesComparativasP6','solicitacoesMedicasP6'] as const
const normal=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()
export function mesmoPacienteRegistrosP6(a:Record<string,unknown>,b:Record<string,unknown>){
 if(a.prontuario&&b.prontuario)return normal(a.prontuario)===normal(b.prontuario)
 if(a.nomeCompleto&&b.nomeCompleto&&normal(a.nomeCompleto)===normal(b.nomeCompleto))return !a.dataNascimento||!b.dataNascimento||normal(a.dataNascimento)===normal(b.dataNascimento)
 return false
}
/** Edições da ficha não podem retirar versões já salvas deste paciente. */
export function preservarRegistrosMedicosP6<T extends object>(anterior:T,proximo:T):T{
 const a=anterior as Record<string,unknown>,b=proximo as Record<string,unknown>
 if(!mesmoPacienteRegistrosP6(a,b))return proximo
 const resultado={...b}
 for(const campo of CAMPOS){
  const antes=Array.isArray(a[campo])?a[campo] as unknown[]:[]
  if(!antes.length)continue
  const novos=Array.isArray(b[campo])?b[campo] as unknown[]:[]
  const id=(r:unknown)=>r&&typeof r==='object'&&'id' in r&&(r as {id?:unknown}).id?'id:'+String((r as {id:unknown}).id):JSON.stringify(r)
  const vistos=new Set(antes.map(id))
  resultado[campo]=[...antes,...novos.filter(r=>{const k=id(r);if(vistos.has(k))return false;vistos.add(k);return true})]
 }
 return resultado as T
}
