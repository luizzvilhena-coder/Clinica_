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
  const [esp,setEsp]=useState<string>('Nefrologia')
  const [edit,setEdit]=useState<string|null>(null)
  const [rascunho,setRascunho]=useState({data:'',conduta:''})
  const adicionais=['Pneumologia','Neurocirurgia','Cirurgia Vascular','Cirurgia Cardíaca','Gastroenterologia','Hepatologia','Endocrinologia','Oncologia','Ortopedia','Psiquiatria','Geriatria','Nutrologia','Fonoaudiologia','Fisioterapia','Nutrição','Estomaterapia','Outra especialidade']
  const lista=Array.from(new Set([...ESPECIALIDADES,...adicionais]))
  const confirmadas=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  const abrir=(nome:string)=>{setEdit(nome);setRascunho({...{data:'',conduta:''},...(s.avaliacaoPreviaDetalhes?.[nome]||{})})}
  return <Section index={6} title="Avaliação prévia de especialistas">
    <div className="space-y-2 rounded-md border border-border p-2 text-xs">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <select className="min-w-0 rounded border bg-background px-2 py-1.5" value={esp} onChange={e=>setEsp(e.target.value)}>{lista.map(e=><option key={e}>{e}</option>)}</select>
        <button type="button" className="rounded bg-primary px-3 py-1.5 text-primary-foreground" onClick={()=>abrir(esp)}>+ Adicionar</button>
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
  const [catalogo,setCatalogo]=useState(false)
  const [nova,setNova]=useState('')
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
  ]
}

  const auto = computeAutoPendencias(s, hoje)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={8} title="Pendências">
      <div className="rounded-md border border-border p-2 space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Categoria"><select className="w-full rounded border bg-background p-1.5" value={categoria} onChange={e=>{setCategoria(e.target.value);setNova('')}}>{Object.keys(opcoes).map(k=><option key={k}>{k}</option>)}</select></Field>
          <Field label="Nova pendência"><select className="w-full rounded border bg-background p-1.5" value={nova} onChange={e=>setNova(e.target.value)}><option value="">Selecionar...</option>{opcoes[categoria].map(k=><option key={k}>{k}</option>)}</select></Field>
        </div>
        <button type="button" disabled={!nova} className="rounded border px-2 py-1" onClick={()=>{set({p6Pendencias:[...(s.p6Pendencias||[]),{id:String(Date.now()),nome:nova,detalhe:'',prazo:'',status:'Pendente'}]});setNova('')}}>+ Adicionar pendência</button>
        {(s.p6Pendencias||[]).map(p=><details key={p.id} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{p.nome} · {p.status}</summary><div className="mt-2 space-y-2"><Field label="Qual pendência?"><TextArea value={p.detalhe} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,detalhe:v}:x)})}/></Field><Field label="Prazo"><TextInput type="date" value={p.prazo} onChange={v=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,prazo:v}:x)})}/></Field><Field label="Status"><select className="w-full rounded border bg-background p-1.5" value={p.status} onChange={e=>set({p6Pendencias:(s.p6Pendencias||[]).map(x=>x.id===p.id?{...x,status:e.target.value}:x)})}>{['Pendente','Em andamento','Concluída'].map(k=><option key={k}>{k}</option>)}</select></Field><button type="button" className="rounded border px-2 py-1" onClick={()=>set({p6Pendencias:(s.p6Pendencias||[]).filter(x=>x.id!==p.id)})}>Remover</button></div></details>)}
        <button type="button" className="rounded border px-2 py-1" onClick={()=>setCatalogo(v=>!v)}>{catalogo?'Ocultar':'Mostrar'} catálogo anterior de pendências</button>
      </div>
      <ul className="grid grid-cols-2 gap-1 [&>li]:min-w-0">
        {PENDENCIAS.map((p) => {
          const ativa = isPendenciaAtiva(s, p, hoje)
          return (
            <li key={p} className={`flex min-w-0 flex-col rounded border border-border/50 p-1 ${!catalogo&&!ativa?"hidden":""}`}>
              <Checkbox
                checked={ativa}
                onChange={(v) =>
                  update((st) => ({
                    ...st,
                    pendencias: { ...st.pendencias, [p]: v },
                    checkout: v ? st.checkout : { ...st.checkout, [`pend:${p}`]: false },
                  }))
                }
              >
                {p}
                {auto[p] && <AutoTag />}
              </Checkbox>

              {ativa && p === 'Outras' && (<div className="pb-2 pl-8"><Field label="Qual pendência"><TextArea value={s.pendOutrasTexto ?? ''} onChange={(pendOutrasTexto) => set({ pendOutrasTexto })} compact /></Field></div>)}
              {ativa && p === 'Implantação de dispositivos' && (<div className="pb-2 pl-8"><Field label="Data programada"><TextInput type="date" value={s.implantacaoDispositivosData ?? ''} onChange={(implantacaoDispositivosData) => set({ implantacaoDispositivosData })} /></Field></div>)}
              {ativa && p === 'Encerrar/trocar/escalonar antibiótico' && (
                <div className="space-y-2 pb-3 pl-3">
                  <Field label="Selecione a conduta antibiótica">
                    <select aria-label="Conduta antibiótica" className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs" value={s.acaoAntibiotico || ''} onChange={(e) => set({ acaoAntibiotico: e.target.value as '' | 'Encerrar' | 'Trocar' | 'Escalonar' })}>
                      <option value="">Escolha uma opção</option>
                      <option value="Encerrar">Encerrar</option>
                      <option value="Trocar">Trocar</option>
                      <option value="Escalonar">Escalonar</option>
                    </select>
                  </Field>
                  {(s.acaoAntibiotico === 'Trocar' || s.acaoAntibiotico === 'Escalonar') && (
                    <div role="alert" className="rounded-md border-2 border-amber-400 bg-amber-100 p-2 text-xs font-bold text-amber-950">
                      ⚠ PREENCHER DISPENSAÇÃO DO ANTIBIÓTICO
                    </div>
                  )}
                  {finalizando.length > 0 && <Alert tone="danger">ATBs em acompanhamento: {finalizando.map(a => a.nome + ' (' + a.dias + ' dias)').join(', ')}</Alert>}
                </div>
              )}

              {ativa && p === 'Exame de imagem' && (
                <div className="pb-2 pl-8"><Field label="Qual exame de imagem"><TextInput value={s.pendImagem ?? ''} onChange={(pendImagem) => set({ pendImagem })} /></Field></div>
              )}
              {ativa && p === 'Resultado de laboratório' && (
                <div className="pb-2 pl-8"><Field label="Qual exame de laboratório"><TextInput value={s.pendLaboratorio ?? ''} onChange={(pendLaboratorio) => set({ pendLaboratorio })} /></Field></div>
              )}
              {ativa && p === 'Reacionar especialidade' && (
                <div className="pb-2 pl-8"><Field label="Qual especialidade"><TextInput value={s.pendEspecialidade ?? ''} onChange={(pendEspecialidade) => set({ pendEspecialidade })} /></Field></div>
              )}
              {ativa && p === 'Tomografia' && (
                <div className="pb-3 pl-8">
                  <Field label="Parte do corpo pendente">
                    <TextInput
                      value={s.pendTcRegiao}
                      onChange={(pendTcRegiao) => set({ pendTcRegiao })}
                      placeholder="Ex: Crânio, tórax..."
                    />
                  </Field>
                </div>
              )}

              {ativa && p === 'Coleta/Solicitação de cultura' && (
                <div className="pb-3 pl-8">
                  <Field label="Data da coleta"><TextInput type="date" value={s.culturaColetaData ?? ''} onChange={(culturaColetaData) => set({ culturaColetaData })} /></Field>
                  <Field label="Qual cultura">
                    <TextArea value={s.pendCultura} onChange={(pendCultura) => set({ pendCultura })} placeholder="Ex: Hemocultura, urocultura, secreção traqueal..." compact />
                  </Field>
                </div>
              )}

              {ativa && p === 'Resultado de cultura' && (
                <div className="grid gap-3 pb-3 pl-8 sm:grid-cols-2">
                  <Field label="Data da coleta"><TextInput type="date" value={s.culturaColetaData ?? ''} onChange={(culturaColetaData) => set({ culturaColetaData })} /></Field>
                  <Field label="Resultado da cultura"><TextArea value={s.resultadoCultura} onChange={(resultadoCultura) => set({ resultadoCultura })} placeholder="Descreva o resultado..." compact /></Field>
                </div>
              )}

              {ativa && p === 'Avaliação do especialista' && (
                <fieldset className="grid grid-cols-2 gap-1 pb-2 pl-8">
                  <legend className="mb-1 text-sm font-medium">Especialidades (selecione uma ou mais)</legend>
                  {ESPECIALIDADES.map((esp) => (
                    <Checkbox key={esp} checked={!!s.especialistas[esp]} onChange={(v) => update((st) => ({ ...st, especialistas: { ...st.especialistas, [esp]: v } }))}>
                      {esp}
                    </Checkbox>
                  ))}
                </fieldset>
              )}

              {ativa && p === 'Leito de enfermaria' && (
                <div className="pb-3 pl-8">
                  <Field label="Data solicitada da alta">
                    <TextInput type="date" value={s.altaEnfermariaData} onChange={(altaEnfermariaData) => set({ altaEnfermariaData })} />
                  </Field>
                </div>
              )}

              {ativa && p === 'Hemoderivados' && (
                <fieldset className="flex flex-col pb-2 pl-8">
                  <legend className="sr-only">Hemoderivados</legend>
                  {HEMODERIVADOS.map((h) => (
                    <Checkbox
                      key={h}
                      checked={!!s.hemoderivados[h]}
                      onChange={(v) => update((st) => ({ ...st, hemoderivados: { ...st.hemoderivados, [h]: v } }))}
                    >
                      {h}
                    </Checkbox>
                  ))}
                </fieldset>
              )}

              {ativa && p === 'Procedimentos' && (
                <div className="flex flex-col gap-3 pb-3 pl-8">
                  <Field label="Data do procedimento">
                    <TextInput type="date" value={s.procData} onChange={(procData) => set({ procData })} />
                  </Field>
                  <Field label="Qual procedimento">
                    <TextArea
                      value={s.procNome}
                      onChange={(procNome) => set({ procNome })}
                      placeholder="Ex: Traqueostomia, CVC..."
                    compact />
                  </Field>
                </div>
              )}


              {ativa && p === 'Implantação de dispositivos' && (
                <div className="pb-3 pl-8">
                  <Field label="Dispositivo / observação">
                    <TextArea value={s.implantacaoDispositivosTxt ?? ''} onChange={(implantacaoDispositivosTxt) => set({ implantacaoDispositivosTxt })} placeholder="Descreva o dispositivo a ser implantado..." compact />
                  </Field>
                </div>
              )}

              {ativa && p === 'Conferência familiar' && (
                <div className="pb-3 pl-8">
                  <Field label="Data da conferência">
                    <TextInput type="date" value={s.confFamData} onChange={(confFamData) => set({ confFamData })} />
                  </Field>
                </div>
              )}
            </li>
          )
        })}
      </ul>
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
    <Section index={10} title="Metas">
      <NumberedList wide items={s.metas} label="Meta" onChange={(i, v) => update((p) => ({ ...p, metas: setGrowingList(p.metas, i, v) }))} />
    </Section>
  )
}

export function Condutas({ s, update, setor = 'UTI' }: SectionProps & { setor?: string }) {
  const automaticas = condutasAutomaticas(s, setor)
  return (
    <Section index={9} title="Condutas">
      <div className="flex flex-col gap-1">
        {automaticas.map((texto, i) => (
          <div key={texto} className="flex w-full min-w-0 items-start gap-1">
            <span className="w-5 shrink-0 pt-2 text-right text-sm font-semibold text-primary">{i+1}.</span>
            <div className="min-h-10 min-w-0 flex-1 rounded-md border border-primary/30 bg-primary/5 px-2 py-1.5 text-sm leading-6">{texto}</div>
          </div>
        ))}
      </div>
      <NumberedList wide offset={automaticas.length} items={s.condutas} label="Conduta"
        onChange={(i, v) => update(p => ({...p, condutas: setGrowingList(p.condutas, i, v)}))} />
    </Section>
  )
}
