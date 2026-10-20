import { FotoClinica } from '../foto-clinica'
import { useEffect, useState } from 'react'
import { doseAutocompleteOptions } from '@/lib/medication-options'
import { estoqueDoMedicamento, type ItemEstoqueFarmacia } from '@/lib/importacao-planilha'
import { MEDICAMENTOS, itemPontualOuCondicional, resumirPrescricao, prescricaoAuto, setGrowingList, prescricaoSemDuplicatas, juntarPrescricao, extrairInfusoesPrescricao } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'

export function NumberedList({
  items,
  offset = 0,
  label,
  onChange,
  wide = false,
}: {
  items: string[]
  offset?: number
  label: string
  onChange: (index: number, value: string) => void
  wide?: boolean
}) {
  return (
    <ol className={wide ? "flex flex-col gap-1" : "flex flex-col gap-2"}>
      {items.map((value, i) => (
        <li key={i} className="flex w-full min-w-0 items-start gap-1">
          <span className="w-5 shrink-0 pt-2 text-right text-sm font-semibold tabular-nums text-primary">
            {offset + i + 1}.
          </span>
          {wide ? <textarea aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(e)=>onChange(i,e.target.value)} onBlur={e=>onChange(i,e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();onChange(i,e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} rows={1} placeholder={`${label} ${offset + i + 1}`} className="min-h-10 w-full min-w-0 flex-1 resize-y rounded-md border border-input bg-background px-2 py-1.5 text-sm leading-6" /> : <TextInput aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(v) => onChange(i, v)} placeholder={`${label} ${offset + i + 1}`} />}
        </li>
      ))}
    </ol>
  )
}


const limparCondicionais=(s:string)=>s.replace(/\b(?:ACM|SOS|S\/?N|SE NECESS[ÁA]RIO|A CRIT[ÉE]RIO M[ÉE]DICO)\b/gi,'').replace(/\s{2,}/g,' ').trim()
const normalizarChecagem=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
function organizarMedicamento(linha:string){
 let texto=limparCondicionais(linha.replace(/^\s*(?:[-•*]|\d+[.)-])\s*/,'').trim())
 if(!texto)return ''
 const colunas=texto.split(/\t|\s*;\s*|\s*\|\s*/).map(limparCondicionais).filter(Boolean)
 if(colunas.length>=4)return [colunas[0],colunas[1],colunas[2],colunas.slice(3).join(' ')].join(' — ')
 const apraz=texto.match(/\b(?:\d{1,2}\s*\/\s*\d{1,2}\s*h?|\d{1,2}:\d{2}(?:\s*[-,/]\s*\d{1,2}:\d{2})*|(?:a cada|de)\s*\d{1,2}\s*h(?:oras)?|\d\s*x\s*(?:ao|por)\s*dia|di[áa]rio)\b/i)?.[0]||''
 if(apraz)texto=texto.replace(apraz,' ')
 const via=texto.match(/\b(?:EV|IV|VO|IM|SC|SL|SNE|SNG|ORAL|ENDOVENOSA|INTRAVENOSA|SUBCUT[ÂA]NEA|INALAT[ÓO]RIA)\b/i)?.[0]||''
 if(via)texto=texto.replace(/\b(?:EV|IV|VO|IM|SC|SL|SNE|SNG|ORAL|ENDOVENOSA|INTRAVENOSA|SUBCUT[ÂA]NEA|INALAT[ÓO]RIA)\b/i,' ')
 const dose=texto.match(/\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|ml|UI|ampolas?|comprimidos?|cp|gotas?)\b/i)?.[0]||''
 if(dose)texto=texto.replace(dose,' ')
 const nome=texto.replace(/^[\s,:—-]+|[\s,:—-]+$/g,'').replace(/\s{2,}/g,' ')
 return nome?[nome,dose,via,apraz].filter(Boolean).join(' — '):''
}

