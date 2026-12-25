import {setorEhUtiP6} from './setores-p6'
import {catalogoAntiP6,sinonimosAntiP6} from './catalogo-antimicrobianos-p6'
import {numeroClinicoP6} from './numero-clinico-p6'
import {linhasDietaHidratacao,textoSolucaoPrescricaoP6} from './dieta-hidratacao'
import type {ParametrosVentilacaoP6,SincroniaVmP6} from './revisao-ventilatoria'
import type { BundleUtiP6 } from './bundle-uti'
import {lerProfilaxiaPrescrita} from './profilaxias-prescricao'
import {padraoInfusao,type PreparoInfusao} from './preparos-infusao'
import {escalaNeurologica} from './escala-neurologica'
import type { GasometriaImportada, MedidasGasometria, TipoGasometria } from './gasometria'
import { parseLabText, currentLab, previousLab, labTrend, compararColetasLabP6, type LabSnapshot } from '@/lib/lab-history'
import {condutasProtocolos,type ProtocoloPaciente} from './protocolos-macedo'
export type Atb = { nome: string; data: string; conc: string; vazao: string; fim?: string; aprazamento?: string }
export type Infusao = { refPerfil?:string;refMin?:string;refMax?:string;preparo?:PreparoInfusao; conc: string; vazao: string; on?: boolean; textoImportado?: string }
export function infusaoAtiva(x?:Infusao){return !!x&&x.on!==false&&!!(x.on||x.conc||x.vazao)}
export type Sedativo = { refPerfil?:string;preparo?:PreparoInfusao; refMin?:string;refMax?:string; on: boolean; vazao: string; conc?: string; alvo?: string; textoImportado?: string }
export type TcRegiao = { on: boolean; data: string }
export type OutroComData = { texto: string; data: string }
export type OutroDispositivo = { texto: string; data: string }
export type ResultadoCulturaP6 = { id: string; detalhe: string; resultadoData: string; sensibilidade: string; coletaData?: string; pendente?:boolean }
export type ColetaCulturaP6 = { id:string;pedidoPortal?:string;amostraPortal?:string; material?:string;amostra?:string;hora?:string; on:boolean; detalhe:string; data:string; sensibilidade?:string; solicitacao?:string; coletaConfirmada?:boolean; resultadoData?:string; pendente?:boolean }
export type Cultura = { on: boolean; detalhe: string; data: string; sensibilidade?: string; solicitacao?: string; coletaConfirmada?: boolean; resultadoData?: string; resultados?: ResultadoCulturaP6[]; coletas?: ColetaCulturaP6[]; pendente?:boolean }
export type AvaliacaoEspecialista = { data: string; conduta: string; solicitacao?:string; motivo?:string }

export const DVAS = [
  { k: 'noradrenalina', n: 'Noradrenalina', unidade: 'mcg/ml' },
  { k: 'adrenalina', n: 'Adrenalina', unidade: 'mcg/ml' },
  { k: 'dobutamina', n: 'Dobutamina', unidade: 'mcg/ml' },
  { k: 'dopamina', n: 'Dopamina', unidade: 'mcg/ml' },
  { k: 'vasopressina', n: 'Vasopressina', unidade: 'UI/ml' },
  { k: 'nipride', n: 'Nipride (nitroprussiato)', unidade: 'mcg/ml' },
  { k: 'nitroglicerina', n: 'Nitroglicerina', unidade: 'mcg/ml' },
] as const

export const DIETAS = ['Zero', 'Enteral', 'Via Oral', 'Mista', 'Parenteral Total'] as const

export const HEMODERIVADOS = ['Plaquetas', 'Concentrado de hemácias', 'PFC'] as const
export const ESPECIALIDADES = ['Nefrologia', 'Cirurgia Geral', 'Cirurgia Pediátrica', 'Neurologia', 'Vascular', 'Cirurgia Torácica', 'Urologia', 'Reumatologia', 'Hematologia', 'Cardiologia', 'Paliativista', 'Infectologia'] as const

export const CULTURAS = ['Secreção traqueal', 'Urocultura', 'Hemocultura', 'LCR', 'Baciloscopia', 'Culturas diversas'] as const
export const ANTIBIOTICOS = ['Meropenem','Piperacilina/Tazobactam','Ceftriaxona','Cefepime','Ceftazidima','Ceftazidima/Avibactam','Ceftolozano/Tazobactam','Vancomicina','Teicoplanina','Linezolida','Daptomicina','Oxacilina','Ampicilina','Ampicilina/Sulbactam','Amoxicilina/Clavulanato','Cefazolina','Cefuroxima','Cefotaxima','Ciprofloxacino','Levofloxacino','Moxifloxacino','Azitromicina','Claritromicina','Clindamicina','Metronidazol','Gentamicina','Amicacina','Tobramicina','Polimixina B','Colistina','Ertapenem','Imipenem/Cilastatina','Sulfametoxazol/Trimetoprim','Doxiciclina','Tigeciclina','Fluconazol','Anfotericina B','Micafungina','Anidulafungina','Caspofungina','Aciclovir','Ganciclovir','Oseltamivir','RHZE','Rifampicina/Isoniazida (RH manutenção)'] as const
// Conservar elencos e chaves históricas de ordens, inclusive nomes genéricos já salvos.
export const ANTIMICROBIANOS = [...new Set([...ANTIBIOTICOS,...catalogoAntiP6])]
export const PROFILAXIAS = ['Enoxaparina','Heparina não fracionada','Omeprazol','Pantoprazol','Famotidina'] as const
export const PATOGENOS = ['Staphylococcus aureus','Staphylococcus epidermidis','Staphylococcus coagulase-negativo','Streptococcus pneumoniae','Streptococcus pyogenes','Streptococcus agalactiae','Enterococcus faecalis','Enterococcus faecium','Escherichia coli','Klebsiella pneumoniae','Klebsiella aerogenes','Enterobacter cloacae','Serratia marcescens','Proteus mirabilis','Morganella morganii','Citrobacter freundii','Pseudomonas aeruginosa','Acinetobacter baumannii','Stenotrophomonas maltophilia','Burkholderia cepacia','Haemophilus influenzae','Moraxella catarrhalis','Neisseria meningitidis','Salmonella spp.','Shigella spp.','Campylobacter jejuni','Clostridioides difficile','Bacteroides fragilis','Mycobacterium tuberculosis','Candida albicans','Candida glabrata','Candida tropicalis','Candida parapsilosis','Candida auris','Cryptococcus neoformans','Aspergillus fumigatus'] as const
export const MEDICAMENTOS = [...ANTIMICROBIANOS,'Tenofovir','Dipirona','Paracetamol','Tramadol','Morfina','Fentanil','Metadona','Propofol','Midazolam','Dexmedetomidina','Cetamina','Noradrenalina','Adrenalina','Dobutamina','Dopamina','Vasopressina','Nitroprussiato de sódio','Nitroglicerina','Amiodarona','Metoprolol','Carvedilol','Propranolol','Losartana','Enalapril','Captopril','Amlodipino','Hidralazina','Furosemida','Espironolactona','Hidroclorotiazida','Insulina regular','Insulina NPH','Glicose 50%','Bicarbonato de sódio','Cloreto de potássio','Sulfato de magnésio','Gluconato de cálcio','Omeprazol','Pantoprazol','Metoclopramida','Ondansetrona','Lactulose','Enoxaparina','Heparina não fracionada','Ácido acetilsalicílico','Clopidogrel','Atorvastatina','Rosuvastatina','Levotiroxina','Hidrocortisona','Dexametasona','Prednisona','Haloperidol','Quetiapina','Fenitoína','Levetiracetam','Ácido valproico'] as const
export const CVC_LOCAIS = ['VJID','VJIE','VSCD','VSCE','VFCD','VFCE'] as const

export const ATB_DIAS_ALERTA = [6, 7, 13, 14]

export const SEDATIVOS = [
  { k: 'propofol', n: 'Propofol' },
  { k: 'midazolam', n: 'Midazolam' },
  { k: 'fentanil', n: 'Fentanil' },
  { k: 'precedex', n: 'Precedex' },
  { k: 'ketamina', n: 'Cetamina' },
  { k: 'morfina', n: 'Morfina' },
  { k: 'dipirona', n: 'Dipirona' },
  { k: 'tramadol', n: 'Tramadol' },
] as const

const SEDATIVOS_FORTES = ['propofol', 'midazolam', 'fentanil', 'precedex', 'ketamina']

export const PENDENCIAS = [
  'Tomografia',
  'Exame de imagem',
  'Resultado de laboratório',
  'Reacionar especialidade',
  'Avaliação do especialista',
  'Encerrar/trocar/escalonar antibiótico',
  'Coleta/Solicitação de cultura',
  'Resultado de cultura',
  'Transferência externa',
  'Leito de enfermaria',
  'Pré-operatório',
  'Hemoderivados',
  'Hemodiálise',
  'Procedimentos',
  'Conferência familiar',
  'Implantação de dispositivos',
  'Paliatividade',
  'Outras',
] as const

