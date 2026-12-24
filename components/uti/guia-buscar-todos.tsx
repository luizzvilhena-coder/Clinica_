"use client";
import {opcoesPressaoArterialP6,rotuloPressaoArterialP6} from '@/lib/classificacao-vitais-p6';
import { previaAntibioticosAtuais, previaDieta, previaGasometria, previaProfilaxias, previasEspecialistas } from "@/lib/previas-clinicas";
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { setorTemPrescricaoP6, rotaSetor, rotuloLeitoP6 } from "@/lib/setores-p6";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import {
  CVC_LOCAIS,
  DIETAS,
  DVAS,
  MODOS_VM_P6,
  SEDATIVOS,
  glasgowTotal,
  prescricaoVisualAtual,
  atualizarPrescricaoManual,
  type Atb,
  type LeitoState,
} from "@/lib/uti";
import { currentLab, LAB_FIELDS, labTrend } from "@/lib/lab-history";
import type { SectionProps } from "./types";
import { Identificacao } from "./sections/identificacao";
import { Terapias, ProfilaxiasAtb } from "./sections/terapias";
import { Controles } from "./sections/controles";
import { Gasometria } from "./sections/gasometria";
import { Laboratorio } from "./sections/laboratorio";
import { ExamesImagem } from "./sections/exames-imagem";
import { Prescricao, PrescricaoResumo } from "./sections/prescricao";
import { AvaliacaoPreviaEspecialistas, Pendencias } from "./sections/problemas";
import { pendenciasVisiveisP6 } from "./pendencias-alertas-p6";

type Kind =
  | "atb"
  | "linhas"
  | "json"
  | "select"
  | "date"
  | "infusoes"
  | "ventilador"
  | "dispositivos"
  | "dieta"
  | "profilaxia"
  | "prescricao"
  | "lab"
  | "glasgow";
type Field = { label: string; chave: keyof LeitoState; tipo?: Kind };
type Topic = { id: string; label: string; fields: Field[] };
const T = (id: string, label: string, fields: Field[]): Topic => ({
  id,
  label,
  fields,
});

function dataPreview(data:string):string {
  if(!data)return ''
  if(/^\d{4}-\d{2}-\d{2}$/.test(data))return data.split('-').reverse().join('/')
  return data
}
function faixaPreview(valores:number[]):string {
  const xs=valores.filter(Number.isFinite)
  if(!xs.length)return ''
  const min=Math.min(...xs),max=Math.max(...xs)
  return min===max?String(min):String(min)+'–'+String(max)
}
function resumoTopico(s:LeitoState, topico:Topic):string {
  const id=topico.id
  if(id==='sedacao')return [s.sedoSim?'Sedação ativa':s.sedoStop?'STOP sedoanalgesia':'',s.rass?'RASS '+s.rass:'',glasgowTotal(s)!==null?'Glasgow '+glasgowTotal(s):''].filter(Boolean).join(' · ')||'Não informado'
  if(id==='suporte'){
    const vm=s.o2Sim&&(s.o2Interface==='iot'||s.o2Interface==='tqt'&&s.vmAcoplado),p=s.vmParametrosP6
    const parametros=vm&&p?[p.fio2&&'FiO₂ '+p.fio2+'%',p.peep&&'PEEP '+p.peep,p.volumeCorrente&&'VC '+p.volumeCorrente,p.frequencia&&'FR '+p.frequencia,p.pressaoSuporte&&'PS '+p.pressaoSuporte].filter(Boolean):[]
    return [s.o2Sim?(s.o2Interface||'Suporte de O₂ ativo'):'Ar ambiente',vm?'VM '+(s.vmModo||''):'',...parametros].filter(Boolean).join(' · ')||'Não informado'
  }
  if(id==='controles'){
    const snap=[...(s.p6ControlesHistorico||[])].sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0)||b.data.localeCompare(a.data))[0]
    const nums=(campo:'fcAfericoes'|'spo2Afericoes'|'tempAfericoes')=>(snap?.[campo]||[]).map(x=>Number(x.valor)).filter(Number.isFinite)
    const fc=faixaPreview(nums('fcAfericoes')),spo=faixaPreview(nums('spo2Afericoes')),temp=faixaPreview(nums('tempAfericoes'))
    const pas=faixaPreview((snap?.paAfericoes||[]).map(x=>Number(x.pas)).filter(Number.isFinite)),pad=faixaPreview((snap?.paAfericoes||[]).map(x=>Number(x.pad)).filter(Number.isFinite))
    const pa=pas&&pad?'PA '+pas+'/'+pad:(s.pa?'PA '+s.pa:'')
    const du=s.svdDebito||s.p6Integracoes?.diureseMl||'',tempo=s.p6Integracoes?.diureseHoras?' / '+s.p6Integracoes.diureseHoras+'h':''
    return [fc?'FC '+fc:(s.fc||''),pa,spo?'SpO₂ '+spo:(s.spo2?'SpO₂ '+s.spo2:''),temp?'T '+temp+' °C':(s.temp?'T '+s.temp+' °C':''),du?'DU '+du+tempo:'',s.balanco?'BH '+s.balanco:''].filter(Boolean).join(' · ').toLocaleUpperCase('pt-BR')||'Não informado'
  }
  if(id==='dieta')return previaDieta(s).join(' · ')||'Não informado'
  if(id==='gasometria')return previaGasometria(s)
  if(id==='profilaxias')return previaProfilaxias(s).join(' · ')
  if(id==='laboratorio'){
    const labs=currentLab(s),ordem=['hb','ht','leuco','plaquetas','creat','ureia','sodio','potassio','tgo','tgp','pas','amilase','gamaGt','pcr','inr','tp','ttpa'],mapa=new Map(LAB_FIELDS.map(([key,label])=>[key,label]))
    return ordem.filter(key=>labs[key as keyof typeof labs]).slice(0,9).map(key=>String(mapa.get(key as never)||key)+' '+labs[key as keyof typeof labs]).join(' · ')||'Não informado'
  }
  if(id==='imagem')return (s.examesImagem||[]).filter(x=>x?.tipo?.trim()||x?.laudo?.trim()).slice(-4).map(x=>[x.tipo||'Imagem',dataPreview(x.data)].filter(Boolean).join(' — ')).join(' · ')||'Não informado'
  if(id==='pendencias'){const itens=pendenciasVisiveisP6(s);return itens.length?itens.map(p=>p.nome).join(' · '):'Sem pendências ativas'}
  if(id==='prescricao')return prescricaoVisualAtual(s).filter(item=>item.texto?.trim()).length+' item(ns)'
  if(id==='atb-atual')return previaAntibioticosAtuais(s).join(' · ')||'Não informado'
  if(id==='atb-previo')return s.atbsPrev?.filter(a=>a.nome?.trim()).map(a=>a.nome.split(' — ')[0]).join(', ')||'Não informado'
  if(id==='dva')return DVAS.filter(d=>s.dva?.[d.k]?.on).map(d=>d.n).join(', ')||'Não informado'
  if(id==='dispositivos')return s.p6Integracoes?.dispositivos?.filter(d=>d.nome&&!d.retirado).map(d=>d.nome).join(', ')||'Não informado'
  if(id==='especialistas')return previasEspecialistas(s).join(' · ')||'Não informado'
  return topico.fields.map(f=>s[f.chave]).filter(v=>typeof v==='string'&&v.trim()).slice(0,2).join(' · ')||'Não informado'
}

