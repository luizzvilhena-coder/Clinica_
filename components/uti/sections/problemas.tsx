import { useState } from 'react'
import {
  HEMODERIVADOS,
  ESPECIALIDADES,
  PENDENCIAS,
  PROBLEMAS,
  atbsFinalizando,
  computeAutoPendencias,
  computeAutoProblems,
  condutasAutomaticas,
  detalheLaboratorialProblema,
  formatBR,
  isPendenciaAtiva,
  isProblemaAtivo,
  procedimentoAmanha,
  setGrowingList,
} from '@/lib/uti'
import { cn } from '@/lib/utils'
import { Alert, Checkbox, Field, Section, TextArea, TextInput } from '../form'
import type { SectionProps } from '../types'
import { NumberedList } from './prescricao'

const AutoTag = () => (
  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
    auto
  </span>
)

export function AvaliacaoPreviaEspecialistas({s,update}:SectionProps) {
  const [esp,setEsp]=useState<string>('')
  const [edit,setEdit]=useState<string|null>(null)
  const [rascunho,setRascunho]=useState({data:'',conduta:''})
  const adicionais=['Pneumologia','Neurocirurgia','Cirurgia Vascular','Cirurgia Cardíaca','Gastroenterologia','Hepatologia','Endocrinologia','Oncologia','Ortopedia','Psiquiatria','Geriatria','Nutrologia','Fonoaudiologia','Fisioterapia','Nutrição','Estomaterapia','Outra especialidade']
  const lista=Array.from(new Set([...ESPECIALIDADES,...adicionais]))
  const confirmadas=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  const abrir=(nome:string)=>{setEdit(nome);setRascunho({...{data:'',conduta:''},...(s.avaliacaoPreviaDetalhes?.[nome]||{})})}
  return <Section index={6} title="Avaliação prévia de especialistas">
    <div className="space-y-2 rounded-md border border-border p-2 text-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <select className="min-w-0 rounded border bg-background px-2 py-1.5" value={esp} onChange={e=>setEsp(e.target.value)}><option value="">Selecionar...</option>{lista.map(e=><option key={e}>{e}</option>)}</select>
        <button type="button" disabled={!esp} className="rounded bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-40" onClick={()=>abrir(esp)}>+ Adicionar</button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">{confirmadas.map(nome=><button type="button" key={nome} className="min-w-0 rounded border border-border bg-card p-2 text-left" onClick={()=>abrir(nome)}><strong className="block truncate">{nome}</strong><span className="block truncate text-[10px] text-muted-foreground">{s.avaliacaoPreviaDetalhes?.[nome]?.data||'Sem data'} · {s.avaliacaoPreviaDetalhes?.[nome]?.conduta||'Toque para editar'}</span></button>)}</div>
      {edit&&<div className="space-y-2 rounded-md border border-primary/40 p-2">
        <strong>{edit} · avaliação</strong>
        <Field label="Data"><TextInput type="date" value={rascunho.data} onChange={data=>setRascunho(v=>({...v,data}))}/></Field>
        <Field label="Avaliação / recomendações"><TextArea value={rascunho.conduta} onChange={conduta=>setRascunho(v=>({...v,conduta}))} placeholder="Descreva a avaliação..."/></Field>
        <div className="flex flex-wrap gap-2"><button type="button" className="rounded bg-primary px-3 py-1.5 text-primary-foreground" onClick={()=>{const nome=edit;update(st=>({...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[nome]:true},avaliacaoPreviaDetalhes:{...st.avaliacaoPreviaDetalhes,[nome]:{...rascunho,conduta:rascunho.conduta.toLocaleUpperCase('pt-BR')}}}));setEdit(null)}}>Confirmar</button>
        <button type="button" className="rounded border px-3 py-1.5" onClick={()=>setEdit(null)}>Cancelar</button>
        {confirmadas.includes(edit)&&<button type="button" className="rounded border px-3 py-1.5 text-destructive" onClick={()=>{const nome=edit;update(st=>({...st,avaliacaoPreviaEspecialistas:{...st.avaliacaoPreviaEspecialistas,[nome]:false}}));setEdit(null)}}>Excluir</button>}</div>
      </div>}
      <p className="text-[10px] text-muted-foreground">As avaliações confirmadas aparecem completas e editáveis nas condutas automáticas; não duplicar na passagem de plantão.</p>
    </div>
  </Section>
}