export const PROBLEMAS = [
  { k: 'ipcs', label: 'IPCS' },
  { k: 'itu_ac', label: 'ITU-AC' },
  { k: 'pav', label: 'PAV' },
  { k: 'lesao_pressao', label: 'Lesão por pressão' },
  { k: 'dhel', label: 'DHEL', alerta: 'Considerar correção' },
  { k: 'vm', label: 'Uso de VM' },
  { k: 'sedo', label: 'Uso de sedoanalgesia', alerta: 'Considerar desmame' },
  { k: 'despertar', label: 'Despertar efetivo' },
  { k: 'ira_hd', label: 'IRA em HD' },
  { k: 'ira', label: 'IRA' },
  { k: 'dva', label: 'Choque / uso de DVA' },
  { k: 'febre', label: 'Febre', alerta: 'Considerar troca de ATB / falar com CCIH' },
  { k: 'hipotermia', label: 'Hipotermia', alerta: 'Considerar medidas de aquecimento' },
  { k: 'leuco', label: 'Leucocitose', alerta: 'Considerar troca de ATB / falar com CCIH' },
  { k: 'coma', label: 'Coma arreflexivo' },
  { k: 'rebaixamento', label: 'Rebaixamento do nível de consciência' },
  { k: 'rass_profundo', label: 'RASS -4/-5 ou necessidade de sedação profunda' },
  { k: 'delirium', label: 'Delirium — CAM-ICU positivo' },
  { k: 'dor_bps', label: 'Dor / desconforto — BPS maior que 3' },
  { k: 'hipertensao_refrataria', label: 'Hipertensão de difícil controle / refratária' },
  { k: 'disglicemia', label: 'Disglicemia' },
  { k: 'ritmo', label: 'Alteração de ritmo e/ou frequência', alerta: 'Considerar controle de ritmo, frequência cardíaca e solicitar ECG' },
  { k: 'hipertensao', label: 'Hipertensão', alerta: 'Avaliar meta de PAM/PAS' },
  { k: 'pospcr', label: 'Pós-PCR' },
  { k: 'falencia', label: 'Falência terapêutica' },
  { k: 'balanco', label: 'Balanço hídrico + / Edema', alerta: 'Avaliar infusões' },
  { k: 'dist_hemato', label: 'Distúrbios hematológicos', alerta: 'Considerar hemoderivados' },
  { k: 'coagulacao', label: 'Distúrbio de coagulação', alerta: 'Reavaliar TP, TTPA e INR / risco hemorrágico' },
  {
    k: 'sangramento',
    label: 'Sangramento ativo',
    alerta: 'Avaliar suspensão da dieta e profilaxia de TEV',
    grave: true,
  },
] as const

export type ProbKey = (typeof PROBLEMAS)[number]['k']

export type DesfechoTipo = '' | 'Óbito' | 'Transferência externa' | 'Transferência interna' | 'Transferência à UTI' | 'Alta'
export type Desfecho = { tipo: DesfechoTipo; data: string; hora: string; observacoes: string; destino?: string }
export type MetaP6Status = 'Planejada' | 'Em andamento' | 'Alcançada' | 'Não alcançada' | 'Suspensa'
export const MODOS_VM_P6 = ['PSV','VCV','PCV','PRVC','SIMV (VCV)','SIMV (PCV)','SIMV + PSV','CPAP/PS','CPAP','APRV','BIPAP'] as const
export type ModoVMP6 = (typeof MODOS_VM_P6)[number]
export type MetaP6 = {
  id: string
  descricao: string
  data: string
  alcancada: boolean
  categoria?: string
  indicador?: string
  linhaBase?: string
  alvo?: string
  valorAtual?: string
  unidade?: string
  prazo?: string
  status?: MetaP6Status
  plano?: string
  observacoes?: string
}
export type LeituraControleP6 = { valor:number; hora?:string }
export type LeituraPressaoP6 = { pas:number; pad:number; hora?:string }
export type ControleSnapshotP6 = {
  id: string
  data: string
  hora: string
  criadoEm?: number
  fcAfericoes: LeituraControleP6[]
  paAfericoes: LeituraPressaoP6[]
  frAfericoes: LeituraControleP6[]
  spo2Afericoes: LeituraControleP6[]
  tempAfericoes: LeituraControleP6[]
  glicemiaAfericoes: LeituraControleP6[]
  diureseAfericoes: LeituraControleP6[]
}

export type PediatriaPAT = { appearance:string; breathing:string; circulation:string; notes:string }
export type PediatriaVacina = { nome:string; idade:string; status:'confirmada'|'atrasada'|'nao_aplicada'|'nao_informada' }
export type PediatriaCalculo = { medicamento:string; pesoKg:string; doseMgKg:string; concentracaoMgMl:string; volumeFinalMl:string; diluente:string; tempoMin:string; resultadoMl:string; observacoes:string; doseMg?:string; ampolaMl?:string; concentracaoFinalMgMl?:string; via?:string; perfilId?:string; apresentacaoId?:string }

export type JustificativaSaps3 = { id: string; profissional: string; texto: string; dataHora: string; acao: 'salvar' | 'limpar' | 'sair' }

export type ImportacaoOriginalP6 = { id:string; importadoEm:string; texto:string; origem?:'cadastro'|'admissao' }