const TOPICS: Topic[] = [
  T("identificacao", "Identificação", [
    { label: "Nome completo", chave: "nomeCompleto" },
    { label: "Iniciais", chave: "iniciais" },
    { label: "Prontuário", chave: "prontuario" },
    { label: "Hipótese diagnóstica", chave: "diag" },
    { label: "CID", chave: "cid" },
    { label: "Idade", chave: "idade" },
    { label: "Peso", chave: "peso" },
    { label: "Data de nascimento", chave: "dataNascimento", tipo: "date" },
    { label: "Sexo", chave: "sexo", tipo: "select" },
    { label: "Alergias", chave: "alergias", tipo: "linhas" },
    { label: "Antecedentes", chave: "antecedentes", tipo: "linhas" },
  ]),
  T("suporte", "Suporte de O₂ e ventilatório", [
    { label: "Suporte de O₂ ativo", chave: "o2Sim", tipo: "select" },
    { label: "Interface de O₂", chave: "o2Interface", tipo: "select" },
    { label: "Fluxo de O₂", chave: "o2Litros" },
    { label: "Via aérea / IOT / TQT", chave: "viaAereaImplante", tipo: "date" },
    {
      label: "Ventilação mecânica",
      chave: "vmParametrosP6",
      tipo: "ventilador",
    },
  ]),
  T("sedacao", "Sedação e avaliação neurológica", [
    { label: "Sedação ativa", chave: "sedoSim", tipo: "select" },
    { label: "Sedativos e infusões", chave: "sedo", tipo: "infusoes" },
    { label: "RASS", chave: "rass", tipo: "select" },
    { label: "BPS", chave: "bps", tipo: "select" },
    { label: "Glasgow ocular", chave: "glasgowOcular", tipo: "select" },
    { label: "Glasgow verbal", chave: "glasgowVerbal", tipo: "select" },
    { label: "Glasgow motora", chave: "glasgowMotora", tipo: "select" },
    { label: "Glasgow calculado", chave: "glasgowOcular", tipo: "glasgow" },
    { label: "Pupilas", chave: "pupilas", tipo: "select" },
    { label: "Descrição neurológica", chave: "neuroDescricao", tipo: "linhas" },
  ]),
  T("dva", "Drogas vasoativas", [
    { label: "DVA ativa", chave: "dvaSim", tipo: "select" },
    { label: "Drogas vasoativas e infusões", chave: "dva", tipo: "infusoes" },
    { label: "Lactato", chave: "lactato" },
    { label: "Perfusão / TEC", chave: "tec", tipo: "linhas" },
    { label: "STOP DVA?", chave: "dvaStop", tipo: "select" },
    { label: "Data do STOP DVA", chave: "dvaStopData", tipo: "date" },
  ]),
  T("dispositivos", "Dispositivos", [
    { label: "Dispositivos", chave: "p6Integracoes", tipo: "dispositivos" },
  ]),
  T("dieta", "Dieta e hidratação", [
    { label: "Via da dieta", chave: "dietaVia", tipo: "select" },
    { label: "Dieta", chave: "dietaTipo" },
    { label: "Vazão da dieta", chave: "dietaVazao" },
    { label: "Restrição hídrica", chave: "limiteHidrico24h" },
    { label: "Hidratação venosa", chave: "hidroVenosaSol", tipo: "select" },
    { label: "Volume / velocidade", chave: "hidroVenosaMlH" },
    { label: "Balanço hídrico", chave: "balanco" },
  ]),
  T("controles", "Controles e sinais vitais", [
    { label: "Frequência cardíaca", chave: "fc", tipo: "select" },
    { label: "Pressão arterial", chave: "pa", tipo: "select" },
    { label: "Temperatura máxima", chave: "temp" },
    { label: "Saturação", chave: "spo2" },
    { label: "Classificação da glicemia", chave: "glicemia", tipo: "select" },
    { label: "Glicemia (mg/dL)", chave: "glicemiaValor" },
    { label: "DU", chave: "svdDebito" },
    { label: "Balanço hídrico", chave: "balanco" },
    { label: "Evacuação", chave: "evac", tipo: "select" },
    { label: "Aspecto da evacuação", chave: "evacAspecto", tipo: "select" },
  ]),
  T("laboratorio", "Laboratório e culturas", [
    {
      label: "Resultados laboratoriais",
      chave: "outrosLaboratorios",
      tipo: "lab",
    },
  ]),
  T("gasometria", "Gasometria", []),
  T("atb-atual", "Antimicrobianos atuais", [
    { label: "Antimicrobianos atuais", chave: "atbs", tipo: "atb" },
  ]),
  T("atb-previo", "Antimicrobianos prévios", [
    { label: "Antimicrobianos prévios", chave: "atbsPrev", tipo: "atb" },
  ]),
  T("profilaxias", "Profilaxias", [
    { label: "TEV e proteção gástrica", chave: "tevTxt", tipo: "profilaxia" },
    { label: "Profilaxia mecânica", chave: "lamgTxt", tipo: "select" },
  ]),
  T("especialistas", TITULO_ESPECIALISTAS_P6, []),
  T("imagem", "Exames de imagem", []),
  T("pendencias", "Pendências", []),
  T("prescricao", "Prescrição", [
    { label: "Prescrição completa", chave: "prescManual", tipo: "prescricao" },
  ]),
];

const emptyAtb = (): Atb => ({
  nome: "",
  data: "",
  conc: "",
  vazao: "",
  fim: "",
  aprazamento: "",
});
const OPTIONS: Partial<
  Record<keyof LeitoState, { value: string; label: string }[]>
