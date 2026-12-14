'use client'
import {useState} from 'react'
import type {LeitoState} from '@/lib/uti'
type Extra=LeitoState&{p6PerfilTev?:'clinico'|'cirurgico';p6Padua?:string[];p6Caprini?:string[];p6RiscoHemorragico?:string;p6MotivoSemTev?:string;p6MecanicaTev?:string;p6LamgSemCriterios?:string}
type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void}
const padua:[string,number][]=[['Câncer ativo',3],['TEV prévio',3],['Mobilidade reduzida por 3 dias ou mais',3],['Trombofilia conhecida',3],['Trauma ou cirurgia recente',2],['Idade igual ou superior a 70 anos',1],['Insuficiência cardíaca ou respiratória',1],['IAM ou AVC isquêmico',1],['Infecção aguda ou doença reumatológica',1],['Obesidade (IMC ≥30)',1],['Tratamento hormonal',1]]
const caprini:[string,number][]=[['Idade 41–60 anos',1],['Idade 61–74 anos',2],['Idade ≥75 anos',3],['Cirurgia menor',1],['Cirurgia maior >45 minutos',2],['Laparoscopia >45 minutos',2],['IMC >25',1],['Edema de membros inferiores',1],['Varizes',1],['Gravidez ou puerpério',1],['Uso de anticoncepcional ou terapia hormonal',1],['Sepse recente',1],['Doença pulmonar grave',1],['IAM recente',1],['ICC recente',1],['Repouso no leito por doença clínica',1],['Neoplasia maligna',2],['Imobilização com gesso',2],['Acesso venoso central',2],['Repouso no leito >72 horas',2],['TEV prévio',3],['História familiar de TEV',3],['Trombofilia conhecida',3],['AVC recente',5],['Artroplastia de quadril ou joelho',5],['Fratura de quadril, pelve ou perna',5],['Lesão medular aguda',5]]
 const box='min-w-0 rounded-md border p-2 text-xs leading-snug'