export type LeitoState = {
  planilhaClinicaP6?: import('./planilha-clinica').PlanilhaPaciente
  evolucaoRascunhoP6?:string
  solicitacoesMedicasP6?: import('./solicitacoes-medicas-p6').SolicitacaoMedicaP6[]
  revisoesProfilaxiasP6?: Record<string,Record<string,string>>
  datasUltimaAlteracaoTopicosP6?: {laboratorio?:string;vitais?:string}
  perfilPacienteP6?: {categoria:'instavel'|'observacao'|'estavel';ordem?:number}
  bundleUtiP6?: BundleUtiP6
  /** Discussões clínicas geradas pelo ChatGPT e confirmadas para este paciente. */
  discussoesIAP6?: Array<{id:string;dataHora:string;texto:string;origem:'chatgpt'}>
  evolucaoDiariaP6?: { data:string; texto:string; atualizadoEm:string }
  /** Cópias integrais dos textos colados e efetivamente aplicados ao prontuário. */
  importacoesOriginaisP6?: ImportacaoOriginalP6[]
  /** Texto integral colado para comparação, sem interpretação clínica. */
  versoesEvolucaoP6?: Record<string,{texto:string;data:string;salvoEm:string}[]>
  exportarCondutaP6?: {texto:string;atualizadoEm:string}
  evolucoesRecentesP6?: Record<string,{id:string;texto:string;data:string;salvoEm:string;profissional:string;baseGerada?:string}>
  evolucoesComparativasP6?: Array<{id:string;texto:string;salvoEm:string;data:string;profissional?:string}>
  evolucaoAtualComparativaP6?: {id:string;texto:string;salvoEm:string}
  saps3Justificativas?: JustificativaSaps3[]
 pediatricPATSelections?: { appearance:string[]; breathing:string[]; circulation:string[] }
 pediatricPAT?: PediatriaPAT
  pediatricHistory?: { gestacao:string; parto:string; prematuridade:string; prematuridadeSemanas?:string; prematuridadeMotivo?:string; apgar1:string; apgar5:string; desenvolvimento:string; alimentacao:string; antecedentes:string; cirurgias?:string; internacoes?:string; alergias?:string; familiares?:string }
 pediatricVaccines?: PediatriaVacina[]
  pediatricMilestones?: Record<string, 'atingido' | 'nao_atingido'>
  pediatricGrowth?: Array<{id:string;data:string;meses:number;alturaCm:number;sexo:'Masculino'|'Feminino'}>
  idadeMesesPediatria?: string
  idadeUnidadePediatria?: 'meses' | 'anos'
  pcalPediatria?: string
 pediatricVitals?: { fc:string; fr:string; pas:string; spo2:string; temp:string }
 pediatricCalc?: PediatriaCalculo
 pediatricHidratacao?: { percentual:string; intervaloHoras:string; pesoKg:string; base:string; baseVolumeMl:string; naclConcentracao:string; naclAlvoMeqL:string; kclConcentracao:string; kclAlvoMeqL:string; glicoseConcentracao:string; glicoseAlvoPercentual:string }
 estadoGeralP6?: 'bom'|'regular'|'mau'|'grave'|'gravissimo'
 estadoHemodinamicoP6?: ''|'estavel'|'instavel'
 fcHemodinamicaP6?: string
 paHemodinamicaP6?: string
 padraoRespiratorioEnfermariaP6?: 'eupneico'|'taquipneico'|'bradipneico'|'dispneico'|'apneico'
 labTexto?: string
 outrosLabs?: string
 leito?: number
 vmParametrosP6?: ParametrosVentilacaoP6
 vmHistoricoP6?: Array<{id:string;data:string;hora:string;criadoEm?:number;origem?:'manual'|'foto'|'revisao';modo:string;parametros:ParametrosVentilacaoP6;observacoes:string;sincronia?:SincroniaVmP6}>
 p6ControlesHistorico?: ControleSnapshotP6[]
  avaliacaoBeiraLeitoP6?: {data:string;hora:string}
  saturacaoAcima94P6?: 'sim'|'nao'|''
  spo2Status?: string
  diureseEnfermariaP6?: 'presente'|'ausente'|'nao_registrada'
  controlesSemAlteracoesDataP6?: string
  controlesSemAlteracoesAnteriorP6?: {
    fc:string;fcManual?:boolean;pa:string;paManual?:boolean
    tempStatus?:string;temperaturaConfirmada?:boolean;febreSim:boolean;hipotermiaSim:boolean
    glicemia:string;glicemiaConfirmada?:boolean;spo2Status?:string
  }
 /** Fotos armazenadas no Supabase Storage privado, sem uso de IA. */
 fotosGlicemiaP6?: LeitoState['fotosSinaisVitais']
 fotosSinaisVitais?: Array<{id:string;data:string;criadoEm:number;caminho:string;formato:string}>
 metasHistoricoP6?: MetaP6[]
 examesImagem?:Array<{id:string;tipo:string;data:string;hora?:string;laudo:string;solicitado?:boolean}>;
 examesImagemExcluidosP6?:import('./imagens-planilha-p6').ExclusaoImagemPlanilhaP6[];
 rassProfundoNecessario?:boolean;
 camIcu?:Array<{id:string;data:string;turno:string;rass:string;f1:boolean;f2:boolean;f3:boolean;f4?:boolean;resultado:string}>;
  p6Problemas?:Array<{id:string;nome:string;detalhe:string;status:string}>;
  pendenciasAjustesP6?:Record<string,{texto:string;excluida?:boolean}>;
  p6Pendencias?:Array<{id:string;nome:string;detalhe:string;prazo:string;dataCriacao?:string;status:string}>;
  condutasEditadas?:Record<string,string>;
  p6Integracoes?: { controlesHoras?:string; culturasAtb?:string; revisaoSedacao?:string; acessoHd?:string; hdData?:string; hdStatus?:string; evacData?:string; dispositivos?: Array<{id:string;nome:string;data:string;local:string;debito:string;debitoHoras?:string;aspecto:string;revisao:string;justificativa:string;retirado?:string}>; viaUrinaria?:string;padraoUrinario?:string;aspectoUrinario?:string;diureseMl?:string;diureseHoras?:string;choque?:string;metaPam?:string;lactatoAnterior?:string;extremidades?:string;reavaliarPerfusao?:string;rassMeta?:string;indicacaoProfunda?:string;despertar?:string;tre?:string;resultadoTre?:string;viaAereaPosTre?:string;atbRevisoes?:Record<string,{culturas:string;conduta:string;duracao:string;renal:string;justificativa:string}>; atbEscalonamentos?:Record<string,{decisao:'Sim'|'Não';adicionados:string[]}> }
  desfecho: Desfecho
  diag: string
  cid?: string
  procedimento?: string
  diagSecundaria?: string
  saps3?: Record<string,string>
  iniciais: string
  nomeCompleto: string
  nomeMae?: string
  cartaoSus?: string
  phmP6?: {pacienteChave:string;campos:Record<string,string>}
  sinanP6?: Record<string,import('./sinan-p6').RascunhoSinanP6>
  hemopaRev3P6?: {pacienteChave:string;campos:Record<string,string>}
  prontuario: string
  dataNascimento: string
  admissaoHospital?: string
  admissaoSetor?: string
  peso: string
  idade: string
  sexo: 'Masculino' | 'Feminino'
  dataIctus: string
  antecedentes: string
  alergias: string
  reconciliacaoMedicamentosa?: string
  procedencia?: string

  dietaVia: string
  dietaNptP6?: import('./npt-prescricao-p6').NptPrescricaoP6
  dietaTipo?: string
  dietaHorario?: string
  aporteMeta?: string
  aporteUnidade?: 'mg/kg/min' | 'g/dia'
  aporteConcentracao?: string
  dietaVazao?: string
  restricaoHidrica?: boolean
  limiteHidrico24h?: string
  ingestaHidrica24h?: string
  metaBalanco24h?: string
  dietaDrc?: boolean
  dietaDiabetico?: boolean
  dietaHipertenso?: boolean
  hidroVia: '' | 'venosa' | 'oral_gavagem' | 'ambas'
  hidroOralSol?: string
  hidroOralDoseMl?: string
  hidroOralIntervaloH?: string
  hidroVenosaSol?: string
  hidroVenosaVol?: string
  hidroVenosaMlH?: string
  hidroVenosaDoseMl?: string
  hidroVenosaIntervaloMin?: string
  hidroSol: string
  hidroVol: string
  hidroMlH?: string
  hidroVenosaDoseUnicaMl?: string
  hidroVenosaIntervaloUnicoMin?: string
  hidroDoseMl?: string
  hidroIntervaloH?: string
  tevSim: boolean
  tevTxt: string
  lamgSim: boolean
  lamgTxt: string
  atbSim: boolean
  atbs: Atb[]
  atbPrevSim: boolean
  atbsPrev: Atb[]
  culturas: Record<string, Cultura>
  outrasCulturas: OutroComData[]
  dvaStop: boolean
  dvaStopData: string
  dvaStopHora?: string
  dvaStopDrogas?: string[]
  sedoStop: boolean
  sedoStopData: string
  sedoStopHora?: string
  sedoStopDrogas?: string[]
  pcrData?: string
  pcrHora?: string
  pcrCiclos?: string
  cabeceiraElevada: boolean
  cabeceiraGraus: string
  lesaoPressaoLocal: string
  lesaoPressaoGrau: string
  dvaSim: boolean
  dva: Record<string, Infusao>
  tec: string
  lactato: string
  sedoSim: boolean
  sedo: Record<string, Sedativo>
  escalaNeuroP6?: 'rass'|'glasgow'
  rass: string
  avaliacoesBpsP6?: import('./avaliacao-bps').AvaliacaoBps[]
  bps: string
  glasgowOcular: string
  glasgowVerbal: string
  glasgowMotora: string
  neuroDescricao: string
  pupilas: string
  o2Sim: boolean
  o2Interface: string
  o2Litros?: string
  o2FiO2?: string
  viaAereaImplante: string
  viaAereaTroca: string
  vmModo: string
  vmParams: string
  vmAcoplado: boolean
  vmSincronico: boolean
  vmAssincronico?: boolean
  vmAssincroniaTipoP6?: string
  vmAssincroniasAssociadasP6?: string[]
  sngSim: boolean
  sngAspecto?: string
  svdAspecto?: string
  sngDebitoHoras?: string
  sneSim?: boolean
  sneDebito?: string
  sneDebitoHoras?: string
  sneImplante?: string
  sneAspecto?: string
  sngDebito: string
  sngImplante: string
  sngTroca: string
  svdSim: boolean
  svdDebito: string
  svdImplante: string
  svdTroca: string
  diureseSemSvd: '' | 'anurico' | 'fralda'
  balanco: string
  cvcSim: boolean
  cvcTxt: string
  cvcImplante: string
  cvcTroca: string
  outrosDispositivosSim: boolean
  outrosDispositivos: string[]
  outrosDispositivosDatas: string[]
  drenoSim: boolean
  drenos: string[]
  hdSim: boolean
  hdTxt: string

  fc: string
  pa: string
  fcAfericoes?: number[]
  paAfericoes?: Array<{pas:number;pad:number}>
  fcManual?: boolean
  paManual?: boolean
  fr: string
  spo2: string
  spo2Min?: string
  spo2Max?: string
  pasMin?: string
  padMin?: string
  pasMax?: string
  padMax?: string
  febreSim: boolean
  hipotermiaSim: boolean
  temp: string
  tempMin?: string
  tempMax?: string
  tempStatus?: string
  temperaturaConfirmada?: boolean
  glicemia: string
  glicemiaValor: string
  glicemiaMin?: string
  glicemiaMax?: string
  glicemiaRevisaoP6?: import('./revisao-glicemia-p6').RevisaoGlicemiaP6
  evac: '' | 'sim' | 'nao'
  evacAspecto: string
  evacUltima: string

  hb: string
  ht: string
  leuco: string
  padraoLeuco: string
  plaquetas: string
  magnesio: string
  labHistory?: LabSnapshot[]
  laboratorioSelecaoResumoP6?: import('./selecao-resumo-laboratorio-p6').SelecaoResumoLabP6|null
  outrosLaboratorios: string
  tp: string
  ttpa: string
  inr: string
  tgo: string
  tgp: string
  creat: string
  ureia: string
  sodio: string
  potassio: string
  gaso: MedidasGasometria
  gasometriasP6?: Array<GasometriaImportada & { id: string }>
  gasometriasExcluidasP6?: Record<string,true>
  gasometriaAtualP6?: { data: string; tipo: TipoGasometria;horaColeta?:string }
  rxSim: boolean
  rxData: string
  rxAchados: string
  tcSim: boolean
  tc: { cranio: TcRegiao; torax: TcRegiao; abdomen: TcRegiao }
  tcLaudo: string
  tcOutros: OutroComData[]

  prescEscolhas?: Record<string, 'topico'|'prescricao'|'ambos'>
  /** Texto editado na lista da prescrição para um item automático, indexado pelo texto original do tópico. */
  prescEditados?: Record<string, string>
  /** Marcações SOS/ACM escolhidas para linhas editadas da prescrição. */
  prescEditadosMarcadores?: Record<string, { sos?: boolean; acm?: boolean }>
  /** Via, aprazamento e modo de administração para itens automáticos, indexados pelo texto original do tópico. */
  prescEditadosDetalhes?: Record<string, { via?: string; aprazamento?: string; dose?: string; diluicao?: string; modoAdministracao?: string; apresentacao?: string; quantidade?: string; unidade?: string; textoOriginal?: string; revisaoImportacao?: string; camposAdministracaoSeparados?: boolean }>
  /** Marcações SOS/ACM para itens manuais, indexadas pela posição da linha. */
  prescManualMarcadores?: Record<string, { sos?: boolean; acm?: boolean }>
  /** Via, aprazamento e instrução de administração para cada medicamento manual. */
  prescManualDetalhes?: Record<string, { via?: string; aprazamento?: string; dose?: string; diluicao?: string; modoAdministracao?: string; apresentacao?: string; quantidade?: string; unidade?: string; textoOriginal?: string; revisaoImportacao?: string; camposAdministracaoSeparados?: boolean }>
  /** Itens automáticos mantidos nos tópicos, mas ocultados apenas da prescrição. */
  prescOcultos?: string[]
  /** Acréscimos de medicamentos separados por data. */
  prescricaoAcrescimos?: Array<{data:string;itens:string[];detalhes?:LeitoState['prescManualDetalhes'];marcadores?:LeitoState['prescManualMarcadores']}>
  prescricaoAcrescimosHistorico?: Array<{id:string;data:string;geradoEm:string;itens:string[];turno?:string;profissional?:string;snapshot?:NonNullable<LeitoState['prescricaoAcrescimos']>[number]}>
  /** Data selecionada na prescrição atual, visível também no atalho Resumo dos Leitos. */
  prescricaoDataAtualP6?: string
  prescricaoRascunhoP6?: NonNullable<LeitoState['prescricaoHistorico']>[number]
  prescricaoHistorico?: {id?:string; data:string; profissional?:string; salvoEm?:string; turno?:string; itens:string[]; antibioticos:Atb[]; snapshot?: Partial<LeitoState>}[]
  prescManual: string[]
  pendencias: Record<string, boolean>
  pendTcRegiao: string
  pendImagem?: string
  pendLaboratorio?: string
  pendEspecialidade?: string
  pendOutrasTexto?: string
  implantacaoDispositivosData?: string
  pendCultura: string
  resultadoCultura: string
  culturaColetaData?: string
  resultadoCulturaData: string
  hemoderivados: Record<string, boolean>
  especialistas: Record<string, boolean>
  avaliacaoPreviaEspecialistas: Record<string, boolean>
  avaliacaoPreviaDetalhes: Record<string, AvaliacaoEspecialista>
  avaliacoesEspecialistasP6?: Array<{id:string;especialidade:string;data:string;conduta:string;solicitacao?:string;origem?:'importacao-prontuario';importacaoId?:string;fotos?:NonNullable<LeitoState['fotosSinaisVitais']>}>
  avaliacaoPreviaOutros: OutroComData[]
  implantacaoDispositivosTxt: string
  procData: string
  procNome: string
  confFamData: string
  altaEnfermariaData: string
  checkout: Record<string, boolean>
  probOverride: Partial<Record<ProbKey | `lab:${string}`, boolean>>
  probResolvido: Record<string, boolean>
  outrosSim: boolean
  outrosTxt: string
  acaoAntibiotico?: '' | 'Encerrar' | 'Trocar' | 'Escalonar'
  metas: string[]
  condutas: string[]
  condutasAtualizadasEmP6?: string
  configuracaoEvolucaoP6?: {excluidos:string[]}
  revisoesTextoEvolucaoP6?: Record<string,{texto:string;fonte:string}>
  confirmacoes?: Record<string, boolean>
  protocolosMacedo?: ProtocoloPaciente[]
}