> = {
  sexo: [
    { value: "Masculino", label: "Masculino" },
    { value: "Feminino", label: "Feminino" },
  ],
  o2Sim: [
    { value: "false", label: "Não" },
    { value: "true", label: "Sim" },
  ],
  sedoSim: [
    { value: "false", label: "Não" },
    { value: "true", label: "Sim" },
  ],
  dvaSim: [
    { value: "false", label: "Não" },
    { value: "true", label: "Sim" },
  ],
  dvaStop: [
    { value: "false", label: "Não" },
    { value: "true", label: "Sim" },
  ],
  o2Interface: [
    { value: "Cateter Nasal", label: "Cateter nasal" },
    { value: "MNR", label: "Máscara não reinalante" },
    { value: "iot", label: "IOT" },
    { value: "tqt", label: "TQT" },
  ],
  dietaVia: DIETAS.map((value) => ({ value, label: value })),
  hidroVenosaSol: ["RL", "SF 0,9%", "SG 5%", "Albumina"].map((value) => ({
    value,
    label: value,
  })),
  fc: [
    "Normocárdico",
    "Taquicárdico",
    "Bradicárdico",
    "Picos taquicárdicos",
    "Picos bradicárdicos",
  ].map((value) => ({ value, label: value })),
  glicemia: [
    "Euglicêmico",
    "Hiperglicêmico",
    "Hipoglicêmico",
    "Sem registro de glicemias",
  ].map((value) => ({ value, label: value })),
  evac: [
    { value: "", label: "—" },
    { value: "sim", label: "Sim" },
    { value: "nao", label: "Não" },
  ],
  evacAspecto: ["Normais", "Diarreicas", "Sanguinolentas"].map((value) => ({
    value,
    label: value,
  })),
  rass: [
    "+4 Combativo",
    "+3 Muito Agitado",
    "+2 Agitado",
    "+1 Inquieto",
    "0 Alerta e Calmo",
    "-1 Sonolento",
    "-2 Sedação Leve",
    "-3 Sedação Moderada",
    "-4 Sedação Profunda",
    "-5 Não Desperta",
  ].map((value) => ({ value, label: value })),
  bps: ["3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map((value) => ({
    value,
    label: value,
  })),
  pupilas: [
    "Isocóricas e fotorreagentes",
    "Isocóricas e não fotorreagentes",
    "Anisocóricas e fotorreagentes",
    "Anisocóricas e não fotorreagentes",
    "Mióticas",
    "Midriáticas",
  ].map((value) => ({ value, label: value })),
  glasgowOcular: [
    ["4", "Espontânea"],
    ["3", "À voz"],
    ["2", "À pressão"],
    ["1", "Ausente"],
  ].map(([value, label]) => ({ value, label: `${value} — ${label}` })),
  glasgowVerbal: [
    ["5", "Orientado"],
    ["4", "Confuso"],
    ["3", "Palavras"],
    ["2", "Sons"],
    ["1", "Ausente"],
    ["T", "Intubado"],
  ].map(([value, label]) => ({ value, label: `${value} — ${label}` })),
  glasgowMotora: [
    ["6", "Obedece comandos"],
    ["5", "Localiza"],
    ["4", "Flexão normal"],
    ["3", "Flexão anormal"],
    ["2", "Extensão"],
    ["1", "Ausente"],
  ].map(([value, label]) => ({ value, label: `${value} — ${label}` })),
  sngAspecto: ["Livre", "Obstruída", "Com débito", "Sem débito"].map(
    (value) => ({ value, label: value }),
  ),
  svdAspecto: ["Límpida", "Concentrada", "Hemática", "Piúrica"].map(
    (value) => ({ value, label: value }),
  ),
  diureseSemSvd: [
    { value: "", label: "—" },
    { value: "anurico", label: "Anúrico" },
    { value: "fralda", label: "Fralda" },
  ],
  lamgTxt: [
    "Omeprazol 20 mg VO 24/24h",
    "Omeprazol 40 mg VO 24/24h",
    "Omeprazol 40 mg EV 24/24h",
    "Omeprazol 40 mg EV 12/12h",
    "Pantoprazol 40 mg EV 24/24h",
    "Pantoprazol 40 mg EV 12/12h",
  ].map((value) => ({ value, label: value })),
};

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex min-w-0 items-center gap-1 text-[9px] font-semibold leading-tight">
      <span className="max-w-[48%] shrink-0 truncate">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px] font-normal"
      >
        <option value="">—</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function GuiaBuscarTodos({
  aberta,
  onFechar,
  estados,
  paleta = "turquesa",
  hoje,
  hospital = "",
  profissional = "",
  escala = 100,
  setor = "UTI",
}: {
  aberta: boolean;
  onFechar: () => void;
  estados: Record<number, LeitoState>;
  paleta?: "turquesa" | "azul";
  hoje: string;
  hospital?: string;
  profissional?: string;
  escala?: number;
  setor?: string;
}) {
  const [dados, setDados] = useState<Record<number, LeitoState>>(estados),
    [topico, setTopico] = useState<Topic>(TOPICS[0]),
    [topicoSelecionado, setTopicoSelecionado] = useState(false),
    [topicoFoco, setTopicoFoco] = useState(0),
    [leitoFoco, setLeitoFoco] = useState(1),
    [leitoExpandido, setLeitoExpandido] = useState<number|null>(null),
    [modoNavegacao, setModoNavegacao] = useState<"topicos" | "leitos">("topicos"),
    [carregando, setCarregando] = useState(false),
    [erro, setErro] = useState(""),
    [montado, setMontado] = useState(false);
  const dadosRef = useRef(dados);
  dadosRef.current = dados;
  const revisaoLocalRef = useRef(0);
  const revisaoLeitoRef = useRef<Record<number, number>>({});
  const dialogRef = useRef<HTMLElement>(null);
  const gestoVoltarRef = useRef<{x:number;y:number}|null>(null);
  const voltarAosTopicos=()=>{
    gestoVoltarRef.current=null;
    setTopicoSelecionado(false);
    setLeitoExpandido(null);
    setModoNavegacao("topicos");
  };
  const inicioGesto=(e:React.TouchEvent<HTMLElement>)=>{
    if(!topicoSelecionado || (e.target as HTMLElement).closest('button,input,select,textarea,[role="slider"],[contenteditable="true"],[data-guia-scroll-horizontal]')){
      gestoVoltarRef.current=null;return;
    }
    const toque=e.changedTouches[0];
    gestoVoltarRef.current=toque?{x:toque.clientX,y:toque.clientY}:null;
  };
  const fimGesto=(e:React.TouchEvent<HTMLElement>)=>{
    const inicio=gestoVoltarRef.current;
    gestoVoltarRef.current=null;
    if(!inicio||!topicoSelecionado)return;
    const toque=e.changedTouches[0];
    if(!toque)return;
    const dx=toque.clientX-inicio.x,dy=toque.clientY-inicio.y;
    if(dx>=74&&Math.abs(dx)>=Math.abs(dy)*1.35)voltarAosTopicos();
  };
  useEffect(() => {
    setMontado(true);
  }, []);
  useEffect(() => {
    if (!aberta) return;
    setTopico(TOPICS[0]);
    setTopicoSelecionado(false);
    setLeitoExpandido(null);
    setTopicoFoco(0);
    setLeitoFoco(1);
    setModoNavegacao("topicos");
    window.requestAnimationFrame(() => dialogRef.current?.focus({ preventScroll: true }));
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberta]);
  useEffect(() => setDados((prev) => ({ ...prev, ...estados })), [estados]);
  useEffect(() => {
    if (!aberta) return;
    const onState = (event: Event) => {
      const detail = (
        event as CustomEvent<{ numero: number; dados: LeitoState }>
      ).detail;
      if (!detail?.numero || !detail.dados) return;
      revisaoLeitoRef.current[detail.numero] = ++revisaoLocalRef.current;
      setDados((prev) => ({ ...prev, [detail.numero]: detail.dados }));
    };
    window.addEventListener("uti:leito-state-updated", onState);
    return () => window.removeEventListener("uti:leito-state-updated", onState);
  }, [aberta]);
  const topics = setorTemPrescricaoP6(setor) ? TOPICS : TOPICS.filter(t => t.id !== 'prescricao');
  useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (e.key === "Enter" && dialogRef.current?.contains(alvo) && alvo?.closest('button:not([data-guia-topico-botao])')) return;
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setTopicoSelecionado(true);
        setLeitoExpandido(leitoFoco);
        setModoNavegacao("leitos");
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (topicoSelecionado) {
          setTopicoSelecionado(false);
          setModoNavegacao("topicos");
        } else onFechar();
        return;
      }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (modoNavegacao === "topicos") {
        const cols = 1;
        const atual = topicoFoco;
        const delta =
          e.key === "ArrowRight"
            ? 1
            : e.key === "ArrowLeft"
              ? -1
              : e.key === "ArrowDown"
                ? cols
                : -cols;
        const next = Math.min(topics.length - 1, Math.max(0, atual + delta));
        setTopicoFoco(next);
        setTopico(topics[next]);
        document.querySelector<HTMLElement>(`[data-guia-topico-botao="${topics[next].id}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      const cols = topico.id === 'prescricao' && window.matchMedia('(min-width: 768px)').matches ? 2 : 1;
      const atual = leitoFoco - 1;
      const delta =
        e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowLeft"
            ? -1
            : e.key === "ArrowDown"
              ? cols
              : -cols;
      const next = Math.abs(delta) === 1 ? (atual + delta + 10) % 10 + 1 : Math.min(9, Math.max(0, atual + delta)) + 1;
      setLeitoFoco(next);
      document
        .querySelector<HTMLElement>(`[data-guia-leito="${next}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [aberta, topicoFoco, leitoFoco, modoNavegacao, topicoSelecionado, topics, onFechar]);
  useEffect(() => {
    if (!aberta) return;
    let ativa = true;
    const revisaoAoIniciar = revisaoLocalRef.current;
    setCarregando(true);
    setErro("");
    fetch(rotaSetor("/api/leito?todos=1",setor), { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error("Não foi possível carregar os leitos");
        return await r.json();
      })
      .then((json) => {
        if (!ativa || !Array.isArray(json.leitos)) return;
        setDados((prev) => {
          const next = { ...prev };
          for (const row of json.leitos as Array<{
            numero: number;
            dados?: LeitoState;
          }>) {
            if (revisaoLeitoRef.current[row.numero] > revisaoAoIniciar) continue;
            if (estados[row.numero]) next[row.numero] = estados[row.numero];
            else if (row.dados) next[row.numero] = row.dados;
          }
          return next;
        });
      })
      .catch(
        (e) =>
          ativa &&
          setErro(
            e instanceof Error ? e.message : "Falha ao carregar os leitos",
          ),
      )
      .finally(() => ativa && setCarregando(false));
    return () => {
      ativa = false;
    };
  }, [aberta, estados]);
  const gravar = (n: number, key: keyof LeitoState, value: unknown) => {
    revisaoLeitoRef.current[n] = ++revisaoLocalRef.current;
    setDados((prev) => {
      const atual = prev[n];
      const proximo =
        key === "prescManual" && Array.isArray(value)
          ? atualizarPrescricaoManual(atual, value as string[])
          : ({ ...atual, [key]: value } as LeitoState);
      return { ...prev, [n]: proximo };
    });
    window.dispatchEvent(
      new CustomEvent("uti:guia-editar-leito", {
        detail: { numero: n, chave: key, valor: value },
      }),
    );
  };
  // Não criar formulários paralelos: renderizar diretamente o mesmo componente
  // do leito P6 e propagar a edição para o único estado clínico desse leito.
  const editarEspelho = (n:number, transformar:(atual:LeitoState)=>LeitoState) => {
    const atual=dadosRef.current[n];
    if(!atual)return;
    const proximo=transformar(atual);
    dadosRef.current={...dadosRef.current,[n]:proximo};
    revisaoLeitoRef.current[n]=++revisaoLocalRef.current;
    setDados(prev=>({...prev,[n]:proximo}));
    window.dispatchEvent(new CustomEvent("uti:guia-atualizar-leito",{
      detail:{numero:n,transformar}
    }));
  };
  const renderEspelho = (n:number, s:LeitoState):ReactNode => {
    const confirmarSalvamento:NonNullable<SectionProps['confirmarSalvamento']>=async confere=>{
      const limite=Date.now()+18000
      while(Date.now()<limite){
        try{
          const resposta=await fetch(rotaSetor('/api/leito?numero='+n,setor),{cache:'no-store'})
          if(resposta.ok){
            const banco=await resposta.json()
            if(banco?.dados&&confere(banco.dados as LeitoState))return true
          }
        }catch{}
        await new Promise<void>(resolve=>window.setTimeout(resolve,600))
      }
      return false
    }
    const props:SectionProps={
      s,
      hoje,
      numero:n,
      hospital,
      profissional,
      confirmarSalvamento,
      set:patch=>editarEspelho(n,atual=>({...atual,...patch})),
      update:fn=>editarEspelho(n,fn)
    };
    switch(topico.id){
      case "identificacao":return <Identificacao {...props} espelho/>;
      case "suporte":return <Terapias {...props} part="oxigenio"/>;
      case "sedacao":return <Terapias {...props} part="sedacao" espelho/>;
      case "dva":return <Terapias {...props} part="dva"/>;
      case "dispositivos":return <Terapias {...props} part="dispositivos"/>;
      case "dieta":return <Terapias {...props} part="dieta"/>;
      case "controles":return <Controles {...props}/>;
      case "especialistas":return <AvaliacaoPreviaEspecialistas {...props}/>;
      case "imagem":return <ExamesImagem {...props}/>;
      case "pendencias":return <Pendencias {...props}/>;
      case "gasometria":return <Gasometria {...props}/>;
      case "laboratorio":return <Laboratorio {...props}/>;
      case "atb-atual":return <div className="space-y-2" data-p6-acoes="bloco">
        <button type="button" className="min-h-10 rounded-md border border-emerald-600 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900" disabled={s.atbs.length>=10} onClick={()=>props.set({atbSim:true,confirmacoes:{...s.confirmacoes,atb:true},atbs:[...s.atbs,emptyAtb()]})} data-p6-acao="incluir">+ Adicionar antimicrobiano atual</button>
        <ProfilaxiasAtb {...props} part="atb-atual"/>
      </div>;
      case "atb-previo":return <div className="space-y-2">
        <button type="button" className="min-h-10 rounded-md border border-amber-600 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900" disabled={s.atbsPrev.length>=10} onClick={()=>props.set({atbPrevSim:true,confirmacoes:{...s.confirmacoes,atbPrev:true},atbsPrev:[...s.atbsPrev,emptyAtb()]})} data-p6-acao="incluir">+ Adicionar antimicrobiano prévio</button>
        <ProfilaxiasAtb {...props} part="atb-previo"/>
      </div>;
      case "profilaxias":return <ProfilaxiasAtb {...props} part="profilaxias"/>;
      // Usa exatamente o componente da prescrição do tópico principal,
      // com a mesma lista compacta e controles de edição que abrem sob demanda.
      // Não manter um editor de medicamentos paralelo no Resumo por tópico.
      case "prescricao":return <PrescricaoResumo {...props}/>;
      default:return null;
    }
  };
  const setNested = (
    n: number,
    key: keyof LeitoState,
    sub: string,
    value: unknown,
  ) => {
    const s = dados[n];
    gravar(n, key, {
      ...((s?.[key] as Record<string, unknown>) || {}),
      [sub]: value,
    });
  };
  const renderInfusoes = (n: number, s: LeitoState, f: Field) => {
    const isDva = f.chave === "dva";
    const list = isDva ? DVAS : SEDATIVOS;
    const obj =
      (s[f.chave] as
        | Record<string, { on?: boolean; conc?: string; vazao?: string }>
        | undefined) || {};
    const ativos = list.filter((x) => obj[x.k]?.on);
    if (isDva && !s.dvaSim && ativos.length === 0) return null;
    return (
      <details
        key={String(f.chave)}
        className={
          "col-span-2 border border-border/80 bg-muted/20 p-1 " +
          (isDva ? "p6-ir-dva-infusoes" : "p6-ir-sedacao-infusoes")
        }
      >
        <summary className="cursor-pointer text-[9px] font-bold">
          {f.label}:{" "}
          {ativos.length
            ? ativos.map((x) => (
                <span key={x.k} className="p6-ir-drug-chip">
                  {x.n}
                </span>
              ))
            : "nenhuma selecionada"}
        </summary>
        <div className="mt-1">
          <select
            className="h-6 w-full border bg-background px-1 text-[9px]"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value)
                setNested(n, f.chave, e.target.value, {
                  on: true,
                  conc: obj[e.target.value]?.conc || "",
                  vazao: obj[e.target.value]?.vazao || "",
                });
            }}
          >
            <option value="">Selecionar medicação…</option>
            {list.map((x) => (
              <option key={x.k} value={x.k}>
                {x.n}
              </option>
            ))}
          </select>
          {ativos.map((x) => (
            <div
              key={x.k}
              className="p6-ir-drug-row mt-1 grid grid-cols-3 gap-1"
            >
              <span className="flex items-center text-[9px] font-semibold">
                {x.n}
              </span>
              <input
                defaultValue={obj[x.k]?.conc || ""}
                placeholder="Concentração"
                className="h-6 min-w-0 border bg-background px-1 text-[9px]"
                onBlur={(e) =>
                  setNested(n, f.chave, x.k, {
                    ...obj[x.k],
                    on: true,
                    conc: e.target.value,
                  })
                }
              />
              <input
                defaultValue={obj[x.k]?.vazao || ""}
                placeholder="Vazão"
                className="h-6 min-w-0 border bg-background px-1 text-[9px]"
                onBlur={(e) =>
                  setNested(n, f.chave, x.k, {
                    ...obj[x.k],
                    on: true,
                    vazao: e.target.value,
                  })
                }
              />
            </div>
          ))}
        </div>
      </details>
    );
  };
  const renderVentilador = (n: number, s: LeitoState, f: Field) => {
    const p = (s.vmParametrosP6 || {}) as Record<string, string>;
    const defs: [string, string, string][] = [
      ["fio2", "FiO₂", "%"],
      ["peep", "PEEP", "cmH₂O"],
      ["volumeCorrente", "VC", "mL"],
      ["frequencia", "FR", "irpm"],
      ["pressaoSuporte", "PS", "cmH₂O"],
      ["pressaoInspiratoria", "Pinsp", "cmH₂O"],
      ["pressaoPico", "PIP", "cmH₂O"],
      ["pressaoPlato", "Pplat", "cmH₂O"],
      ["relacaoIE", "I:E", ""],
      ["volumeMinuto", "VM", "L/min"],
    ];
    const preenchidos = defs.filter(([k]) => p[k]);
    return (
      <details
        key={String(f.chave)}
        className="p6-ir-dispositivos col-span-2 border border-border/80 bg-muted/20 p-1"
      >
        <summary className="cursor-pointer text-[9px] font-bold">
          Ventilação: {s.vmModo || "modo não informado"}
          {preenchidos.length
            ? " · " +
              preenchidos
                .map(([k, l, u]) => l + " " + p[k] + (u ? " " + u : ""))
                .join(" · ")
            : ""}
        </summary>
        <div className="mt-1 grid grid-cols-2 gap-1">
          <SelectField
            label="Modo"
            value={s.vmModo || ""}
            options={MODOS_VM_P6.map((value) => ({ value, label: value }))}
            onChange={(v) => gravar(n, "vmModo", v)}
          />
          {defs.map(([k, l, u]) => (
            <label
              key={k}
              className="flex items-center gap-1 text-[9px] font-semibold"
            >
              <span>
                {l}
                {u && ` (${u})`}
              </span>
              <input
                defaultValue={p[k] || ""}
                className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px] font-normal"
                onBlur={(e) =>
                  gravar(n, "vmParametrosP6", { ...p, [k]: e.target.value })
                }
              />
            </label>
          ))}
        </div>
      </details>
    );
  };
  const renderDispositivos = (n: number, s: LeitoState, f: Field) => {
    const active = [
      s.cvcSim && "CVC",
      s.svdSim && "SVD",
      s.sngSim && "SNG",
      s.drenoSim && "Dreno",
      s.hdSim && "HD",
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <details
        key={String(f.chave)}
        className="col-span-2 border border-border/80 bg-muted/20 p-1"
      >
        <summary className="cursor-pointer text-[9px] font-bold">
          Dispositivos: {active || "nenhum selecionado"}
        </summary>
        <div className="mt-1 grid grid-cols-2 gap-1">
          <SelectField
            label="CVC"
            value={s.cvcSim ? "sim" : "nao"}
            options={[
              { value: "nao", label: "Não" },
              { value: "sim", label: "Sim" },
            ]}
            onChange={(v) => gravar(n, "cvcSim", v === "sim")}
          />
          {s.cvcSim && (
            <>
              <SelectField
                label="Local CVC"
                value={s.cvcTxt || ""}
                options={CVC_LOCAIS.map((value) => ({ value, label: value }))}
                onChange={(v) => gravar(n, "cvcTxt", v)}
              />
              <label className="flex items-center gap-1 text-[9px]">
                Data
                <input
                  type="date"
                  defaultValue={s.cvcImplante || ""}
                  className="h-6 min-w-0 flex-1 border bg-background px-1"
                  onBlur={(e) => gravar(n, "cvcImplante", e.target.value)}
                />
              </label>
            </>
          )}
          <SelectField
            label="SVD"
            value={s.svdSim ? "sim" : "nao"}
            options={[
              { value: "nao", label: "Não" },
              { value: "sim", label: "Sim" },
            ]}
            onChange={(v) => gravar(n, "svdSim", v === "sim")}
          />
          {s.svdSim && (
            <SelectField
              label="Aspecto SVD"
              value={s.svdAspecto || ""}
              options={OPTIONS.svdAspecto || []}
              onChange={(v) => gravar(n, "svdAspecto", v)}
            />
          )}
          <SelectField
            label="SNG"
            value={s.sngSim ? "sim" : "nao"}
            options={[
              { value: "nao", label: "Não" },
              { value: "sim", label: "Sim" },
            ]}
            onChange={(v) => gravar(n, "sngSim", v === "sim")}
          />
          {s.sngSim && (
            <SelectField
              label="Aspecto SNG"
              value={s.sngAspecto || ""}
              options={OPTIONS.sngAspecto || []}
              onChange={(v) => gravar(n, "sngAspecto", v)}
            />
          )}
          <SelectField
            label="Dreno"
            value={s.drenoSim ? "sim" : "nao"}
            options={[
              { value: "nao", label: "Não" },
              { value: "sim", label: "Sim" },
            ]}
            onChange={(v) => gravar(n, "drenoSim", v === "sim")}
          />
          <SelectField
            label="Hemodiálise"
            value={s.hdSim ? "sim" : "nao"}
            options={[
              { value: "nao", label: "Não" },
              { value: "sim", label: "Sim" },
            ]}
            onChange={(v) => gravar(n, "hdSim", v === "sim")}
          />
        </div>
      </details>
    );
  };
  const renderDieta = (n: number, s: LeitoState, f: Field) => (
    <details
      key={String(f.chave)}
      className="col-span-2 border border-border/80 bg-muted/20 p-1"
    >
      <summary className="cursor-pointer text-[9px] font-bold">
        Dieta e hidratação: {s.dietaVia || "não selecionada"}
        {s.hidroVenosaSol ? " · " + s.hidroVenosaSol : ""}
      </summary>
      <div className="mt-1 grid grid-cols-2 gap-1">
        <SelectField
          label="Via da dieta"
          value={s.dietaVia || ""}
          options={DIETAS.map((value) => ({ value, label: value }))}
          onChange={(v) => gravar(n, "dietaVia", v)}
        />
        <label className="flex items-center gap-1 text-[9px] font-semibold">
          <span>Dieta</span>
          <input
            defaultValue={s.dietaTipo || ""}
            className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px]"
            onBlur={(e) => gravar(n, "dietaTipo", e.target.value)}
          />
        </label>
        <label className="flex items-center gap-1 text-[9px] font-semibold">
          <span>Vazão</span>
          <input
            defaultValue={s.dietaVazao || ""}
            className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px]"
            onBlur={(e) => gravar(n, "dietaVazao", e.target.value)}
          />
        </label>
        <SelectField
          label="Hidratação"
          value={s.hidroVenosaSol || ""}
          options={["RL", "SF 0,9%", "SG 5%", "Albumina"].map((value) => ({
            value,
            label: value,
          }))}
          onChange={(v) => gravar(n, "hidroVenosaSol", v)}
        />
        <label className="flex items-center gap-1 text-[9px] font-semibold">
          <span>mL/h</span>
          <input
            defaultValue={s.hidroVenosaMlH || ""}
            className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px]"
            onBlur={(e) => gravar(n, "hidroVenosaMlH", e.target.value)}
          />
        </label>
        <label className="flex items-center gap-1 text-[9px] font-semibold">
          <span>Restrição</span>
          <input
            defaultValue={s.limiteHidrico24h || ""}
            className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px]"
            onBlur={(e) => gravar(n, "limiteHidrico24h", e.target.value)}
          />
        </label>
        <label className="col-span-2 flex items-center gap-1 text-[9px] font-semibold">
          <span>Balanço hídrico</span>
          <input
            defaultValue={s.balanco || ""}
            className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px]"
            onBlur={(e) => gravar(n, "balanco", e.target.value)}
          />
        </label>
      </div>
    </details>
  );
  const renderProfilaxia = (n: number, s: LeitoState, f: Field) =>
    f.chave === "tevTxt" ? (
      <details
        key={String(f.chave)}
        className="col-span-2 border border-border/80 bg-muted/20 p-1"
      >
        <summary className="cursor-pointer text-[9px] font-bold">
          TEV: {s.tevTxt || "não selecionada"}
        </summary>
        <div className="mt-1">
          <SelectField
            label="TEV"
            value={s.tevTxt || ""}
            options={[
              "Enoxaparina 40 mg SC 24/24h — profilática",
              "Enoxaparina 1 mg/kg SC 12/12h — terapêutica",
              "Heparina não fracionada 5.000 UI SC 12/12h — profilática",
              "Heparina não fracionada EV contínua — terapêutica",
            ].map((value) => ({ value, label: value }))}
            onChange={(v) => {
              gravar(n, "tevTxt", v);
              gravar(n, "tevSim", !!v);
            }}
          />
        </div>
      </details>
    ) : (
      <SelectField
        key={String(f.chave)}
        label="LAMG"
        value={s.lamgTxt || ""}
        options={OPTIONS.lamgTxt || []}
        onChange={(v) => {
          gravar(n, "lamgTxt", v);
          gravar(n, "lamgSim", !!v);
        }}
      />
    );
  const renderField = (n: number, s: LeitoState, f: Field): ReactNode => {
    const raw = s[f.chave];
    if (f.tipo === "glasgow") {
      const total = s.glasgowVerbal === "T"
        ? s.glasgowOcular && s.glasgowMotora
          ? `${Number(s.glasgowOcular) + Number(s.glasgowMotora)}T (O${s.glasgowOcular}+M${s.glasgowMotora})`
          : "--T"
        : String(glasgowTotal(s) ?? "--");
      return <div key={`${String(f.chave)}-total`} className="col-span-2 flex items-center justify-between border-2 border-violet-300/80 bg-violet-50 px-2 py-1.5 text-xs font-bold text-violet-900 dark:border-violet-800/80 dark:bg-violet-950/30 dark:text-violet-100"><span>{f.label}</span><strong className="text-sm tabular-nums">{total}</strong></div>;
    }
    if (f.tipo === "atb") {
      const arr = (raw as Atb[] | undefined) || [];
      const prev = f.chave === "atbsPrev";
      return <div key={String(f.chave)} className="col-span-2 border border-border/80 bg-muted/20 p-1"><p className="mb-1 text-[9px] font-bold uppercase text-primary">{f.label}</p>{arr.map((a, j) => <div key={j} className="mb-1 grid grid-cols-2 gap-1"><input defaultValue={prev?a.nome:a.nome.split(' — ')[0]} placeholder="Antimicrobiano" className="h-6 min-w-0 border bg-background px-1 text-[10px] uppercase" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, nome: e.target.value.toLocaleUpperCase('pt-BR') } : x))}/><input defaultValue={a.data || ''} type="date" title="Data de início" className="h-6 min-w-0 border bg-background px-1 text-[9px]" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, data: e.target.value } : x))}/>{prev&&<input defaultValue={a.fim || ''} type="date" title="Data de finalização" className="col-span-2 h-6 border bg-background px-1 text-[9px]" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, fim: e.target.value } : x))}/>}</div>)}<button type="button" className="border px-1 py-0.5 text-[9px]" onClick={() => gravar(n, f.chave, [...arr, { nome: '', data: '', conc: '', vazao: '', fim: '', aprazamento: '' }])} data-p6-acao="incluir">+ Adicionar</button></div>;
    }
    if (f.tipo === "lab") {
      const parsed = currentLab(s);
      const latest = [...(s.labHistory || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
      const values = { ...(latest?.values || {}), ...parsed };
      const entries = LAB_FIELDS.filter(([key]) => values[key]).map(([key, label]) => ({ key, label:key==='sorologias'?'':label, value: values[key]! }));
      return <div key={String(f.chave)} className="col-span-2 border border-border/80 bg-muted/20 p-2"><p className="mb-1.5 text-xs font-bold uppercase text-primary">{f.label}</p>{entries.length ? <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-4">{entries.map(item => <div key={item.key} className="flex items-center justify-between gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="font-bold">{item.label||item.value}</span><strong className="text-sm tabular-nums">{item.label?item.value:''}</strong></div>)}</div> : <p className="text-xs text-muted-foreground">Nenhum resultado preenchido.</p>}</div>;
    }
    if (f.tipo === "infusoes") return renderInfusoes(n, s, f);
    if (f.tipo === "ventilador") return renderVentilador(n, s, f);
    if (f.tipo === "dispositivos") return renderDispositivos(n, s, f);
    if (f.tipo === "dieta") return renderDieta(n, s, f);
    if (f.tipo === "profilaxia") return renderProfilaxia(n, s, f);
    if (f.tipo === "prescricao") {
      const automaticos = prescricaoVisualAtual(s).filter(item => item.origem === 'topico');
      const manuais = s.prescManual?.length ? s.prescManual : [''];
      return <div key={String(f.chave)} className="col-span-2 border-2 border-primary/20 bg-muted/20 p-2"><p className="mb-1.5 text-xs font-bold uppercase text-primary">{f.label}</p><div className="grid gap-1.5">{automaticos.map((item, i) => <div key={`auto-${item.sourceText || i}`} className="flex min-w-0 items-center gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="w-5 shrink-0 text-right font-bold tabular-nums text-primary">{i + 1}.</span><span className="min-w-0 flex-1 font-semibold uppercase">{item.texto}</span></div>)}{manuais.map((texto, i) => <div key={`manual-${i}`} className="flex min-w-0 items-center gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="w-5 shrink-0 text-right font-bold tabular-nums text-primary">{automaticos.length + i + 1}.</span><input data-guia-prescricao-manual={i} value={texto} aria-label={`Item manual de prescrição ${i + 1}`} placeholder="Digite a medicação" className="h-8 min-w-0 flex-1 border bg-background px-2 text-xs uppercase" onChange={e => gravar(n, 'prescManual', manuais.map((valor, j) => j === i ? e.target.value.toLocaleUpperCase('pt-BR') : valor))}/></div>)}</div><button type="button" className="mt-2 border-2 border-primary/30 px-2 py-1 text-xs font-bold text-primary" onClick={() => {const indice=manuais[manuais.length-1]?.trim()?manuais.length:manuais.length-1;if(indice===manuais.length)gravar(n, 'prescManual', [...manuais, '']);window.requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-guia-leito="${n}"] [data-guia-prescricao-manual="${indice}"]`)?.focus())}} data-p6-acao="incluir">+ Adicionar item</button></div>;
    }
    if (f.tipo === "select") {
      const opts = f.chave==='pa'?opcoesPressaoArterialP6(s.sexo==='Feminino').map(value=>({value,label:value})):OPTIONS[f.chave] || [];
      const rawValue = typeof raw === "boolean" ? String(raw) : typeof raw === "string" ? raw : "";
      const value = f.chave==='pa'?rotuloPressaoArterialP6(rawValue).replace(/^(Normotens|Hipotens|Hipertens)[oa]$/i,(_,base)=>base+(s.sexo==='Feminino'?'a':'o')):rawValue;
      const booleanField = f.chave === 'o2Sim' || f.chave === 'sedoSim' || f.chave === 'dvaSim' || f.chave === 'dvaStop';
      return <SelectField key={String(f.chave)} label={f.label} value={value} options={opts} onChange={v => gravar(n, f.chave, booleanField ? v === 'true' : v)} />;
    }
    if (f.tipo === "date") {
      if (f.chave === 'dvaStopData' && !s.dvaStop) return null;
      return <label key={String(f.chave)} className="flex items-center gap-1 text-[9px] font-semibold"><span className="max-w-[48%] shrink-0 truncate">{f.label}</span><input type="date" defaultValue={typeof raw === 'string' ? raw : ''} onBlur={e => gravar(n, f.chave, e.target.value)} className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px] font-normal" /></label>;
    }
    if (f.tipo === "json") return <label key={String(f.chave)} className="block min-w-0 text-[9px] font-semibold">{f.label}<textarea rows={1} defaultValue={raw == null ? '' : JSON.stringify(raw)} onBlur={e => { try { gravar(n, f.chave, e.target.value.trim() ? JSON.parse(e.target.value) : {}); } catch { window.alert('JSON inválido em ' + f.label + '.'); } }} className="mt-0.5 min-h-7 w-full border bg-background p-1 font-mono text-[9px] font-normal" /></label>;
    const value = Array.isArray(raw) ? (raw as string[]).join('\n') : typeof raw === 'string' ? raw : '';
    const displayLabel = f.chave === 'svdDebito' ? 'DU' : f.label;
    const periodoDU = f.chave === 'svdDebito' && s.p6Integracoes?.diureseHoras ? ` / ${s.p6Integracoes.diureseHoras}h` : '';
    if (f.tipo === "linhas") return <label key={String(f.chave)} className="col-span-2 block text-[9px] font-semibold">{displayLabel}<textarea rows={2} defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value ? e.target.value.split('\n') : [])} className="mt-0.5 min-h-9 w-full resize-y border bg-background p-1 text-[10px] font-normal leading-tight" /></label>;
    return <label key={String(f.chave)} className="flex min-w-0 items-center gap-1 text-[9px] font-semibold"><span className="max-w-[48%] shrink-0 truncate">{displayLabel}{periodoDU}</span><input defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value)} className="h-6 min-w-0 flex-1 border bg-background px-1 text-[10px] font-normal" /></label>;
  };
  if (!aberta || !montado) return null;
  return createPortal(
    <div
      className={
        "p6-resumo-topicos-overlay " +
        (paleta === "azul" ? "p6-ir-para-azul " : "p6-ir-para-turquesa ") +
        "fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-1.5 sm:p-3"
      }
      onClick={onFechar}
    >
      <style>{`
        /* A escala é aplicada somente à visualização espelhada do IR PARA.
           Os componentes e os campos do leito original permanecem intactos. */
        @media (max-width: 767px) {
          .p6-ir-para .p6-ir-espelho {
            /* Dar prioridade à legibilidade do conteúdo clínico no celular.
               Zoom 0.56 (antes 0.4255) e largura inversa mantêm o encaixe. */
            zoom: 0.56;
            width: 178.5715%;
            max-width: none;
          }
          .p6-ir-para .p6-ir-espelho :is(input, select, textarea, label, span, p, button) {
            line-height: 1.2;
          }
          .p6-ir-para [data-guia-leito] {overflow: hidden;}
          .p6-ir-para .p6-ir-espelho {overflow-x: clip;}
          .p6-ir-para .p6-ir-espelho * {min-width: 0; box-sizing: border-box;}
          .p6-ir-para .p6-ir-espelho .p6-identificacao-espelho input[type="number"] {padding-inline: 2px; font-size: calc(11px * var(--p6-fator-fonte, 1));}
          .p6-ir-para .p6-ir-espelho .p6-identificacao-espelho input[type="date"] {padding-inline: 1px; font-size: calc(10px * var(--p6-fator-fonte, 1));}
          .p6-ir-para .p6-ir-espelho .p6-identificacao-espelho label {overflow-wrap: anywhere;}
          .p6-ir-para [data-guia-topico="sedacao"] .p6-ir-espelho .grid-cols-1 > * {max-width: 100%;}
          .p6-ir-para .p6-ir-espelho textarea {max-width: 100%; resize: vertical;}
          .p6-ir-para .p6-ir-espelho select {max-width: 100%;}
          .p6-ir-para .p6-ir-espelho .min-w-max {min-width: 0;}
          .p6-ir-para .p6-ir-espelho .w-max {width: 100%;}
          .p6-ir-para .p6-ir-espelho .whitespace-nowrap {white-space: normal; overflow-wrap: anywhere;}
          /* Nenhuma linha/coluna interna pode impor largura maior que seu leito. */
          .p6-ir-para .p6-ir-espelho :is(.grid, .flex, .flex-1, .flex-auto, .w-full, .min-w-full, section, fieldset, label) {
            min-width: 0 !important;
            max-width: 100%;
          }
          .p6-ir-para .p6-ir-espelho .grid {
            grid-auto-columns: minmax(0, 1fr);
          }
          .p6-ir-para .p6-ir-espelho :is(input, select, textarea) {
            min-width: 0 !important;
            max-width: 100% !important;
            box-sizing: border-box;
          }
          /* IR PARA: medida natural do conteúdo, não colunas em percentuais.
             Nos formulários, cada campo usa somente os caracteres necessários.
             Grupos maiores podem quebrar de linha sem esconder informação. */
          .p6-ir-para .p6-ir-espelho .grid:has(> label) {
            display: flex !important;
            flex-wrap: wrap !important;
            align-items: flex-start;
            justify-content: flex-start !important;
            gap: 3px !important;
          }
          .p6-ir-para .p6-ir-espelho .grid:has(> label) > label {
            flex: 0 1 auto !important;
            width: fit-content !important;
            max-width: 100% !important;
            min-width: 0 !important;
          }
          .p6-ir-para .p6-ir-espelho .grid:has(> label) > div {
            flex: 0 1 auto;
            max-width: 100%;
            min-width: 0;
          }
          /* Campos numéricos: 6 a 9 caracteres legíveis, com folga para
             valores como 100%, 36,5, 120/80 e doses; não 20-30 espaços. */
          .p6-ir-para .p6-ir-espelho input[type="number"],
          .p6-ir-para .p6-ir-espelho input[inputmode="decimal"] {
            width: 8ch !important;
            min-width: 5ch !important;
            max-width: 100% !important;
            padding-inline: 2px !important;
          }
          .p6-ir-para .p6-ir-espelho input[type="date"] {
            width: 16ch !important;
            max-width: 100% !important;
            padding-inline: 1px !important;
          }
          /* Caixas de seleção usam seu comprimento natural, limitado ao
             espaço de um campo clínico; nunca uma coluna inteira vazia. */
          .p6-ir-para .p6-ir-espelho select {
            width: max-content !important;
            max-width: min(100%, 23ch) !important;
            min-width: 7ch !important;
            padding-left: 3px !important;
            padding-right: 16px !important;
            background-position: right 2px center !important;
          }
          .p6-ir-para .p6-ir-espelho input[type="text"] {
            width: min(24ch, 100%) !important;
            max-width: 100% !important;
          }
          /* Campos narrativos precisam caber por inteiro e usam a linha,
             ao contrário dos campos curtos de número ou escolha. */
          .p6-ir-para .p6-ir-espelho textarea {
            width: 100% !important;
            max-width: 100% !important;
          }
          .p6-ir-para .p6-ir-espelho label:has(> textarea),
          .p6-ir-para .p6-ir-espelho label:has(> div > textarea) {
            flex: 1 1 26ch !important;
          }
          /* Sinais vitais: FC, PAM, temperatura, FR e SpO2 podem ficar
             juntos na mesma linha, seguindo a largura real de cada campo. */
          .p6-ir-para .p6-ir-espelho .p6-vitals-form,
          .p6-ir-para .p6-ir-espelho .p6-lower-controls {
            display: flex !important;
            flex-wrap: wrap !important;
            align-items: flex-start !important;
            justify-content: flex-start !important;
            gap: 4px !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label,
          .p6-ir-para .p6-ir-espelho .p6-lower-controls > label,
          .p6-ir-para .p6-ir-espelho .p6-lower-controls > div {
            flex: 0 1 auto !important;
            width: fit-content !important;
            max-width: 100% !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label:nth-child(1),
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label:nth-child(2) {
            width: 19ch !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label:nth-child(3) {
            width: 18ch !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label:nth-child(4) {
            width: 14ch !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label:nth-child(5) {
            width: 9ch !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label > .grid,
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label > div.grid,
          .p6-ir-para .p6-ir-espelho .p6-lower-controls label > .grid {
            display: flex !important;
            flex-wrap: nowrap !important;
            justify-content: flex-start !important;
            gap: 2px !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label > div.grid > *,
          .p6-ir-para .p6-ir-espelho .p6-lower-controls label > div.grid > * {
            min-width: 0 !important;
            flex: 1 1 0 !important;
          }
          .p6-ir-para .p6-ir-espelho .p6-vitals-form > label input[type="number"],
          .p6-ir-para .p6-ir-espelho .p6-lower-controls > label input[type="number"] {
            width: 100% !important;
            min-width: 0 !important;
          }
          /* Alguns componentes aplicam w-full a divs internas: o texto
             longo mantém toda a largura; controles curtos não herdam isso. */
          .p6-ir-para .p6-ir-espelho .grid:has(> label) > label input:not([type="number"]):not([type="date"]):not([type="checkbox"]):not([type="radio"]) {
            max-width: 100% !important;
          }
          .p6-ir-para .p6-ir-espelho :is(.overflow-x-auto, .overflow-auto) {
            max-width: 100%;
          }
          .p6-ir-para .p6-ir-espelho :is(.space-y-1, .space-y-2, .space-y-3, .space-y-4) > * + * {
            margin-top: 2px;
          }
          .p6-ir-para .p6-ir-espelho :is(.gap-2, .gap-3, .gap-4) {
            gap: 3px;
          }
          .p6-ir-para .p6-ir-espelho :is(.p-2, .p-3, .p-4) {
            padding: 4px;
          }
          .p6-ir-para [data-guia-topico-botao] {
            min-height: 27px;
            padding: 3px 5px;
            font-size: calc(10px * var(--p6-fator-fonte, 1));
            line-height: 1.1;
          }
          .p6-ir-para .p6-ir-espelho .space-y-3 > * + *,
          .p6-ir-para .p6-ir-espelho .space-y-2 > * + * {
            margin-top: 3px;
          }
          .p6-ir-para .p6-ir-espelho input,
          .p6-ir-para .p6-ir-espelho select,
          .p6-ir-para .p6-ir-espelho button {
            min-height: 11px;
          }
          .p6-ir-para [data-guia-leito] {
            padding: 1px;
          }
          .p6-ir-para [data-guia-leito] > h4 {
            font-size: calc(6px * var(--p6-fator-fonte, 1));
            line-height: 1.1;
            padding: 2px;
            margin-bottom: 2px;
          }
          /* Identificadores separados nas extremidades do cabecalho,
             com altura cerca de 30% menor que o antigo badge de 46px. */
          .p6-ir-para .p6-ir-leito-cabecalho {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 3px;
            min-width: 0;
            margin-bottom: 2px;
          }
          .p6-ir-para .p6-ir-leito-cabecalho > h4 {
            flex: 1 1 auto;
            min-width: 0;
            margin: 0 !important;
            text-align: center;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .p6-ir-para .p6-ir-leito-numero-esquerda,
          .p6-ir-para .p6-ir-leito-numero-direita {
            display: inline-flex;
            flex: 0 0 auto;
            align-items: center;
            justify-content: center;
            width: 46px;
            height: 33px;
            border-radius: 4px;
            background: var(--primary);
            color: var(--primary-foreground);
            font-size: calc(26px * var(--p6-fator-fonte, 1)) !important;
            font-weight: 900;
            line-height: 1 !important;
            padding: 2px 4px;
          }
        }

        /* Só a janela Resumo por tópico: mesma linguagem compacta dos atalhos.
           As transformações de maiúsculas são exclusivamente visuais. */
        .p6-resumo-topicos-dialog {
          font-family: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
          -webkit-text-size-adjust: 100%;
          text-size-adjust: 100%;
        }
        .p6-resumo-topicos-dialog > header h2 {font-size: calc(var(--p6-rt-title, 12px) * var(--p6-fator-fonte, 1)) !important; line-height: 1.16 !important;}
        .p6-resumo-topicos-dialog > header p {font-size: calc(var(--p6-rt-caption, 9px) * var(--p6-fator-fonte, 1)) !important; line-height: 1.2 !important;}
        .p6-resumo-topicos-dialog > header button {font-size: calc(var(--p6-rt-caption, 9px) * var(--p6-fator-fonte, 1)) !important;}
        .p6-resumo-topicos-dialog [data-guia-topico-botao] {
          font-size: calc(var(--p6-rt-text, 10px) * var(--p6-fator-fonte, 1)) !important;
          min-height: 29px !important;
          padding: 5px 9px !important;
          border-width: 0 1px 1px 0 !important;
          letter-spacing: .02em;
        }
        .p6-resumo-topicos-dialog .p6-resumo-topicos-body [data-guia-topico-botao] {
          font-size: calc(.9rem * var(--p6-fator-fonte, 1)) !important;
          min-height: 44px !important;
          padding: .65rem .7rem !important;
        }
        .p6-resumo-topicos-dialog [data-guia-leito] {
          border-width: 1px !important;
          border-radius: .4rem !important;
          padding: 3px !important;
        }
        .p6-resumo-topicos-dialog [data-guia-leito] > .p6-ir-leito-cabecalho > h4 {
          font-size: calc(9px * var(--p6-fator-fonte, 1)) !important;
          line-height: 1.15 !important;
          padding: 2px 3px !important;
          text-transform: uppercase;
          letter-spacing: .01em;
        }
        .p6-resumo-topicos-dialog .p6-ir-leito-numero-esquerda,
        .p6-resumo-topicos-dialog .p6-ir-leito-numero-direita {
          width: 27px !important;
          height: 21px !important;
          font-size: calc(12px * var(--p6-fator-fonte, 1)) !important;
          font-weight: 800 !important;
          border-radius: 4px !important;
        }
        .p6-resumo-topicos-dialog [data-guia-leito] > details > summary {
          font-size: calc(10px * var(--p6-fator-fonte, 1)) !important;
          line-height: 1.28 !important;
          padding: 4px 6px !important;
          text-transform: uppercase;
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .p6-resumo-topicos-dialog [data-guia-leito] > details > summary[data-preview-long="true"] {
          font-size: calc(9px * var(--p6-fator-fonte, 1)) !important;
          line-height: 1.26 !important;
        }
        /* Mesmo contexto e colunas do tópico central, com filhos que podem encolher. */
        .p6-resumo-topicos-dialog .p6-ir-espelho,
        .p6-resumo-topicos-dialog .p6-ir-espelho :is(.grid, .flex, section, fieldset, label) {
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
        }
        .p6-resumo-topicos-dialog .p6-ir-espelho .grid > * { min-width: 0; max-width: 100%; }
        .p6-resumo-topicos-dialog .p6-ir-espelho :is(input, select, textarea) { min-width: 0; max-width: 100%; box-sizing: border-box; }
        .p6-resumo-topicos-dialog .p6-ir-espelho .p6-hydration-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        /* Conteúdo clínico preserva rótulos e tipografia dos tópicos centrais. */
        /* O corpo do resumo recebe uma única vez o zoom global do P6. */
        .p6-resumo-topicos-dialog .p6-shortcut-content {
          width: 100% !important;
          max-width: none !important;
        }
        @media (max-width: 767px) {
          .p6-resumo-topicos-dialog > header h2 { font-size: calc(var(--p6-rt-title) * var(--p6-fator-fonte, 1)) !important; }
          .p6-resumo-topicos-dialog [data-guia-topico-botao],
          .p6-resumo-topicos-dialog [data-guia-leito] > details > summary {
            font-size: calc(var(--p6-rt-text) * var(--p6-fator-fonte, 1)) !important;
            line-height: 1.25 !important;
          }
        }
      `}</style>
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Resumo por tópico em todos os leitos"
        className="p6-resumo-topicos-dialog relative flex h-[calc(100dvh-0.75rem)] max-h-[calc(100dvh-0.75rem)] w-[calc(100vw-0.75rem)] max-w-none flex-col overflow-hidden rounded-xl border border-primary/30 bg-card shadow-2xl"
        style={{
          width: "calc(100vw - 0.75rem)",
          height: "calc(100dvh - 0.75rem)",
          maxWidth: "none",
          maxHeight: "none",
          "--p6-rt-text": Math.max(8, Math.round(14*escala/100))+"px",
          "--p6-rt-title": Math.max(9, Math.round(16*escala/100))+"px",
          "--p6-rt-caption": Math.max(7, Math.round(12*escala/100))+"px",
          "--p6-shortcut-font": `${Math.round(14*escala/100)}px`,
          "--p6-shortcut-title": `${Math.round(16*escala/100)}px`,
          "--p6-rt-scale": escala/100,
          "--p6-rt-width": `${10000/escala}%`,
        } as CSSProperties}
        data-ir-para-fullscreen="true"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={inicioGesto}
        onTouchEnd={fimGesto}
      >
        <header className="flex items-center justify-between gap-2 border-b border-primary/25 bg-primary/5 px-2.5 py-1.5 sm:px-4 sm:py-2">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold uppercase tracking-wide leading-tight text-primary">
              Todos os leitos por tópico
            </h2>
            <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
              Setas: {modoNavegacao === "topicos" ? "tópicos" : "leitos"} · Enter: abrir · Esc: voltar.
            </p>
          </div>

        </header>
        <div className="p6-resumo-topicos-body min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-1 pt-1 pb-24 sm:px-1.5 sm:pt-1.5 sm:pb-24" style={{zoom:escala/100, width:"auto", alignSelf:"stretch"}}>
          {!topicoSelecionado && <div className="p6-atalho-topicos-lista grid grid-cols-1 gap-2">
            {topics.map((t, i) => (
              <button
                key={t.id}
                type="button"
                data-guia-topico-botao={t.id}
                aria-current={topico?.id === t.id ? "true" : undefined}
                onClick={() => {
                  setTopico(t);
                  setTopicoSelecionado(true);
                  setLeitoExpandido(null);
                  setTopicoFoco(i);
                  setModoNavegacao("leitos");
                }}
                className={
                  "min-h-8 border-b border-r border-border/70 px-2.5 py-1.5 text-left text-[11px] font-bold uppercase leading-tight transition hover:border-primary hover:bg-primary/5 sm:min-h-9 sm:px-3 sm:text-xs " +
                  "bg-background " +
                  (topico?.id === t.id
                    ? "bg-primary text-primary-foreground "
                    : "") +
                  (topicoFoco === i && modoNavegacao === "topicos"
                    ? "ring-2 ring-inset ring-primary "
                    : "")
                }
              >
                {t.label}
              </button>
            ))}
          </div>}
          {topicoSelecionado && <div className="sticky top-0 z-20 mb-1 flex min-h-8 items-center gap-2 border-b border-primary/20 bg-card/95 py-1">
            <strong className="min-w-0 truncate text-xs uppercase text-primary">{topico.label}</strong>
          </div>}
          {carregando && (
            <p className="mt-1 text-[10px] text-muted-foreground">
              Carregando todos os pacientes…
            </p>
          )}
          {erro && (
            <p role="alert" className="mt-1 text-[10px] text-destructive">
              {erro}
            </p>
          )}
          {topicoSelecionado && topico && (
            <div className="mt-1">
              <div className="mb-1 flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-primary">
                  {topico.label}{" "}
                  <span className="text-[9px] font-normal text-muted-foreground sm:text-[10px]">
                    — todos os leitos
                  </span>
                </h3>
                <span className="text-[9px] text-muted-foreground">
                  {modoNavegacao === "leitos" ? "Navegando leitos · " : "Leito em foco: "}{rotuloLeitoP6(setor,leitoFoco)} · Componentes originais do P6
                </span>
              </div>
              <div data-guia-topico={topico.id} className={topico.id==='prescricao'?'grid grid-cols-1 gap-2 md:grid-cols-2':'grid grid-cols-1 gap-1.5'}>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                  const s = dados[n];
                  const previa = s ? resumoTopico(s,topico) : topico.id==='gasometria' ? '' : 'Não informado';
                  const previaPadronizada = ['dieta','profilaxias','atb-atual','especialistas'].includes(topico.id);
                  const previaLonga = previa.length > 95 || (topico.id==='atb-previo' && previa.length > 55);
                  const tone =
                    n % 2 === 0
                      ? "bg-sky-50 dark:bg-sky-950/30"
                      : "bg-teal-50 dark:bg-teal-950/30";
                  const edge =
                    n % 2 === 0
                      ? "border-sky-500 dark:border-sky-500"
                      : "border-teal-500 dark:border-teal-500";
                  return (
                    <article
                      data-guia-leito={n}
                      key={n}
                      className={
                        "min-w-0 rounded-lg border p-1 shadow-sm sm:p-1.5 " +
                        tone +
                        " " +
                        edge +
                        " " +
                        (modoNavegacao === "leitos" && leitoFoco === n
                          ? "ring-2 ring-inset ring-primary"
                          : "")
                      }
                    >
                      <div className="p6-ir-leito-cabecalho">
                        <span className="p6-ir-leito-numero-esquerda" aria-label={`Leito ${rotuloLeitoP6(setor,n)}`}>
                          {rotuloLeitoP6(setor,n)}
                        </span>
                        <h4 className="mb-1 truncate rounded-sm border-b border-current/20 bg-background/75 px-1 py-1 text-xs font-extrabold uppercase tracking-wide sm:text-sm">
                          {s?.nomeCompleto || s?.iniciais || "Leito livre"}
                        </h4>
                        <span className="p6-ir-leito-numero-direita" aria-hidden="true">
                          {rotuloLeitoP6(setor,n)}
                        </span>
                      </div>
                      <details key={topico.id+'-'+n} open={leitoExpandido===n} className="min-w-0">
                        <summary onClick={e=>{e.preventDefault();setLeitoExpandido(anterior=>anterior===n?null:n);setLeitoFoco(n)}} data-preview-long={previaLonga?'true':undefined} className="cursor-pointer rounded border border-border/70 bg-background/80 px-2 py-1 text-[11px] font-medium leading-snug break-words whitespace-normal">
                          <div className="flex flex-wrap items-center gap-1">
  {!previa&&topico.id==='gasometria'&&s&&<span>Abrir tópico</span>}
  {previa.split(/\s*·\s*/).filter(Boolean).map((parte,i)=><span key={i} className={previaPadronizada ? "rounded border border-blue-200 bg-white px-1.5 py-0.5 font-normal text-blue-950 dark:border-blue-700 dark:bg-blue-950 dark:text-blue-50" : "inline-flex max-w-full items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold leading-tight "+(i%4===0?"border-sky-300 bg-sky-100 text-sky-900":i%4===1?"border-emerald-300 bg-emerald-100 text-emerald-900":i%4===2?"border-violet-300 bg-violet-100 text-violet-900":"border-amber-300 bg-amber-100 text-amber-900")}>{parte}</span>)}
</div>
                        </summary>
                        {s && (topico.id!=='prescricao' || leitoExpandido===n) && <div className="p6-nextpep-shell p6-shortcut-content p6-ir-espelho mt-1 min-w-0 w-full [&_.p6-clinical-section]:w-full">{renderEspelho(n, s)}</div>}
                      </details>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        {/* Popup independente: fora do contexto de empilhamento dos números e leitos. */}
        {createPortal(
          <div
            data-guia-acoes-flutuantes="true"
            role="group"
            aria-label="Controles flutuantes do resumo por tópico"
            className="pointer-events-none fixed right-3 z-[11000] flex max-w-[calc(100vw-1.5rem)] justify-end"
            style={{bottom:'calc(env(safe-area-inset-bottom) + 5rem)'}}
            onClick={e=>e.stopPropagation()}
            onTouchStart={e=>e.stopPropagation()}
            onTouchEnd={e=>e.stopPropagation()}
          >
            <div className="pointer-events-auto rounded-xl border border-primary/35 bg-card/95 p-1 shadow-2xl backdrop-blur-sm">
              <button data-p6-x={topicoSelecionado?undefined:""} type="button" onClick={topicoSelecionado?voltarAosTopicos:onFechar} aria-label={topicoSelecionado?'Retornar à lista de tópicos':'Fechar resumo por tópico'} className="min-h-10 whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-xs font-extrabold uppercase text-primary-foreground shadow-sm">{topicoSelecionado?'← Retornar':'× Fechar'}</button>
            </div>
          </div>,
          document.body
        )}
      </section>
    </div>,
    document.body,
  );
}