const OPCOES_MEDICAMENTOS = doseAutocompleteOptions(MEDICAMENTOS)
export function Prescricao({ s, set, update, hoje }: SectionProps) {
 const [historicoAberto,setHistoricoAberto]=useState(false)
 const [estoqueFarmacia,setEstoqueFarmacia]=useState<ItemEstoqueFarmacia[]>([])
 useEffect(()=>{
  const carregar=()=>{try{setEstoqueFarmacia(JSON.parse(localStorage.getItem('uti-painel:estoque-farmacia-v1')||'[]') as ItemEstoqueFarmacia[])}catch{setEstoqueFarmacia([])}}
  carregar()
  window.addEventListener('uti:estoque-farmacia',carregar)
  return()=>window.removeEventListener('uti:estoque-farmacia',carregar)
 },[])
 const salvarPrescricaoDia=()=>{
  if(!s.nomeCompleto?.trim()){window.alert('Identifique o paciente antes de salvar a prescrição.');return}
  const atual={data:hoje,itens:[...prescricaoAuto(s),...s.prescManual.filter(Boolean)],antibioticos:(s.atbs||[]).filter(a=>a.nome.trim()).map(a=>({...a}))}
  if(!window.confirm('Salvar prescrição de '+hoje+' para '+s.nomeCompleto+'?'))return
  update(old=>({...old,prescricaoHistorico:[...(old.prescricaoHistorico||[]).filter(x=>x.data!==hoje),atual].sort((a,b)=>a.data.localeCompare(b.data))}))
 }
 const compararAtbs=()=>{
  const prev=[...(s.prescricaoHistorico||[])].filter(x=>x.data<hoje).sort((a,b)=>b.data.localeCompare(a.data))[0]
  if(!prev){window.alert('Não há prescrição anterior para comparar.');return}
  const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
  const atuais=new Set((s.atbs||[]).filter(x=>x.nome.trim()).map(x=>norm(x.nome.split(' — ')[0])))
  const candidatos=prev.antibioticos.filter(x=>x.nome.trim()&&!atuais.has(norm(x.nome.split(' — ')[0]))&&!(s.atbsPrev||[]).some(p=>norm(p.nome.split(' — ')[0])===norm(x.nome.split(' — ')[0])))
  if(!candidatos.length){window.alert('Nenhum ATB anterior ausente dos ATB atuais.');return}
  if(!window.confirm('Transferir para ATB prévios: '+candidatos.map(x=>x.nome).join(', ')+'. Confirme somente após verificar a suspensão. Data de finalização ficará em branco.'))return
  update(old=>({...old,atbPrevSim:true,atbsPrev:[...(old.atbsPrev||[]).filter(x=>x.nome.trim()),...candidatos.map(x=>({...x,fim:''}))]}))
 }
 const [manter,setManter]=useState<Record<string,boolean>>({})
 const escolhas=s.prescEscolhas||{}
 const [ocultarSOS,setOcultarSOS]=useState(true),[ocultarACM,setOcultarACM]=useState(true),[lote,setLote]=useState(''),[conferir,setConferir]=useState<string[]>([]),[alertas,setAlertas]=useState<string[]>([])
  const auto = prescricaoAuto(s)
  const manuais = s.prescManual.filter((item) => item.trim() !== '')
  const hidratacao = s.hidroVia ? `Hidratação ${s.hidroVia === 'venosa' ? 'Venosa' : 'Oral/Gavagem'}${s.hidroSol ? `: ${s.hidroSol}` : ''}${s.hidroDoseMl ? ` — ${s.hidroDoseMl} mL por administração` : ''}${s.hidroIntervaloH ? ` a cada ${s.hidroIntervaloH}h` : ''}${s.hidroVol ? ` — ${s.hidroVol} ml/24h` : ''}${s.hidroMlH ? ` — ${s.hidroMlH} ml/h` : ''}` : ''
  const autoComHidratacao = hidratacao && !auto.some(x => x.startsWith('Hidratação')) ? [...auto, hidratacao] : auto
  const pares=autoComHidratacao.flatMap((a,i)=>manuais.map((m,j)=>({a,m,i,j})).filter(p=>p.a.toLowerCase().split(':').pop()?.trim().split(' ')[0]===p.m.toLowerCase().trim().split(' ')[0] && p.a!==p.m))
  const removidosA=pares.filter(p=>escolhas[p.i+'-'+p.j]==='prescricao').map(p=>p.a)
  const removidosM=pares.filter(p=>escolhas[p.i+'-'+p.j]==='topico').map(p=>p.m)
  const itens=juntarPrescricao(autoComHidratacao.filter(v=>!removidosA.includes(v)),manuais.filter(v=>!removidosM.includes(v)))
  const opcionais=itens.filter(itemPontualOuCondicional)
  const todos = itens.filter(v=>!itemPontualOuCondicional(v)||manter[v]).map(resumirPrescricao).filter(x=>!(ocultarSOS&&/\b(?:SOS|SN|S\/N|SE NECESSÁRIO)\b/i.test(x))&&!(ocultarACM&&/\bACM\b|A CRITÉRIO MÉDICO/i.test(x)))
  const medicamentosAtivos=[...autoComHidratacao,...manuais].filter(Boolean)
  const alergias=s.alergias.split(/[\n,;]+/).map(x=>normalizarChecagem(x.replace(/^\s*(?:ALERGIA(?:S)?\s*(?:A|:)?|ALERGICO(?:S)?\s*A|ALERGICA(?:S)?\s*A|ANAFILAXIA\s*A)\s*/,''))).filter(x=>x.length>=3)
  const alergiasComCorrespondencia=alergias.flatMap(alergia=>medicamentosAtivos.filter(item=>{
    const med=normalizarChecagem(item)
    if(med.includes(alergia))return true
    if(/PENICILINA|BETA LACTAM/.test(alergia))return /AMOXICILINA|AMPICILINA|PIPERACILINA|BENZILPENICILINA/.test(med)
    if(/SULFA|SULFONAMIDA/.test(alergia))return /SULFAMETOXAZOL|SULFADIAZINA/.test(med)
    if(/DIPIRONA|METAMIZOL/.test(alergia))return /DIPIRONA|METAMIZOL/.test(med)
    return false
  }).map(item=>({alergia,item})))
  const tem=(regex:RegExp)=>medicamentosAtivos.some(item=>regex.test(normalizarChecagem(item)))
  const alertasInteracao:string[]=[]
  const bloqueioRaass=/\b(CAPTOPRIL|ENALAPRIL|LISINOPRIL|RAMIPRIL|LOSARTANA|VALSARTANA|CANDESARTANA|OLMESARTANA|TELMISARTANA|ALISQUIRENO)\b/
  const poupadorPotassio=/\b(ESPIRONOLACTONA|EPLERENONA|AMILORIDA|TRIANTERENO)\b/
  const suplementoPotassio=/\b(KCL|CLORETO DE POTASSIO|POTASSIO)\b/
  const hemostasia=/\b(AAS|ASPIRINA|ACIDO ACETILSALICILICO|CLOPIDOGREL|TICAGRELOR|PRASUGREL|DIPIRIDAMOL|CETOROLACO|KETOROLACO|IBUPROFENO|NAPROXENO|DICLOFENACO|ANTI INFLAMATORIO)\b/
  if((tem(suplementoPotassio)&&tem(bloqueioRaass))||(tem(suplementoPotassio)&&tem(poupadorPotassio))||(tem(bloqueioRaass)&&tem(poupadorPotassio)))alertasInteracao.push('Potássio associado a medicamento que retém potássio (IECA/BRA/espironolactona/eplerenona): conferir indicação e monitorização de potássio e função renal.')
  if(tem(/\b(ENOXAPARINA|HEPARINA|HNF)\b/)&&tem(hemostasia))alertasInteracao.push('Anticoagulante associado a antiagregante ou AINE: pode aumentar o risco de sangramento; revisar indicação e monitorização.')

  return (
    <Section index={4} title="Prescrição Médica"><div className="my-2 rounded border border-emerald-600/30 p-2 text-xs"><div className="flex flex-wrap gap-2"><button type="button" className="rounded border px-2 py-1.5 font-semibold" onClick={salvarPrescricaoDia}>Salvar prescrição do dia</button><button type="button" className="rounded border px-2 py-1.5 font-semibold" onClick={compararAtbs}>Comparar ATB anteriores</button><button type="button" className="rounded border px-2 py-1.5" onClick={()=>setHistoricoAberto(v=>!v)}>Histórico ({(s.prescricaoHistorico||[]).length})</button></div>{historicoAberto&&<div className="mt-2 space-y-1">{(s.prescricaoHistorico||[]).map(x=><p key={x.data}>{x.data} · ATB: {x.antibioticos.map(a=>a.nome).join(', ')||'Nenhum'}</p>)}</div>}<p className="mt-1 text-muted-foreground">Compara somente nomes de antibióticos. Confira e preencha manualmente a data de finalização.</p></div><FotoClinica tipo="prescricao" s={s} set={set} update={update} hoje={hoje}/><div className="mb-2 space-y-2 rounded border p-2"><textarea aria-label="Colar prescrição" rows={4} value={lote} onChange={e=>setLote(e.target.value)} placeholder="Uma medicação por linha; revise antes de salvar" className="w-full rounded border bg-background p-2 text-xs"/><button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>{const linhas=lote.split(/\r?\n/).map(organizarMedicamento).filter(Boolean);const normal=(x:string)=>x.toLocaleUpperCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim();const atuais=[...autoComHidratacao,...s.prescManual].filter(Boolean);setAlertas(linhas.filter(x=>atuais.some(y=>normal(x).split(' ')[0]===normal(y).split(' ')[0])).map(x=>'Conferir possível duplicidade: '+x));setConferir(linhas.filter(x=>!atuais.some(y=>normal(x)===normal(y))))}}>Verificar prescrição</button>{alertas.map((x,i)=><p key={i} className="text-xs text-amber-700">{x}</p>)}{conferir.map((x,i)=><div key={i} className="flex gap-1"><input aria-label={'Item importado '+(i+1)} value={x} onChange={e=>setConferir(a=>a.map((v,j)=>i===j?e.target.value:v))} className="min-w-0 flex-1 rounded border bg-background p-2 text-xs"/><button type="button" onClick={()=>setConferir(a=>a.filter((_,j)=>i!==j))}>×</button></div>)}{conferir.length>0&&<button type="button" className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground" onClick={()=>{update(st=>{const inf=extrairInfusoesPrescricao(conferir.filter(Boolean));return {...st,prescManual:[...st.prescManual.filter(Boolean),...conferir.filter(Boolean),''],...(Object.keys(inf.dva).length?{dvaSim:true,dva:{...st.dva,...inf.dva}}:{}),...(Object.keys(inf.sedo).length?{sedoSim:true,sedo:{...st.sedo,...inf.sedo}}:{})}});setConferir([]);setLote('');setAlertas([])}}>Confirmar inclusão</button>}</div>
      {pares.length>0&&<div className="mb-2 rounded border p-2 text-xs"><strong>Conferir itens repetidos entre tópicos</strong>{pares.map(p=><div key={p.i+'-'+p.j} className="my-2 rounded border p-2"><p>Tópico: {p.a}</p><p>Prescrição: {p.m}</p><div className="flex flex-wrap gap-2">{(['topico','prescricao','ambos'] as const).map(op=><button type="button" key={op} className={'rounded border px-2 py-1 '+(escolhas[p.i+'-'+p.j]===op?'bg-primary text-primary-foreground':'')} onClick={()=>set({prescEscolhas:{...escolhas,[p.i+'-'+p.j]:op}})}>{op==='ambos'?'Manter os dois':op==='topico'?'Exibir tópico':'Exibir prescrição'}</button>)}</div><p className="text-[10px]">A seleção controla o resumo. Revise os campos de origem antes de alterá-los.</p></div>)}</div>}
      {opcionais.length>0&&<div className="mb-2 rounded border p-2 text-xs"><strong>SOS, ACM e doses pontuais</strong>{opcionais.map((v,i)=><label key={i} className="mt-2 flex items-center gap-2"><input type="checkbox" checked={!!manter[v]} onChange={e=>setManter(prev=>({...prev,[v]:e.target.checked}))}/> Quero manter — {resumirPrescricao(v)}</label>)}</div>}
      <div className="rounded-md border border-primary/20 bg-primary/5 p-2">
        <p className="text-[9px] font-semibold text-primary">Itens da prescrição</p><div className="my-1 flex flex-wrap gap-3 text-[10px]"><label><input type="checkbox" checked={ocultarSOS} onChange={e=>setOcultarSOS(e.target.checked)}/> Ocultar SOS/SN</label><label><input type="checkbox" checked={ocultarACM} onChange={e=>setOcultarACM(e.target.checked)}/> Ocultar ACM</label></div>
        {todos.length === 0 ? (
          <p className="mt-1.5 text-sm italic text-muted-foreground">
            Preencha os tópicos acima ou adicione um item para carregar a prescrição...
          </p>
        ) : (
          <ol className="mt-1.5 flex flex-col gap-1 text-[9px] leading-tight">
            {todos.map((txt, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i + 1}.</span>
                <span>{txt}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-2 border-t border-primary/20 pt-2">
          <ol className="flex flex-col gap-2">
            {s.prescManual.map((value,i)=>{const item=estoqueDoMedicamento(value,estoqueFarmacia);return <li key={i} className="flex items-center gap-2"><span className="w-7 shrink-0 text-right text-[11px] font-semibold text-primary">{autoComHidratacao.length+i+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={value} onChange={(v)=>update(p=>({...p,prescManual:setGrowingList(p.prescManual,i,v)}))} options={[...OPCOES_MEDICAMENTOS,...estoqueFarmacia.map(x=>x.medicamento+(x.apresentacao?' — '+x.apresentacao:''))]} placeholder="Selecione medicamento e dose; complete intervalo e via" ariaLabel={`Item de prescrição ${autoComHidratacao.length+i+1}`}/>{value.trim()&&<p className={`mt-1 text-[11px] font-semibold ${item&&Number(item.quantidade.replace(',','.'))>0?'text-emerald-700 dark:text-emerald-300':'text-amber-700 dark:text-amber-300'}`}>{item?`Farmácia: ${item.quantidade||'quantidade não informada'} ${item.unidade} ${item.apresentacao?`· ${item.apresentacao}`:''}`:estoqueFarmacia.length?'Não localizado na planilha de estoque importada':'Estoque da farmácia não carregado'}</p>}</div></li>})}
          </ol>
        </div>
      </div>
      <div className="mt-3 space-y-2 rounded-lg border border-amber-500/40 bg-amber-50/70 p-3 text-xs text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
        <h3 className="font-bold">Checagem de alergias e interações</h3>
        {s.alergias.trim()?<p><b>Alergias registradas:</b> {s.alergias}</p>:<p className="font-semibold">Alergias não registradas. Confirme com paciente/família e complete Identificação antes de prescrever.</p>}
        {alergiasComCorrespondencia.map((x,i)=><p key={'al'+i} role="alert" className="rounded-md border border-red-500/50 bg-red-50 p-2 font-semibold text-red-900 dark:bg-red-950/40 dark:text-red-100">Possível correspondência: alergia “{x.alergia}” e prescrição “{x.item}”. Confirme substância, reação e histórico antes de administrar.</p>)}
        {alertasInteracao.map((x,i)=><p key={'int'+i} role="alert" className="rounded-md border border-amber-600/50 bg-amber-100/70 p-2 dark:bg-amber-900/30">⚠ {x}</p>)}
        {!alergiasComCorrespondencia.length&&!alertasInteracao.length&&<p>Nenhuma regra automática reconhecida para os itens atuais; isso não exclui alergia ou interação.</p>}
        <p className="border-t border-amber-700/20 pt-2 text-[10px] leading-relaxed">Avisos pontuais para conferência; não substituem análise clínica, reconciliação medicamentosa ou base completa de interações. Referências oficiais: <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=42c92fcc-21d2-d32a-e063-6294a90a8312" target="_blank" rel="noreferrer">cloreto de potássio</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=11d06acd-1351-4afd-a16a-f035758e2a27" target="_blank" rel="noreferrer">espironolactona</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d978e06e-b758-460b-81d3-69f7a5b89b00" target="_blank" rel="noreferrer">enoxaparina</a>.</p>
      </div>
    </Section>
  )
}