const emptyAtb = (): Atb => ({ nome: '', data: '', conc: '', vazao: '', fim: '', aprazamento: '' })

export function createLeito(): LeitoState {
  return {
    pediatricPAT: { appearance:'', breathing:'', circulation:'', notes:'' },
    pediatricHistory: { gestacao:'', parto:'', prematuridade:'', apgar1:'', apgar5:'', desenvolvimento:'', alimentacao:'', antecedentes:'' },
    pediatricVaccines: [],
    pediatricVitals: { fc:'', fr:'', pas:'', spo2:'', temp:'' },
    pediatricCalc: { medicamento:'', pesoKg:'', doseMgKg:'', concentracaoMgMl:'', volumeFinalMl:'', diluente:'', tempoMin:'', resultadoMl:'', observacoes:'' },
    desfecho: { tipo: '', data: '', hora: '', observacoes: '' },
    diag: '',
    iniciais: '',
    nomeCompleto: '',
    prontuario: '',
    dataNascimento: '',
    admissaoHospital: '',
    admissaoSetor: '',
    peso: '',
    idade: '',
    sexo: 'Masculino',
    dataIctus: '',
    antecedentes: '',
    alergias: '',
    procedencia: '',
    dietaVia: '',
    dietaTipo: '',
    dietaVazao: '',
    hidroVia: '',
    hidroSol: '',
    hidroVol: '',
    tevSim: false,
    tevTxt: '',
    lamgSim: false,
    lamgTxt: '',
    atbSim: false,
    atbs: [emptyAtb()],
    atbPrevSim: false,
    atbsPrev: [emptyAtb()],
    culturas: Object.fromEntries(CULTURAS.map((x) => [x, { on: false, detalhe: '', data: '' }])),
    outrasCulturas: [{ texto: '', data: '' }],
    dvaStop: false,
    dvaStopData: '',
    sedoStop: false,
    sedoStopData: '',
    cabeceiraElevada: false,
    cabeceiraGraus: '',
    lesaoPressaoLocal: '',
    lesaoPressaoGrau: '',
    dvaSim: false,
    dva: Object.fromEntries(DVAS.map((d) => [d.k, { ...padraoInfusao(d.k),on:false,vazao: '' }])),
    tec: '',
    lactato: '',
    sedoSim: false,
    sedo: Object.fromEntries(SEDATIVOS.map((f) => [f.k, { ...padraoInfusao(f.k),on: false, vazao: '' }])),
    rass: '',
    bps: '',
    glasgowOcular: '',
    glasgowVerbal: '',
    glasgowMotora: '',
    neuroDescricao: '',
    pupilas: '',
    o2Sim: false,
    o2Interface: 'Cateter Nasal',
    o2Litros: '',
    viaAereaImplante: '',
    viaAereaTroca: '',
    vmModo: 'PSV',
    vmParams: '',
    vmParametrosP6: { fio2:'', peep:'', volumeCorrente:'', frequencia:'', pressaoSuporte:'', pressaoInspiratoria:'', pressaoPico:'', pressaoPlato:'', relacaoIE:'', volumeMinuto:'' },
    vmHistoricoP6: [],
    p6ControlesHistorico: [],
    fotosSinaisVitais: [],
    fotosGlicemiaP6: [],
    vmAcoplado: false,
    vmSincronico: false,
    vmAssincronico: false,
    sngSim: false,
    sngDebito: '',
    sngImplante: '',
    sngTroca: '',
    svdSim: false,
    svdDebito: '',
    svdImplante: '',
    svdTroca: '',
    diureseSemSvd: '',
    balanco: '',
    cvcSim: false,
    cvcTxt: '',
    cvcImplante: '',
    cvcTroca: '',
    outrosDispositivosSim: false,
    outrosDispositivos: [''],
    outrosDispositivosDatas: [''],
    drenoSim: false,
    drenos: [''],
    hdSim: false,
    hdTxt: '',
    fc: '',
    pa: '',
    fr: '',
    spo2: '',
    febreSim: false,
    hipotermiaSim: false,
    temp: '',
    glicemia: '',
    glicemiaValor: '',
    evac: '',
    evacAspecto: 'Normais',
    evacUltima: '',
    hb: '',
    ht: '',
    leuco: '',
    padraoLeuco: '',
    plaquetas: '',
    magnesio: '',
    outrosLaboratorios: '',
    tp: '',
    ttpa: '',
    inr: '',
    tgo: '',
    tgp: '',
    creat: '',
    ureia: '',
    sodio: '',
    potassio: '',
    gaso: { ph: '', pco2: '', po2: '', hco3: '', be: '' },
    rxSim: false,
    rxData: '',
    rxAchados: '',
    tcSim: false,
    tc: {
      cranio: { on: false, data: '' },
      torax: { on: false, data: '' },
      abdomen: { on: false, data: '' },
    },
    tcLaudo: '',
    tcOutros: [{ texto: '', data: '' }],
    prescManual: [''],
    prescOcultos: [],
    pendencias: {},
    pendTcRegiao: '',
    pendImagem: '',
    pendLaboratorio: '',
    pendEspecialidade: '',
    pendCultura: '',
    resultadoCultura: '',
    culturaColetaData: '',
    resultadoCulturaData: '',
    hemoderivados: {},
    especialistas: {},
    avaliacaoPreviaEspecialistas: {},
    avaliacaoPreviaDetalhes: {},
    avaliacaoPreviaOutros: [{ texto: '', data: '' }],
    implantacaoDispositivosTxt: '',
    procData: '',
    procNome: '',
    confFamData: '',
    altaEnfermariaData: '',
    checkout: {},
    probOverride: {},
    probResolvido: {},
    outrosSim: false,
    outrosTxt: '',
    acaoAntibiotico: '',
    metas: [''],
    metasHistoricoP6: [],
    condutas: [''],
    confirmacoes: {},
    protocolosMacedo: [],
  }
}

const num = (v: string) => {
  const n = numeroClinicoP6(v)
  return Number.isFinite(n) ? n : 0
}

export function doseMcgKgMin(conc: string, vazao: string, peso: string): number | null {
  const c = num(conc)
  const v = num(vazao)
  const p = num(peso)
  if (c > 0 && v > 0 && p > 0) return (v * c * 16.6667) / p
  return null
}

/** Catecolaminas: conc em mcg/ml → mcg/kg/min. Vasopressina: conc em UI/ml → UI/min (não depende do peso). */
export function doseDva(k: string, conc: string, vazao: string, peso: string): number | null {
  const c = num(conc)
  const v = num(vazao)
  if (!(c > 0 && v > 0)) return null
  if (k === 'vasopressina'||k==='nitroglicerina') return (c * v) / 60
  const p = num(peso)
  return p > 0 ? (c * v) / 60 / p : null
}

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const isoToUtc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return y && m && d ? Date.UTC(y, m - 1, d) : null
}

/** Dias inteiros de `from` até `to` (datas YYYY-MM-DD). */
export function diffDays(from: string, to: string): number | null {
  const a = isoToUtc(from)
  const b = isoToUtc(to)
  if (a === null || b === null) return null
  return Math.round((b - a) / 86_400_000)
}

export const formatBR = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '')

export function atbsFinalizando(s: LeitoState, hoje: string) {
  if (!s.atbSim) return []
  return s.atbs.flatMap((a) => {
    if (!a.data) return []
    const dias = diffDays(a.data, hoje)
    return dias !== null && ATB_DIAS_ALERTA.includes(dias) ? [{ nome: a.nome || 'Antimicrobiano sem nome', dias }] : []
  })
}

export function computeAutoPendencias(s: LeitoState, hoje: string): Record<string, boolean> {
  return {

  }
}

export function isPendenciaAtiva(s: LeitoState, p: string, hoje: string) {
  return s.pendencias[p] ?? computeAutoPendencias(s, hoje)[p] ?? false
}

export function procedimentoAmanha(s: LeitoState, hoje: string) {
  return s.pendencias['Procedimentos'] === true && !!s.procData && diffDays(hoje, s.procData) === 1
}

export type CheckoutItem = { id: string; titulo: string; detalhe?: string }