export function Pendencias({ s, set, update, hoje }: SectionProps) {
  const [nova,setNova]=useState('')
  const [verbo,setVerbo]=useState('Aguardar')
  const [complemento,setComplemento]=useState('')
  const verbos=['Aguardar','Solicitar','Realizar','Reavaliar','Avaliar','Programar','Agendar','Confirmar','Conferir','Iniciar','Suspender','Reiniciar','Ajustar','Repetir','Coletar','Encaminhar','Discutir','Acionar','Comunicar','Atualizar','Registrar','Revisar','Monitorar','Investigar','Providenciar','Liberar','Transferir','Retirar','Trocar','Descalonar','Escalonar','Definir']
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
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={8} title="Pendências">
      <div className="rounded-md border border-border p-2 space-y-2 text-xs">
        <div className="space-y-1 rounded border border-border/70 p-2">
          <strong className="text-[11px]">Montar pendência na mesma linha</strong>
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-1.5">
            <Field label="Ação"><input list="p6-verbos" value={verbo} onChange={e=>setVerbo(e.target.value)} onBlur={e=>setVerbo(e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setVerbo(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} className="w-full min-w-0 rounded border bg-background p-1.5"/><datalist id="p6-verbos">{verbos.map(v=><option key={v} value={v}/>)}</datalist></Field>
            <Field label="O que / qual exame, parecer ou procedimento"><input list="p6-sugestoes" value={complemento} onChange={e=>setComplemento(e.target.value)} onBlur={e=>setComplemento(e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();setComplemento(e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} placeholder="Ex: laudo de TC de crânio" className="w-full min-w-0 rounded border bg-background p-1.5"/><datalist id="p6-sugestoes">{sugestoes.map(v=><option key={v} value={v}/>)}</datalist></Field>
          </div>
          <button type="button" disabled={!verbo.trim()||!complemento.trim()} className="rounded border px-2 py-1 disabled:opacity-40" onClick={()=>{set({p6Pendencias:[...(s.p6Pendencias||[]),{id:String(Date.now()),nome:(verbo.trim()+' '+complemento.trim()).toLocaleUpperCase('pt-BR'),detalhe:'',prazo:'',status:'Pendente'}]});setComplemento('')}}>+ Adicionar</button>
        </div>
        {(s.p6Pendencias||[]).map(p=><details key={p.id} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{p.nome} · {p.status}</summary><div className="mt-2 space-y-2"><Field label="Qual pendência?"><TextArea value={p.detalhe} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,detalhe:v}:x)})}/></Field><Field label="Prazo"><TextInput type="date" value={p.prazo} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,prazo:v}:x)})}/></Field><Field label="Status"><select className="w-full rounded border bg-background p-1.5" value={p.status} onChange={e=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,status:e.target.value}:x)})}>{['Pendente','Em andamento','Concluída'].map(k=><option key={k}>{k}</option>)}</select></Field><button type="button" className="rounded border px-2 py-1" onClick={()=>set({p6Pendencias:(s.p6Pendencias||[]).filter(x=>x.id!==p.id)})}>Remover</button></div></details>)}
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
      <div className="rounded border p-2 space-y-2 text-xs">
        <p className="text-muted-foreground">Problemas confirmados em destaque; os demais ficam no catálogo.</p>
        <div className="grid grid-cols-[1fr_auto] gap-2"><TextInput value={novoProblema} onChange={setNovoProblema} placeholder="Problema confirmado"/><button type="button" disabled={!novoProblema.trim()} className="rounded border px-2" onClick={()=>{set({p6Problemas:[...(s.p6Problemas||[]),{id:String(Date.now()),nome:novoProblema.trim(),detalhe:'',status:'Ativo'}]});setNovoProblema('')}}>+ Adicionar</button></div>
        {(s.p6Problemas||[]).map(p=><details key={p.id} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{p.nome} · {p.status}</summary><div className="mt-2 space-y-2"><Field label="Detalhes"><TextArea value={p.detalhe} onChange={v=>set({p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id?{...x,detalhe:v}:x)})}/></Field><button type="button" className="rounded border px-2 py-1" onClick={()=>set({p6Problemas:(s.p6Problemas||[]).map(x=>x.id===p.id?{...x,status:p.status==='Ativo'?'Resolvido':'Ativo'}:x)})}>{p.status==='Ativo'?'Marcar resolvido':'Reativar'}</button></div></details>)}
        <button type="button" className="rounded border px-2 py-1" onClick={()=>setCatalogoProblemas(v=>!v)}>{catalogoProblemas?'Ocultar':'Mostrar'} catálogo de problemas</button>
      </div>
      <ul className="grid grid-cols-2 gap-1 items-start [&>li]:min-w-0">
        {PROBLEMAS.map((p) => {
          const ativo = isProblemaAtivo(s, p.k, auto)
          const alerta = 'alerta' in p ? p.alerta : undefined
          const grave = ('grave' in p && p.grave) || (p.k === 'procedimento' && procAmanha)
          const manejado = ativo && !!s.probResolvido[p.k]
          return (
            <li key={p.k} className={catalogoProblemas||ativo?"flex min-w-0 flex-col gap-1 border-b border-border/60 py-1 last:border-0":"hidden"}>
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
                    {ativo && detalheLaboratorialProblema(s,p.k) && <span className="block text-[9px] font-semibold text-destructive">{detalheLaboratorialProblema(s,p.k)}</span>}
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
  return (
    <Section index={10} title="Metas"><p className="mb-2 rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs">Preenchimento preferencial pelo médico diarista ou coordenador. Campo liberado para edição.</p><p className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs font-semibold">Preenchimento preferencial pelo médico diarista ou coordenador. Campo livre para toda a equipe médica.</p>
      <NumberedList wide items={s.metas} label="Meta" onChange={(i, v) => update((p) => ({ ...p, metas: setGrowingList(p.metas, i, v) }))} />
    </Section>
  )
}

export function Condutas({ s, update, setor = 'UTI' }: SectionProps & { setor?: string }) {
  const automaticas = condutasAutomaticas(s, setor)
  const [textoEmLote,setTextoEmLote] = useState('')
  const [mostrarLote,setMostrarLote] = useState(false)
  const [edicaoEmLote,setEdicaoEmLote] = useState(false)
  const [rascunho,setRascunho] = useState('')
  const [novaConduta,setNovaConduta] = useState('')
  const todas = [...automaticas.map(t=>s.condutasEditadas?.[t]??t),...s.condutas].map(t=>t.trim().toLocaleUpperCase('pt-BR')).filter(Boolean)
  const formatar = (lista:string[]) => lista.map(t=>'- '+t.toLocaleUpperCase('pt-BR').replace(/^\\s*(?:[-•*]|\\d+[.)-])\\s*/, '').trim()).filter(t=>t!=='-').join('\\n')
  const separar = (texto:string) => texto.split(/\\r?\\n|;/).map(t=>t.replace(/^\\s*(?:[-•*]|\\d+[.)-])\\s*/, '').trim()).filter(Boolean)
  const importar = () => {
    const linhas = separar(textoEmLote)
    if(!linhas.length)return
    update(p=>({...p,condutas:[...p.condutas.filter(t=>t.trim()),...linhas]}))
    setTextoEmLote('');setMostrarLote(false)
  }
  const copiar = () => {
    const texto=formatar(todas)
    void navigator.clipboard.writeText(texto).catch(()=>{
      const el=document.createElement('textarea');el.value=texto;document.body.appendChild(el);el.select();document.execCommand('copy');el.remove()
    })
  }
  const iniciarEdicao = () => {setRascunho(formatar(todas));setEdicaoEmLote(true)}
  const salvarEdicao = () => {
    const linhas=separar(rascunho)
    // Preserva as condutas geradas automaticamente; edita somente as manuais.
    const automaticasAtuais=automaticas.map(t=>s.condutasEditadas?.[t]??t).filter(t=>t.trim())
    const manuais=linhas.filter(t=>!automaticasAtuais.includes(t))
    update(p=>({...p,condutas:manuais}))
    setEdicaoEmLote(false)
  }
  return (
    <Section index={9} title="Condutas">
      <div className="flex flex-wrap gap-2 pb-1">
        <button type="button" className="rounded-md border border-sky-700 bg-sky-600 px-3 py-1.5 text-xs font-bold text-white" onClick={()=>setMostrarLote(v=>!v)}>Colar várias condutas</button>
        <button type="button" className="rounded-md border border-emerald-700 bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white" onClick={copiar}>Copiar todas as condutas</button>
        <button type="button" className="rounded-md border px-3 py-1.5 text-xs font-bold" onClick={iniciarEdicao}>Editar lista inteira</button>
      </div>
      {mostrarLote&&<div className="mb-1 grid gap-1 rounded-md border border-sky-500/50 bg-sky-500/5 p-2"><label className="text-xs font-semibold" htmlFor="condutas-lote">Cole uma conduta por linha ou separadas por ponto e vírgula</label><textarea id="condutas-lote" value={textoEmLote} onChange={e=>setTextoEmLote(e.target.value)} rows={4} className="w-full rounded-md border bg-background p-2 text-sm" placeholder={'- Manter suporte intensivo\\n- Solicitar culturas'} /><button type="button" className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-bold text-white" onClick={importar} disabled={!textoEmLote.trim()}>Adicionar condutas</button></div>}
      {edicaoEmLote&&<div className="mb-1 grid gap-1 rounded-md border p-2"><label className="text-xs font-semibold" htmlFor="editar-condutas">Edite ou apague linhas. Condutas automáticas permanecem vinculadas aos dados clínicos.</label><textarea id="editar-condutas" value={rascunho} onChange={e=>setRascunho(e.target.value)} rows={Math.min(12,Math.max(4,todas.length))} className="w-full rounded-md border bg-background p-2 text-sm leading-5" /><div className="flex gap-2"><button type="button" className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white" onClick={salvarEdicao}>Salvar lista</button><button type="button" className="rounded-md border px-3 py-1.5 text-xs" onClick={()=>setEdicaoEmLote(false)}>Cancelar</button></div></div>}
      <div className="flex flex-col gap-0.5">
        {automaticas.map((texto,i)=>{
          const valor=s.condutasEditadas?.[texto]??texto
          if(!valor.trim())return null
          return <div key={texto} className="flex min-w-0 items-start gap-1"><span className="shrink-0 pt-1 text-sm font-semibold">-</span><div className="min-w-0 flex-1"><TextArea compact aria-label={'Editar conduta automática '+(i+1)} value={valor} onChange={v=>update(st=>({...st,condutasEditadas:{...st.condutasEditadas,[texto]:v}}))}/></div></div>
        })}
        {s.condutas.map((valor,i)=>valor.trim()?<div key={i} className="flex min-w-0 items-start gap-1"><span className="shrink-0 pt-1 text-sm font-semibold">-</span><textarea aria-label={'Conduta '+(i+1)} value={valor} rows={1} onChange={e=>update(p=>({...p,condutas:p.condutas.map((t,j)=>j===i?e.target.value.toLocaleUpperCase('pt-BR'):t)}))} onBlur={()=>update(p=>({...p,condutas:p.condutas.filter(t=>t.trim())}))} className="min-h-7 w-full min-w-0 flex-1 resize-y rounded-md border bg-background px-2 py-1 text-sm leading-5" /><button type="button" aria-label={'Remover conduta '+(i+1)} className="rounded-md border px-2 py-1 text-xs" onClick={()=>update(p=>({...p,condutas:p.condutas.filter((_,j)=>j!==i)}))}>×</button></div>:null)}
        <div className="flex min-w-0 items-center gap-1"><span className="shrink-0 text-sm">-</span><input aria-label="Nova conduta" value={novaConduta} onChange={e=>setNovaConduta(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(novaConduta.trim()){update(p=>({...p,condutas:[...p.condutas.filter(t=>t.trim()),novaConduta.trim().toLocaleUpperCase('pt-BR')]}));setNovaConduta('')}}}} placeholder="Nova conduta — Enter para adicionar" className="h-7 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm" /><button type="button" className="rounded-md border px-2 py-1 text-xs" onClick={()=>{if(novaConduta.trim()){update(p=>({...p,condutas:[...p.condutas.filter(t=>t.trim()),novaConduta.trim()]}));setNovaConduta('')}}}>Adicionar</button></div>
      </div>
    </Section>
  )
}
