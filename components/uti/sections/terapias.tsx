import {FaixaCartoesP6} from '../faixa-cartoes-p6'
import {opcoesFrequenciaCardiacaP6,opcoesPressaoArterialP6,TENDENCIAS_PRESSAO_HEMODINAMICA_P6} from '@/lib/classificacao-vitais-p6'
import {RegistrosAntibioticosP6} from '../antibioticos-registros-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {nomeAntibioticoCardP6} from '@/lib/antibioticos-alias-p6'
import {DietaHidratacao} from '../dieta-hidratacao'
import {ConsultarAjustesVm} from '../revisao-ventilatoria'
import {estadoAtualVm,emVentilacaoMecanica} from '@/lib/revisao-ventilatoria'
import {SeletorAssincronia} from '../seletor-assincronia'
import {FaixaVazao} from '../faixa-vazao'
import {RevisaoProfilaxias} from '../revisao-profilaxias'
import {selecionarInfusaoP6,tipoSelecaoInfusaoP6,type SelecaoInfusaoP6} from '@/lib/stop-infusao'
import {PreparoMedicacao} from '../preparo-medicacao'
import {aplicarPadraoSeguro,referenciaSedo,referenciaDva,unidadeDoseDva,doseSedo} from '@/lib/preparos-infusao'
import {escalaNeurologica} from '@/lib/escala-neurologica'