export function checkoutItens(s: LeitoState, hoje: string): CheckoutItem[] {
  const itens: CheckoutItem[] = []
  for (const p of PENDENCIAS) {
    if (!isPendenciaAtiva(s, p, hoje)) continue
    let detalhe: string | undefined
    if (p === 'Tomografia') detalhe = s.pendTcRegiao || undefined
    if (p === 'Exame de imagem') detalhe = s.pendImagem || undefined
    if (p === 'Resultado de laboratório') detalhe = s.pendLaboratorio || undefined
    if (p === 'Reacionar especialidade') detalhe = s.pendEspecialidade || undefined
    if (p === 'Coleta/Solicitação de cultura') detalhe = [s.pendCultura, s.culturaColetaData && `Data da coleta: ${formatBR(s.culturaColetaData)}`].filter(Boolean).join(' — ') || undefined
    if (p === 'Resultado de cultura') detalhe = [s.resultadoCultura, s.resultadoCulturaData && `em ${formatBR(s.resultadoCulturaData)}`].filter(Boolean).join(' ') || undefined
    if (p === 'Encerrar/trocar/escalonar antibiótico') {
      const f = atbsFinalizando(s, hoje)
      detalhe = f.length ? `${f.map((a) => `${a.nome} (${a.dias} dias)`).join(', ')} — Coletar culturas antes da troca, quando indicado` : 'Coletar culturas antes da troca, quando indicado'
    }
    if (p === 'Avaliação do especialista') {
      const sel = ESPECIALIDADES.filter((e) => s.especialistas[e])
      detalhe = sel.length ? sel.join(', ') : undefined
      if (s.especialistas['Cardiologia']) detalhe = [detalhe, 'Avaliar solicitação de pré-operatório'].filter(Boolean).join(' — ')
    }
    if (p === 'Leito de enfermaria') {
      detalhe = s.altaEnfermariaData ? `Data solicitada da alta: ${formatBR(s.altaEnfermariaData)} — Avaliar troca de AIH` : 'Avaliar troca de AIH'
    }
    if (p === 'Pré-operatório') detalhe = 'Avaliar pré-operatório'
    if (p === 'Hemoderivados') {
      const sel = HEMODERIVADOS.filter((h) => s.hemoderivados?.[h])
      detalhe = sel.length ? sel.join(', ') : undefined
    }
    if (p === 'Procedimentos') {
      detalhe = [s.procNome, s.procData && `em ${formatBR(s.procData)}`].filter(Boolean).join(' ') || undefined
    }
    if (p === 'Conferência familiar') detalhe = s.confFamData ? `Em ${formatBR(s.confFamData)}` : undefined
    if (p === 'Implantação de dispositivos') detalhe = s.implantacaoDispositivosTxt || undefined
    itens.push({ id: `pend:${p}`, titulo: p, detalhe })
  }
  itens.push({ id: 'fixo:evolucao', titulo: 'Evolução' })
  itens.push({ id: 'fixo:prescricao', titulo: 'Prescrição' })
  itens.push({ id: 'fixo:laboratorio', titulo: 'Laboratório' })
  return itens
}

export function creatininaClcrP6(s:LeitoState){
 const hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem'}).format(new Date())
 const digitada=parseLabText(s.outrosLaboratorios||'').creat
 const lab=[...(s.labHistory||[])].filter(x=>x.date&&x.date<=hoje&&String(x.values?.creat||'').trim()).sort((a,b)=>compararColetasLabP6(b,a))[0]
 const texto=String(digitada||lab?.values.creat||s.creat||'').trim(),data=digitada?'':lab?.date||''
 const match=/^([\d.,]+)\s*(mg\s*\/\s*d[lL]|[µμu]mol\s*\/\s*[lL])?$/i.exec(texto)
 const valor=match?numeroClinicoP6(match[1])/(match[2]&&/mol/i.test(match[2])?88.4:1):NaN
 const aviso=!texto?'Creatinina não informada.':!Number.isFinite(valor)||valor<=0?'Confira o valor e a unidade da creatinina.':data?'Creatinina de '+data.split('-').reverse().join('/')+(data!==hoje?'; confirme se ainda representa a função renal atual.':'.'):'Creatinina do campo atual, sem data de coleta; confirme sua atualidade.'
 return {valor:Number.isFinite(valor)&&valor>0?valor:null,texto,data,aviso,unidadeAssumida:!!match&&!match[2]}
}
export function calcTfg(s:LeitoState):number|null {
 const peso=num(s.peso),idade=num(s.idade),creat=creatininaClcrP6(s).valor
 if(!(peso>0&&idade>0&&idade<140&&creat!==null&&creat>0)||!['Feminino','Masculino'].includes(s.sexo))return null
 const tfg=((140-idade)*peso)/(72*creat)
 return s.sexo==='Feminino'?tfg*.85:tfg
}

export function hidroMlKg(s: LeitoState): number | null {
  const peso = num(s.peso)
  const vol = num(s.hidroVol)
  if (peso > 0 && vol > 0) return vol / peso
  return null
}

export const isIctus = (diag: string) => /AVC[HI]/i.test(diag)

export const hbBaixa = (hb: string) => hb !== '' && num(hb) < 7

export function computeAutoProblems(s: LeitoState): Partial<Record<ProbKey, boolean>> {
  s = {...s,...currentLab(s)}
  return {
    vm: s.o2Sim && (s.o2Interface === 'iot' || s.o2Interface === 'tqt' && s.vmAcoplado),
    ira_hd: s.hdSim,
    dva: s.dvaSim,
    febre: s.febreSim || (s.temp !== '' && num(s.temp) > 37.8),
    hipotermia: !!s.hipotermiaSim || (s.temp !== '' && num(s.temp) < 35),
    leuco: num(s.leuco) > 11000,
    dhel: (s.sodio !== '' && (num(s.sodio) < 135 || num(s.sodio) > 145)) || (s.potassio !== '' && (num(s.potassio) < 3.5 || num(s.potassio) > 5.1)) || (s.magnesio !== '' && (num(s.magnesio) < 1.7 || num(s.magnesio) > 2.4)) || ((!s.gasometriaAtualP6 || s.gasometriaAtualP6.tipo === 'arterial') && ((s.gaso.ph !== '' && (num(s.gaso.ph) < 7.35 || num(s.gaso.ph) > 7.45)) || (s.gaso.pco2 !== '' && (num(s.gaso.pco2) < 35 || num(s.gaso.pco2) > 45)) || (s.gaso.hco3 !== '' && (num(s.gaso.hco3) < 22 || num(s.gaso.hco3) > 26)))),
    dist_hemato: s.hb !== '' && num(s.hb) < 12,
    coagulacao: (s.inr !== '' && num(s.inr) > 1.2) || (s.tp !== '' && num(s.tp) > 14) || (s.ttpa !== '' && num(s.ttpa) > 40),
    ritmo: /taquicárdic|bradicárdic/i.test(s.fc),
    hipertensao: /hipertens|hipertensiv/i.test(s.pa),
    balanco: alertaRestricaoHidrica(s).length>0,
    rebaixamento: false,
    rass_profundo: escalaNeurologica(s)==='rass'&&(['-4','-5'].includes(s.rass) || !!s.rassProfundoNecessario),
    delirium: s.camIcu?.[s.camIcu.length-1]?.resultado === 'Positivo',
    dor_bps: Number(s.bps) > 3,
    hipertensao_refrataria: false,
    disglicemia: ['Hiperglicêmico','Hipoglicêmico','Hiperglicêmica','Hipoglicêmica'].includes(s.glicemia),
    sedo: s.sedoSim && SEDATIVOS_FORTES.some((k) => s.sedo[k]?.on),
  }
}

/** Clinical values responsible for automatically detected active problems. */
export function detalheLaboratorialProblema(s: LeitoState, k: ProbKey): string {
  s = {...s,...currentLab(s)}
  const n = (v: string) => Number(v.replace(',', '.'))
  const valid = (v: string) => v.trim() !== '' && Number.isFinite(n(v))
  const out: string[] = []
  if (k === 'dist_hemato' && valid(s.hb) && n(s.hb) < 12) out.push(`Anemia — Hb ${s.hb} g/dL`)
  if (k === 'dhel') {
    const add = (v: string, lo: number, hi: number, low: string, high: string, unit: string) => {
      if (!valid(v)) return
      if (n(v) < lo) out.push(`${low}: ${v} ${unit}`)
      else if (n(v) > hi) out.push(`${high}: ${v} ${unit}`)
    }
    add(s.sodio,135,145,'Hiponatremia','Hipernatremia','mEq/L')
    add(s.potassio,3.5,5.1,'Hipocalemia','Hipercalemia','mEq/L')
    add(s.magnesio,1.7,2.4,'Hipomagnesemia','Hipermagnesemia','mg/dL')
    if (!s.gasometriaAtualP6 || s.gasometriaAtualP6.tipo === 'arterial') {
      add(s.gaso.ph,7.35,7.45,'pH baixo','pH elevado','')
      add(s.gaso.pco2,35,45,'pCO2 baixo','pCO2 elevado','mmHg')
      add(s.gaso.hco3,22,26,'HCO3 baixo','HCO3 elevado','mEq/L')
    }
  }
  if (k === 'leuco' && valid(s.leuco) && n(s.leuco) > 11000) { const prev=previousLab(s.labHistory||[],(s.labHistory||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0]?.date||new Date().toISOString().slice(0,10),'leuco'); const trend=labTrend(s.leuco,prev);out.push(`Leucócitos ${s.leuco}/mm³`+(trend==='up'?' — em ascensão':trend==='down'?' — em redução':trend==='same'?' — estável':'')) }
  if (k === 'coagulacao') {
    if (valid(s.inr) && n(s.inr) > 1.2) out.push(`INR ${s.inr}`)
    if (valid(s.tp) && n(s.tp) > 14) out.push(`TP ${s.tp} s`)
    if (valid(s.ttpa) && n(s.ttpa) > 40) out.push(`TTPA ${s.ttpa} s`)
  }
  return out.join(' • ')
}

export function isProblemaAtivo(s: LeitoState, k: ProbKey, auto = computeAutoProblems(s)) {
  return s.probOverride[k] ?? auto[k] ?? false
}

/** When an automatic trigger changes, it wins over any previous manual toggle (mirrors the original panel). */
export function reconcileProblems(prev: LeitoState, next: LeitoState): LeitoState {
  if(Object.keys(next.probOverride).length===0)return next
  const a = computeAutoProblems(prev)
  const b = computeAutoProblems(next)
  const changed = (Object.keys(b) as ProbKey[]).filter((k) => a[k] !== b[k] && k in next.probOverride)
  if (changed.length === 0) return next
  const probOverride = { ...next.probOverride }
  for (const k of changed) delete probOverride[k]
  return { ...next, probOverride }
}

export function glasgowTotal(s: LeitoState): number | null {
  const vals=[s.glasgowOcular,s.glasgowVerbal==='T'?'1':s.glasgowVerbal,s.glasgowMotora].map(v=>parseInt(v,10))
  return vals.every(Number.isFinite) ? vals.reduce((a,b)=>a+b,0) : null
}


