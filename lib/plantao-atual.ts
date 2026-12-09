const formatoPlantao = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'})

export function plantaoAtual(agora=new Date()) {
  const partes=formatoPlantao.formatToParts(agora)
  const valor=(tipo:string)=>partes.find(p=>p.type===tipo)?.value||''
  const data=valor('year')+'-'+valor('month')+'-'+valor('day')
  const hora=Number(valor('hour'))
  const turno: 'Diurno'|'Noturno'=hora>=7&&hora<19?'Diurno':'Noturno'
  const inicio=hora<7?new Date(Date.parse(data+'T12:00:00Z')-86400000).toISOString().slice(0,10):data
  return {data,turno,chave:inicio+':'+turno}
}
export function formatarDataHoraRegistro(salvoEm?:string) {
  if(!salvoEm||Number.isNaN(Date.parse(salvoEm)))return 'Horário não registrado'
  return new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Belem',dateStyle:'short',timeStyle:'short'}).format(new Date(salvoEm))
}
export const CHAVE_CONFIRMACAO_PLANTAO='uti-painel:plantao-confirmado'

