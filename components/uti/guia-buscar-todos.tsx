"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { currentLab, LAB_FIELDS } from "@/lib/lab-history";
import { mesclarAlteracoesLocais } from "@/lib/mesclar-alteracoes-leito";
import type { SectionProps } from "./types";
import { Identificacao } from "./sections/identificacao";
import { Terapias, ProfilaxiasAtb } from "./sections/terapias";
import { Controles } from "./sections/controles";
import { Laboratorio } from "./sections/laboratorio";
import { Prescricao } from "./sections/prescricao";
import { AvaliacaoPreviaEspecialistas } from "./sections/problemas";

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
  T("dva", "Drogas vasoativas e choque", [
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
    { label: "Frequência respiratória", chave: "fr" },
    { label: "Temperatura máxima", chave: "temp" },
    { label: "Saturação", chave: "spo2" },
    { label: "Classificação da glicemia", chave: "glicemia", tipo: "select" },
    { label: "Glicemia (mg/dL)", chave: "glicemiaValor" },
    { label: "Diurese", chave: "svdDebito" },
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
  T("atb-atual", "Antibióticos atuais", [
    { label: "Antibióticos atuais", chave: "atbs", tipo: "atb" },
  ]),
  T("atb-previo", "Antibióticos prévios", [
    { label: "Antibióticos prévios", chave: "atbsPrev", tipo: "atb" },
  ]),
  T("profilaxias", "Profilaxias", [
    { label: "TEV e proteção gástrica", chave: "tevTxt", tipo: "profilaxia" },
    { label: "Profilaxia mecânica", chave: "lamgTxt", tipo: "select" },
  ]),
  T("especialistas", "Avaliações de especialistas", []),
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
  pa: [
    "Normotenso",
    "Hipotenso",
    "Hipertenso",
    "Picos hipotensivos",
    "Picos hipertensivos",
    "Oscilante",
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
  turno = "",
  leitosMontados = [],
  totalLeitos = 10,
}: {
  aberta: boolean;
  onFechar: () => void;
  estados: Record<number, LeitoState>;
  paleta?: "turquesa" | "azul";
  hoje: string;
  hospital?: string;
  profissional?: string;
  turno?: string;
  leitosMontados?: number[];
  totalLeitos?: number;
}) {
  const [dados, setDados] = useState<Record<number, LeitoState>>(estados),
    [topico, setTopico] = useState<Topic>(TOPICS[0]),
    [topicoSelecionado, setTopicoSelecionado] = useState(false),
    [topicoFoco, setTopicoFoco] = useState(0),
    [leitoFoco, setLeitoFoco] = useState(1),
    [modoNavegacao, setModoNavegacao] = useState<"topicos" | "leitos">("topicos"),
    [carregando, setCarregando] = useState(false),
    [erro, setErro] = useState(""),
    [montado, setMontado] = useState(false),
    [salvamento, setSalvamento] = useState("");
  const dadosRef = useRef(dados);
  dadosRef.current = dados;
  const pendentesRef = useRef<Record<number, LeitoState>>({});
  const timersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const salvandoRef = useRef<Record<number, boolean>>({});
  const montadosRef = useRef(leitosMontados);
  montadosRef.current = leitosMontados;
  const revisaoLocalRef = useRef(0);
  const revisaoLeitoRef = useRef<Record<number, number>>({});
  const dialogRef = useRef<HTMLElement>(null);
  useEffect(() => {
    setMontado(true);
  }, []);
  useEffect(() => {
    if (!aberta) return;
    setTopico(TOPICS[0]);
    setTopicoSelecionado(false);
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
  useEffect(() => setDados((prev) => {
    const next = { ...prev };
    for (const [numero, estado] of Object.entries(estados)) {
      if (!pendentesRef.current[Number(numero)]) next[Number(numero)] = estado;
    }
    return next;
  }), [estados]);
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
  const topics = TOPICS;
  useEffect(() => {
    if (!aberta) return;
    const onKey = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (alvo?.closest('button:not([data-guia-topico-botao])')) return;
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setModoNavegacao(atual => atual === "topicos" ? "leitos" : "topicos");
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
        const cols = 3;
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
      const cols = 3;
      const atual = leitoFoco - 1;
      const delta =
        e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowLeft"
            ? -1
            : e.key === "ArrowDown"
              ? cols
              : -cols;
      const next = Math.min(totalLeitos - 1, Math.max(0, atual + delta)) + 1;
      setLeitoFoco(next);
      document
        .querySelector<HTMLElement>(`[data-guia-leito="${next}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [aberta, topicoFoco, leitoFoco, modoNavegacao, topicoSelecionado, topics, onFechar, totalLeitos]);
  useEffect(() => {
    if (!aberta) return;
    let ativa = true;
    const revisaoAoIniciar = revisaoLocalRef.current;
    setCarregando(true);
    setErro("");
    fetch("/api/leito?todos=1", { cache: "no-store" })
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
            if (pendentesRef.current[row.numero] || revisaoLeitoRef.current[row.numero] > revisaoAoIniciar) continue;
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
  const salvarDireto = async (n: number) => {
    if (salvandoRef.current[n] || !pendentesRef.current[n]) return;
    salvandoRef.current[n] = true;
    let falhou = false;
    setSalvamento(`Salvando leito ${n}...`);
    try {
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        const base = pendentesRef.current[n];
        const local = dadosRef.current[n];
        if (!base || !local) return;
        const revisao = revisaoLeitoRef.current[n];
        const leitura = await fetch(`/api/leito?numero=${n}`, { cache: "no-store" });
        if (!leitura.ok) throw Error(`Não foi possível consultar o leito ${n}.`);
        const remoto = await leitura.json();
        const mesclado = mesclarAlteracoesLocais(base, local, (remoto.dados || base) as LeitoState);
        const resposta = await fetch("/api/leito", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ numero: n, dados: mesclado, savedAt: Date.now(),
            versao: Number(remoto.versao) || 0, geracao: Number(remoto.geracao),
            hospital, data: hoje, turno }),
        });
        const resultado = await resposta.json();
        if (resposta.status === 409) continue;
        if (!resposta.ok || resultado.error) throw Error(resultado.error || `Falha ao salvar o leito ${n}.`);
        pendentesRef.current[n] = mesclado;
        if (revisaoLeitoRef.current[n] === revisao) {
          delete pendentesRef.current[n];
          dadosRef.current = { ...dadosRef.current, [n]: mesclado };
          setDados(prev => ({ ...prev, [n]: mesclado }));
          window.dispatchEvent(new CustomEvent("uti:leito-state-updated", {
            detail: { numero: n, dados: mesclado, salvoEm: Date.now() },
          }));
          setSalvamento(`Leito ${n} salvo.`);
        } else {
          setSalvamento(`Salvando novas alterações do leito ${n}...`);
        }
        return;
      }
      throw Error(`O leito ${n} mudou durante o salvamento. Tente novamente.`);
    } catch (e) {
      falhou = true;
      setSalvamento(e instanceof Error ? e.message : `Falha ao salvar o leito ${n}.`);
    } finally {
      salvandoRef.current[n] = false;
      if (!falhou && pendentesRef.current[n] && !timersRef.current[n]) {
        timersRef.current[n] = setTimeout(() => { delete timersRef.current[n]; void salvarDireto(n); }, 500);
      }
    }
  };
  const agendarSalvamento = (n: number, anterior: LeitoState, proximo: LeitoState) => {
    if (montadosRef.current.includes(n)) return;
    if (!pendentesRef.current[n]) pendentesRef.current[n] = anterior;
    dadosRef.current = { ...dadosRef.current, [n]: proximo };
    setSalvamento(`Alterações do leito ${n} pendentes...`);
    clearTimeout(timersRef.current[n]);
    timersRef.current[n] = setTimeout(() => { delete timersRef.current[n]; void salvarDireto(n); }, 500);
  };
  const gravar = (n: number, key: keyof LeitoState, value: unknown) => {
    revisaoLeitoRef.current[n] = ++revisaoLocalRef.current;
    const atual = dadosRef.current[n];
    if (!atual) return;
    const proximo = key === "prescManual" && Array.isArray(value)
      ? atualizarPrescricaoManual(atual, value as string[])
      : ({ ...atual, [key]: value } as LeitoState);
    dadosRef.current = { ...dadosRef.current, [n]: proximo };
    setDados(prev => ({ ...prev, [n]: proximo }));
    agendarSalvamento(n, atual, proximo);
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
    agendarSalvamento(n, atual, proximo);
    window.dispatchEvent(new CustomEvent("uti:guia-atualizar-leito",{
      detail:{numero:n,transformar}
    }));
  };
  const renderEspelho = (n:number, s:LeitoState):ReactNode => {
    const props:SectionProps={
      s,
      hoje,
      numero:n,
      hospital,
      profissional,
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
      case "laboratorio":{
        const labs=currentLab(s);
        const ativas=Object.entries(s.culturas||{}).filter(([,c])=>c?.on);
        const extras=(s.outrasCulturas||[]).filter(c=>c.texto?.trim());
        const editarLab=(chave:string,rotulo:string,novo:string)=>{
          // Valores estruturados permanecem compatíveis com o leitor original.
          // Preservar texto e observações não reconhecidos, sem sobrescrever outros exames.
          const campo=LAB_FIELDS.find(([key])=>key===chave);
          if(!campo)return;
          // Atualizar apenas o valor do analito no texto corrido: os demais
          // exames e observações permanecem intocados.
          const regex=new RegExp('('+campo[2].source+')\\s*[:=\\-]?\\s*[+-]?\\d+(?:[.,]\\d+)?','i');
          editarEspelho(n,atual=>{
            const texto=atual.outrosLaboratorios||'';
            const entrada=novo.trim()?rotulo+' '+novo.trim():'';
            const novoTexto=regex.test(texto)
              ?texto.replace(regex,entrada)
              :[texto.trim(),entrada].filter(Boolean).join('; ');
            return {...atual,outrosLaboratorios:novoTexto,[chave]:novo};
          });
        };
        return <div className="p6-ir-lab space-y-1">
          <div className="grid grid-cols-3 gap-1 sm:grid-cols-4">
            {LAB_FIELDS.map(([chave,rotulo])=><label key={chave} className="min-w-0 rounded border bg-background p-1 text-[11px] font-semibold">
              <span className="block text-[10px] text-muted-foreground">{rotulo}</span>
              <input aria-label={'Laboratório '+rotulo} className="h-7 w-full min-w-0 rounded border bg-background px-1 text-xs" value={labs[chave]||''} onChange={e=>editarLab(chave,rotulo,e.target.value)} placeholder="—"/>
            </label>)}
          </div>
          <details className="rounded border p-1 text-xs"><summary className="cursor-pointer font-semibold">Texto completo do laboratório / observações</summary>
            <textarea rows={2} className="mt-1 w-full min-w-0 rounded border bg-background p-1 text-xs" value={s.outrosLaboratorios||''} onChange={e=>props.set({outrosLaboratorios:e.target.value})}/>
          </details>
          {(ativas.length>0||extras.length>0)&&<div className="space-y-1 rounded border border-teal-500/40 p-1">
            <strong className="text-xs">Culturas registradas</strong>
            {ativas.map(([tipo,c])=><div key={tipo} className="grid grid-cols-[minmax(0,.9fr)_minmax(0,1.5fr)] items-center gap-1 text-xs">
              <b className="min-w-0 break-words">{tipo}</b>
              <input aria-label={'Resultado da cultura '+tipo} className="h-7 min-w-0 rounded border bg-background px-1 text-xs" value={c.detalhe||''} onChange={e=>props.update(atual=>({...atual,culturas:{...atual.culturas,[tipo]:{...atual.culturas[tipo],detalhe:e.target.value}}}))} placeholder="Resultado / aguardando"/>
            </div>)}
            {extras.map((c,i)=><p key={i} className="break-words text-xs">{c.texto}{c.data?' · '+c.data:''}</p>)}
          </div>}
        </div>;
      }
      case "atb-atual":return <ProfilaxiasAtb {...props} part="atb-atual"/>;
      case "atb-previo":return <ProfilaxiasAtb {...props} part="atb-previo"/>;
      case "profilaxias":return <ProfilaxiasAtb {...props} part="profilaxias"/>;
      case "prescricao":{
        const registrados=prescricaoVisualAtual(s).filter(item=>item.texto?.trim());
        return <div className="space-y-1">
          {registrados.length===0?<p className="rounded border p-2 text-xs text-muted-foreground">Nenhum medicamento registrado neste leito.</p>:
          <ol className="space-y-1">{registrados.map((item,i)=><li key={item.sourceText||String(i)} className={"flex min-w-0 items-start gap-1 rounded border px-2 py-1 text-xs leading-snug "+(item.origem==='topico'?"border-sky-400/70 bg-sky-50 text-slate-900 dark:bg-sky-950/50 dark:text-sky-100":"border-emerald-400/70 bg-emerald-50 text-slate-900 dark:bg-emerald-950/50 dark:text-emerald-100")}>
            <span className="shrink-0 font-bold">{i+1}.</span><span className="min-w-0 flex-1 break-words">{item.texto}</span>
          </li>)}</ol>}
        </div>;
      }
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
      return <div key={String(f.chave)} className="col-span-2 border border-border/80 bg-muted/20 p-1"><p className="mb-1 text-[9px] font-bold uppercase text-primary">{f.label}</p>{arr.map((a, j) => <div key={j} className="mb-1 grid grid-cols-2 gap-1"><input defaultValue={a.nome} placeholder="Antibiótico" className="col-span-2 h-6 border bg-background px-1 text-[10px] uppercase" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, nome: e.target.value.toLocaleUpperCase('pt-BR') } : x))}/><input defaultValue={a.data || ''} type="date" title="D1" className="h-6 border bg-background px-1 text-[9px]" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, data: e.target.value } : x))}/>{prev ? <input defaultValue={a.fim || ''} type="date" title="Data de finalização" className="h-6 border bg-background px-1 text-[9px]" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, fim: e.target.value } : x))}/> : <input defaultValue={a.aprazamento || ''} placeholder="Horário" className="h-6 border bg-background px-1 text-[9px]" onBlur={e => gravar(n, f.chave, arr.map((x, k) => k === j ? { ...x, aprazamento: e.target.value } : x))}/>}</div>)}<button type="button" className="border px-1 py-0.5 text-[9px]" onClick={() => gravar(n, f.chave, [...arr, { nome: '', data: '', conc: '', vazao: '', fim: '', aprazamento: '' }])}>+ Adicionar</button></div>;
    }
    if (f.tipo === "lab") {
      const parsed = currentLab(s);
      const latest = [...(s.labHistory || [])].sort((a, b) => b.date.localeCompare(a.date))[0];
      const values = { ...(latest?.values || {}), ...parsed };
      const entries = LAB_FIELDS.filter(([key]) => values[key]).map(([key, label]) => ({ key, label, value: values[key]! }));
      return <div key={String(f.chave)} className="col-span-2 border border-border/80 bg-muted/20 p-2"><p className="mb-1.5 text-xs font-bold uppercase text-primary">{f.label}</p>{entries.length ? <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-4">{entries.map(item => <div key={item.key} className="flex items-center justify-between gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="font-bold">{item.label}</span><strong className="text-sm tabular-nums">{item.value}</strong></div>)}</div> : <p className="text-xs text-muted-foreground">Nenhum resultado preenchido.</p>}</div>;
    }
    if (f.tipo === "infusoes") return renderInfusoes(n, s, f);
    if (f.tipo === "ventilador") return renderVentilador(n, s, f);
    if (f.tipo === "dispositivos") return renderDispositivos(n, s, f);
    if (f.tipo === "dieta") return renderDieta(n, s, f);
    if (f.tipo === "profilaxia") return renderProfilaxia(n, s, f);
    if (f.tipo === "prescricao") {
      const automaticos = prescricaoVisualAtual(s).filter(item => item.origem === 'topico');
      const manuais = s.prescManual?.length ? s.prescManual : [''];
      return <div key={String(f.chave)} className="col-span-2 border-2 border-primary/20 bg-muted/20 p-2"><p className="mb-1.5 text-xs font-bold uppercase text-primary">{f.label}</p><div className="grid gap-1.5">{automaticos.map((item, i) => <div key={`auto-${item.sourceText || i}`} className="flex min-w-0 items-center gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="w-5 shrink-0 text-right font-bold tabular-nums text-primary">{i + 1}.</span><span className="min-w-0 flex-1 font-semibold uppercase">{item.texto}</span></div>)}{manuais.map((texto, i) => <div key={`manual-${i}`} className="flex min-w-0 items-center gap-2 border-2 border-primary/20 bg-background px-2 py-1.5 text-xs"><span className="w-5 shrink-0 text-right font-bold tabular-nums text-primary">{automaticos.length + i + 1}.</span><input data-guia-prescricao-manual={i} value={texto} aria-label={`Item manual de prescrição ${i + 1}`} placeholder="Digite a medicação" className="h-8 min-w-0 flex-1 border bg-background px-2 text-xs uppercase" onChange={e => gravar(n, 'prescManual', manuais.map((valor, j) => j === i ? e.target.value.toLocaleUpperCase('pt-BR') : valor))}/></div>)}</div><button type="button" className="mt-2 border-2 border-primary/30 px-2 py-1 text-xs font-bold text-primary" onClick={() => {const indice=manuais[manuais.length-1]?.trim()?manuais.length:manuais.length-1;if(indice===manuais.length)gravar(n, 'prescManual', [...manuais, '']);window.requestAnimationFrame(()=>document.querySelector<HTMLInputElement>(`[data-guia-leito="${n}"] [data-guia-prescricao-manual="${indice}"]`)?.focus())}}>+ Adicionar item</button></div>;
    }
    if (f.tipo === "select") {
      const opts = OPTIONS[f.chave] || [];
      const value = typeof raw === "boolean" ? String(raw) : typeof raw === "string" ? raw : "";
      const booleanField = f.chave === 'o2Sim' || f.chave === 'sedoSim' || f.chave === 'dvaSim' || f.chave === 'dvaStop';
      return <SelectField key={String(f.chave)} label={f.label} value={value} options={opts} onChange={v => gravar(n, f.chave, booleanField ? v === 'true' : v)} />;
    }
    if (f.tipo === "date") {
      if (f.chave === 'dvaStopData' && !s.dvaStop) return null;
      return <label key={String(f.chave)} className="flex items-center gap-1 text-[9px] font-semibold"><span className="max-w-[48%] shrink-0 truncate">{f.label}</span><input type="date" defaultValue={typeof raw === 'string' ? raw : ''} onBlur={e => gravar(n, f.chave, e.target.value)} className="h-6 min-w-0 flex-1 border bg-background px-1 text-[9px] font-normal" /></label>;
    }
    if (f.tipo === "json") return <label key={String(f.chave)} className="block min-w-0 text-[9px] font-semibold">{f.label}<textarea rows={1} defaultValue={raw == null ? '' : JSON.stringify(raw)} onBlur={e => { try { gravar(n, f.chave, e.target.value.trim() ? JSON.parse(e.target.value) : {}); } catch { window.alert('JSON inválido em ' + f.label + '.'); } }} className="mt-0.5 min-h-7 w-full border bg-background p-1 font-mono text-[9px] font-normal" /></label>;
    const value = Array.isArray(raw) ? (raw as string[]).join('\n') : typeof raw === 'string' ? raw : '';
    if (f.tipo === "linhas") return <label key={String(f.chave)} className="col-span-2 block text-[9px] font-semibold">{f.label}<textarea rows={2} defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value ? e.target.value.split('\n') : [])} className="mt-0.5 min-h-9 w-full resize-y border bg-background p-1 text-[10px] font-normal leading-tight" /></label>;
    return <label key={String(f.chave)} className="flex min-w-0 items-center gap-1 text-[9px] font-semibold"><span className="max-w-[48%] shrink-0 truncate">{f.label}</span><input defaultValue={value} onBlur={e => gravar(n, f.chave, e.target.value)} className="h-6 min-w-0 flex-1 border bg-background px-1 text-[10px] font-normal" /></label>;
  };
  if (!aberta || !montado) return null;
  return createPortal(
    <div
      className={
        "p6-ir-para " +
        (paleta === "azul" ? "p6-ir-para-azul " : "p6-ir-para-turquesa ") +
        "fixed inset-0 z-[10000] flex items-stretch justify-stretch bg-black/60 p-0"
      }
      onClick={onFechar}
    >
      <style>{`
        /* A escala é aplicada somente à visualização espelhada do IR PARA.
           Os componentes e os campos do leito original permanecem intactos. */
        @media (max-width: 767px) {
          .p6-ir-para .p6-ir-espelho {
            /* Ampliar fontes e espacamentos internos em 15%, sem alterar
               as larguras naturais (em caracteres) dos campos compactos. */
            zoom: 0.4255;
            /* Largura inversamente proporcional ao zoom, mantendo
               o encaixe horizontal aprovado no celular. */
            width: 195.652%;
            max-width: none;
          }
          .p6-ir-para .p6-ir-espelho :is(input, select, textarea, label, span, p, button) {
            line-height: 1.1;
          }
          .p6-ir-para [data-guia-leito] {overflow: hidden;}
          .p6-ir-para .p6-ir-espelho {overflow-x: clip;}
          .p6-ir-para .p6-ir-espelho * {min-width: 0; box-sizing: border-box;}
          .p6-ir-para .p6-ir-espelho .p6-identificacao-espelho input[type="number"] {padding-inline: 2px; font-size: 11px;}
          .p6-ir-para .p6-ir-espelho .p6-identificacao-espelho input[type="date"] {padding-inline: 1px; font-size: 10px;}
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
            font-size: 10px;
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
            font-size: 6px;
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
            gap: 5px;
            min-width: 0;
            margin-bottom: 3px;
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
            font-size: 26px !important;
            font-weight: 900;
            line-height: 1 !important;
            padding: 2px 4px;
          }
        }
      `}</style>
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="IR PARA tópicos em todos os leitos"
        className="flex h-[100dvh] max-h-[100dvh] w-[100vw] max-w-none flex-col overflow-hidden border-2 border-border/90 bg-card shadow-2xl"
        style={{
          width: "100vw",
          height: "100dvh",
          maxWidth: "none",
          maxHeight: "none",
        }}
        data-ir-para-fullscreen="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-2 border-b-2 border-border/90 px-2 py-1 sm:px-4 sm:py-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold leading-tight sm:text-lg">
              IR PARA
            </h2>
            <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
              Setas: {modoNavegacao === "topicos" ? "tópicos" : "leitos"} · Enter: {modoNavegacao === "topicos" ? "ir aos leitos" : "voltar aos tópicos"}.
            </p>
            {salvamento && <p role="status" className="text-[10px] font-semibold text-primary">{salvamento}</p>}
          </div>
          <button
            type="button"
            onClick={onFechar}
            className="shrink-0 border-2 border-border px-2 py-1 text-xs"
          >
            Fechar
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-1 sm:p-1.5">
          {!topicoSelecionado && <div className="grid grid-cols-3 gap-0 border-l-2 border-t-2 border-border/80">
            {topics.map((t, i) => (
              <button
                key={t.id}
                type="button"
                data-guia-topico-botao={t.id}
                aria-current={topico?.id === t.id ? "true" : undefined}
                onClick={() => {
                  setTopico(t);
                  setTopicoSelecionado(true);
                  setTopicoFoco(i);
                  setModoNavegacao("leitos");
                }}
                className={
                  "min-h-10 border-b-2 border-r-2 border-border/80 px-2 py-2 text-left text-[12px] font-extrabold leading-tight transition hover:border-primary sm:min-h-12 sm:px-3 sm:text-[13px] " +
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
          {topicoSelecionado && <div className="sticky top-0 z-20 mb-1 flex min-h-9 items-center gap-2 border-b border-border bg-card/95 py-1">
            <button type="button" onClick={()=>{setTopicoSelecionado(false);setModoNavegacao("topicos")}} className="shrink-0 rounded border border-primary px-3 py-1 text-xs font-bold text-primary">← Voltar aos tópicos</button>
            <strong className="min-w-0 truncate text-xs">{topico.label}</strong>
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
                <h3 className="text-xs font-bold sm:text-sm">
                  {topico.label}{" "}
                  <span className="text-[9px] font-normal text-muted-foreground sm:text-[10px]">
                    — todos os leitos
                  </span>
                </h3>
                <span className="text-[9px] text-muted-foreground">
                  {modoNavegacao === "leitos" ? "Navegando leitos · " : "Leito em foco: "}{String(leitoFoco).padStart(2, "0")} · Componentes originais do P6
                </span>
              </div>
              <div data-guia-topico={topico.id} className="grid grid-cols-1 gap-2 md:grid-cols-4 2xl:grid-cols-5">
                {Array.from({ length: totalLeitos }, (_, i) => i + 1).map((n) => {
                  const s = dados[n];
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
                        "min-w-0 rounded-md border-[3px] p-1 shadow-sm sm:p-1.5 " +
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
                        <span className="p6-ir-leito-numero-esquerda" aria-label={`Leito ${String(n).padStart(2, "0")}`}>
                          {String(n).padStart(2, "0")}
                        </span>
                        <h4 className="mb-1 truncate rounded-sm border-b-2 border-current/30 bg-background/75 px-1 py-1 text-xs font-extrabold sm:text-sm">
                          {s?.nomeCompleto || s?.iniciais || "Leito livre"}
                        </h4>
                        <span className="p6-ir-leito-numero-direita" aria-hidden="true">
                          {String(n).padStart(2, "0")}
                        </span>
                      </div>
                      {s ? (
                        <div className="p6-ir-espelho min-w-0 w-full [&_.p6-clinical-section]:w-full">
                          {renderEspelho(n, s)}
                        </div>
                      ) : (
                        <p className="text-[10px] text-muted-foreground">
                          Leito vazio.
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}