/** Normaliza abreviações sem alterar o texto original nem inferir horários. */
export function normalizarAdministracaoPrescricao(texto:string):string {
 return texto.replace(/\bACM\b/gi,'a critério médico (ACM)')
  .replace(/\b(?:SOS|S\/N|S\.N\.|SN)\b/gi,'se necessário (SN)')
  .replace(/\b(?:CONTINUO|CONTÍNUO)\b/gi,'infusão contínua')
  .replace(/\bBIC\b/gi,'BIC (bomba de infusão contínua)')
}
const limparPrescricao=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\bMAV\b/g,'').replace(/\bENDOVENOSO\b/g,'EV').replace(/\bSOS\b/g,'SN').replace(/[^A-Z0-9]+/g,' ').trim()
/** Deduplica somente cópias equivalentes; dose, via, horário e modo distintos permanecem. */
export function prescricaoSemDuplicatas(items:string[]):string[]{
 const output:string[]=[]
 const canonical=(s:string)=>limparPrescricao(s).replace(/\b(?:ACM|A CRITERIO MEDICO)\b/g,'ACM').replace(/\b(?:SE NECESSARIO)\b/g,'SN').replace(/\b(?:BOMBA DE INFUSAO CONTINUA)\b/g,'BIC').replace(/\s+/g,' ').trim()
 for(const item of items){
  if(!item.trim())continue
  const key=canonical(item)
  const index=output.findIndex(other=>canonical(other)===key)
  if(index<0)output.push(item)
  else if(item.length>output[index].length)output[index]=item
 }
 return output
}
/** Oculta o rótulo automático abreviado quando existe a linha detalhada do mesmo esquema. */

/** Resumo visual: mantém dose, diluição, via, horários, BIC e condições. */
export function resumirPrescricao(texto:string):string{
 return textoSolucaoPrescricaoP6(texto)
 .replace(/\b(?:PO PARA SOLUCAO INJETAVEL|PÓ PARA SOLUÇÃO INJETÁVEL|SOLUÇÃO INJETÁVEL|EMULSÃO INJETÁVEL|EMULSAO INJETAVEL)\b/gi,'')
 .replace(/\b(?:DILUIÇÃO|DILUICAO)\s*:\s*/gi,' + ')
 .replace(/\bOBS\.?\s*:\s*/gi,' — ')
 .replace(/\b(\d+)\s*AMPOLA\(S\)/gi,'$1 amp.')
 .replace(/\bBIC \(bomba de infusão contínua\)/gi,'BIC')
 .replace(/\s+-\s+\+/g,' + ')
 .replace(/\s{2,}/g,' ')
 .replace(/\s+-\s+-\s+/g,' — ')
 .trim()
}

export function juntarPrescricao(auto:string[],manuais:string[]):string[]{
 const man=prescricaoSemDuplicatas(manuais)
 const limpo=auto.filter(item=>{
  const a=limparPrescricao(item)
  const nome=a.match(/^(?:ANTIBIOTICO )?([A-Z]+)/)?.[1]
  if(!nome||!man.some(x=>limparPrescricao(x).startsWith(nome+' ')))return true
  // Não suprimir registros de regimes diferentes: só rótulos sem dose/vazão.
  return !/^[A-Za-zÀ-ÿ ]+$/.test(item.trim())
 })
 return prescricaoSemDuplicatas([...limpo,...man]).map(normalizarAdministracaoPrescricao)
}

export function itemPontualOuCondicional(v:string):boolean {
 const t=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 return /\b(SOS|SN|ACM|AGORA|STAT|IMEDIATO)\b|S\/N|DOSE UNICA|BOLUS UNICO|UMA VEZ|SE NECESSARIO|A CRITERIO MEDICO|\bSE\s+(?:DOR|DEXTRO|GLICEMIA|FEBRE|NAUSEA|VOMITO|AGITACAO|CONVULSAO)\b|\bSE\s+(?:HOUVER|APRESENTAR)\b/.test(t)
}
export function ordenarItensPrescricaoPdf(itens:string[]):string[] {
 const sos=(valor:string)=>/\bSOS\b|\bSN\b|S\s*\/\s*N\b|SE NECESSARIO|A CRITERIO MEDICO/.test(valor.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase())
 const cuidado=(v:string)=>/^\s*(?:\d+[.)]\s*)?CUIDADOS?\s*:/i.test(v)
 return [...itens.filter(item=>!cuidado(item)&&!sos(item)),...itens.filter(item=>!cuidado(item)&&sos(item)),...itens.filter(cuidado)]
}
export function itemDeHorario(v:string):boolean {
 if(itemPontualOuCondicional(v))return false
 const t=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 return /\b(BIC|INFUSAO CONTINUA|CONTINUO|VAZAO|APRAZAMENTO)\b|ML\s*\/\s*H|\b(?:[468]|12|24)\s*\/\s*(?:[468]|12|24)\s*H?\b|A CADA\s+\d+\s*H|\b\d{1,2}:\d{2}\b/.test(t)
}
const normalizarChavePrescricao=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/gi,' ').replace(/\s+/g,' ').trim().toLocaleUpperCase('pt-BR')
const chavePrescricao=(v:string)=>normalizarChavePrescricao(v)
// Manter associações e formulações distintas mesmo quando a ordem usa um nome comercial.
const nomesPrescricaoP6=[
 ...MEDICAMENTOS.map(nome=>[nome,nome] as const),...sinonimosAntiP6
].map(([termo,nome])=>[normalizarChavePrescricao(termo),normalizarChavePrescricao(nome)] as const)
 .sort(([a],[b])=>b.length-a.length)
export const chaveMedicamentoPrescricao=(v:string)=>{
 const bruto=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleUpperCase('pt-BR').replace(/^\s*(?:\d+[.)-]\s*)?(?:ANTIBIOTICO|ANTIMICROBIANO)\s*:?\s*/,'').trim()
 if(!bruto)return ''
 const texto=normalizarChavePrescricao(bruto)
 if(/\bTAZOCIN\b/.test(texto))return 'PIPERACILINA TAZOBACTAM'
 const conhecido=nomesPrescricaoP6.find(([nome])=>texto===nome||texto.startsWith(nome+' '))
 if(conhecido)return conhecido[1]
 const detalhe=bruto.search(/\s+[—–-]\s+(?=(?:VAZAO|CONCENTRACAO|DILUICAO|DOSE|APRAZAMENTO|HORARIO|INICIO)\b)|\s+\d+(?:[.,]\d+)?\s*(?:MG|MCG|UG|G|UI|MEQ|MMOL|ML|AMP|FR|CP|COMP|COMPRIMIDOS?|GOTAS?)\b|\s+\b(?:EV|IV|VO|ORAL|SUBCUTANEA|SC|IM|INTRAMUSCULAR|INTRAVENOSA|INTRAVENOSO|INTRATECAL)\b|\s+\b(?:A CADA|INICIO:|D[01]|SOS|ACM)\b/i)
 const nome=normalizarChavePrescricao(detalhe>0?bruto.slice(0,detalhe):bruto)
 return nome.replace(/\s+(?:VAZAO|CONCENTRACAO|DILUICAO|DOSE)$/,'').trim()
}
export function prescricaoItemOculto(item:string, ocultos:string[]|undefined):boolean {
 const chave=chavePrescricao(item)
 return (ocultos||[]).some(valor=>chavePrescricao(valor)===chave)
}
/** Updates manual rows without modifying an automatic row of the same medicine. */
export function atualizarPrescricaoManual(s:LeitoState, linhas:string[]):LeitoState {
 const detalhes={...s.prescManualDetalhes},marcadores={...s.prescManualMarcadores}
 for(let i=0;i<Math.max(s.prescManual.length,linhas.length);i++)if(chaveMedicamentoPrescricao(s.prescManual[i]||'')!==chaveMedicamentoPrescricao(linhas[i]||'')){delete detalhes[String(i)];delete marcadores[String(i)]}
 return {...s,prescManual:linhas||[],prescManualDetalhes:detalhes,prescManualMarcadores:marcadores}
}
export function atualizarPrescricaoAutomaticaP6(s:LeitoState,fonte:string,texto:string):LeitoState{
 const mudou=chaveMedicamentoPrescricao(s.prescEditados?.[fonte]||fonte)!==chaveMedicamentoPrescricao(texto)
 return {...s,prescEditados:{...s.prescEditados,[fonte]:texto},...(mudou?{prescEditadosDetalhes:{...s.prescEditadosDetalhes,[fonte]:{}},prescEditadosMarcadores:{...s.prescEditadosMarcadores,[fonte]:{}}}:{})}
}
const NOMES_PROFILAXIA_P6={tev:['Enoxaparina','Heparina não fracionada'],lamg:['Omeprazol','Pantoprazol','Famotidina']} as const
export function nomeProfilaxiaAtual(valor:string,tipo:'tev'|'lamg'){
 const limpo=String(valor||'').replace(/^\s*PROFILAXIA\s+(?:TEV|LAMG)\s*:\s*/i,'').trim()
 const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
 const texto=normal(limpo)
 const encontrados=NOMES_PROFILAXIA_P6[tipo].filter(nome=>new RegExp('\\b'+normal(nome)+'\\b').test(texto))
 if(encontrados.length===1)return encontrados[0]
 if(tipo==='tev'&&!encontrados.length&&/\b(?:hnf|heparina)\b/.test(texto)&&!/\bheparina\s+(?:de\s+)?(?:baixo peso|fracionada|sodica)/.test(texto))return 'Heparina não fracionada'
 return limpo.split(/\s+[—–-]\s+/)[0].replace(/\s+\d+(?:[.,]\d+)?\s*(?:mg|mcg|ui|g)\b.*$/i,'').trim()
}

/** A seleção explícita no tópico clínico pode reativar um protetor
 * anteriormente retirado da prescrição. Não inventa medicamento ou dose. */
