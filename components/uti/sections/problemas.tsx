import { useEffect, useRef, useState } from 'react'
import {
  HEMODERIVADOS,
  ESPECIALIDADES,
  PENDENCIAS,
  PROBLEMAS,
  atbsFinalizando,
  computeAutoPendencias,
  pendenciasAutomaticasP6,
  computeAutoProblems,
  detalheLaboratorialProblema,
  alertaRestricaoHidrica,
  calcularDiuresePorPeso,
  formatBR,
  isPendenciaAtiva,
  isProblemaAtivo,
  setGrowingList,
  type MetaP6,
  type MetaP6Status,
  type LeitoState,
} from '@/lib/uti'
import { cn } from '@/lib/utils'
import { Alert, Checkbox, Field, Section, TextArea, TextInput } from '../form'
import type { SectionProps } from '../types'
import { NumberedList } from './prescricao'
import { pendenciasVisiveisP6 } from '../pendencias-alertas-p6'
import { CondutasEditor } from '../condutas-editor'

const AutoTag = () => (
  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
    auto
  </span>
)

export function AvaliacaoPreviaEspecialistas({s,update}:SectionProps) {
  const [esp,setEsp]=useState<string>('')
  const [edit,setEdit]=useState<{id:string;especialidade:string;legado?:boolean}|null>(null)
  const [rascunho,setRascunho]=useState({data:'',conduta:'',solicitacao:''})
  const adicionais=['Pneumologia','Neurocirurgia','Cirurgia Vascular','Cirurgia Cardíaca','Gastroenterologia','Hepatologia','Endocrinologia','Oncologia','Ortopedia','Psiquiatria','Geriatria','Nutrologia','Fonoaudiologia','Fisioterapia','Nutrição','Estomaterapia','Outra especialidade']
  const lista=Array.from(new Set([...ESPECIALIDADES,...adicionais]))
  const confirmadas=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  const avaliacoesRaw=(s as LeitoState&{avaliacoesEspecialistasP6?:Array<{id:string;especialidade:string;data:string;conduta:string;solicitacao?:string;origem?:'importacao-prontuario';importacaoId?:string}>}).avaliacoesEspecialistasP6
  const avaliacoes=Array.isArray(avaliacoesRaw)?avaliacoesRaw:[]
  const importacoesProcessadas=useRef(new Set<string>())
  useEffect(()=>{
    const novas=avaliacoes.filter(item=>item.origem==='importacao-prontuario'&&item.importacaoId&&!importacoesProcessadas.current.has(item.importacaoId))
    if(!novas.length||edit)return
    const item=novas[novas.length-1]
    importacoesProcessadas.current.add(item.importacaoId!)
    setEsp(item.especialidade)
    setEdit({id:item.id,especialidade:item.especialidade})
    setRascunho({data:item.data||'',conduta:item.conduta||'',solicitacao:item.solicitacao||''})
  },[avaliacoes,edit])
  const abrirNova=()=>{if(!esp)return;setEdit({id:`p6-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,especialidade:esp});setRascunho({data:'',conduta:'',solicitacao:''})}
  const abrir=(registro:{id:string;especialidade:string;data?:string;conduta?:string;solicitacao?:string;legado?:boolean})=>{setEsp(registro.especialidade);setEdit({id:registro.id,especialidade:registro.especialidade,legado:registro.legado});setRascunho({data:registro.data||'',conduta:registro.conduta||'',solicitacao:registro.solicitacao||''})}
  return <Section index={6} title="Avaliações de especialistas">
    <div className="space-y-2 rounded-md border border-border p-2 text-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <select className="min-w-0 rounded border bg-background px-2 py-1.5" value={esp} onChange={e=>setEsp(e.target.value)}><option value="">Selecionar...</option>{lista.map(e=><option key={e}>{e}</option>)}</select>
        <button type="button" disabled={!esp} className="rounded bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-40" onClick={abrirNova}>+ Adicionar</button>
      </div>


      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">{avaliacoes.map(registro=><button type="button" key={registro.id} className="min-w-0 rounded border border-border bg-card p-2 text-left" onClick={()=>abrir(registro)}><strong className="block truncate">{registro.especialidade}</strong><span className="block truncate text-[10px] text-muted-foreground">{registro.data||'Sem data registrada'} · {registro.conduta||'Parecer não preenchido'}</span></button>)}{confirmadas.map(nome=><button type="button" key={'legado-'+nome} className="min-w-0 rounded border border-border bg-card p-2 text-left" onClick={()=>abrir({id:nome,especialidade:nome,legado:true,...(s.avaliacaoPreviaDetalhes?.[nome]||{})})}><strong className="block truncate">{nome}</strong><span className="block truncate text-[10px] text-muted-foreground">{s.avaliacaoPreviaDetalhes?.[nome]?.data||'Sem data registrada'} · {s.avaliacaoPreviaDetalhes?.[nome]?.conduta||'Parecer não preenchido'}</span></button>)}</div>
      {edit&&<div className="space-y-2 rounded-md border border-primary/40 p-2">
        {avaliacoes.some(item=>item.id===edit.id&&item.origem==='importacao-prontuario')&&<p className="rounded bg-primary/10 px-2 py-1 text-xs font-medium text-primary">Importado do prontuário. Confira o texto e confirme a avaliação.</p>}
        <div className="flex min-w-0 items-end justify-between gap-2"><strong className="min-w-0 flex-1 truncate">{edit.especialidade} · avaliação</strong><label className="flex shrink-0 flex-col gap-0.5 text-[10px] font-semibold">Data (opcional)<input type="date" value={rascunho.data} onChange={e=>setRascunho(v=>({...v,data:e.target.value}))} className="h-8 w-36 rounded border border-input bg-background px-1.5 text-xs font-normal"/></label></div>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">Avaliação / recomendações<textarea aria-label="Avaliação e recomendações do especialista" value={rascunho.conduta} onChange={e=>setRascunho(v=>({...v,conduta:e.target.value}))} placeholder="Descreva a avaliação..." rows={8} className="min-h-48 w-full resize-y rounded-md border border-input bg-background px-2 py-2 text-sm font-normal leading-relaxed"/></label>
        <div className="flex flex-wrap gap-2"><button type="button" className="rounded bg-primary px-3 py-1.5 text-primary-foreground" disabled={!rascunho.conduta.trim()} onClick={()=>{const atual=edit;const novo={id:atual.id,especialidade:atual.especialidade,data:rascunho.data,conduta:rascunho.conduta.toLocaleUpperCase('pt-BR'),solicitacao:rascunho.solicitacao};update(st=>{const extras=(st as LeitoState&{avaliacoesEspecialistasP6?:typeof avaliacoes}).avaliacoesEspecialistasP6||[];return {...st,avaliacoesEspecialistasP6:[...extras.filter(item=>item.id!==atual.id),novo].sort((a,b)=>(a.data||'9999').localeCompare(b.data||'9999')),avaliacaoPreviaEspecialistas:atual.legado?{...st.avaliacaoPreviaEspecialistas,[atual.especialidade]:false}:st.avaliacaoPreviaEspecialistas,avaliacaoPreviaDetalhes:atual.legado?{...st.avaliacaoPreviaDetalhes,[atual.especialidade]:novo}:st.avaliacaoPreviaDetalhes,p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id==='especialista:'+atual.especialidade?{...p,status:'Concluída'}:p)} as LeitoState});setEdit(null)}}>Confirmar</button>
        <button type="button" className="rounded border px-3 py-1.5" onClick={()=>setEdit(null)}>Cancelar</button>
        {(avaliacoes.some(item=>item.id===edit.id)||edit.legado)&&<button type="button" className="rounded border px-3 py-1.5 text-destructive" onClick={()=>{const atual=edit;update(st=>{const extras=(st as LeitoState&{avaliacoesEspecialistasP6?:typeof avaliacoes}).avaliacoesEspecialistasP6||[];const detalhes={...(st.avaliacaoPreviaDetalhes||{})};if(atual.legado)delete detalhes[atual.especialidade];return {...st,avaliacoesEspecialistasP6:extras.filter(item=>item.id!==atual.id),avaliacaoPreviaEspecialistas:atual.legado?{...st.avaliacaoPreviaEspecialistas,[atual.especialidade]:false}:st.avaliacaoPreviaEspecialistas,avaliacaoPreviaDetalhes:detalhes,p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='especialista:'+atual.especialidade)} as LeitoState});setEdit(null)}}>Excluir</button>}</div>
      </div>}
      <p className="text-[10px] text-muted-foreground">Somente avaliações realizadas. Registre solicitações e avaliações pendentes em Pendências.</p>
    </div>
  </Section>
}

export function Pendencias({ s, set, update, hoje }: SectionProps) {
  const [nova,setNova]=useState('')
  const [verbo,setVerbo]=useState('Aguarda')
  const [complemento,setComplemento]=useState('')
  const verbos=['Aguarda','Solicitar','Realizar','Reavaliar','Avaliar','Programar','Agendar','Confirmar','Conferir','Iniciar','Suspender','Reiniciar','Ajustar','Repetir','Coletar','Encaminhar','Discutir','Acionar','Comunicar','Atualizar','Registrar','Revisar','Monitorar','Investigar','Providenciar','Liberar','Transferir','Retirar','Trocar','Descalonar','Escalonar','Definir']
  const sugestoes=['Laudo de TC de crânio','Laudo de TC de tórax','Laudo de TC de abdome','Laudo de RX de tórax','Laudo de ecocardiograma','Resultado de hemocultura','Resultado de urocultura','Resultado de cultura de secreção traqueal','Resultado de antibiograma','Resultado de gasometria','Resultado de lactato','Coleta de hemocultura','Coleta de urocultura','Coleta de cultura de secreção traqueal','Exame de imagem','Tomografia de crânio','Ecocardiograma','Avaliação da nefrologia','Reavaliação da nefrologia','Avaliação da infectologia','Avaliação da cardiologia','Avaliação da neurologia','Avaliação da neurocirurgia','Avaliação da cirurgia geral','Avaliação de cuidados paliativos','Parecer de especialista','Realização de traqueostomia','Realização de hemodiálise','Realização de broncoscopia','Realização de endoscopia','Agendamento de ecocardiograma','Agendamento de traqueostomia','Agendamento de TC','Início de antibioticoterapia','Ajuste de antibioticoterapia','Descalonamento de ATB','Início de protocolo de morte encefálica','Protocolo de sepse','Conferência familiar','Reunião familiar','Discussão de paliatividade','Definição de metas de cuidado','Consentimento familiar','Teste de respiração espontânea','Extubação','Desmame de sedação','Desmame de DVA','Transferência para enfermaria','Vaga de enfermaria','Transfusão de hemocomponentes','Retirada de CVC','Troca de cateter de hemodiálise']

  const [categoria,setCategoria]=useState('Respiratório')
  const opcoes:Record<string,string[]> = {
  "Respiratório": [
    "Avaliar despertar diário",
    "Reavaliar sedação profunda",
    "Avaliar TRE",
    "Avaliar extubação",
    "Reavaliar ventilação",
    "Reavaliar parâmetros ventilatórios",
    "Avaliar gasometria arterial",
    "Reavaliar oxigenoterapia",
    "Avaliar necessidade de fisioterapia respiratória",
    "Reavaliar higiene brônquica",
    "Avaliar secreções respiratórias",
    "Reavaliar imagem torácica"
  ],
  "Hemodinâmica": [
    "Reavaliar perfusão",
    "Reavaliar DVA",
    "Repetir lactato",
    "Reavaliar balanço hídrico",
    "Reavaliar meta de PAM",
    "Reavaliar reposição volêmica",
    "Avaliar ecocardiograma",
    "Reavaliar ritmo cardíaco",
    "Reavaliar pressão arterial",
    "Reavaliar sinais de choque",
    "Avaliar necessidade de acesso arterial",
    "Reavaliar parâmetros de perfusão"
  ],
  "Renal": [
    "Avaliar necessidade de diálise",
    "Programar hemodiálise",
    "Reavaliar eletrólitos",
    "Reavaliar creatinina",
    "Reavaliar débito urinário",
    "Reavaliar diurese horária",
    "Reavaliar nefrotoxicidade",
    "Avaliar ultrassom renal",
    "Reavaliar acidose metabólica",
    "Reavaliar ultrafiltração",
    "Reavaliar indicação de SVD",
    "Avaliar reposição de potássio"
  ],
  "Infecção": [
    "Reavaliar ATB em 48–72h",
    "Revisar culturas",
    "Avaliar descalonamento",
    "Reavaliar ajuste renal de ATB",
    "Reavaliar foco infeccioso",
    "Avaliar coleta de hemoculturas",
    "Avaliar coleta de urocultura",
    "Avaliar culturas respiratórias",
    "Reavaliar tempo de antibioticoterapia",
    "Avaliar controle de foco",
    "Reavaliar marcadores inflamatórios",
    "Avaliar necessidade de isolamento"
  ],
  "Dispositivos": [
    "Reavaliar CVC",
    "Reavaliar SVD",
    "Reavaliar drenos",
    "Avaliar retirada de dispositivo",
    "Avaliar troca de curativo",
    "Reavaliar acesso periférico",
    "Avaliar necessidade de PICC",
    "Reavaliar TOT ou TQT",
    "Reavaliar sonda enteral",
    "Reavaliar cateter arterial",
    "Avaliar sinais de infecção de dispositivo",
    "Conferir datas de implantação"
  ],
  "Cuidados": [
    "Avaliar nutrição",
    "Avaliar mobilização precoce",
    "Atualizar familiares",
    "Avaliar transferência da UTI",
    "Reavaliar profilaxia TEV",
    "Reavaliar profilaxia LAMG",
    "Avaliar integridade cutânea",
    "Reavaliar prevenção de lesão por pressão",
    "Avaliar controle glicêmico",
    "Reavaliar analgesia",
    "Reavaliar sono e delirium",
    "Planejar alta da UTI"
  ],
  "Exames e procedimentos": [
    "Solicitar hemograma",
    "Solicitar eletrólitos",
    "Solicitar função renal",
    "Solicitar função hepática",
    "Solicitar coagulograma",
    "Solicitar gasometria",
    "Solicitar radiografia",
    "Solicitar tomografia",
    "Reavaliar resultado de imagem",
    "Acompanhar exames pendentes",
    "Avaliar procedimento invasivo",
    "Confirmar agendamento de procedimento"
  ],
  "Interconsultas e comunicação": [
    "Solicitar avaliação da nefrologia",
    "Solicitar avaliação da infectologia",
    "Solicitar avaliação da cardiologia",
    "Solicitar avaliação da neurologia",
    "Solicitar avaliação da cirurgia",
    "Solicitar avaliação da nutrição",
    "Solicitar avaliação da fisioterapia",
    "Solicitar avaliação da fonoaudiologia",
    "Reavaliar parecer de especialista",
    "Discutir objetivos de cuidado",
    "Atualizar plano com equipe multiprofissional",
    "Registrar comunicação com familiares"
  ],
  "Procedimentos": [
    "Traqueostomia (TQT)","Intubação orotraqueal (IOT)","Extubação","Troca de cânula de TQT","Broncoscopia",
    "Cateter venoso central (CVC)","Troca de CVC","Retirada de CVC","PICC","Cateter arterial","Cateter de hemodiálise","Troca de cateter de HD",
    "Drenagem ventricular externa (DVE)","Troca ou retirada de DVE","Derivação ventriculoperitoneal (DVP)","Monitorização de PIC","Punção lombar",
    "Drenagem torácica","Toracocentese","Paracentese","Drenagem de abscesso","Desbridamento cirúrgico","Desbridamento de ferida",
    "Curativo cirúrgico","Curativo por pressão negativa","Revisão de ferida operatória","Sutura","Retirada de pontos",
    "Endoscopia digestiva alta","Colonoscopia","Gastrostomia","Jejunostomia","Sonda nasoenteral","Sonda nasogástrica",
    "Sonda vesical de demora","Troca de SVD","Cistostomia","Nefrostomia","Hemodiálise","Hemofiltração contínua",
    "Cardioversão elétrica","Marcapasso transvenoso","Ecocardiograma transesofágico","Angiografia","Angioplastia","Embolização",
    "Laparotomia","Laparoscopia","Amputação","Osteossíntese","Reabordagem cirúrgica","Transfusão de hemocomponentes","Outro procedimento (especificar)"
  ],
  "Exames de imagem": [
    "Radiografia de tórax","Radiografia de abdome","Radiografia de membro","Tomografia de crânio","Tomografia de tórax","Tomografia de abdome","Tomografia de pelve",
    "Angiotomografia","Ressonância magnética","Ultrassonografia abdominal","Ultrassonografia à beira-leito","Doppler venoso","Doppler arterial",
    "Ecocardiograma transtorácico","Ecocardiograma transesofágico","Ultrassonografia de vias urinárias","Ultrassonografia de partes moles",
    "Resultado de exame de imagem (especificar)","Outro exame de imagem (especificar)"
  ],
  "Exames laboratoriais e culturas": [
    "Resultado de hemograma","Resultado de eletrólitos","Resultado de função renal","Resultado de função hepática","Resultado de coagulograma",
    "Resultado de gasometria arterial","Resultado de gasometria venosa","Resultado de lactato","Resultado de PCR","Resultado de procalcitonina",
    "Resultado de troponina","Resultado de hemocultura","Resultado de urocultura","Resultado de cultura de secreção traqueal",
    "Resultado de cultura de LCR","Resultado de cultura de ponta de cateter","Resultado de cultura de líquido cavitário",
    "Coleta de hemocultura","Coleta de urocultura","Coleta de secreção traqueal","Coleta de LCR","Outro exame laboratorial ou cultura (especificar)"
  ],
  "Pré-operatório e avaliações": [
    "Avaliação pré-operatória","Avaliação de risco cardiológico","Avaliação anestésica","Avaliação cirúrgica","Liberação para procedimento",
    "Reserva de hemocomponentes","Avaliação de coagulação pré-operatória","Jejum pré-operatório","Consentimento informado",
    "Avaliação da neurocirurgia","Avaliação da cirurgia vascular","Avaliação da cirurgia torácica","Outro parecer pré-operatório (especificar)"
  ]
}

  const auto = computeAutoPendencias(s, hoje)
  const automaticasP6=pendenciasVisiveisP6(s)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={8} title="Pendências">
      <div className="rounded-md border border-border p-2 space-y-2 text-xs">
        {automaticasP6.filter(p=>p.origem!=="registro").map(p=><div key={p.id} className="rounded border border-amber-500/40 bg-amber-500/10 p-2 font-semibold">{p.nome}</div>)}
        <div className="space-y-1 rounded border border-border/70 p-2">
          <strong className="text-[11px]">Montar pendência na mesma linha</strong>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-1.5">
            <Field label="Ação"><input list="p6-verbos" value={verbo} onChange={e=>setVerbo(e.target.value)} onBlur={e=>setVerbo(e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setVerbo(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} className="w-full min-w-0 rounded border bg-background p-1.5"/><datalist id="p6-verbos">{verbos.map(v=><option key={v} value={v}/>)}</datalist></Field>
            <Field label="O que / qual exame, parecer ou procedimento"><input list="p6-sugestoes" value={complemento} onChange={e=>setComplemento(e.target.value)} onBlur={e=>setComplemento(e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setComplemento(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} placeholder="Ex: laudo de TC de crânio" className="w-full min-w-0 rounded border bg-background p-1.5"/><datalist id="p6-sugestoes">{sugestoes.map(v=><option key={v} value={v}/>)}</datalist></Field>
          </div>
          <button type="button" disabled={!verbo.trim()||!complemento.trim()} className="rounded border px-2 py-1 disabled:opacity-40" onClick={()=>{set({p6Pendencias:[...(s.p6Pendencias||[]),{id:String(Date.now()),nome:(verbo.trim()+' '+complemento.trim()).toLocaleUpperCase('pt-BR'),detalhe:'',prazo:'',status:'Pendente'}]});setComplemento('')}}>+ Adicionar</button>
        </div>
        {(s.p6Pendencias||[]).filter(p=>p.status!=='Concluída'&&!p.id.startsWith('cultura:')&&!p.id.startsWith('especialista:')&&!p.id.startsWith('imagem:')).map(p=><details key={p.id} className="rounded border p-2"><summary className="cursor-pointer text-sm font-semibold">{p.nome} · {p.status}</summary><div className="mt-2 space-y-2"><Field label="Qual pendência?"><TextArea value={p.detalhe} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,detalhe:v}:x)})}/></Field><Field label="Prazo"><TextInput type="date" value={p.prazo} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,prazo:v}:x)})}/></Field><Field label="Status"><select className="w-full rounded border bg-background p-1.5" value={p.status} onChange={e=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,status:e.target.value}:x)})}>{['Pendente','Em andamento','Concluída'].map(k=><option key={k}>{k}</option>)}</select></Field><button type="button" className="rounded border px-2 py-1" onClick={()=>set({p6Pendencias:(s.p6Pendencias||[]).filter(x=>x.id!==p.id)})}>Remover</button></div></details>)}
      </div>
    </Section>
  )
}

function ManejadoToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label
      className={cn(
        'inline-flex min-h-7 cursor-pointer items-center gap-1 rounded border px-1.5 py-1 text-[11px] font-semibold transition-colors',
        checked ? 'border-success/40 bg-success/10 text-success' : 'border-border bg-card text-muted-foreground',
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        aria-label={`${label} manejado`}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 shrink-0 accent-[var(--success)]"
      />
      Manejado
    </label>
  )
}

export function Problemas({ s, set, update, hoje }: SectionProps) {
  const [catalogoProblemas,setCatalogoProblemas]=useState(false)
  const [novoProblema,setNovoProblema]=useState('')

  const auto = computeAutoProblems(s)
  const alertasHidricos=alertaRestricaoHidrica(s)
  const diurese=calcularDiuresePorPeso(s)
  const diureseJaConfirmada=(s.p6Problemas||[]).some(p=>p.status==='Ativo'&&/diurese reduzida/i.test(p.nome))
  const n = (v: string) => {
    const x = Number(v.replace(',', '.'))
    return Number.isFinite(x) ? x : null
  }
  const dhelAlteracoes = [
    s.sodio !== '' && n(s.sodio)! < 135 ? 'Hiponatremia' : s.sodio !== '' && n(s.sodio)! > 145 ? 'Hipernatremia' : '',
    s.potassio !== '' && n(s.potassio)! < 3.5 ? 'Hipocalemia' : s.potassio !== '' && n(s.potassio)! > 5.1 ? 'Hipercalemia' : '',
    s.magnesio !== '' && n(s.magnesio)! < 1.7 ? 'Hipomagnesemia' : s.magnesio !== '' && n(s.magnesio)! > 2.4 ? 'Hipermagnesemia' : '',
  ].filter(Boolean)

  return (
    <Section index={7} title="Problemas Ativos">
      {diurese?.abaixoLimiar&&!diureseJaConfirmada&&<div role="alert" className="flex flex-wrap items-center gap-2 rounded border border-amber-500 bg-amber-50 p-2 text-xs dark:bg-amber-950/20"><span className="flex-1"><strong>Possível diurese reduzida:</strong> {diurese.taxa.toLocaleString('pt-BR',{maximumFractionDigits:2})} mL/kg/h ({diurese.volume.toLocaleString('pt-BR')} mL em {diurese.horas} h; peso {diurese.peso} kg). Confirme o período e o volume antes de registrar como problema.</span><button type="button" className="rounded border border-amber-600 px-2 py-1 font-semibold" onClick={()=>set({p6Problemas:[...(s.p6Problemas||[]),{id:String(Date.now()),nome:'Diurese reduzida',detalhe:`${diurese.taxa.toLocaleString('pt-BR',{maximumFractionDigits:2})} mL/kg/h · ${diurese.volume} mL/${diurese.horas} h · ${diurese.peso} kg`,status:'Ativo'}]})}>Confirmar problema</button></div>}
      {alertasHidricos.map(a=><div key={a} role="alert" className="rounded border border-amber-500 p-2 text-xs font-semibold text-amber-800 dark:text-amber-200">{a}</div>)}
      <div className="rounded border p-2 space-y-2 text-sm">
        <p className="text-muted-foreground">Problemas confirmados em destaque; os demais ficam no catálogo.</p>
        <div className="grid grid-cols-[1fr_auto] gap-2"><TextInput value={novoProblema} onChange={setNovoProblema} placeholder="Problema confirmado"/><button type="button" disabled={!novoProblema.trim()} className="rounded border px-2" onClick={()=>{set({p6Problemas:[...(s.p6Problemas||[]),{id:String(Date.now()),nome:novoProblema.trim(),detalhe:'',status:'Ativo'}]});setNovoProblema('')}}>+ Adicionar</button></div>
        {(s.p6Problemas||[]).map(p=><details key={p.id} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{p.nome} · {p.status}</summary><div className="mt-2 space-y-2"><Field label="Detalhes"><TextArea value={p.detalhe} onChange={v=>set({p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id?{...x,detalhe:v}:x)})}/></Field><button type="button" className="rounded border px-2 py-1" onClick={()=>set({p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id?{...x,status:p.status==='Ativo'?'Resolvido':'Ativo'}:x)})}>{p.status==='Ativo'?'Marcar resolvido':'Reativar'}</button></div></details>)}
        <button type="button" className="rounded border px-2 py-1" onClick={()=>setCatalogoProblemas(v=>!v)}>{catalogoProblemas?'Ocultar':'Mostrar'} catálogo de problemas</button>
      </div>
      <ul className="grid grid-cols-2 gap-1.5 items-start [&>li]:min-w-0 [&_label]:text-sm [&_label]:leading-snug">
        {PROBLEMAS.map((p) => {
          const ativo = isProblemaAtivo(s, p.k, auto)
          const alerta = p.k==='disglicemia'?(s.glicemia.toLowerCase().includes('hipo')?'Hipoglicemia — verificar e corrigir conforme protocolo':'Hiperglicemia — considerar correção ou NPH'):('alerta' in p ? p.alerta : undefined)
          const manejado = ativo && !!s.probResolvido[p.k]
          return (
            <li key={p.k} className={catalogoProblemas || ativo ? 'flex min-w-0 flex-col gap-1 rounded-md border px-2 py-1.5 bg-sky-100/50 dark:bg-sky-950/30' : 'hidden'}>
              <div className="flex flex-wrap items-start gap-1">
                <div className="min-w-0 flex-[1_1_100%] [&_label]:break-normal">
                  <Checkbox
                    checked={ativo}
                    onChange={(v) =>
                      update((st) => ({
                        ...st,
                        probOverride: { ...st.probOverride, [p.k]: v },
                        probResolvido: v ? st.probResolvido : { ...st.probResolvido, [p.k]: false },
                      }))
                    }
                  >
                    {p.k === 'dhel' && dhelAlteracoes.length ? `DHEL — ${dhelAlteracoes.join(', ')}` : p.label}
                    {auto[p.k] && <AutoTag />}
                    {ativo && detalheLaboratorialProblema(s,p.k) && <span className="block text-xs font-semibold text-destructive">{detalheLaboratorialProblema(s,p.k)}</span>}
                  </Checkbox>
                </div>
                {ativo && (
                  <ManejadoToggle
                    label={p.label}
                    checked={manejado}
                    onChange={(v) => update((st) => ({ ...st, probResolvido: { ...st.probResolvido, [p.k]: v } }))}
                  />
                )}
              </div>
              {ativo && p.k === 'dva' && !manejado && (
                <div role="alert" className="rounded-md border border-amber-500 bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-950">CONSIDERAR SUSPENSÃO DA DIETA — avaliar estabilidade hemodinâmica e indicação clínica.</div>
              )}
              {ativo && p.k === 'lesao_pressao' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <Field label="Local da lesão"><TextInput value={s.lesaoPressaoLocal ?? ''} onChange={(lesaoPressaoLocal) => set({ lesaoPressaoLocal })} placeholder="Ex.: sacral, calcâneo" /></Field>
                  <Field label="Grau / estágio"><select aria-label="Grau da lesão por pressão" value={s.lesaoPressaoGrau ?? ''} onChange={(e) => set({ lesaoPressaoGrau: e.target.value })} className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"><option value="">Selecione...</option>{['1','2','3','4','5','Inclassificável'].map(v => <option key={v} value={v}>{v}</option>)}</select></Field>
                </div>
              )}
              {manejado && (
                <div className="pb-1 [&>*]:!px-1.5 [&>*]:!py-1 [&>*]:!text-[11px]">
                  <Alert tone="success">{p.label}: manejado</Alert>
                </div>
              )}
              {ativo && !manejado && alerta && (
                <div className="pb-2 pl-8">
                  <div className="rounded-md border border-amber-500 bg-amber-300 px-2 py-1 text-[11px] font-bold leading-snug text-amber-950 dark:border-amber-400 dark:bg-amber-300 dark:text-amber-950" role="alert">
                    {alerta}
                  </div>
                </div>
              )}
            </li>
          )
        })}
        <li className="flex flex-col">
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <Checkbox
                checked={s.outrosSim}
                onChange={(outrosSim) =>
                  update((st) => ({
                    ...st,
                    outrosSim,
                    probResolvido: outrosSim ? st.probResolvido : { ...st.probResolvido, outros: false },
                  }))
                }
              >
                Outros
              </Checkbox>
            </div>
            {s.outrosSim && (
              <ManejadoToggle
                label="Outros"
                checked={!!s.probResolvido.outros}
                onChange={(v) => update((st) => ({ ...st, probResolvido: { ...st.probResolvido, outros: v } }))}
              />
            )}
          </div>
          {s.outrosSim && s.probResolvido.outros && (
            <div className="pb-2 pl-8">
              <Alert tone="success">Outros: manejado</Alert>
            </div>
          )}
          {s.outrosSim && (
            <TextArea
              aria-label="Outros problemas ativos"
              value={s.outrosTxt}
              onChange={(outrosTxt) => set({ outrosTxt })}
              placeholder="Descreva os outros problemas ativos..."
            />
          )}
        </li>
      </ul>
    </Section>
  )
}

export function Metas({ s, update }: SectionProps) {
  const planos=s.metasHistoricoP6||[]
  const status:MetaP6Status[]=['Planejada','Em andamento','Alcançada','Não alcançada','Suspensa']
  const normalizar=(m:MetaP6):MetaP6=>({...m,categoria:m.categoria||'Clínica',prazo:m.prazo||'',status:m.status||(m.alcancada?'Alcançada':'Planejada'),plano:m.plano||'',observacoes:m.observacoes||''})
  const alterar=(id:string,patch:Partial<MetaP6>)=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).map(m=>m.id===id?{...m,...patch,...(patch.status?{alcancada:patch.status==='Alcançada'}:{})}:m)}))
  const adicionar=()=>update(st=>({...st,metasHistoricoP6:[...(st.metasHistoricoP6||[]),{id:`${Date.now()}`,descricao:'',data:new Date().toLocaleDateString('en-CA'),alcancada:false,categoria:'Clínica',indicador:'',linhaBase:'',alvo:'',valorAtual:'',unidade:'',prazo:'',status:'Planejada',plano:'',observacoes:''}]}))
  return <Section index={10} title="Plano de cuidado">
    <div className="space-y-2">
      {planos.map((raw,i)=>{const m=normalizar(raw);return <details key={m.id} className="rounded-md border border-emerald-700/25 bg-emerald-50/40 p-2 dark:bg-emerald-950/15">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 text-xs font-semibold"><span>{m.descricao||`Plano de cuidado ${i+1}`}</span><span className="rounded-full bg-emerald-700/10 px-2 py-1">{m.status}</span></summary>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-[11px] font-medium">Área<select className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.categoria} onChange={e=>alterar(m.id,{categoria:e.target.value})}>{['Clínica','Ventilatória','Hemodinâmica','Neurológica','Infecciosa','Renal','Nutricional','Mobilidade','Alta / transição','Outra'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="text-[11px] font-medium">Status<select className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.status} onChange={e=>alterar(m.id,{status:e.target.value as MetaP6Status})}>{status.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="col-span-2 text-[11px] font-medium">Necessidade / problema prioritário<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.descricao} onChange={e=>alterar(m.id,{descricao:e.target.value})} placeholder="Problema ou necessidade atual"/></label>
          <label className="col-span-2 text-[11px] font-medium">Plano de cuidado / ações<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.plano||''} onChange={e=>alterar(m.id,{plano:e.target.value})} placeholder="Ações acordadas pela equipe para este cuidado"/></label>
          <label className="text-[11px] font-medium">Reavaliar em<input type="date" className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.prazo||''} onChange={e=>alterar(m.id,{prazo:e.target.value})}/></label>
          <label className="text-[11px] font-medium">Evolução do plantão<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={1} value={m.observacoes||''} onChange={e=>alterar(m.id,{observacoes:e.target.value})} placeholder="Atualização breve"/></label>
        </div>
        <button type="button" className="mt-2 rounded border border-destructive/40 px-2 py-1 text-xs text-destructive" onClick={()=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).filter(x=>x.id!==m.id)}))}>Excluir plano</button>
      </details>})}
      <button type="button" className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white" onClick={adicionar}>+ Adicionar plano de cuidado</button>
    </div>
  </Section>
}

export function Condutas({s,update}:SectionProps & {setor?:string}){
 return <Section index={9} title="Condutas"><CondutasEditor value={s.condutas||[]} onSave={texto=>update(st=>({...st,condutas:texto===''?[]:texto.split('\n')}))}/></Section>
}