export function AvaliacaoProfilaxiasP6({s,update}:Props){
 const x=s as Extra,perfil=x.p6PerfilTev||'clinico',lista=perfil==='clinico'?padua:caprini,selecionados=perfil==='clinico'?x.p6Padua||[]:x.p6Caprini||[]
 const pontos=lista.reduce((a,[nome,p])=>a+(selecionados.includes(nome)?p:0),0)
 const [guia,setGuia]=useState<'tev'|'lamg'>('tev')
 const [fase,setFase]=useState<'iniciar'|'suspender'|'retomar'>('iniciar')
 const patch=(p:Partial<Extra>)=>update(prev=>({...prev,...p} as LeitoState))
 const toggle=(nome:string,ativo:boolean)=>{
  let novo=ativo?[...selecionados,nome]:selecionados.filter(v=>v!==nome)
  if(ativo&&perfil==='cirurgico'&&nome.startsWith('Idade '))novo=novo.filter(v=>!v.startsWith('Idade ')||v===nome)
  patch(perfil==='clinico'?{p6Padua:novo}:{p6Caprini:novo})
 }
 const textos={
  tev:{iniciar:'Avaliar risco de TEV, risco de sangramento, mobilidade, tipo de cirurgia e contraindicações. Pádua e Caprini auxiliam a estratificação; não determinam prescrição isoladamente.',suspender:'Reavaliar em sangramento ativo, contraindicação relevante ou procedimento. Individualizar momento e modalidade de suspensão.',retomar:'Reavaliar hemostasia e risco hemorrágico, necessidade persistente de prevenção e protocolo perioperatório. Considerar método mecânico se apropriado.'},
  lamg:{iniciar:'Avaliar fatores de risco de sangramento gastrointestinal relacionado ao estresse, como choque, coagulopatia e doença hepática crônica.',suspender:'Reavaliar quando os fatores de risco desaparecerem, particularmente na saída da UTI.',retomar:'Reconsiderar se surgirem novos fatores de risco ou outra indicação de supressão ácida.'}
 }
 return <div className="p6-profilaxia-section grid grid-cols-1 gap-2 sm:grid-cols-2">
  <details className={box+' border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900 dark:bg-rose-950/25 dark:text-rose-100'}><summary className="cursor-pointer font-semibold">Avaliação de TEV · {perfil==='clinico'?'Pádua':'Caprini'}: {pontos} pontos {!s.tevSim?'· ⚠ Sem profilaxia':''}</summary>
   <div className="mt-2 space-y-2">
    <label className="block">Perfil do paciente <select className="ml-2 rounded border bg-background p-1" value={perfil} onChange={e=>patch({p6PerfilTev:e.target.value as 'clinico'|'cirurgico'})}><option value="clinico">Clínico — Pádua</option><option value="cirurgico">Cirúrgico — Caprini</option></select></label>
    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">{lista.map(([nome,p])=><label key={nome} className="flex gap-2 rounded border p-2"><input type="checkbox" checked={selecionados.includes(nome)} onChange={e=>toggle(nome,e.target.checked)}/><span>{nome} (+{p})</span></label>)}</div>
    <p className="rounded bg-muted p-2 font-semibold">{perfil==='clinico'?(pontos>=4?'Pádua ≥4 — risco elevado':'Pádua <4 — risco inferior'):'Caprini: '+pontos+' pontos — interpretar conforme procedimento e protocolo'}</p>
    <label className="block">Risco hemorrágico / contraindicações <select className="ml-1 rounded border bg-background p-1" value={x.p6RiscoHemorragico||''} onChange={e=>patch({p6RiscoHemorragico:e.target.value})}><option value="">Avaliar</option><option value="sem">Sem contraindicação identificada</option><option value="sangramento">Sangramento ativo / alto risco</option><option value="procedimento">Procedimento / suspensão temporária</option><option value="outro">Outra contraindicação</option></select></label>
    {!s.tevSim&&<div className="rounded border border-red-500 p-2 text-red-700 dark:text-red-300"><b>⚠ Profilaxia farmacológica ausente</b><label className="mt-2 block">Motivo <select className="ml-1 rounded border bg-background p-1 text-foreground" value={x.p6MotivoSemTev||''} onChange={e=>patch({p6MotivoSemTev:e.target.value})}><option value="">Selecionar</option><option value="sem-indicacao">Sem indicação atual</option><option value="sangramento">Risco de sangramento</option><option value="procedimento">Procedimento</option><option value="outro">Outra contraindicação</option></select></label><label className="mt-2 block">Profilaxia mecânica <select className="ml-1 rounded border bg-background p-1 text-foreground" value={x.p6MecanicaTev||''} onChange={e=>patch({p6MecanicaTev:e.target.value})}><option value="">Pendente de avaliação</option><option value="sim">Indicada / em uso</option><option value="nao">Não indicada / contraindicada</option></select></label></div>}
   </div>
  </details>
  <details className={box+' border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100'}><summary onClick={e=>{if(!s.lamgSim&&!x.p6LamgSemCriterios&&(e.currentTarget.parentElement as HTMLDetailsElement)?.open)e.preventDefault()}} className="cursor-pointer font-semibold">Profilaxia LAMG {!s.lamgSim?'· ⚠ Não':''}</summary>
   {!s.lamgSim&&<div className="mt-2 rounded border border-red-500 p-2"><p className="font-semibold">Paciente sem critérios para profilaxia de LAMG?</p><div className="mt-2 flex gap-3">{[['sim','SIM'],['nao','NÃO']].map(([v,l])=><label key={v}><input type="radio" name="lamg-criterios" checked={x.p6LamgSemCriterios===v} onClick={()=>patch({p6LamgSemCriterios:x.p6LamgSemCriterios===v?'':v})} onChange={()=>{}}/> {l}</label>)}</div><p className="mt-1 text-red-600">{!x.p6LamgSemCriterios?'⚠ Resposta obrigatória antes de recolher o tópico':x.p6LamgSemCriterios==='nao'?'⚠ Critérios presentes — avaliar profilaxia':'SEM INDICAÇÃO ATUAL DOCUMENTADA'}</p></div>}
  </details>
  <details className={box+' bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:col-span-2'}><summary className="cursor-pointer font-semibold">Consultar critérios · iniciar / suspender / retomar</summary><div className="mt-2 space-y-2"><select value={guia} onChange={e=>setGuia(e.target.value as 'tev'|'lamg')} className="rounded border bg-background p-1"><option value="tev">TEV</option><option value="lamg">LAMG</option></select><select value={fase} onChange={e=>setFase(e.target.value as 'iniciar'|'suspender'|'retomar')} className="ml-2 rounded border bg-background p-1"><option value="iniciar">Iniciar</option><option value="suspender">Suspender</option><option value="retomar">Retomar</option></select><p className="rounded bg-muted p-2">{textos[guia][fase]}</p><p className="text-muted-foreground">Referência orientativa; validar critérios específicos e protocolo institucional. Não prescreve automaticamente.</p></div></details>
 </div>
}