export function atualizarLamgPrescricao(s:LeitoState,lamgSim:boolean,lamgTxt=s.lamgTxt):LeitoState{
 const nome=nomeProfilaxiaAtual(lamgTxt,'lamg')
 const selecionado=NOMES_PROFILAXIA_P6.lamg.includes(nome as typeof NOMES_PROFILAXIA_P6.lamg[number])
 const prescOcultos=lamgSim&&selecionado?(s.prescOcultos||[]).filter(v=>!prescricaoItemOculto(nome,[v])&&nomeProfilaxiaAtual(v,'lamg')!==nome):s.prescOcultos
 const prescEditados={...s.prescEditados},prescEditadosMarcadores={...s.prescEditadosMarcadores}
 if(lamgSim&&selecionado){
  if(typeof prescEditados[nome]==='string'&&!prescEditados[nome].trim())delete prescEditados[nome]
  if(prescEditadosMarcadores[nome]?.sos||prescEditadosMarcadores[nome]?.acm)prescEditadosMarcadores[nome]={...prescEditadosMarcadores[nome],sos:false,acm:false}
 }
 return {...s,lamgSim,lamgTxt,prescOcultos,prescEditados,prescEditadosMarcadores}
}

export function totalPeriodico24hP6(volume:string,intervaloMin:string):string{
 const ml=Number(volume.replace(',','.')),min=Number(intervaloMin.replace(',','.'))
 if(!volume.trim()||!intervaloMin.trim()||!Number.isFinite(ml)||!Number.isFinite(min)||ml<=0||min<=0||min>1440)return ''
 const total=ml*1440/min
 return Number.isFinite(total)?String(Number(total.toFixed(2))):''
}
export function totalVazao24hP6(vazao:string):string{
 const mlh=Number(vazao.replace(',','.'))
 return vazao.trim()&&Number.isFinite(mlh)&&mlh>0?String(Number((mlh*24).toFixed(2))):''
}
export function intervaloHidratacaoP6(minutos:string):string{
 const n=Number(minutos)
 if(!minutos||!Number.isFinite(n)||n<=0)return ''
 return n<60?'a cada '+minutos+' min':'a cada '+String(Number((n/60).toFixed(3))).replace('.',',')+'h'
}
export function prescricaoAuto(s: LeitoState): string[] {
  const itens: string[] = []
  itens.push(...linhasDietaHidratacao(s))
  // O nome da categoria TEV/LAMG já está no tópico clínico; na prescrição,
  // manter somente o medicamento selecionado e seus ajustes.
  if (s.tevSim && s.tevTxt.trim()) itens.push(nomeProfilaxiaAtual(s.tevTxt,'tev'))
  if (s.lamgSim && s.lamgTxt.trim()) itens.push(nomeProfilaxiaAtual(s.lamgTxt,'lamg'))
  if (s.atbSim) {
    for (const atb of s.atbs) {
      if (atb.nome) {
        const nomeAtb=atb.nome.split(' — ')[0].trim()
        const chaveAtb=chaveMedicamentoPrescricao(nomeAtb)
        const prescrito=Boolean(chaveAtb)&&(s.prescManual||[]).some(ordem=>chaveMedicamentoPrescricao(ordem)===chaveAtb)
        if(prescrito)continue
        const data = atb.data ? ` (Início: ${atb.data.split('-').reverse().join('/')})` : ''
        // O tópico de ATB guarda nome e datas. Dose, via e intervalo são
        // definidos na prescrição; não repetir o aprazamento do cadastro.
        itens.push(`Antibiótico: ${atb.nome.split(' — ')[0].trim()}${data}`)
      }
    }
  }
  if (s.sedoSim) {
    for (const f of SEDATIVOS) {
      const sed = s.sedo[f.k]
      if (sed?.on) itens.push(`${f.n}${sed.vazao ? ` — Vazão: ${sed.vazao} ml/h` : ''}`)
    }
  }
  if (s.dvaSim) {
    for (const d of DVAS) {
      const inf = s.dva?.[d.k]
      if (infusaoAtiva(inf)) {
        const detalhes = [
          inf.conc && `Concentração: ${inf.conc} ${d.unidade}`,
          inf.vazao && `Vazão: ${inf.vazao} ml/h`,
        ].filter(Boolean)
        itens.push(`${d.n}${detalhes.length ? ` — ${detalhes.join(' — ')}` : ''}`)
      }
    }
  }
  // Itens automáticos removidos na prescrição ficam ocultos em todas as
  // visualizações derivadas (tópico, Ir para e resumo interativo).
  const ocultos = s.prescOcultos || []
  return itens.filter(item => !prescricaoItemOculto(item, ocultos))
}

export type PrescricaoVisualItem = { texto: string; origem: 'topico' | 'adicionada'; index?: number; sourceText?: string }

/**
 * Fonte única da prescrição atual exibida no tópico, resumo e Ir para.
 * O histórico salvo do dia não entra aqui: ele é somente uma cópia para
 * consulta/replicação. Itens manuais removidos e itens automáticos ocultados
 * ficam fora de todas as visualizações atuais.
 */
export function prescricaoVisualAtual(s: LeitoState): PrescricaoVisualItem[] {
  const profilaxiasManuais=new Set((s.prescManual||[]).flatMap(texto=>{const perfil=lerProfilaxiaPrescrita(texto);return perfil?[perfil.nome]:[]}))
  // The full imported order already represents this prophylaxis. Keep its
  // dose/route, without adding a second bare medication label.
  const automaticos = prescricaoAuto(s).filter(Boolean).filter(texto=>!profilaxiasManuais.has(texto))
  const manuais = (s.prescManual || [])
    .map((texto, index) => ({ texto, index }))
    .filter(item => item.texto.trim())
  // A mesma linha pode existir no tópico (automática) e também no campo
  // manual depois de colar/digitar uma prescrição. Ela continua editável no
  // campo manual, mas não deve aparecer duas vezes na lista visual, no resumo
  // e no Ir Para.
  const normalizarLinha = (valor: string) => valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('pt-BR')
  const chavesAutomaticas = new Set(automaticos.map(normalizarLinha))
  const manuaisSemDuplicatas = manuais.filter(item => !chavesAutomaticas.has(normalizarLinha(item.texto)))
  const escolhas = s.prescEscolhas || {}
  const pares = automaticos.flatMap((a, i) => manuaisSemDuplicatas.map(m => ({ a, m: m.texto, i, j: m.index })).filter(p => {
    const nomeAuto = p.a.toLowerCase().split(':').pop()?.trim().split(' ')[0]
    const nomeManual = p.m.toLowerCase().trim().split(' ')[0]
    return Boolean(nomeAuto && nomeManual && nomeAuto === nomeManual && p.a !== p.m)
  }))
  const removidosAuto = new Set(pares.filter(p => escolhas[p.i+'-'+p.j] === 'prescricao').map(p => p.a))
  const removidosManuais = new Set(pares.filter(p => escolhas[p.i+'-'+p.j] === 'topico').map(p => p.m))
  const exibirPrescricao = (texto: string) => textoSolucaoPrescricaoP6(texto).toLocaleUpperCase('pt-BR')
  return [
    ...automaticos.filter(texto => !removidosAuto.has(texto) && !prescricaoItemOculto(texto, s.prescOcultos)).map(texto => ({ texto: s.prescEditados?.[texto] ?? exibirPrescricao(texto), origem: 'topico' as const, sourceText: texto })),
    ...manuaisSemDuplicatas.filter(item => !removidosManuais.has(item.texto)).map(item => ({ texto: exibirPrescricao(item.texto), origem: 'adicionada' as const, index: item.index })),
  ]
}

export function removerItemPrescricao(s:LeitoState,item:PrescricaoVisualItem):LeitoState {
 const indiceManual=item.origem==='adicionada'?item.index:undefined
 const prescManual=(s.prescManual||[]).filter((_,index)=>index!==indiceManual)
 if(!prescManual.length||prescManual[prescManual.length-1]!=='')prescManual.push('')
 const prescManualMarcadores:NonNullable<LeitoState['prescManualMarcadores']>={}
 for(const [key,flags] of Object.entries(s.prescManualMarcadores||{})){
  const index=Number(key)
  if(index===indiceManual)continue
  prescManualMarcadores[String(indiceManual!==undefined&&index>indiceManual?index-1:index)]=flags
 }
 const prescManualDetalhes:NonNullable<LeitoState['prescManualDetalhes']>={}
 for(const [key,detalhes] of Object.entries(s.prescManualDetalhes||{})){
  const index=Number(key)
  if(index===indiceManual)continue
  prescManualDetalhes[String(indiceManual!==undefined&&index>indiceManual?index-1:index)]=detalhes
 }
 const prescOcultos=[...(s.prescOcultos||[])]
 // A prescription-created antibiotic/prophylaxis also lives in the bundle.
 // Removing its manual row must not recreate a bare automatic row.
 if(indiceManual!==undefined){
  const chave=chaveMedicamentoPrescricao(s.prescManual[indiceManual]||item.texto)
  if(chave)for(const automatico of prescricaoAuto({...s,prescManual})){
   if(chaveMedicamentoPrescricao(automatico)===chave&&!prescricaoItemOculto(automatico,prescOcultos))prescOcultos.push(automatico)
  }
 }
 if(item.origem==='topico'&&item.sourceText&&!prescricaoItemOculto(item.sourceText,prescOcultos))prescOcultos.push(item.sourceText)
 const indiceAuto=item.origem==='topico'&&item.sourceText?prescricaoAuto(s).findIndex(texto=>texto===item.sourceText):-1
 const prescEscolhas:NonNullable<LeitoState['prescEscolhas']>={}
 for(const [par,escolha] of Object.entries(s.prescEscolhas||{})){
  const match=/^(\d+)-(\d+)$/.exec(par)
  if(!match)continue
  let i=Number(match[1]),j=Number(match[2])
  if(i===indiceAuto||j===indiceManual)continue
  if(indiceAuto>=0&&i>indiceAuto)i--
  if(indiceManual!==undefined&&j>indiceManual)j--
  prescEscolhas[`${i}-${j}`]=escolha
 }
 return {...s,prescManual,prescManualMarcadores,prescManualDetalhes,prescOcultos,prescEscolhas}
}

