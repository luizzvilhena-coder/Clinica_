import type {LeitoState} from './uti'

type Registro={evolucao?:string;texto?:string;data?:string;salvoEm?:string;profissional?:string}
type Dados=LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:Registro[];evolucoesClinicasP6?:Registro[]}

/** Patient-scoped state is already hydrated by the bed's persistence layer.
 * The automatically saved document is the same source used by the evolution editor. */
export function ultimaEvolucaoPaciente(s:LeitoState):{texto:string;data?:string;profissional?:string}|null{
 const dados=s as Dados
 const textoAtual=typeof dados.evolucaoRascunhoP6==='string'?dados.evolucaoRascunhoP6.trim():''
 if(textoAtual)return {texto:textoAtual}
 const registros=[...(dados.evolucoesEstruturadasP6||[]),...(dados.evolucoesClinicasP6||[])]
  .filter(registro=>registro&&typeof(registro.evolucao??registro.texto)==='string'&&(registro.evolucao??registro.texto)?.trim())
  .sort((a,b)=>(b.salvoEm||b.data||'').localeCompare(a.salvoEm||a.data||''))
 const ultima=registros[0]
 return ultima?{texto:(ultima.evolucao??ultima.texto)!.trim(),data:ultima.salvoEm||ultima.data,profissional:ultima.profissional}:null
}
