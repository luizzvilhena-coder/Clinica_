import { useState } from 'react'
import {
  HEMODERIVADOS,
  ESPECIALIDADES,
  PENDENCIAS,
  PROBLEMAS,
  atbsFinalizando,
  computeAutoPendencias,
  pendenciasAutomaticasP6,
  computeAutoProblems,
  condutasAutomaticas,
  detalheLaboratorialProblema,
  alertaRestricaoHidrica,
  formatBR,
  isPendenciaAtiva,
  isProblemaAtivo,
  procedimentoAmanha,
  setGrowingList,
  type MetaP6,
  type MetaP6Status,
} from '@/lib/uti'
import { cn } from '@/lib/utils'
import { Alert, Checkbox, Field, Section, TextArea, TextInput } from '../form'
import type { SectionProps } from '../types'
import { NumberedList } from './prescricao'
import { pendenciasVisiveisP6 } from '../pendencias-alertas-p6'

const AutoTag = () => (
  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
    auto
  </span>
)

export function AvaliacaoPreviaEspecialistas({s,update}:SectionProps) {
  const [esp,setEsp]=useState<string>('')
  const [motivo,setMotivo]=useState('')
  const [edit,setEdit]=useState<string|null>(null)
  const [rascunho,setRascunho]=useState({data:'',conduta:'',solicitacao:''})
  const adicionais=['Pneumologia','Neurocirurgia','Cirurgia Vascular','Cirurgia Cardíaca','Gastroenterologia','Hepatologia','Endocrinologia','Oncologia','Ortopedia','Psiquiatria','Geriatria','Nutrologia','Fonoaudiologia','Fisioterapia','Nutrição','Estomaterapia','Outra especialidade']
  const lista=Array.from(new Set([...ESPECIALIDADES,...adicionais]))
  const confirmadas=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  const abrir=(nome:string)=>{setEdit(nome);setRascunho({...{data:'',conduta:'',solicitacao:''},...(s.avaliacaoPreviaDetalhes?.[nome]||{})})}
  return <Section index={6} title="Parecer de especialista">
    <div className="space-y-2 rounded-md border border-border p-2 text-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <select className="min-w-0 rounded border bg-background px-2 py-1.5" value={esp} onChange={e=>setEsp(e.target.value)}><option value="">Selecionar...</option>{lista.map(e=><option key={e}>{e}</option>)}</select>
        <button type="button" disabled={!esp} className="rounded bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-40" onClick={()=>abrir(esp)}>+ Adicionar</button>
      </div>
      <textarea aria-label="Motivo da solicitação de especialista" value={motivo} onChange={e=>setMotivo(e.target.value)} rows={2} placeholder="Motivo da avaliação solicitada (texto livre)" className="w-full rounded border bg-background p-2 text-xs"/>
      <button type="button" disabled={!esp} className="rounded border border-primary px-3 py-2 font-semibold disabled:opacity-40" onClick={()=>{const nome=esp;const dia=new Date().toLocaleDateString('en-CA');update(st=>({...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[nome]:true},avaliacaoPreviaDetalhes:{...st.avaliacaoPreviaDetalhes,[nome]:{...(st.avaliacaoPreviaDetalhes?.[nome]||{data:'',conduta:''}),solicitacao:dia,motivo}},p6Pendencias:[...(st.p6Pendencias||[]).filter(p=>p.id!=='especialista:'+nome),{id:'especialista:'+nome,nome:('AGUARDA AVALIAÇÃO DA '+nome).toLocaleUpperCase('pt-BR'),detalhe:motivo,prazo:dia,status:'Pendente'}]}));setEsp('');setMotivo('')}}>+ NOVA SOLICITAÇÃO</button>
      <div className="grid grid-cols-2 gap-1.5">{confirmadas.map(nome=><button type="button" key={nome} className="min-w-0 rounded border border-border bg-card p-2 text-left" onClick={()=>abrir(nome)}><strong className="block truncate">{nome}</strong><span className="block truncate text-[10px] text-muted-foreground">{s.avaliacaoPreviaDetalhes?.[nome]?.data||'Sem data'} · {s.avaliacaoPreviaDetalhes?.[nome]?.conduta||'AGUARDA AVALIAÇÃO'}</span></button>)}</div>
      {edit&&<div className="space-y-2 rounded-md border border-primary/40 p-2">
        <strong>{edit} · avaliação</strong>
        <Field label="Data"><TextInput type="date" value={rascunho.data} onChange={data=>setRascunho(v=>({...v,data}))}/></Field>
        <Field label="Avaliação / recomendações"><TextArea value={rascunho.conduta} onChange={conduta=>setRascunho(v=>({...v,conduta}))} placeholder="Descreva a avaliação..."/></Field>
        <div className="flex flex-wrap gap-2"><button type="button" className="rounded bg-primary px-3 py-1.5 text-primary-foreground" onClick={()=>{const nome=edit;update(st=>({...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[nome]:true},avaliacaoPreviaDetalhes:{...st.avaliacaoPreviaDetalhes,[nome]:{...rascunho,conduta:rascunho.conduta.toLocaleUpperCase('pt-BR')}},p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id==='especialista:'+nome&&rascunho.conduta.trim()?{...p,status:'Concluída'}:p)}));setEdit(null)}}>Confirmar</button>
        <button type="button" className="rounded border px-3 py-1.5" onClick={()=>setEdit(null)}>Cancelar</button>
        {confirmadas.includes(edit)&&<button type="button" className="rounded border px-3 py-1.5 text-destructive" onClick={()=>{const nome=edit;update(st=>({...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[nome]:false},p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='especialista:'+nome)}));setEdit(null)}}>Excluir</button>}</div>
      </div>}
      <p className="text-[10px] text-muted-foreground">O parecer detalhado permanece exclusivamente neste tópico; resumos mostram apenas a especialidade.</p>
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
  const procAmanha = procedimentoAmanha(s, hoje)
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
          const grave = ('grave' in p && p.grave) || (p.k === 'procedimento' && procAmanha)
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
                    {p.k === 'procedimento' && procAmanha
                      ? `Procedimento amanhã (${formatBR(s.procData)}): ${alerta.toLowerCase()}`
                      : alerta}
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
  const metas=s.metasHistoricoP6||[]
  const status:MetaP6Status[]=['Planejada','Em andamento','Alcançada','Não alcançada','Suspensa']
  const normalizar=(m:MetaP6):MetaP6=>({...m,categoria:m.categoria||'Clínica',indicador:m.indicador||'',linhaBase:m.linhaBase||'',alvo:m.alvo||'',valorAtual:m.valorAtual||'',unidade:m.unidade||'',prazo:m.prazo||'',status:m.status||(m.alcancada?'Alcançada':'Planejada'),plano:m.plano||'',observacoes:m.observacoes||''})
  const alterar=(id:string, patch:Partial<MetaP6>)=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).map(m=>m.id===id?{...m,...patch,...(patch.status?{alcancada:patch.status==='Alcançada'}:{})}:m)}))
  const adicionar=()=>update(st=>({...st,metasHistoricoP6:[...(st.metasHistoricoP6||[]),{id:`${Date.now()}`,descricao:'',data:new Date().toLocaleDateString('en-CA'),alcancada:false,categoria:'Clínica',indicador:'',linhaBase:'',alvo:'',valorAtual:'',unidade:'',prazo:'',status:'Planejada',plano:'',observacoes:''}]}))
  return <Section index={10} title="Metas">
    <div className="space-y-3">
      <p className="rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">Registre o resultado esperado, como será acompanhado, prazo e evolução entre plantões. Defina os alvos conforme o plano da equipe; o P6 não sugere metas clínicas.</p>
      {metas.map((raw,i)=>{const m=normalizar(raw);return <article key={m.id} className="space-y-2 rounded-lg border border-border bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-xs">Meta {i+1}</strong>
          <div className="flex items-center gap-2"><select aria-label={'Status da meta '+(i+1)} className="h-8 rounded-md border bg-card px-2 text-xs font-semibold" value={m.status} onChange={e=>alterar(m.id,{status:e.target.value as MetaP6Status})}>{status.map(x=><option key={x}>{x}</option>)}</select><button type="button" className="rounded-md border border-destructive/40 px-2 py-1.5 text-xs text-destructive" onClick={()=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).filter(x=>x.id!==m.id)}))}>Excluir</button></div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <label className="text-[11px] font-medium">Área<select className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.categoria} onChange={e=>alterar(m.id,{categoria:e.target.value})}>{['Clínica','Ventilatória','Hemodinâmica','Neurológica','Infecciosa','Renal','Nutricional','Mobilidade','Alta / transição','Outra'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="text-[11px] font-medium">Registrada em<input type="date" className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.data||''} onChange={e=>alterar(m.id,{data:e.target.value})}/></label>
          <label className="text-[11px] font-medium">Prazo / reavaliação<input type="date" className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.prazo||''} onChange={e=>alterar(m.id,{prazo:e.target.value})}/></label>
        </div>
        <label className="block text-[11px] font-medium">Meta / resultado esperado<textarea aria-label={'Descrição da meta '+(i+1)} className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.descricao} onChange={e=>alterar(m.id,{descricao:e.target.value})} placeholder="Descreva o resultado acordado pela equipe"/></label>
        <label className="block text-[11px] font-medium">Indicador de acompanhamento<input className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.indicador||''} onChange={e=>alterar(m.id,{indicador:e.target.value})} placeholder="Qual dado será reavaliado?"/></label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className="text-[11px] font-medium">Valor inicial<input className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.linhaBase||''} onChange={e=>alterar(m.id,{linhaBase:e.target.value})} placeholder="Referência"/></label>
          <label className="text-[11px] font-medium">Alvo definido<input className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.alvo||''} onChange={e=>alterar(m.id,{alvo:e.target.value})} placeholder="Conforme plano"/></label>
          <label className="text-[11px] font-medium">Valor atual<input className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.valorAtual||''} onChange={e=>alterar(m.id,{valorAtual:e.target.value})} placeholder="Atualize no plantão"/></label>
          <label className="text-[11px] font-medium">Unidade<input className="mt-1 h-9 w-full rounded-md border bg-card px-2 text-xs" value={m.unidade||''} onChange={e=>alterar(m.id,{unidade:e.target.value})} placeholder="Se aplicável"/></label>
        </div>
        <label className="block text-[11px] font-medium">Plano / ações para acompanhar<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.plano||''} onChange={e=>alterar(m.id,{plano:e.target.value})} placeholder="Ações e critérios de reavaliação definidos pela equipe"/></label>
        <label className="block text-[11px] font-medium">Evolução / observações do plantão<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.observacoes||''} onChange={e=>alterar(m.id,{observacoes:e.target.value})} placeholder="Registre mudança, barreira ou resultado observado"/></label>
      </article>})}
      <button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" onClick={adicionar}>+ Adicionar meta completa</button>
    </div>
  </Section>
}