/** Keeps exactly one trailing empty slot so the list grows as the user types. */
export function setGrowingList(list: string[], index: number, value: string): string[] {
  const next = [...list]
  next[index] = value
  while (next.length > 1 && next[next.length - 1] === '' && next[next.length - 2] === '') next.pop()
  if (next[next.length - 1] !== '') next.push('')
  return next
}

export function resize<T>(list: T[], size: number, make: () => T): T[] {
  if (size <= list.length) return list.slice(0, size)
  return [...list, ...Array.from({ length: size - list.length }, make)]
}

export { emptyAtb }

/** Pendências derivadas: não grava duplicatas e desaparece quando o resultado é registrado. */
export function pendenciasAutomaticasP6(s:LeitoState):string[] {
 const fmt=(d:string)=>d&&/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d
 const itens:string[]=[]
 for(const [nome,c] of Object.entries(s.culturas||{})){
  if(!c.on||!c.data)continue
  const resultado=(c.detalhe||'').trim()
  if(!resultado||/^(pendente|aguard|em andamento|em an[aá]lise|sem resultado|n[aã]o liberado)/i.test(resultado))
   itens.push('AGUARDA RESULTADO DE '+nome.toUpperCase()+' COLETADA EM '+fmt(c.data))
 }
 for(const [nome,d] of Object.entries(s.avaliacaoPreviaDetalhes||{})){
  if(d.solicitacao&&!d.conduta?.trim())itens.push('AGUARDA AVALIAÇÃO DA '+nome.toUpperCase()+' SOLICITADA EM '+fmt(d.solicitacao))
 }
 for(const item of s.avaliacoesEspecialistasP6||[]){
  if(item.solicitacao&&!item.conduta?.trim())itens.push('AGUARDA AVALIAÇÃO DA '+item.especialidade.toUpperCase()+' SOLICITADA EM '+fmt(item.solicitacao))
 }
 for(const x of s.examesImagem||[]){
  if(x.solicitado&&!x.laudo?.trim())itens.push('AGUARDA '+x.tipo.toUpperCase()+' SOLICITADO EM '+fmt(x.data))
 }
 return [...new Set(itens)]
}

/** Condutas derivadas do setor e de avaliações registradas; não altera dados manuais. */
export function condutasAutomaticas(s: LeitoState, setor: string): string[] {
  const suporte = setorEhUtiP6(setor) || setor === 'Sala Vermelha' ? 'SUPORTE INTENSIVO' : 'SUPORTE DE ' + (setor || 'UTI').toUpperCase()
  const result = [suporte]
  result.push(...condutasProtocolos(s.protocolosMacedo))
  const especialistas = Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(esp=>s.avaliacaoPreviaEspecialistas[esp] && !!s.avaliacaoPreviaDetalhes?.[esp]?.conduta?.trim())
  for (const esp of especialistas) result.push('EM SEGUIMENTO COM '+esp.toUpperCase())
  for (const item of s.avaliacoesEspecialistasP6||[]) if(item.conduta?.trim()) result.push('EM SEGUIMENTO COM '+item.especialidade.toUpperCase())
  for (const item of s.avaliacaoPreviaOutros || []) {
    if (item.texto?.trim() && item.data) result.push('EM SEGUIMENTO COM '+item.texto.trim().toUpperCase())
  }
  if (s.hdSim && !especialistas.some(esp=>esp.toLowerCase().includes('nefrologia'))) result.push('EM SEGUIMENTO COM NEFROLOGIA')
  // Resultado de TRE aparece automaticamente nas condutas, sem modificar as condutas digitadas.
  const tre = s.p6Integracoes?.tre
  const resultadoTre = s.p6Integracoes?.resultadoTre
  const viaAereaPosTre = s.p6Integracoes?.viaAereaPosTre
  if (tre === 'Realizado') {
    const resultado = resultadoTre === 'Tolerado — extubado' ? 'TOLERADO — EXTUBADO'
      : resultadoTre === 'Tolerado' ? 'TOLERADO'
      : resultadoTre === 'Não tolerado' ? 'NÃO TOLERADO'
      : 'RESULTADO PENDENTE'
    result.push('TRE REALIZADO: ' + resultado + (viaAereaPosTre && resultadoTre !== 'Tolerado — extubado' ? ' — ' + viaAereaPosTre.toUpperCase() : ''))
  }
  const unique = Array.from(new Set(result))
  const manual = (s.condutas || []).map(x=>x.trim().toUpperCase())
  return unique.filter(x=>!manual.includes(x))
}

// Classificação orientativa de aferições confirmadas; picos exigem múltiplos registros.
export function classificarFC(valores:number[]):string|undefined {
 const v=valores.filter(n=>Number.isFinite(n)&&n>=20&&n<=260)
 if(!v.length)return undefined
 if(v.every(n=>n>100))return 'Taquicárdico'
 if(v.every(n=>n<60))return 'Bradicárdico'
 if(v.length>1&&v.some(n=>n>100))return 'Picos taquicárdicos'
 if(v.length>1&&v.some(n=>n<60))return 'Picos bradicárdicos'
 if(v[0]>100)return 'Taquicárdico'
 if(v[0]<60)return 'Bradicárdico'
 return 'Normocárdico'
}
export function classificarPA(valores:Array<{pas:number;pad:number}>):string|undefined {
 const v=valores.filter(p=>Number.isFinite(p.pas)&&Number.isFinite(p.pad)&&p.pas>=50&&p.pas<=300&&p.pad>=20&&p.pad<=200&&p.pas>p.pad)
 if(!v.length)return undefined
 const alta=(p:{pas:number;pad:number})=>p.pas>=140||p.pad>=90
 const baixa=(p:{pas:number;pad:number})=>p.pas<90
 if(v.every(baixa))return 'Hipotenso'
 if(v.every(alta))return 'Hipertenso'
 if(v.length>1&&v.some(baixa))return 'Picos hipotensivos'
 if(v.length>1&&v.some(alta))return 'Picos hipertensivos'
 return 'Normotenso'
}
export function alertaRestricaoHidrica(s:LeitoState):string[] {
 const n=(v?:string)=>v?.trim()&&/^-?\d+(?:[.,]\d+)?$/.test(v.trim())?Number(v.replace(',','.')):null
 const limite=n(s.limiteHidrico24h),ingesta=n(s.ingestaHidrica24h),meta=n(s.metaBalanco24h),balanco=n(s.balanco)
 const out:string[]=[]
 if(s.restricaoHidrica&&limite!==null&&ingesta!==null&&ingesta>limite)out.push('Restrição hídrica excedida: ingesta '+ingesta+' mL / limite '+limite+' mL em 24h')
 if(meta!==null&&balanco!==null&&balanco>meta)out.push('Meta de balanço excedida: BH '+balanco+' mL / meta máxima '+meta+' mL')
 return out
}

/** Extrai somente diluições explícitas. Não presume volume final, concentração ou dose. */
export function extrairInfusoesPrescricao(itens:string[]):{dva:Record<string,Infusao>;sedo:Record<string,Sedativo>} {
 const dva:Record<string,Infusao>={},sedo:Record<string,Sedativo>={}
 const normal=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 for(const item of itens){
  const n=normal(item)
  const drogaDva=DVAS.find(d=>n.includes(normal(d.n).replace(/ \(.*/,''))||(d.k==='nipride'&&/nitroprussiato|nipride/.test(n)))
  const drogaSedo=SEDATIVOS.find(d=>n.includes(normal(d.n))||(d.k==='midazolam'&&/midazolan|midazolam/.test(n))||(d.k==='precedex'&&/dexmedetomidina/.test(n))||(d.k==='ketamina'&&/cetamina|ketamina/.test(n)))
  if(!drogaDva&&!drogaSedo)continue
  const fluxo=item.match(/(\d+(?:[,.]\d+)?)\s*(?:ml\s*\/\s*h|ml\s*\/\s*hora|ml\s*h-?1)/i)?.[1]?.replace(',','.')||''
  // Concentração explícita (mg/mL, mcg/mL, UI/mL) ou quantidade total + volume final explícito.
  const concDireta=item.match(/(\d+(?:[,.]\d+)?)\s*(mg|mcg|ug|ui|u)\s*\/\s*ml\b/i)
  const total=item.match(/(\d+(?:[,.]\d+)?)\s*(mg|mcg|ug|ui|u)\b(?!\s*\/)/i)
  const final=item.match(/(?:volume\s*final|q\.?s\.?p\.?)\s*[:=]?\s*(\d+(?:[,.]\d+)?)\s*ml/i)
  let conc=''
  const unidade=drogaDva?.unidade||''
  if(concDireta){
   const valor=Number(concDireta[1].replace(',','.'))
   const u=concDireta[2].toLowerCase()
   if(drogaDva){if(drogaDva.k==='vasopressina'&&/ui|u/.test(u))conc=String(valor);else if(drogaDva.k!=='vasopressina'&&/mg|mcg|ug/.test(u))conc=String(u==='mg'?valor*1000:valor)}
   else if(drogaSedo&&/^(mg|mcg|ug)$/.test(u))conc=String(drogaSedo.k==='midazolam'?(u==='mg'?valor:valor/1000):(u==='mg'?valor*1000:valor))
  }else if(total&&final){
   const amount=Number(total[1].replace(',','.')),vol=Number(final[1].replace(',','.'))
   const u=total[2].toLowerCase()
   if(vol>0){
    if(drogaDva){if(drogaDva.k==='vasopressina'&&/ui|u/.test(u))conc=String(amount/vol);else if(drogaDva.k!=='vasopressina'&&/mg|mcg|ug/.test(u))conc=String((u==='mg'?amount*1000:amount)/vol)}
    else if(drogaSedo&&/^(mg|mcg|ug)$/.test(u))conc=String((drogaSedo.k==='midazolam'?(u==='mg'?amount:amount/1000):(u==='mg'?amount*1000:amount))/vol)
   }
  }
  if(!conc&&!fluxo)continue
  if(drogaDva)dva[drogaDva.k]={conc,vazao:fluxo}
  if(drogaSedo)sedo[drogaSedo.k]={on:true,conc,vazao:fluxo}
 }
 return {dva,sedo}
}