import { FotoClinica } from '../foto-clinica'
import { IntegracoesP6 } from './integracoes-p6'
import { VentiladorP6, GraficoVentilacaoP6 } from './ventilador-p6'
import { useId, useState } from 'react'
import {useFecharEdicaoAoRecolherP6} from '../fechar-edicao-ao-recolher'
import { ArrowRight, AirVent, RefreshCcw, UtensilsCrossed, Droplet, Pill, Bug, Clock, Skull, X, ChevronDown } from 'lucide-react'
import {
  ANTIBIOTICOS,
  PROFILAXIAS,
  CVC_LOCAIS,
  DVAS,
  infusaoAtiva,
  SEDATIVOS,
  atbsFinalizando,
  diffDays,
  nomeProfilaxiaAtual,
  atualizarLamgPrescricao,
  prescricaoVisualAtual,
  doseDva,
  doseMcgKgMin,
  emptyAtb,
  hidroMlKg,
  totalPeriodico24hP6,
  totalVazao24hP6,
  glasgowTotal,
  resize,
  type Atb,
  type LeitoState,
} from '@/lib/uti'
import { Alert, AutoCompleteInput, Checkbox, Field, Grid, Result, Section, SelectInput, Segmented, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

const RASS = [
  '+4 Combativo',
  '+3 Muito Agitado',
  '+2 Agitado',
  '+1 Inquieto',
  '0 Alerta e Calmo',
  '-1 Sonolento',
  '-2 Sedação Leve',
  '-3 Sedação Moderada',
  '-4 Sedação Profunda',
  '-5 Não Desperta',
]

function resumoRass(valor?: string) {
  const texto = String(valor || '').trim()
  if (!texto) return ''
  const match = texto.match(/^([+−-]?\d+)\s*(.*)$/)
  if (!match) return texto
  const grau = match[1].replace('-', '−')
  const descricao = match[2] || RASS.find(opcao => opcao.split(' ')[0] === match[1].replace('−', '-'))?.split(' ').slice(1).join(' ')
  return `RASS ${grau}${descricao ? ' · ' + descricao.toLocaleLowerCase('pt-BR') : ''}`
}

function DoseLabel({ conc, vazao, peso }: { conc: string; vazao: string; peso: string }) {
  const dose = doseMcgKgMin(conc, vazao, peso)
  return <Result>Dose: {dose === null ? '--' : dose.toFixed(2)} mcg/kg/min</Result>
}

function clampInt(v: string, min: number, max: number) {
  const n = parseInt(v, 10)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function QuantidadeAtb({titulo,atbs,onChange}:{titulo:string;atbs:Atb[];onChange:(atbs:Atb[])=>void}){
 return <label className="flex items-center gap-1 text-xs font-semibold"><span className="sr-only">Quantidade de {titulo}</span><select aria-label={'Quantidade de '+titulo} value={atbs.length} onChange={e=>onChange(resize(atbs,clampInt(e.target.value,1,10),emptyAtb))} className="h-9 w-12 rounded border bg-background px-1 text-center text-sm font-bold">{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>
}

const RENAL_ATB: Record<string,{tipo:'ajuste'|'monitorar'|'sem'; hd:string}> = {
 'Meropenem':{tipo:'ajuste',hd:'HD intermitente: 500 mg IV após HD ou à noite (esquema padrão UCSF); ajustar conforme foco e gravidade.'},
 'Cefepime':{tipo:'ajuste',hd:'HD intermitente: 2 g IV após HD em esquema estável; alternativa 1 g IV diariamente. Atenção à neurotoxicidade.'},
 'Piperacilina/Tazobactam':{tipo:'ajuste',hd:'HD intermitente: 2,25 g IV a cada 8 h (infusão curta, protocolo UCSF).'},
 'Ceftazidima':{tipo:'ajuste',hd:'HD intermitente: 1 g IV após HD (protocolo UCSF).'},
 'Ceftazidima/Avibactam':{tipo:'ajuste',hd:'HD intermitente: 0,94 g IV diariamente, infusão de 3 h (protocolo UCSF).'},
 'Ceftolozano/Tazobactam':{tipo:'ajuste',hd:'HD intermitente: esquema depende do foco; diferenciar ITU de pneumonia/infecção grave.'},
 'Ertapenem':{tipo:'ajuste',hd:'HD intermitente: 500 mg IV diariamente; avaliar alternativa pós-HD conforme protocolo.'},
 'Levofloxacino':{tipo:'ajuste',hd:'HD intermitente: dose de ataque e manutenção a cada 48 h, conforme indicação.'},
 'Ciprofloxacino':{tipo:'ajuste',hd:'HD intermitente: 400 mg IV ou 500 mg VO à noite (protocolo UCSF).'},
 'Sulfametoxazol/Trimetoprim':{tipo:'ajuste',hd:'HD intermitente: ajustar por indicação e dose do componente trimetoprim.'},
 'Ampicilina':{tipo:'ajuste',hd:'HD intermitente: esquema depende do foco infeccioso.'},
 'Ampicilina/Sulbactam':{tipo:'ajuste',hd:'HD intermitente: consultar tabela por indicação e modalidade.'},
 'Amoxicilina/Clavulanato':{tipo:'ajuste',hd:'HD intermitente: dose diária, conforme indicação.'},
 'Cefazolina':{tipo:'ajuste',hd:'HD intermitente: considerar administração após a sessão.'},
 'Cefuroxima':{tipo:'ajuste',hd:'HD intermitente: requer revisão do intervalo.'},
 'Cefotaxima':{tipo:'ajuste',hd:'HD intermitente: consultar protocolo por foco e modalidade.'},
 'Gentamicina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Amicacina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Tobramicina':{tipo:'monitorar',hd:'HD intermitente: individualizar com níveis séricos e programação dialítica.'},
 'Vancomicina':{tipo:'monitorar',hd:'HD intermitente: individualizar por níveis séricos/AUC e sessão de HD.'},
 'Teicoplanina':{tipo:'monitorar',hd:'HD intermitente: avaliar dose de manutenção e monitorização.'},
 'Daptomicina':{tipo:'ajuste',hd:'HD intermitente: ajustar intervalo e horário pós-HD conforme indicação.'},
 'Imipenem/Cilastatina':{tipo:'ajuste',hd:'HD intermitente: ajustar dose/intervalo; atenção à neurotoxicidade.'},
 'Colistina':{tipo:'monitorar',hd:'HD intermitente: consultar infectologia/farmácia clínica; alto risco de toxicidade.'},
 'Aciclovir':{tipo:'ajuste',hd:'HD intermitente: dose reduzida e administração após HD, conforme indicação.'},
 'Ganciclovir':{tipo:'ajuste',hd:'HD intermitente: dose conforme indicação, peso e sessões de HD.'},
 'Fluconazol':{tipo:'ajuste',hd:'HD intermitente: administrar após HD; dose depende da infecção.'},
 'Oseltamivir':{tipo:'ajuste',hd:'HD intermitente: dose e intervalo específicos conforme modalidade.'},
 'Ceftriaxona':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Linezolida':{tipo:'sem',hd:'Em geral não requer ajuste em HD; monitorar hemograma.'},
 'Clindamicina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Doxiciclina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Moxifloxacino':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Micafungina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
 'Tigeciclina':{tipo:'sem',hd:'Em geral não requer ajuste em HD.'},
}
const RENAL_FONTE = 'https://idmp.ucsf.edu/antimicrobial-dosing-intermittent-continuous-hemodialysis'

const OPCOES_INFUSAO_P6=[{value:'nao',label:'Não'},{value:'sim',label:'Sim'},{value:'stop',label:'STOP'}] as const
function LinhaControlesInfusaoP6({label,valor,onChange}:{label:string;valor:SelecaoInfusaoP6;onChange:(valor:SelecaoInfusaoP6)=>void}){
 return <div className="p6-dva-controles-principais p6-infusao-segmentada" data-p6-frame="none">
  <Segmented<SelecaoInfusaoP6> label={label} value={valor} pending={!valor} onChange={onChange} options={OPCOES_INFUSAO_P6}/>
 </div>
}

function AvaliacaoHemodinamicaP6({s,set}:Pick<SectionProps,'s'|'set'>){
 const feminino=s.sexo==='Feminino'
 const fc=opcoesFrequenciaCardiacaP6(feminino)
 const pa=[...opcoesPressaoArterialP6(feminino),...TENDENCIAS_PRESSAO_HEMODINAMICA_P6]
 const manterOpcao=(opcoes:string[],valor:string|undefined)=>valor&&!opcoes.includes(valor)?[...opcoes,valor]:opcoes
 return <details className="p6-avaliacao-neurologica p6-avaliacao-hemodinamica min-w-0 rounded-md border border-blue-500/40 bg-card">
  <summary className="p6-neuro-titulo cursor-pointer text-sm font-bold">
   <span className="p6-neuro-rotulo"><strong className="!font-extrabold">Avaliação hemodinâmica</strong></span>
   <span className="p6-neuro-canto"><ChevronDown className="p6-neuro-seta size-4 shrink-0" aria-hidden="true"/></span>
  </summary>
  <div className="mt-2 flex flex-col gap-1.5">
   <Field label="Tempo de enchimento capilar (segundos)"><TextInput aria-label="Tempo de enchimento capilar em segundos" value={s.tec} onChange={tec=>set({tec})}/></Field>
   <Field label="Lactato"><TextInput aria-label="Lactato da avaliação hemodinâmica" value={s.lactato} onChange={lactato=>set({lactato})}/></Field>
   <Field label="Frequência cardíaca atual"><SelectInput aria-label="Frequência cardíaca atual na avaliação hemodinâmica" value={s.fcHemodinamicaP6||''} onChange={fcHemodinamicaP6=>set({fcHemodinamicaP6})} options={manterOpcao(fc,s.fcHemodinamicaP6)} placeholder="Selecione..."/></Field>
   <Field label="Pressão arterial atual"><SelectInput aria-label="Pressão arterial atual na avaliação hemodinâmica" value={s.paHemodinamicaP6||''} onChange={paHemodinamicaP6=>set({paHemodinamicaP6})} options={manterOpcao(pa,s.paHemodinamicaP6)} placeholder="Selecione..."/></Field>
  </div>
 </details>
}

export function Terapias({ s, set, update, hoje, part = 'dieta', espelho = false, pediatria = false, bundleAtivo = false, etapaDieta }: SectionProps & {part?: 'dieta'|'hidratacao'|'dva'|'sedacao'|'oxigenio'|'dispositivos';espelho?:boolean;pediatria?:boolean;bundleAtivo?:boolean;etapaDieta?:'dieta'|'hidratacao'}) {
  const infusoesId=useId()
  const [dvaSelecionada,setDvaSelecionada]=useState<string>('')
  const [dvaAberta,setDvaAberta]=useState<string>('')
  const [sedSelecionado,setSedSelecionado]=useState<string>('')
  const [sedAberto,setSedAberto]=useState<string>('')
  const editorRef=useFecharEdicaoAoRecolherP6(()=>{
    setDvaAberta('');setSedAberto('');setDvaSelecionada('');setSedSelecionado('')
  })
  const neuroEscala=escalaNeurologica(s)
  const glasgow=glasgowTotal(s)
  const neuroResultado=neuroEscala==='rass'?(s.rass?resumoRass(s.rass):''):glasgow===null?'':`Glasgow ${glasgow}${s.glasgowVerbal==='T'?'T':'/15'}`
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={1} title={{dieta:"Dieta e hidratação",hidratacao:"Hidratação",dva:"Drogas vasoativas",sedacao:"Sedação e avaliação neurológica",oxigenio:"Suporte de O2 e ventilatório",dispositivos:"Cateteres, dispositivos e cuidados especiais"}[part]}>
      {part==="dieta"&&etapaDieta!=="hidratacao"&&<details className="mb-2"><summary><UtensilsCrossed aria-hidden="true" className="p6-subtopico-icone"/>Dieta</summary><DietaHidratacao s={s} set={set} parte="dieta"/></details>}
      {part==="dieta"&&etapaDieta!=="dieta"&&<details><summary><Droplet aria-hidden="true" className="p6-subtopico-icone"/>Hidratação</summary><DietaHidratacao s={s} set={set} parte="hidratacao"/>
      <details className="rounded-md border border-border p-2 text-xs"><summary className="cursor-pointer font-semibold">Restrição hídrica e meta de balanço</summary><div className="mt-2 grid grid-cols-2 gap-2"><label className="flex items-center gap-2"><input type="checkbox" checked={!!s.restricaoHidrica} onChange={e=>set({restricaoHidrica:e.target.checked})}/>Restrição hídrica</label><Field label="Limite (mL/24h)"><TextInput type="number" value={s.limiteHidrico24h||''} onChange={limiteHidrico24h=>set({limiteHidrico24h})}/></Field><Field label="Ingesta aferida (mL/24h)"><TextInput type="number" value={s.ingestaHidrica24h||''} onChange={ingestaHidrica24h=>set({ingestaHidrica24h})}/></Field><Field label="Meta máxima de BH (mL)"><TextInput type="number" value={s.metaBalanco24h||''} onChange={metaBalanco24h=>set({metaBalanco24h})}/></Field></div></details></details>}
      {part==="dva"&&<div ref={editorRef} className="p6-sedacao-painel p6-hemodinamica-painel space-y-2">
        <label className="p6-estado-geral flex flex-wrap items-center gap-2 p-0 text-sm font-semibold"><span>Estado hemodinâmico</span>
          <select aria-label="Estado hemodinâmico" value={s.estadoHemodinamicoP6||''} onChange={e=>{const valor=e.target.value;set({estadoHemodinamicoP6:valor==='estavel'||valor==='instavel'?valor:''})}} className="min-w-0 flex-1 rounded border bg-background p-2 text-sm">
            <option value="">Selecione...</option><option value="estavel">Estável hemodinamicamente</option><option value="instavel">Instável hemodinamicamente</option>
          </select>
        </label>
        <div className="p6-sedacao-avaliacoes grid grid-cols-1 gap-2">
        <div className="p6-dva-selecao p6-sedo-avaliacao-principal min-w-0 space-y-2 rounded-md border border-blue-500/40 bg-blue-500/10 p-2">
        <LinhaControlesInfusaoP6 label="Drogas Vasoativas (DVA)" valor={tipoSelecaoInfusaoP6(s,'dva')} onChange={valor=>{update(st=>selecionarInfusaoP6(st,'dva',valor,hoje,new Date().toTimeString().slice(0,5)));if(valor==='stop')setDvaAberta('')}}/>
        {s.dvaStop&&<div className="p6-stop-data-hora grid grid-cols-2 gap-2"><Field label="Data do STOP DVA"><TextInput type="date" value={s.dvaStopData??''} onChange={dvaStopData=>set({dvaStopData})}/></Field><Field label="Hora do STOP DVA"><input aria-label="Hora do STOP DVA" type="time" value={s.dvaStopHora??''} onChange={e=>set({dvaStopHora:e.target.value})} className="w-full rounded border bg-background p-2 text-xs"/></Field></div>}
        {s.dvaSim&&<div className="flex min-w-0 flex-wrap items-end gap-2">
            <label className="min-w-0 flex-[1_1_145px] text-sm font-semibold">Selecionar DVA<select aria-label="Selecionar DVA" className="p6-dva-seletor mt-1 h-12 w-full min-w-0 rounded border bg-background px-2 text-sm" value={dvaSelecionada} onChange={e=>setDvaSelecionada(e.target.value)}><option value="">Selecionar...</option>{DVAS.map(d=><option key={d.k} value={d.k}>{d.n}</option>)}</select></label>
            <button type="button" disabled={!dvaSelecionada} className="p6-dva-adicionar h-12 shrink-0 rounded bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>{update(p=>({...p,dva:{...p.dva,[dvaSelecionada]:{...aplicarPadraoSeguro(dvaSelecionada,p.dva[dvaSelecionada]||{conc:'',vazao:''}),on:true}}}));setDvaAberta(dvaSelecionada);setDvaSelecionada('')}}>+ Adicionar</button>
        </div>}
        {s.dvaSim&&(()=>{
          const cartoes=DVAS.filter(d=>infusaoAtiva(s.dva?.[d.k])||dvaAberta===d.k).map(d=>{
            const inf=s.dva?.[d.k]??{conc:'',vazao:''}
            const setInf=(patch:Partial<typeof inf>)=>update(p=>({...p,dva:{...p.dva,[d.k]:{...(p.dva?.[d.k]??{conc:'',vazao:''}),on:true,...patch}}}))
            const dose=doseDva(d.k,inf.conc,inf.vazao,s.peso)
            const refDva=pediatria?undefined:referenciaDva(d.k)
            const minDva=refDva?.min
            const maxDva=refDva?.max
            const faixaDvaValida=!(Number.isFinite(minDva)&&Number.isFinite(maxDva)&&minDva!>maxDva!)
            const vaso=d.k==='vasopressina'
            const preenchida=infusaoAtiva(inf)
            const aberta=dvaAberta===d.k
            const cartao=<div key={d.k} data-p6-dva-drug={d.k} data-p6-dva-active={preenchida?'true':'false'} className={(aberta?'p6-dva-drug-card--open ':'')+(preenchida?'p6-dva-drug-card--active ':'')+'p6-dva-drug-card min-w-0 rounded-lg border-2 border-red-300 bg-red-50 p-2.5 shadow-sm dark:border-red-800 dark:bg-red-950/40'}>
              <button type="button" aria-expanded={aberta} aria-controls={aberta?infusoesId+'-dva-'+d.k:undefined} className="p6-faixa-cartao p6-dva-drug-button flex w-full items-center gap-2 text-left text-sm font-bold text-red-900 dark:text-red-100" onClick={()=>setDvaAberta(aberta?'':d.k)}><span aria-hidden="true" className="p6-dva-drug-icon flex size-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-base text-white">⚡</span><span className="min-w-0 flex-1">{d.n}<span className="mt-0.5 block text-xs font-semibold text-red-800/80 dark:text-red-200/80">{dose!==null?dose.toFixed(vaso?3:2)+' '+unidadeDoseDva(d.k):'Dose ainda não calculada'}</span></span></button>
            </div>
            const editor=aberta?<div id={infusoesId+'-dva-'+d.k} key={d.k} className="p6-infusao-editor mt-2 space-y-2 rounded-lg border border-red-300 bg-red-50 p-2.5 dark:border-red-800 dark:bg-red-950/40"><strong className="block text-sm">{d.n}</strong>
                <PreparoMedicacao droga={d.k} valor={inf} onChange={setInf}/>
                <FaixaVazao vazao={inf.vazao} onVazaoChange={vazao=>setInf({vazao})} conc={inf.conc} peso={s.peso} fator={60} porPeso={!['vasopressina','nitroglicerina'].includes(d.k)} minimo={minDva} maximo={maxDva}/><Result>Dose: {dose===null?'—':dose.toFixed(vaso?3:2)} {unidadeDoseDva(d.k)}</Result>
                {faixaDvaValida&&dose!==null&&Number.isFinite(minDva)&&dose<minDva!-1e-9&&<Alert tone="info">Dose abaixo da faixa publicada. Avaliar resposta clínica.</Alert>}
                {faixaDvaValida&&dose!==null&&Number.isFinite(maxDva)&&dose>maxDva!+1e-9&&<Alert tone="danger">Dose acima da faixa publicada. Conferir preparo e protocolo.</Alert>}
                {!pediatria&&<p className="text-[10px]">Faixa usual; ajustar conforme resposta clínica.</p>}
                {pediatria&&<p className="text-[10px]">Faixas adultas não aplicadas à pediatria.</p>}
                {d.k==='nipride'&&!pediatria&&<p className="text-[10px] font-semibold">Máxima: uso por até 10 minutos; monitorar pressão e toxicidade.</p>}
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setDvaAberta('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setInf({on:false,conc:'',vazao:'',textoImportado:''});setDvaAberta('')}}>Remover</button></div>
              </div>:null
            return {cartao,editor}
          })
          return cartoes.length>0&&<div data-p6-frame="none" className="rounded-md border border-border p-2 space-y-2">
            <FaixaCartoesP6 tipo="infusoes" rotulo="Drogas vasoativas cadastradas" classeGrade="p6-dva-drug-grid">{cartoes.map(c=>c.cartao)}</FaixaCartoesP6>
            {cartoes.map(c=>c.editor)}
          </div>
        })()}
        </div>
        <AvaliacaoHemodinamicaP6 s={s} set={set}/>
        </div>
      </div>}
      {part==="sedacao"&&<div ref={editorRef} className="p6-sedacao-painel space-y-2">
        <label className="p6-estado-geral flex flex-wrap items-center gap-2 p-0 text-sm font-semibold"><span>Estado geral</span>
          <select aria-label="Estado geral do paciente" value={s.estadoGeralP6||''} onChange={e=>set({estadoGeralP6:(e.target.value||undefined) as LeitoState['estadoGeralP6']})} className="min-w-0 flex-1 rounded border bg-background p-2 text-sm"><option value="">Não informado</option><option value="bom">Bom estado geral (BEG)</option><option value="regular">Regular estado geral (REG)</option><option value="grave">Grave estado geral (GEG)</option><option value="gravissimo">Gravíssimo estado geral (GGEG)</option></select>
        </label>
        <div className="p6-sedacao-avaliacoes grid grid-cols-1 gap-2">
          <div className="p6-sedo-avaliacao-principal min-w-0 space-y-2 rounded-md border border-blue-500/40 bg-blue-500/10 p-2">
            <LinhaControlesInfusaoP6 label="Sedação e analgesia" valor={tipoSelecaoInfusaoP6(s,'sedo')} onChange={valor=>{update(st=>selecionarInfusaoP6(st,'sedo',valor,hoje,new Date().toTimeString().slice(0,5)));if(valor==='stop')setSedAberto('')}}/>
            {s.sedoStop&&<div className="p6-stop-data-hora grid grid-cols-2 gap-2"><Field label="Data do STOP"><TextInput type="date" value={s.sedoStopData??''} onChange={sedoStopData=>set({sedoStopData})}/></Field><Field label="Hora do STOP"><input aria-label="Hora do STOP" type="time" value={s.sedoStopHora??''} onChange={e=>set({sedoStopHora:e.target.value})} className="w-full rounded border bg-background p-2 text-xs"/></Field></div>}
        {s.sedoSim&&(()=>{
          const cartoes=SEDATIVOS.filter(f=>s.sedo?.[f.k]?.on||sedAberto===f.k).map(f=>{
            const sed=s.sedo[f.k]
            const setSed=(patch:Partial<typeof sed>)=>update(p=>({...p,sedo:{...p.sedo,[f.k]:{...p.sedo[f.k],...patch}}}))
            const unidadeMg=['midazolam','propofol','ketamina','morfina'].includes(f.k)
            const fatorExibicao=['propofol','ketamina','morfina'].includes(f.k)?1000:1
            const cfg=referenciaSedo(f.k)
            const conc=Number((sed.conc||'').replace(',','.'))
            const target=Number((sed.alvo||'').replace(',','.'))
            const weight=Number(String(s.peso||'').replace(',','.'))
            const basePeso=cfg?.peso?weight:1
            const rate=cfg&&conc>0&&basePeso>0&&target>0?target*basePeso*cfg.factor/conc:null
            const actual=doseSedo(f.k,sed.conc||'',sed.vazao,s.peso)
            const minimo=pediatria?undefined:cfg?.min
            const maximo=pediatria?undefined:cfg?.max
            const faixaValida=!(Number.isFinite(minimo)&&Number.isFinite(maximo)&&minimo!>maximo!)
            const cartao=<div key={f.k} className="min-w-0 rounded-lg border-2 border-blue-300 bg-card p-2.5 shadow-sm dark:border-blue-800">
              <button type="button" aria-expanded={sedAberto===f.k} aria-controls={sedAberto===f.k?infusoesId+'-sedo-'+f.k:undefined} className="p6-faixa-cartao p6-sedo-drug-button flex w-full items-center gap-2 text-left text-sm font-bold text-violet-950 dark:text-violet-100" onClick={()=>setSedAberto(sedAberto===f.k?'':f.k)}><span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-base text-white">✚</span><span className="min-w-0 flex-1">{(!sed.conc||!sed.vazao)&&<span className="mr-1 text-red-600 dark:text-red-400" title="Concentração ou vazão pendente">*</span>}{f.n}<span className="mt-0.5 block text-xs font-semibold text-violet-800/80 dark:text-violet-200/80">{sed.vazao||'—'} mL/h</span></span></button>
            </div>
            const editor=sedAberto===f.k?<div id={infusoesId+'-sedo-'+f.k} key={f.k} className="p6-infusao-editor mt-2 space-y-2 rounded-lg border border-blue-300 bg-card p-2.5 dark:border-blue-800"><strong className="block text-sm">{f.n}</strong>
                <PreparoMedicacao droga={f.k} valor={sed} onChange={setSed}/>
                <FaixaVazao vazao={sed.vazao} onVazaoChange={vazao=>setSed({vazao})} conc={sed.conc||''} peso={s.peso} fator={cfg?.factor??1} porPeso={cfg?.peso??true} minimo={minimo} maximo={maximo}/>
                {cfg&&actual!==null&&<Result>Dose: {actual.toFixed(3)} {cfg.unit}</Result>}
                {cfg&&faixaValida&&actual!==null&&Number.isFinite(maximo)&&actual>maximo!+1e-9&&<Alert tone="danger">Vazão acima da faixa publicada. Conferir indicação, preparo e protocolo.</Alert>}
                {cfg&&faixaValida&&actual!==null&&Number.isFinite(minimo)&&actual<minimo!-1e-9&&<Alert tone="info">Vazão abaixo da faixa publicada. Avaliar resposta clínica; não implica aumento automático.</Alert>}
                {pediatria&&<p className="text-[10px]">Faixas adultas não aplicadas à pediatria.</p>}
                <div className="flex gap-2"><button type="button" className="rounded bg-primary px-2 py-1 text-xs text-primary-foreground" onClick={()=>setSedAberto('')}>Confirmar</button><button type="button" className="rounded border px-2 py-1 text-xs text-destructive" onClick={()=>{setSed({on:false});setSedAberto('')}}>Remover</button></div>
              </div>:null
            return {cartao,editor}
          })
          return <div data-p6-frame="none" className="p6-sedacao-medicacoes space-y-3 pt-3">
          <strong className="text-xs">Selecionar, preencher e confirmar</strong>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <select aria-label="Selecionar sedativo" className="p6-sedo-seletor min-h-14 min-w-0 rounded border bg-background p-2 text-sm" value={sedSelecionado} onChange={e=>setSedSelecionado(e.target.value)}><option value="">Selecionar...</option>{SEDATIVOS.map(f=><option key={f.k} value={f.k}>{f.n}</option>)}</select>
            <button type="button" disabled={!sedSelecionado} className="p6-sedo-adicionar min-h-14 rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>{update(p=>({...p,sedo:{...p.sedo,[sedSelecionado]:{...aplicarPadraoSeguro(sedSelecionado,p.sedo[sedSelecionado]||{on:false,vazao:''}),on:true}}}));setSedAberto(sedSelecionado);setSedSelecionado('')}}>+ Adicionar</button>
          </div>
            {cartoes.length>0&&<FaixaCartoesP6 tipo="infusoes" rotulo="Sedativos e analgésicos cadastrados" classeGrade="p6-sedo-drug-grid">{cartoes.map(c=>c.cartao)}</FaixaCartoesP6>}
            {cartoes.map(c=>c.editor)}
          </div>
        })()}
          </div>
      <details className="p6-avaliacao-neurologica min-w-0 rounded-md border border-blue-500/40 bg-card">
        <summary className="p6-neuro-titulo cursor-pointer text-sm font-bold">
          <span className="p6-neuro-rotulo"><span className="p6-alerta-vermelho" aria-hidden="true">!</span> <strong className="!font-extrabold">Avaliação neurológica</strong>{!neuroResultado&&' · Não informado'}</span>
          <span className="p6-neuro-canto">
            {neuroResultado&&<span className="p6-neuro-resultado rounded-md bg-violet-100 px-2 py-0.5 text-xs font-extrabold text-violet-950 dark:bg-violet-950 dark:text-violet-100">{neuroResultado}</span>}
            <ChevronDown className="p6-neuro-seta size-4 shrink-0" aria-hidden="true"/>
          </span>
        </summary>
        {neuroEscala==='rass'&&s.rass&&<div className="mt-2 rounded-md border-2 border-violet-400/70 bg-violet-100 px-3 py-2 text-sm font-extrabold text-violet-950 shadow-sm dark:border-violet-500/60 dark:bg-violet-950/60 dark:text-violet-100" aria-label={`Resultado do RASS: ${resumoRass(s.rass)}`}>{resumoRass(s.rass)}</div>}
        {neuroEscala==='glasgow'&&glasgowTotal(s)!==null&&<div className="mt-2 rounded-md border-2 border-violet-400/70 bg-violet-100 px-3 py-2 text-sm font-extrabold text-violet-950 shadow-sm dark:border-violet-500/60 dark:bg-violet-950/60 dark:text-violet-100" aria-label={`Resultado do Glasgow: ${glasgowTotal(s)}${s.glasgowVerbal==='T'?'T':'/15'}`}>Glasgow {glasgowTotal(s)}{s.glasgowVerbal==='T'?'T':'/15'}</div>}
        <div className="mt-2 flex flex-col gap-1.5">
        <Field label="Escala da avaliação neurológica"><SelectInput value={neuroEscala} onChange={valor=>set({escalaNeuroP6:valor as 'rass'|'glasgow'})} options={[{value:'rass',label:'RASS'},{value:'glasgow',label:'Escala de Glasgow'}]}/></Field>
        {neuroEscala==='rass'&&<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={!!s.rassProfundoNecessario} onChange={e=>set({rassProfundoNecessario:e.target.checked})}/> Necessidade clínica de RASS -4 ou -5</label>}
        {neuroEscala==='rass' ? <div className="grid grid-cols-1 gap-1.5 [&>*]:min-w-0">
          <Field label="RASS"><SelectInput value={s.rass} onChange={(rass)=>set({rass})} placeholder="Selecione..." options={RASS}/></Field>
          <Field label="BPS"><SelectInput value={s.bps} onChange={(bps)=>set({bps})} placeholder="Selecione..." options={['3','4','5','6','7','8','9','10','11','12']}/></Field>
          <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field>
        </div> : <>
          <div className="grid grid-cols-1 gap-1.5">
            <Field label="Glasgow ocular"><SelectInput value={s.glasgowOcular} onChange={(glasgowOcular)=>set({glasgowOcular})} placeholder="O" options={[{value:'4',label:'4 — Espontânea'},{value:'3',label:'3 — À voz'},{value:'2',label:'2 — À pressão'},{value:'1',label:'1 — Ausente'}]}/></Field>
            <Field label={pediatria?'Glasgow verbal pediátrico':'Glasgow verbal'}><SelectInput value={s.glasgowVerbal} onChange={(glasgowVerbal)=>set({glasgowVerbal})} placeholder="V" options={pediatria?[{value:'5',label:'5 — Sorri, balbucia ou interage apropriadamente'},{value:'4',label:'4 — Choro consolável ou interação reduzida'},{value:'3',label:'3 — Choro persistente ou palavras inadequadas'},{value:'2',label:'2 — Gemidos ou sons incompreensíveis'},{value:'1',label:'1 — Sem resposta'},{value:'T',label:'T — Intubado'}]:[{value:'5',label:'5 — Orientado'},{value:'4',label:'4 — Confuso'},{value:'3',label:'3 — Palavras'},{value:'2',label:'2 — Sons'},{value:'1',label:'1 — Ausente'},{value:'T',label:'T — Intubado'}]}/></Field>
            <Field label="Glasgow motora"><SelectInput value={s.glasgowMotora} onChange={(glasgowMotora)=>set({glasgowMotora})} placeholder="M" options={[{value:'6',label:'6 — Obedece comandos'},{value:'5',label:'5 — Localiza'},{value:'4',label:'4 — Flexão normal'},{value:'3',label:'3 — Flexão anormal'},{value:'2',label:'2 — Extensão'},{value:'1',label:'1 — Ausente'}]}/></Field>
          </div>
          <div className="grid grid-cols-1 gap-1.5 items-end"><Result>Glasgow total: {s.glasgowVerbal === 'T' ? (s.glasgowOcular && s.glasgowMotora ? `${glasgowTotal(s)}T (O${s.glasgowOcular}+V1+M${s.glasgowMotora})` : '--T') : glasgowTotal(s) ?? '--'}</Result>
          <Field label="Pupilas"><SelectInput value={s.pupilas} onChange={(pupilas)=>set({pupilas})} placeholder="Selecione..." options={['Isocóricas e fotorreagentes','Isocóricas e não fotorreagentes','Anisocóricas e fotorreagentes','Anisocóricas e não fotorreagentes','Mióticas','Midriáticas']}/></Field></div>
          <div className="rounded-lg border-2 border-violet-500/60 bg-violet-50 px-3 py-2 text-sm font-extrabold text-violet-950 shadow-sm dark:border-violet-400/60 dark:bg-violet-950/40 dark:text-violet-100" aria-label="Resumo da avaliação neurológica">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{glasgowTotal(s)!==null ? `Glasgow ${s.glasgowVerbal==='T'?`${glasgowTotal(s)}T`:`${glasgowTotal(s)}/15`}` : 'Glasgow não informado'}</span>
            </div>
          </div>
          {s.sedoSim&&<Field label="BPS"><SelectInput value={s.bps} onChange={bps=>set({bps})} placeholder="Selecione..." options={['3','4','5','6','7','8','9','10','11','12']}/></Field>}
          <Field label="Descrição neurológica"><TextInput value={s.neuroDescricao} onChange={(neuroDescricao)=>set({neuroDescricao})} placeholder="Ex: consciente e orientado, desorientado, afásico, arresponsivo..." /></Field>
        </>}
        </div>
      </details>
        </div>

      </div>}

      {part==="oxigenio"&&<><FotoClinica tipo="ventilador" s={s} set={set} update={update} hoje={hoje}/><div data-p6-frame="none" className="grid grid-cols-2 gap-2 items-start rounded-md border border-blue-500/35 bg-blue-500/5 p-1.5 [&>*]:min-w-0"><div className="p6-suporte-o2-controles col-span-2 min-w-0"><div data-p6-frame="none" className="p6-o2-tres-controles grid grid-cols-3 items-end gap-1.5">
          <Segmented label="Suporte de O2" pending={!s.confirmacoes?.o2} value={s.o2Sim?'sim':'nao'} onChange={v=>{const o2Sim=v==='sim';set({o2Sim,vmAcoplado:o2Sim?s.vmAcoplado:false,confirmacoes:{...s.confirmacoes,o2:true}} as any)}} options={[{value:'sim',label:'Sim'},{value:'nao',label:'Não'}]}/>
          <Segmented label="Sat > 94%?" value={s.saturacaoAcima94P6||''} onChange={saturacaoAcima94P6=>set({saturacaoAcima94P6:saturacaoAcima94P6 as 'sim'|'nao'|''})} options={[{value:'',label:'—'},{value:'sim',label:'Sim'},{value:'nao',label:'Não'}]}/>
          <Field label="Cabeceira"><SelectInput aria-label="Angulação da cabeceira" placeholder="Selecionar" value={s.cabeceiraGraus||''} options={[...new Set(['0','15','30','45','60','90',...(s.cabeceiraGraus?[s.cabeceiraGraus]:[])])].sort((a,b)=>Number(a)-Number(b)).map(v=>({value:v,label:v+'°'}))} onChange={cabeceiraGraus=>update(atual=>({...atual,cabeceiraGraus,cabeceiraElevada:!!cabeceiraGraus&&Number(cabeceiraGraus)>0,confirmacoes:{...atual.confirmacoes,cabeceira:!!cabeceiraGraus}}))}/></Field>
        </div>
        {s.o2Sim&&
        <div className="grid grid-cols-2 gap-1.5 items-end [&>*]:min-w-0">
        <div className="p6-o2-interface col-span-2 min-w-0 sm:col-span-1 [&_select]:font-semibold"><Field label="Interface">
          <SelectInput
            value={s.o2Interface}
            placeholder="Selecionar"
            onChange={(o2Interface) => update(atual=>({...atual,o2Interface,vmAcoplado:o2Interface===atual.o2Interface?atual.vmAcoplado:false,...(o2Interface!==atual.o2Interface?{viaAereaImplante:'',viaAereaTroca:''}:{})}))}
            options={[
              'Cateter Nasal',
              { value: 'MNR', label: 'Máscara não reinalante' },
              ...(pediatria ? ['Cateter nasal de alto fluxo', 'Máscara de Venturi'] : []),
              { value: 'iot', label: 'Tubo orotraqueal' },
              { value: 'tqt', label: 'Traqueostomia' },
            ]}
          />
        </Field></div>
        {(s.o2Interface === 'MNR' || s.o2Interface === 'Cateter Nasal' || s.o2Interface === 'tqt' || pediatria && ['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)) && <Field label={s.o2Interface==='tqt'?'Fluxo pela cânula (L/min)':'Fluxo O₂ (L/min)'}><TextInput type="number" step="0.5" min={0} value={s.o2Litros ?? ''} onChange={(o2Litros)=>set({o2Litros})} placeholder="Fluxo ajustado" /></Field>}
        {pediatria&&['Cateter nasal de alto fluxo','Máscara de Venturi'].includes(s.o2Interface)&&<Field label="FiO₂ ajustada no dispositivo (%)"><TextInput type="number" min={21} max={100} step="1" value={s.o2FiO2??''} onChange={(o2FiO2)=>set({o2FiO2})} placeholder="Ex: 40" /></Field>}
        </div>
      }{!s.o2Sim&&s.o2Interface!=='tqt'&&<label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={false} onChange={e=>{if(e.target.checked)update(atual=>({...atual,o2Interface:'tqt',vmAcoplado:false,viaAereaImplante:'',viaAereaTroca:''}))}}/> Traqueostomia</label>}{s.o2Interface==='tqt'&&<div className="mt-2 flex flex-wrap items-center gap-2"><Checkbox checked={!!s.vmAcoplado} onChange={vmAcoplado=>update(atual=>({...atual,vmAcoplado,o2Sim:vmAcoplado?true:atual.o2Sim}))}>Acoplado à ventilação mecânica</Checkbox><button type="button" className="rounded border border-red-500 px-2 py-1 text-xs font-semibold text-red-700" onClick={()=>{if(!window.confirm('Registrar retirada da traqueostomia? Confira o suporte de O₂ após a retirada.'))return;update(atual=>{if(atual.o2Interface!=='tqt')return atual;return {...atual,o2Interface:atual.o2Sim?'':'Cateter Nasal',vmAcoplado:false,viaAereaImplante:'',viaAereaTroca:'',o2Litros:'',o2FiO2:'',confirmacoes:{...atual.confirmacoes,o2:!atual.o2Sim},...(atual.p6Integracoes?{p6Integracoes:{...atual.p6Integracoes,dispositivos:atual.p6Integracoes.dispositivos?.map(d=>!d.retirado&&/^(?:TQT|TRAQUEOSTOMIA)$/i.test(d.nome.trim())?{...d,retirado:hoje}:d)}}:{})}})}}>Retirar traqueostomia</button></div>}</div>
      {(s.o2Sim && (s.o2Interface === 'iot' || s.o2Interface === 'tqt' && s.vmAcoplado)) && <details className="col-span-2 min-w-0 rounded-md border border-blue-600/40 bg-blue-500/10 p-3">
        <summary className="cursor-pointer text-base font-extrabold"><span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1"><AirVent className="size-5" aria-hidden="true"/>{s.o2Interface==='tqt'?'Traqueostomia · ventilação opcional':'Ventilação mecânica · parâmetros'}<span className="text-sm font-semibold text-muted-foreground">{(s.o2Interface==='iot'||s.vmAcoplado)&&[s.vmModo,...([['FiO₂',s.vmParametrosP6?.fio2,'%'],['PEEP',s.vmParametrosP6?.peep,'cmH₂O'],['FR',s.vmParametrosP6?.frequencia,'irpm'],['PS',s.vmParametrosP6?.pressaoSuporte,'cmH₂O'],['VC',s.vmParametrosP6?.volumeCorrente,'mL']] as const).filter(([,value])=>value?.trim()).map(([label,value,unit])=>`${label} ${value}${unit==='%'?'%':' '+unit}`)].filter(Boolean).join(' · ')}</span></span></summary>
        <div className="mt-2">
<div className="flex flex-col gap-3 border-t border-dashed border-border pt-3">
            <div className="p6-vm-datas"><Grid>
              <Field label="Data de implementação"><TextInput type="date" value={s.viaAereaImplante} onChange={(viaAereaImplante) => set({ viaAereaImplante })} /></Field>
              <Field label="Data de troca"><TextInput type="date" value={s.viaAereaTroca} onChange={(viaAereaTroca) => set({ viaAereaTroca })} /></Field>
            </Grid></div>
            {(s.o2Interface==='iot'||s.vmAcoplado)&&<><div className="p6-vm-sincronia grid grid-cols-3 gap-3 items-center [&_label]:min-w-0">
              {s.o2Interface==='iot'&&<Checkbox checked={s.vmAcoplado} onChange={(vmAcoplado) => set({ vmAcoplado })}>Acoplado</Checkbox>}
              <Checkbox checked={s.vmSincronico} onChange={(vmSincronico) => set({ vmSincronico, vmAssincronico: vmSincronico ? false : s.vmAssincronico, ...(vmSincronico?{vmAssincroniaTipoP6:'',vmAssincroniasAssociadasP6:[]}: {}) })}>Sincrônico</Checkbox>
              <Checkbox checked={!!s.vmAssincronico} onChange={(vmAssincronico) => set({ vmAssincronico, vmSincronico: vmAssincronico ? false : s.vmSincronico, ...(!vmAssincronico?{vmAssincroniaTipoP6:'',vmAssincroniasAssociadasP6:[]}: {}) })}>Assincrônico</Checkbox>
            </div>
            {s.vmAssincronico&&<SeletorAssincronia tipo={s.vmAssincroniaTipoP6||''} associadas={s.vmAssincroniasAssociadasP6||[]} onTipo={vmAssincroniaTipoP6=>set({vmAssincroniaTipoP6,vmAssincroniasAssociadasP6:[]})} onAssociadas={vmAssincroniasAssociadasP6=>set({vmAssincroniasAssociadasP6})}/>}
            <VentiladorP6 s={s} set={set} update={update} hoje={hoje}/>{emVentilacaoMecanica(s)&&s.vmAssincronico&&<ConsultarAjustesVm atual={estadoAtualVm(s)}/>}</>}
          </div>
        </div>
      </details>}
      </div></>}
      {part==="sedacao"&&!bundleAtivo&&<IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="sedacao"/>}
      {part==="oxigenio"&&<details className="p6-grafico-ventilacao rounded-lg border border-blue-500/40 bg-blue-500/10 p-3"><summary className="cursor-pointer text-base font-extrabold text-blue-950 dark:text-blue-100"><ArrowRight aria-hidden="true" className="p6-bundle-seta size-4 shrink-0 text-blue-600"/>Gráfico comparativo da ventilação · FiO₂, pressões e modos</summary><div className="mt-2"><GraficoVentilacaoP6 historico={s.vmHistoricoP6||[]}/></div></details>}

      {part==="dispositivos"&&<IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="dispositivos" simples={bundleAtivo} />}
    </Section>
  )
}

export function ProfilaxiasAtb({ s, set, update, hoje, confirmarSalvamento, part = 'tudo', bundleAtivo = false, prescricao=false }: SectionProps & {part?: 'tudo'|'profilaxias'|'atb-atual'|'atb-previo'|'atb';bundleAtivo?:boolean;prescricao?:boolean}) {
  const [salvandoPrevios,setSalvandoPrevios]=useState(false),[avisoPrevios,setAvisoPrevios]=useState('')
  const salvarPrevios=async()=>{
   if(salvandoPrevios)return
   const esperado=JSON.stringify(s.atbsPrev),identidade=identidadeCondutas(0,'',s),sim=s.atbPrevSim
   setSalvandoPrevios(true);setAvisoPrevios('Salvando ajustes...')
   try{const ok=await confirmarSalvamento?.(dados=>identidadeCondutas(0,'',dados)===identidade&&dados.atbPrevSim===sim&&JSON.stringify(dados.atbsPrev)===esperado);setAvisoPrevios(ok?'Ajustes dos antibióticos prévios salvos no banco.':'O banco ainda não confirmou. Mantenha os ajustes e tente novamente.')}
   catch{setAvisoPrevios('Falha ao confirmar o salvamento. Os ajustes foram mantidos.')}
   finally{setSalvandoPrevios(false)}
  }
  const finalizando = atbsFinalizando(s, hoje)
  const [selecionandoAtb, setSelecionandoAtb] = useState(false)
  const [atbsSelecionados, setAtbsSelecionados] = useState<number[]>([])
  if(prescricao&&part==='atb-previo')return <div className="p6-atb-previos-conteudo">
    {s.atbPrevSim&&<RegistrosAntibioticosP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} previos/>}
    <div className="p6-atb-previos-rodape"><button type="button" className="p6-atb-previo-adicionar col-span-full rounded border px-3 py-2" onClick={()=>update(atual=>({...atual,atbPrevSim:true,confirmacoes:{...atual.confirmacoes,atbPrev:true},atbsPrev:[...atual.atbsPrev.filter(a=>a.nome.trim()),emptyAtb()]}))}>+ Adicionar antibiótico prévio</button></div>
  </div>
  return (
    <Section index={4} title={part==='profilaxias'?'Profilaxias':part==='atb'?'Antibióticos':part==='atb-atual'?'Antibióticos atuais':'Profilaxias e Antibióticos'}>
      {(part==='tudo'||part==='profilaxias')&&<>

      <div className="grid grid-cols-1 gap-2">
      <details open={prescricao||undefined}><summary><Droplet aria-hidden="true" className="p6-subtopico-icone"/>Profilaxia TEV</summary><div data-p6-frame="none" className="min-w-0 space-y-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100"><div className="p6-profilaxia-linha"><YesNo label="Profilaxia TEV / Anticoagulação" semResposta={!s.tevSim&&!s.confirmacoes?.tev} onClear={()=>set({tevSim:false,confirmacoes:{...s.confirmacoes,tev:false}})} pending={!s.tevSim&&!s.confirmacoes?.tev} value={s.tevSim} onChange={(tevSim)=>set({tevSim,confirmacoes:{...s.confirmacoes,tev:true}})}/>{s.tevSim&&<div className="min-w-0">
        <SelectInput value={nomeProfilaxiaAtual(s.tevTxt,'tev')} onChange={(tevTxt)=>set({ tevTxt })} placeholder="Selecione o medicamento" options={['Enoxaparina','Heparina não fracionada']} /></div>}</div>
      <details className="mt-1"><summary className="cursor-pointer text-xs font-semibold">Editar texto da profilaxia TEV</summary><label className="block text-xs">Medicamento e observações<textarea className="mt-1 w-full rounded border bg-background p-2" value={s.tevTxt} onChange={e=>set({tevTxt:e.target.value})}/></label></details>
      </div></details>

      <details open={prescricao||undefined}><summary><Pill aria-hidden="true" className="p6-subtopico-icone"/>Profilaxia LAMG</summary><div data-p6-frame="none" className="min-w-0 space-y-2 rounded-lg border border-sky-200 bg-sky-50 p-2 text-sky-950 dark:border-sky-900 dark:bg-sky-950/25 dark:text-sky-100"><div className="p6-profilaxia-linha"><YesNo label="Profilaxia LAMG" semResposta={!s.lamgSim&&!s.confirmacoes?.lamg} onClear={()=>set({lamgSim:false,confirmacoes:{...s.confirmacoes,lamg:false}})} pending={!s.lamgSim&&!s.confirmacoes?.lamg} value={s.lamgSim} onChange={(lamgSim)=>update(atual=>({...atualizarLamgPrescricao(atual,lamgSim),confirmacoes:{...atual.confirmacoes,lamg:true}}))}/>{s.lamgSim&&<div className="min-w-0">
        <SelectInput value={nomeProfilaxiaAtual(s.lamgTxt,'lamg')} onChange={(lamgTxt)=>update(atual=>atualizarLamgPrescricao(atual,atual.lamgSim,lamgTxt))} placeholder="Selecione o medicamento" options={['Omeprazol','Pantoprazol','Famotidina']} />{!s.lamgTxt.trim()?<p className="text-xs font-medium">Selecione o medicamento para aparecer na prescrição.</p>:['Omeprazol','Pantoprazol','Famotidina'].includes(nomeProfilaxiaAtual(s.lamgTxt,'lamg'))&&!prescricaoVisualAtual(s).some(item=>nomeProfilaxiaAtual(item.sourceText||item.texto,'lamg')===nomeProfilaxiaAtual(s.lamgTxt,'lamg'))&&<button type="button" className="mt-1 rounded border px-2 py-1 text-xs font-semibold" onClick={()=>update(atual=>atualizarLamgPrescricao(atual,true))}>Reincluir na prescrição</button>}</div>}</div>
      <details className="mt-1"><summary className="cursor-pointer text-xs font-semibold">Editar texto da profilaxia LAMG</summary><label className="block text-xs">Medicamento e observações<textarea className="mt-1 w-full rounded border bg-background p-2" value={s.lamgTxt} onChange={e=>update(atual=>atualizarLamgPrescricao(atual,atual.lamgSim,e.target.value))}/></label></details>
      </div></details>

      </div>
      {!prescricao&&<RevisaoProfilaxias s={s} update={update} hoje={hoje}/> }
      </>}
      {(part!=='profilaxias')&&<div className="space-y-1">
        {(part==='tudo'||part==='atb-atual'||part==='atb')&&<details open={prescricao||undefined} onToggle={e=>{const atual=e.currentTarget;if(!prescricao&&atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border border-sky-200 bg-sky-50 p-2 dark:border-sky-900 dark:bg-sky-950/25">
          <summary onClick={e=>{if(prescricao)return;const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-emerald-900 dark:text-emerald-200"><Bug aria-hidden="true" className="p6-subtopico-icone"/>Antibióticos atuais · {s.atbSim?s.atbs.filter(a=>a.nome.trim()).length:'não'}</summary>
          <div className="mt-2">{selecionandoAtb&&<div className="mb-2 space-y-2 rounded border border-border p-2">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">Marque apenas os antibióticos que deseja encerrar. Os outros permanecerão atuais.</p>
              {s.atbs.map((a,i)=>a.nome.trim()&&<label key={i} className="flex items-center gap-2 rounded border border-border p-2 text-xs"><input type="checkbox" checked={atbsSelecionados.includes(i)} onChange={e=>setAtbsSelecionados(v=>e.target.checked?[...v,i]:v.filter(x=>x!==i))}/>{nomeAntibioticoCardP6(a.nome)}</label>)}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!atbsSelecionados.length} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>{const indices=[...atbsSelecionados];if(!window.confirm(`Transferir ${indices.length} antibiótico(s) selecionado(s) para prévios?`))return;update(st=>{const escolhidos=st.atbs.filter((a,i)=>indices.includes(i)&&a.nome.trim());if(!escolhidos.length)return st;const restantes=st.atbs.filter((_,i)=>!indices.includes(i));return {...st,atbsPrev:[...st.atbsPrev.filter(a=>a.nome.trim()),...escolhidos.map(a=>({...a,fim:a.fim||hoje}))],atbPrevSim:true,atbs:restantes.length?restantes:[emptyAtb()],atbSim:true}});setAtbsSelecionados([]);setSelecionandoAtb(false)}}>Confirmar transferência</button>
                <button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>{setSelecionandoAtb(false);setAtbsSelecionados([])}}>Cancelar</button>
              </div>
            </div>
          </div>}<YesNo label="Antibióticos atuais" semResposta={!s.atbSim&&!s.confirmacoes?.atb} onClear={()=>set({atbSim:false,confirmacoes:{...s.confirmacoes,atb:false}})} pending={!s.confirmacoes?.atb} value={s.atbSim} onChange={(atbSim)=>set({atbSim,confirmacoes:{...s.confirmacoes,atb:true}} as any)} actions={<>{s.atbSim&&<QuantidadeAtb titulo="antibióticos atuais" atbs={s.atbs} onChange={atbs=>set({atbs})}/>}<button type="button" disabled={!s.atbs.some(a=>a.nome.trim())} className="flex h-9 items-center gap-1 rounded border border-primary px-2 text-xs font-semibold disabled:opacity-40" onClick={()=>{setSelecionandoAtb(v=>!v);setAtbsSelecionados([])}}><RefreshCcw size={14} aria-hidden="true"/> Exportar para prévios</button></>}>
            {finalizando.length>0&&<Alert tone="danger">Avaliar antibioticoterapia: {finalizando.map(a=>nomeAntibioticoCardP6(a.nome)).join(', ')}</Alert>}
            </YesNo>
            <RegistrosAntibioticosP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento}/>
          </div>
        </details>}
        {!prescricao&&!bundleAtivo&&(part==='tudo'||part==='atb-atual'||part==='atb')&&<details><summary><Clock aria-hidden="true" className="p6-subtopico-icone"/>Avaliação de antibióticos</summary><IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="atb" /></details>}
        {(part==='tudo'||part==='atb-previo'||part==='atb')&&<details onToggle={e=>{const atual=e.currentTarget;if(atual.open)atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="rounded-lg border border-sky-200 bg-sky-50 p-2 dark:border-sky-900 dark:bg-sky-950/25">
          <summary onClick={e=>{const atual=e.currentTarget.parentElement as HTMLDetailsElement;atual.parentElement?.querySelectorAll<HTMLDetailsElement>(':scope > details[open]').forEach(outro=>{if(outro!==atual)outro.open=false})}} className="cursor-pointer text-base leading-7 font-extrabold text-amber-900 dark:text-amber-200"><span className="p6-subtopico-icone" aria-hidden="true"><Skull size={14}/><X size={8} className="absolute -bottom-0.5 -right-0.5 rounded bg-background"/></span>Antibióticos prévios · {s.atbPrevSim?s.atbsPrev.filter(a=>a.nome.trim()).length:'não'}</summary>
          <div className="mt-2"><YesNo label="Antibióticos prévios" semResposta={!s.atbPrevSim&&!s.confirmacoes?.atbPrev} onClear={()=>set({atbPrevSim:false,confirmacoes:{...s.confirmacoes,atbPrev:false}})} pending={!s.confirmacoes?.atbPrev} value={s.atbPrevSim} onChange={(atbPrevSim)=>set({atbPrevSim,confirmacoes:{...s.confirmacoes,atbPrev:true}} as any)} actions={s.atbPrevSim&&<QuantidadeAtb titulo="antibióticos prévios" atbs={s.atbsPrev} onChange={atbsPrev=>set({atbsPrev})}/>}>
            </YesNo>
            {s.atbPrevSim && <RegistrosAntibioticosP6 s={s} update={update} confirmarSalvamento={confirmarSalvamento} previos/>}
            <div className="mt-2 flex justify-end"><button type="button" className="rounded border bg-primary px-3 py-2 font-semibold text-primary-foreground" disabled={salvandoPrevios} onClick={()=>void salvarPrevios()}>{salvandoPrevios?'Salvando...':'Salvar'}</button></div>{avisoPrevios&&<p role="status" className="mt-2 text-xs">{avisoPrevios}</p>}
          </div>
        </details>}
      </div>}
    </Section>
  )
}