export function Condutas({s,update,setor='UTI'}:SectionProps & {setor?:string}){
 const automaticas=condutasAutomaticas(s,setor).filter(t=>s.condutasEditadas?.[t]!=='')
 const manuais=(s.condutas||[]).filter(Boolean)
 const salvar=(lista:string[])=>update(st=>({...st,condutas:lista.filter(Boolean)}))
 return <Section index={9} title="Condutas"><div className="space-y-2">
 {automaticas.map((texto,i)=><div key={texto} className="flex items-start gap-2"><span className="w-6 shrink-0 pt-2 text-xs">{i+1}.</span><div className="min-w-0 flex-1"><TextArea compact aria-label={'Conduta automática '+(i+1)} value={s.condutasEditadas?.[texto]??texto} onChange={v=>update(st=>({...st,condutasEditadas:{...st.condutasEditadas,[texto]:v}}))}/></div><button type="button" className="rounded border border-red-500/40 px-2 py-1 text-xs text-red-600" onClick={()=>update(st=>({...st,condutasEditadas:{...st.condutasEditadas,[texto]:''}}))}>Excluir</button></div>)}
 {[...manuais,''].map((texto,i)=><div key={i} className="flex items-start gap-2"><span className="w-6 shrink-0 pt-2 text-xs">{automaticas.length+i+1}.</span><textarea aria-label={'Conduta '+(automaticas.length+i+1)} rows={2} placeholder="Digite ou cole uma conduta..." className="min-w-0 flex-1 rounded border bg-background p-2 text-xs" value={texto} onChange={ev=>{const v=ev.target.value;if(i===manuais.length){if(v.trim())salvar([...manuais,v])}else salvar(manuais.map((x,j)=>j===i?v:x))}}/>{i<manuais.length&&<button type="button" className="rounded border border-red-500/40 px-2 py-1 text-xs text-red-600" onClick={()=>salvar(manuais.filter((_,j)=>j!==i))}>Excluir</button>}</div>)}
 </div></Section>
}

