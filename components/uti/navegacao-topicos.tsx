import {AVALIACAO_ENFERMARIA_P6} from '@/lib/avaliacao-enfermaria-p6'
import { ITENS_BUNDLE, usaBundleUti } from '@/lib/bundle-uti'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import {
  Activity, BookOpen, Brain, ChevronDown, ClipboardCheck, ClipboardPen, ClockAlert, Droplets, FileText, Flag,
  FlaskConical, GitFork, HeartPulse, ListChecks, Pill, ScanLine, ShieldCheck, ShieldPlus,
  Stethoscope, Target, UserRound, type LucideIcon,
} from 'lucide-react'
import { PreviasCompactas } from './cartoes-resumo-clinico'

type Topico = { id: string; nome: string; Icone: LucideIcon }
type Grupo = Topico & { filhos: Topico[] }
type Item = Topico | Grupo

const topico = (id: string, nome: string, Icone: LucideIcon): Topico => ({ id, nome, Icone })

export function topicosLaterais(setor: string, temPrescricao: boolean, premium = false): Item[] {
  const bundleAtivo=premium&&usaBundleUti(setor)
  const gasometria = topico('gasometria', 'Gasometria', Activity)
  const culturas = topico('culturas', 'Culturas', FlaskConical)
  return [
    topico('1', 'Identificação', UserRound),
    topico('hda', 'História da doença atual e evolução', BookOpen),
    topico('18', 'Evolução médica', ClipboardPen),
    {
      ...topico('exames', 'Exames complementares', FlaskConical),
      filhos: [
        topico('8', 'Laboratório', FlaskConical),
        gasometria, culturas,
        topico('17', 'Exames de imagem', ScanLine),
      ],
    },
    {
      ...topico('suporte', setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.titulo:'Suportes intensivos', HeartPulse),
      filhos: [
        topico('2', setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.oxigenio:'Suporte de O₂ e ventilatório', Activity),
        topico('3', setor==='Enfermaria'?AVALIACAO_ENFERMARIA_P6.neurologia:'Sedação e Avaliação neurológica', Brain),
        ...(setor !== 'Enfermaria' ? [topico('4', 'Drogas vasoativas e Choque', HeartPulse)] : []),
        topico('5', 'Cateteres e dispositivos', GitFork),
      ],
    },
    ...(setor === 'Pediatria' ? [topico('pediatria', 'Avaliação pediátrica', Activity)] : []),
    topico('7', 'Controles e Sinais vitais', Activity),
    ...(temPrescricao&&bundleAtivo?[topico('10','Prescrição',Pill)]:[]),
    ...(!bundleAtivo&&setor!=='Enfermaria'?[
      topico('6','Dieta e Hidratação',Droplets),
      topico('9','Profilaxias',ShieldPlus),
      topico('21','Antimicrobianos',ShieldCheck),
    ]:[]),
    topico('11', TITULO_ESPECIALISTAS_P6, Stethoscope),
    ...(temPrescricao&&!bundleAtivo ? [topico('10', 'Prescrição', Pill)] : []),
    {
      ...topico('plano', 'Plano do plantão', ClipboardCheck),
      filhos: [
        topico('12', 'Problemas ativos', ListChecks),
        topico('13', 'Pendências', ClockAlert),
        topico('14', 'Condutas', ClipboardCheck),
        topico('15', 'Metas', Target),
      ],
    },
    ...(premium ? [topico('condutas-especificas', 'Condutas específicas', ClipboardCheck)] : []),
    {...topico('ferramentas','Ferramentas clínicas',ListChecks),filhos:[
      topico('escores', 'Escores clínicos', ListChecks),
      topico('criterios', 'Critérios diagnósticos', ClipboardCheck),
    ]},
    topico('16', 'Desfecho', Flag),
  ]
}

const COM_PREVIA = new Set(['2', '3', '4', '6', '7', '8', '9', '21', '11', '17', '12', '13', 'bundle-cabeceira', 'bundle-glicemia', 'bundle-mobilizacao'])

export function NavegacaoTopicos({ itens, numero, ativo, previas, abrir, alternarGrupo }: {
  itens: Item[]
  numero: number
  ativo: string
  previas: (id: string) => { label: string }[]
  abrir: (id: string) => void
  alternarGrupo: (id: string) => void
}) {
  function renderizar(item: Item, tom?: 'azul' | 'branco') {
    const grupo = 'filhos' in item ? item : null
    const expandido = !!grupo && (ativo === grupo.id || grupo.filhos.some(filho => filho.id === ativo))
    const filhosId = `leito-${numero}-menu-${item.id}`
    return <div key={item.id} className="min-w-0" data-tom-card={tom}>
      <button type="button" data-p6-nav-topic={item.id} className="p6-nav-card"
        aria-current={ativo === item.id ? 'true' : undefined}
        aria-expanded={grupo ? expandido : undefined}
        aria-controls={grupo ? filhosId : undefined}
        onClick={evento => {
          if(grupo)alternarGrupo(item.id)
          else abrir(item.id)
        }}>
        <item.Icone aria-hidden="true" className="size-4 shrink-0 text-primary"/>
        <span className="min-w-0 flex-1">
          <span className="p6-nav-titulo">{item.nome}</span>
          {COM_PREVIA.has(item.id) && <PreviasCompactas itens={previas(item.id)}/>}
        </span>
        {(grupo||item.id==='18') && <ChevronDown aria-hidden="true" className={expandido||item.id==='18'&&ativo==='18' ? 'size-4 shrink-0 rotate-180' : 'size-4 shrink-0'}/>}
      </button>
      {grupo && <div id={filhosId} hidden={!expandido} className="p6-nav-subtopicos">
        {grupo.filhos.map(filho => renderizar(filho))}
      </div>}
    </div>
  }

  return <nav aria-label="Tópicos do leito" className="p6-nav-clinica flex flex-col gap-2">
    {itens.map((item, i) => renderizar(item, i % 2 === 0 ? 'azul' : 'branco'))}
  </nav>
}




