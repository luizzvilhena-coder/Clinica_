export type IdentidadeHistorico={id:string;nomeCompleto?:string;dataNascimento?:string;prontuario?:string;data_plantao?:string;salvo_em?:string}
export function normalizarNomePaciente(nome:string) {
 return nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ')
}
export function normalizarNascimento(valor:string) {
 const texto=valor.trim()
 const iso=texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/)
 const br=texto.match(/^(\d{2})[/.\-](\d{2})[/.\-](\d{4})$/)
 if(!iso&&!br)return ''
 const [ano,mes,dia]=iso?[Number(iso[1]),Number(iso[2]),Number(iso[3])]:[Number(br![3]),Number(br![2]),Number(br![1])]
 const data=new Date(Date.UTC(ano,mes-1,dia))
 if(ano<1800||data.getUTCFullYear()!==ano||data.getUTCMonth()!==mes-1||data.getUTCDate()!==dia)return ''
 return [ano,String(mes).padStart(2,'0'),String(dia).padStart(2,'0')].join('-')
}
/** Agrupa a lista visualmente. Não altera nem combina os prontuários arquivados. */
export function agruparPacientesHistorico<T extends IdentidadeHistorico>(registros:T[]) {
 const grupos=new Map<string,{chave:string;paciente:T;versoes:T[];identificacaoDivergente:boolean}>()
 const ordenados=[...registros].sort((a,b)=>(b.salvo_em||b.data_plantao||'').localeCompare(a.salvo_em||a.data_plantao||''))
 for(const registro of ordenados){
  const nome=normalizarNomePaciente(registro.nomeCompleto||'')
  const chave=nome?'paciente:'+nome:'registro:'+registro.id
  const grupo=grupos.get(chave)
  if(grupo)grupo.versoes.push(registro)
  else grupos.set(chave,{chave,paciente:registro,versoes:[registro],identificacaoDivergente:false})
 }
 for(const grupo of grupos.values()){
  const nascimentos=new Set(grupo.versoes.map(v=>normalizarNascimento(v.dataNascimento||'')).filter(Boolean))
  const prontuarios=new Set(grupo.versoes.map(v=>(v.prontuario||'').trim()).filter(Boolean))
  grupo.identificacaoDivergente=nascimentos.size>1||prontuarios.size>1
 }
 return [...grupos.values()]
}

