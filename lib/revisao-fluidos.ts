const n=(s:string)=>s.trim()!==''&&/^\d+(?:[.,]\d+)?$/.test(s.trim())?Number(s.replace(',','.')):NaN
export function calcularRevisaoFluidos(d:Record<string,string>,peso:string){
 const horas=n(d.fluidosHoras||''),p=n(peso),du=n(d.fluidosDiurese||''),entradas=n(d.fluidosEntradas||''),outras=n(d.fluidosOutrasPerdas||''),ins=n(d.fluidosInsensiveis||'')
 const periodo=horas>0&&horas<=168
 const diureseKgHora=periodo&&p>0&&Number.isFinite(du)?du/p/horas:null
 const balanco=periodo&&[entradas,du,outras].every(Number.isFinite)?entradas-du-outras:null
 return {diureseKgHora,balanco,balancoEstimado:balanco!==null&&Number.isFinite(ins)&&!!d.fluidosMetodo?.trim()?balanco-ins:null}
}

import type { LeitoState } from './uti'
export function diureseDoProntuario(s:LeitoState){
 const raw=(s.svdDebito||s.p6Integracoes?.diureseMl||'').trim(),horas=(s.p6Integracoes?.diureseHoras||'').trim()
 const limpo=raw.replace(/mL/gi,'').trim()
 let volume=Number.isFinite(n(limpo))?limpo:''
 const par=limpo.match(/^(\d+(?:[.,]\d+)?)\s*h?\s*\/\s*(\d+(?:[.,]\d+)?)\s*h?$/i)
 if(!volume&&par&&n(horas)>0){
  if(n(par[1])===n(horas)&&n(par[2])!==n(horas))volume=par[2]
  else if(n(par[2])===n(horas)&&n(par[1])!==n(horas))volume=par[1]
 }
 return {volume,horas,raw}
}
export function dadosFluidosComProntuario(d:Record<string,string>,s:LeitoState):Record<string,string>{
 const origem=diureseDoProntuario(s)
 return {...d,fluidosHoras:d.fluidosHoras??origem.horas,fluidosDiurese:d.fluidosDiurese??origem.volume}
}
export function laboratorioFluidos(s:LeitoState,hoje:string){
 const valida=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v&&v<=hoje
 const h=(s.labHistory||[]).filter(x=>valida(x.date)).slice().sort((a,b)=>b.date.localeCompare(a.date)),atual=h[0],antes=h.find(x=>x.date<atual?.date)
 const values=atual?.values||{creat:s.creat,ureia:s.ureia,sodio:s.sodio,potassio:s.potassio,magnesio:s.magnesio}
 const c=n(values.creat||''),a=n(antes?.values.creat||''),dias=atual&&antes?(Date.parse(atual.date)-Date.parse(antes.date))/86400000:NaN
 const alertaRenal=Number.isFinite(c)&&a>0&&((dias>0&&dias<=2&&c-a>=.3-1e-8)||(dias>0&&dias<=7&&c/a>=1.5))
 return {values,data:atual?.date||'',anterior:antes,alertaRenal}
}
export function planoFluidos(d:Record<string,string>,peso:string,alertaRenal=false){
 const r=calcularRevisaoFluidos(d,peso),p=n(d.fluidosPesoCalculo||peso),alvo=n(d.fluidosAlvoKgDia||''),horas=n(d.fluidosHoras||''),outros=n(d.fluidosAportePlanejado||''),reposicao=n(d.fluidosReposicao||'')
 const elegivel=!(r.diureseKgHora!==null&&r.diureseKgHora<.5)&&d.fluidosManutencao==='sim'&&d.fluidosPerfusao==='Adequada'&&d.fluidosCongestao==='Sem sinais identificados'&&!alertaRenal&&d.fluidosRenal==='Sem disfunção identificada'&&d.fluidosEletrolitos==='Sem alteração relevante'&&d.fluidosCasoComplexo==='Não'
 const calculavel=elegivel&&p>0&&alvo>0&&alvo<=100&&horas>0&&horas<=24&&Number.isFinite(outros)&&Number.isFinite(reposicao)
 const total=calculavel?p*alvo*horas/24:null,restante=total!==null?Math.max(0,total+reposicao-outros):null
 const sugestoes:string[]=[]
 if(d.fluidosPerfusao==='Comprometida')sugestoes.push('Perfusão comprometida: reavaliar imediatamente pressão, lactato, perfusão e responsividade a fluidos à beira-leito. Não aplicar a fórmula de manutenção como expansão.')
 if(d.fluidosCongestao==='Sinais de congestão')sugestoes.push('Congestão: rever todos os aportes e necessidade de restrição/remoção de volume conforme avaliação clínica; não repor perdas automaticamente.')
 if(r.diureseKgHora!==null&&r.diureseKgHora<.5)sugestoes.push('Diurese reduzida: conferir coleta e obstrução, perfusão, congestão e função renal; acompanhar duração e tendência.')
 if(alertaRenal||d.fluidosRenal==='Disfunção renal'||d.fluidosRenal==='Terapia renal substitutiva')sugestoes.push('Reavaliar função renal, medicamentos, necessidade de ajuste de aporte e avaliação especializada. A variação de creatinina deve ser confirmada no contexto clínico.')
 if(d.fluidosEletrolitos==='Alterados')sugestoes.push('Eletrólitos alterados: conferir resultados e tendência e selecionar protocolo específico; o cálculo de manutenção não define solução ou reposição eletrolítica.')
 if((d.fluidosPerdas||'').split('|').some(v=>v&&!['Sem aumento identificado','Não avaliadas'].includes(v)))sugestoes.push('Rever causas e quantificação das perdas assinaladas; febre não determina um acréscimo fixo de soro.')
 if(restante!==null)sugestoes.push(`Cálculo com alvo definido de ${alvo} mL/kg/dia e peso de ${p} kg: ${total!.toFixed(0)} mL no período; com reposição adicional definida e descontando outros aportes planejados, restante EV de referência ${restante.toFixed(0)} mL em ${horas} h (${(restante/horas).toFixed(1)} mL/h). Confirmar antes de prescrever.`)
 if(!sugestoes.length)sugestoes.push('Conferir perfusão, congestão, função renal e eletrólitos; definir objetivo e momento da próxima reavaliação.')
 return {total,restante,mlHora:restante!==null?restante/horas:null,sugestoes,elegivel}
}
