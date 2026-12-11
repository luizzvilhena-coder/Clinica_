import {FaixaCartoesP6} from '../faixa-cartoes-p6'
import {LinhaProblemaAtivoP6} from '../linha-problema-ativo-p6'
import {problemasAtivosP6,marcarProblemaManejadoP6,excluirProblemaAtivoP6,chaveProblemaP6} from '@/lib/problemas-ativos-p6'
import {PendenciaTexto} from '../pendencia-texto'
import {rotaSetor} from '@/lib/setores-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { useState,useEffect,useRef } from 'react'
import {FotosEspecialistaP6,enviarFotosEspecialistaP6,type FotoEspecialistaP6,type FotoPendenteP6} from '../fotos-especialista'
import {useFecharEdicaoAoRecolherP6} from '../fechar-edicao-ao-recolher'
import {
  HEMODERIVADOS,
  ESPECIALIDADES,
  PENDENCIAS,
  PROBLEMAS,
  atbsFinalizando,
  computeAutoPendencias,
  pendenciasAutomaticasP6,
  computeAutoProblems,
  formatBR,
  isPendenciaAtiva,
  isProblemaAtivo,
  setGrowingList,
  type MetaP6,
  type MetaP6Status,
  type LeitoState,
} from '@/lib/uti'
import { cn } from '@/lib/utils'
import { AutoCompleteInput, Field, Section, TextInput } from '../form'
import type { SectionProps } from '../types'
import { NumberedList } from './prescricao'
import { pendenciasVisiveisP6 } from '../pendencias-alertas-p6'
import { CondutasEditor } from '../condutas-editor'

function PreviaEspecialistaP6({especialidade,data,conduta,totalFotos,onClick}:{especialidade:string;data?:string;conduta?:string;totalFotos?:number;onClick:()=>void}){
  return <button type="button" className="p6-especialista-previa min-w-0 rounded border border-border bg-card p-2 text-left" onClick={onClick}>
    <strong className="p6-especialista-nome block break-words">{especialidade}</strong>
    <time dateTime={data||undefined} className="block text-[10px] font-semibold">{data?formatBR(data):'Sem data'}</time>
    <span className="p6-especialista-parecer block text-[10px] text-muted-foreground">{conduta||'Parecer não preenchido'}{totalFotos?' · '+totalFotos+' foto(s)':''}</span>
  </button>
}

export function AvaliacaoPreviaEspecialistas({s,update,confirmarSalvamento,hoje,numero,setor='UTI'}:SectionProps&{setor?:string}) {
  const [esp,setEsp]=useState<string>('')
  const [edit,setEdit]=useState<{id:string;especialidade:string;legado?:boolean}|null>(null)
  const [rascunho,setRascunho]=useState({data:'',conduta:'',solicitacao:''})
  const [salvando,setSalvando]=useState(false)
  const [erroSalvar,setErroSalvar]=useState('')
  const fotosPermitidas=Boolean(numero)
  const [fotos,setFotos]=useState<FotoEspecialistaP6[]>([]),[pendentes,setPendentes]=useState<FotoPendenteP6[]>([])
  const pendentesRef=useRef(pendentes);pendentesRef.current=pendentes
  const identidade=identidadeCondutas(numero||0,setor,s),identidadeRef=useRef(identidade);identidadeRef.current=identidade
  const limparFotos=()=>{pendentesRef.current.forEach(p=>URL.revokeObjectURL(p.url));setPendentes([]);setFotos([])}
  useEffect(()=>()=>{pendentesRef.current.forEach(p=>URL.revokeObjectURL(p.url))},[])
  useEffect(()=>{limparFotos();setEdit(null)},[identidade])
  const adicionais=['Pneumologia','Neurocirurgia','Cirurgia Vascular','Cirurgia Cardíaca','Gastroenterologia','Hepatologia','Endocrinologia','Oncologia','Ortopedia','Psiquiatria','Geriatria','Nutrologia','Fonoaudiologia','Fisioterapia','Nutrição','Estomaterapia','Outra especialidade']
  const lista=Array.from(new Set([...ESPECIALIDADES,...adicionais]))
  const confirmadas=Object.keys(s.avaliacaoPreviaEspecialistas||{}).filter(k=>s.avaliacaoPreviaEspecialistas[k])
  const avaliacoesRaw=s.avaliacoesEspecialistasP6
  const avaliacoes=Array.isArray(avaliacoesRaw)?avaliacoesRaw:[]
  const dataOrdenavel=(data?:string)=>{
    const valor=data?.trim()||''
    const br=valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
    return /^\d{4}-\d{2}-\d{2}/.test(valor)?valor.slice(0,10):br?br[3]+'-'+br[2]+'-'+br[1]:''
  }
  const registros=[...avaliacoes.map(registro=>({...registro,legado:false})),...confirmadas.map(nome=>({id:nome,especialidade:nome,...s.avaliacaoPreviaDetalhes?.[nome],legado:true,fotos:undefined}))]
    .sort((a,b)=>dataOrdenavel(b.data).localeCompare(dataOrdenavel(a.data)))

  // O importador salva o parecer na lista, mas nunca abre um parecer antigo
  // automaticamente para editar.
  const editorRef=useFecharEdicaoAoRecolherP6(()=>{
    limparFotos();setEdit(null);setEsp('');setRascunho({data:'',conduta:'',solicitacao:''})
  })
  const abrirNova=()=>{if(!esp||salvando)return;limparFotos();setEdit({id:`p6-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,especialidade:esp.trim()});setRascunho({data:hoje,conduta:'',solicitacao:''})}
  const abrir=(registro:{id:string;especialidade:string;data?:string;conduta?:string;solicitacao?:string;legado?:boolean;fotos?:FotoEspecialistaP6[]})=>{if(salvando)return;limparFotos();setFotos(registro.fotos||[]);setEsp(registro.especialidade);setEdit({id:registro.id,especialidade:registro.especialidade,legado:registro.legado});setRascunho({data:registro.data||'',conduta:registro.conduta||'',solicitacao:registro.solicitacao||''})}
  return <Section index={6} title={TITULO_ESPECIALISTAS_P6}>
    <div ref={editorRef} className="space-y-2 rounded-md border border-border p-2 text-xs">
      <div className="p6-especialista-adicionar grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0"><input aria-label="Especialidade da avaliação" list={`p6-especialidades-${numero}-${setor}`} placeholder="Selecionar ou escrever a especialidade" className="w-full min-w-0 rounded border bg-background px-2 py-1.5" value={esp} onChange={e=>setEsp(e.target.value)}/><datalist id={`p6-especialidades-${numero}-${setor}`}>{lista.map(e=><option key={e} value={e}/>)}</datalist></div>
        <button type="button" disabled={!esp.trim()} className="rounded bg-primary px-3 py-1.5 text-primary-foreground disabled:opacity-40" onClick={abrirNova}>+ Adicionar</button>
      </div>


      {registros.length>0&&<div className="p6-especialistas-lista">
        <FaixaCartoesP6 tipo="especialistas" rotulo="Avaliações de especialistas" classeGrade="p6-especialistas-lista">
          {registros.map(registro=><PreviaEspecialistaP6 key={(registro.legado?'legado-':'')+registro.id} {...registro} totalFotos={registro.fotos?.length} onClick={()=>abrir(registro)}/>)}
        </FaixaCartoesP6>
      </div>}
      {edit&&<div className="space-y-2 rounded-md border border-primary/40 p-2">
        {avaliacoes.some(item=>item.id===edit.id&&item.origem==='importacao-prontuario')&&<p className="rounded bg-primary/10 px-2 py-1 text-xs font-medium text-primary">Importado do prontuário. Confira o texto e confirme a avaliação.</p>}
        <div className="flex min-w-0 flex-wrap items-end justify-between gap-2"><strong className="min-w-0 flex-1 truncate">{edit.especialidade} · avaliação</strong>{numero?<FotosEspecialistaP6 key={edit.id} s={s} numero={numero} setor={setor} avaliacaoId={edit.id} onTranscricao={texto=>{if(identidadeRef.current===identidade)setRascunho(v=>({...v,conduta:[v.conduta.trim(),texto].filter(Boolean).join('\n\n')}))}} onExcluirSalva={async foto=>{setSalvando(true);try{const res=await fetch(rotaSetor('/api/foto-especialista',setor),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({numero,id:foto.id,avaliacaoId:edit.id,identidade})});const json=await res.json();if(!res.ok)throw Error(json.error||'Falha ao excluir foto');if(identidadeRef.current!==identidade)throw Error('Paciente alterado');setFotos(v=>v.filter(f=>f.id!==foto.id));update(st=>identidadeCondutas(numero||0,setor,st)!==identidade?st:{...st,avaliacoesEspecialistasP6:(st.avaliacoesEspecialistasP6||[]).map(a=>a.id===edit.id?{...a,fotos:(a.fotos||[]).filter(f=>f.id!==foto.id)}:a)});const ok=await confirmarSalvamento?.(dados=>!(dados.avaliacoesEspecialistasP6||[]).find(a=>a.id===edit.id)?.fotos?.some(f=>f.id===foto.id));if(!ok)throw Error('Arquivo excluído; atualização do histórico ainda aguarda confirmação no banco.')}finally{setSalvando(false)}}} especialidade={edit.especialidade} data={rascunho.data} fotos={fotos} pendentes={pendentes} onChange={setPendentes} onFotos={setFotos} desabilitado={salvando}/>:(<label className="flex shrink-0 flex-col gap-0.5 text-[10px] font-semibold">Data<input type="date" value={rascunho.data} onChange={e=>setRascunho(v=>({...v,data:e.target.value}))} className="h-8 w-36 rounded border border-input bg-background px-1.5 text-xs font-normal"/></label>)}</div>
        <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">Avaliação / recomendações<textarea aria-label="Avaliação e recomendações do especialista" value={rascunho.conduta} onChange={e=>setRascunho(v=>({...v,conduta:e.target.value}))} placeholder="Descreva a avaliação..." rows={8} className="min-h-48 w-full resize-y rounded-md border border-input bg-background px-2 py-2 text-sm font-normal leading-relaxed"/></label>
        <div className="flex w-full flex-wrap items-end justify-end gap-2">
        {fotosPermitidas&&<div className="mr-auto"><label className="flex shrink-0 flex-col gap-0.5 text-[10px] font-semibold">Data<input type="date" value={rascunho.data} onChange={e=>setRascunho(v=>({...v,data:e.target.value}))} className="h-8 w-36 rounded border border-input bg-background px-1.5 text-xs font-normal"/></label></div>}
        <div className="p6-especialista-acoes ml-auto flex flex-wrap items-center justify-end gap-2">{(avaliacoes.some(item=>item.id===edit.id)||edit.legado)&&<button type="button" className="rounded border px-3 py-1.5 text-destructive" onClick={()=>{const atual=edit;update(st=>{const extras=(st as LeitoState&{avaliacoesEspecialistasP6?:typeof avaliacoes}).avaliacoesEspecialistasP6||[];const detalhes={...(st.avaliacaoPreviaDetalhes||{})};if(atual.legado)delete detalhes[atual.especialidade];return {...st,avaliacoesEspecialistasP6:extras.filter(item=>item.id!==atual.id),avaliacaoPreviaEspecialistas:atual.legado?{...st.avaliacaoPreviaEspecialistas,[atual.especialidade]:false}:st.avaliacaoPreviaEspecialistas,avaliacaoPreviaDetalhes:detalhes,p6Pendencias:(st.p6Pendencias||[]).filter(p=>p.id!=='especialista:'+atual.especialidade)} as LeitoState});setEdit(null)}}>Excluir</button>}
        <button type="button" className="rounded border px-3 py-1.5" disabled={salvando} onClick={()=>{limparFotos();setEdit(null)}}>Cancelar</button>
        <button type="button" className="shrink-0 rounded bg-primary px-3 py-1.5 text-primary-foreground" disabled={(!rascunho.conduta.trim()&&!(fotosPermitidas&&(fotos.length||pendentes.length)))||salvando} onClick={async()=>{const atual=edit;setSalvando(true);setErroSalvar('');try{const anexos=numero?[...fotos,...await enviarFotosEspecialistaP6(s,numero,rascunho.data,pendentes,setor)]:fotos;if(identidadeRef.current!==identidade)throw Error('Paciente alterado. Confira o leito.');const existente=avaliacoes.find(a=>a.id===atual.id);const novo={...existente,id:atual.id,especialidade:atual.especialidade,data:rascunho.data,conduta:rascunho.conduta.toLocaleUpperCase('pt-BR'),solicitacao:rascunho.solicitacao,...{fotos:anexos}};update(st=>{if(identidadeCondutas(numero||0,setor,st)!==identidade)return st;const extras=(st as LeitoState&{avaliacoesEspecialistasP6?:typeof avaliacoes}).avaliacoesEspecialistasP6||[];return {...st,avaliacoesEspecialistasP6:[...extras.filter(item=>item.id!==atual.id),novo].sort((a,b)=>a.data.localeCompare(b.data)),avaliacaoPreviaEspecialistas:atual.legado?{...st.avaliacaoPreviaEspecialistas,[atual.especialidade]:false}:st.avaliacaoPreviaEspecialistas,avaliacaoPreviaDetalhes:atual.legado?{...st.avaliacaoPreviaDetalhes,[atual.especialidade]:novo}:st.avaliacaoPreviaDetalhes,p6Pendencias:(st.p6Pendencias||[]).map(p=>p.id==='especialista:'+atual.especialidade?{...p,status:'Concluída'}:p)} as LeitoState});const ok=await confirmarSalvamento?.(dados=>(dados.avaliacoesEspecialistasP6||[]).some(item=>item.id===novo.id&&item.conduta===novo.conduta&&(!fotosPermitidas||(item.fotos||[]).length===anexos.length&&anexos.every(f=>(item.fotos||[]).some(x=>x.id===f.id&&x.caminho===f.caminho)))));if(ok){limparFotos();setEdit(null)}else setErroSalvar('A avaliação não foi confirmada no banco. Confira a conexão e tente salvar novamente.')}catch(e){setErroSalvar(e instanceof Error?e.message:'Falha ao salvar avaliação')}finally{setSalvando(false)}}}>{salvando?'Salvando…':'Salvar'}</button></div></div>
        {erroSalvar&&<p role="alert" className="text-xs font-semibold text-destructive">{erroSalvar}</p>}
      </div>}
      <p className="text-[10px] text-muted-foreground">Registre aqui avaliações e interconsultas realizadas. Use Pendências para solicitações que aguardam avaliação.</p>
    </div>
  </Section>
}

export function Pendencias({ s, set, update, hoje, confirmarSalvamento }: SectionProps) {
  const [textoPendencia,setTextoPendencia]=useState('')
  const sugestoes=['Laudo de TC de crânio','Laudo de TC de tórax','Laudo de TC de abdome','Laudo de RX de tórax','Laudo de ecocardiograma','Resultado de hemocultura','Resultado de urocultura','Resultado de cultura de secreção traqueal','Resultado de antibiograma','Resultado de gasometria','Resultado de lactato','Coleta de hemocultura','Coleta de urocultura','Coleta de cultura de secreção traqueal','Exame de imagem','Tomografia de crânio','Ecocardiograma','Avaliação da nefrologia','Reavaliação da nefrologia','Avaliação da infectologia','Avaliação da cardiologia','Avaliação da neurologia','Avaliação da neurocirurgia','Avaliação da cirurgia geral','Avaliação de cuidados paliativos','Parecer de especialista','Realização de traqueostomia','Realização de hemodiálise','Realização de broncoscopia','Realização de endoscopia','Agendamento de ecocardiograma','Agendamento de traqueostomia','Agendamento de TC','Início de antibioticoterapia','Ajuste de antibioticoterapia','Descalonamento de ATB','Início de protocolo de morte encefálica','Protocolo de sepse','Conferência familiar','Reunião familiar','Discussão de paliatividade','Definição de metas de cuidado','Consentimento familiar','Teste de respiração espontânea','Extubação','Desmame de sedação','Desmame de DVA','Transferência para enfermaria','Vaga de enfermaria','Transfusão de hemocomponentes','Retirada de CVC','Troca de cateter de hemodiálise']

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

  const sugestoesPendencia=[...new Set([
    'Laudo de TC','Laudo de TC de crânio','Laudo de TC de tórax','Laudo de TC de abdome','Laudo de angiotomografia','Laudo de RX de tórax','Laudo de ultrassom','Laudo de ressonância magnética',
    'Reavaliação da neurologia','Reavaliação da neurocirurgia','Reavaliação da cirurgia geral','Reavaliação da cirurgia vascular','Avaliação da neurologia','Avaliação da neurocirurgia','Avaliação da nefrologia','Avaliação da infectologia','Avaliação da cardiologia','Avaliação da cirurgia geral','Avaliação da pneumologia','Avaliação da gastroenterologia','Avaliação da hematologia','Avaliação da nutrição','Avaliação da fisioterapia','Avaliação de cuidados paliativos',
    'Traqueostomia','Procedimento cirúrgico','Hemodiálise','Broncoscopia','Endoscopia','Ecocardiograma','Extubação','Transferência para enfermaria','Vaga de UTI','Vaga de enfermaria',
    ...sugestoes.map(termo=>termo.replace(/^(?:Realização de|Aguarda|Aguardando)\s+/i,'')),
    ...Object.values(opcoes).flat().map(termo=>termo.replace(/^Reavaliar\s+/i,'Reavaliação de ').replace(/^Avaliar\s+/i,'Avaliação de ').replace(/^Coletar\s+/i,'Coleta de '))
  ])]
  const auto = computeAutoPendencias(s, hoje)
  const automaticasP6=pendenciasVisiveisP6(s)
  const finalizando = atbsFinalizando(s, hoje)

  return (
    <Section index={8} title="Pendências">
      <div data-p6-frame="none" className="space-y-2 p-2 text-xs">
        
        <div className="space-y-1 rounded border border-border/70 p-2">
          <strong className="text-[11px]">Adicionar pendência</strong>
          <div className="grid grid-cols-1 items-end gap-1.5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Field label="Pendência (digite para ver sugestões)"><AutoCompleteInput value={textoPendencia} onChange={setTextoPendencia} options={sugestoesPendencia} placeholder="Ex.: laudo de TC, reavaliação da neurologia" ariaLabel="Nova pendência" /></Field>
            <button type="button" disabled={!textoPendencia.trim()} className="h-10 rounded-md bg-emerald-600 px-4 py-2 font-extrabold text-white shadow-sm disabled:opacity-40" onClick={()=>{set({p6Pendencias:[...(s.p6Pendencias||[]),{id:crypto.randomUUID(),nome:textoPendencia.trim().toLocaleUpperCase('pt-BR'),detalhe:'',prazo:'',status:'Pendente'}]});setTextoPendencia('')}}>💾 ADICIONAR</button>
          </div>
        </div>
        {automaticasP6.map(item=><PendenciaTexto key={item.id} item={item} update={update} confirmarSalvamento={confirmarSalvamento}/>)}
      </div>
    </Section>
  )
}




export function Problemas({s,set,update,setor='UTI'}:SectionProps){
 const [catalogo,setCatalogo]=useState(false)
 const [novo,setNovo]=useState('')
 const visiveis=problemasAtivosP6(s,setor),auto=computeAutoProblems(s)
 const adicionar=()=>{
  const nome=novo.trim()
  if(!nome)return
  update(st=>{
   if(problemasAtivosP6(st,setor).some(p=>chaveProblemaP6(p.nome)===chaveProblemaP6(nome)))return st
   const antigo=(st.p6Problemas||[]).find(p=>chaveProblemaP6(p.nome)===chaveProblemaP6(nome))
   return {...st,p6Problemas:antigo?(st.p6Problemas||[]).map(p=>p.id===antigo.id?{...p,status:'Ativo'}:p):[...(st.p6Problemas||[]),{id:crypto.randomUUID(),nome,detalhe:'',status:'Ativo'}]}
  })
  setNovo('')
 }
 return <Section index={7} title="Problemas ativos">
   <div className="space-y-1 text-sm">
    {visiveis.length?visiveis.map(item=><LinhaProblemaAtivoP6 key={item.chave} item={item} onMarcar={v=>update(st=>marcarProblemaManejadoP6(st,item,v))} onExcluir={()=>update(st=>excluirProblemaAtivoP6(st,setor,item.chave))}/>):<p className="text-muted-foreground">Sem problemas ativos</p>}
   </div>
   <div className="p6-problemas-adicionar flex flex-wrap items-center gap-2 text-xs">
    <label className="min-w-0 flex-1"><span className="sr-only">Novo problema ativo</span><TextInput value={novo} onChange={setNovo} placeholder="Problema confirmado"/></label>
    <button type="button" disabled={!novo.trim()} className="min-h-10 rounded border border-primary bg-primary px-2 font-semibold text-primary-foreground disabled:opacity-50" onClick={adicionar}>+ Adicionar</button>
    <button type="button" aria-expanded={catalogo} className="ml-auto min-h-10 rounded border border-primary/40 px-2 py-1" onClick={()=>setCatalogo(v=>!v)}>{catalogo?'Fechar catálogo':'Catálogo de problemas'}</button>
   </div>
   {catalogo&&<div className="space-y-2 rounded border p-2 text-xs" aria-label="Catálogo de problemas">
    <div className="space-y-1">{PROBLEMAS.filter(p=>!isProblemaAtivo(s,p.k,auto)).map(p=><div key={p.k} className="flex min-w-0 items-center gap-2"><span className="min-w-0 flex-1 break-words">{p.label}</span><button type="button" className="shrink-0 rounded border px-2 py-1" aria-label={'Adicionar '+p.label} onClick={()=>update(st=>({...st,probOverride:{...st.probOverride,[p.k]:true},probResolvido:{...st.probResolvido,[p.k]:false}}))}>Adicionar</button></div>)}</div>
    {isProblemaAtivo(s,'lesao_pressao',auto)&&<fieldset className="rounded border p-2"><legend>Registro da lesão por pressão</legend><div className="grid grid-cols-2 gap-1.5">
      <Field label="Local da lesão"><TextInput value={s.lesaoPressaoLocal??''} onChange={lesaoPressaoLocal=>set({lesaoPressaoLocal})}/></Field>
      <Field label="Grau / estágio"><select aria-label="Grau da lesão por pressão" value={s.lesaoPressaoGrau??''} onChange={e=>set({lesaoPressaoGrau:e.target.value})} className="h-8 w-full min-w-0 rounded border bg-background"><option value="">Selecione...</option>{['1','2','3','4','5','Inclassificável'].map(v=><option key={v}>{v}</option>)}</select></Field>
    </div></fieldset>}
    {isProblemaAtivo(s,'pospcr',auto)&&<fieldset className="rounded border p-2"><legend>Registro da PCR</legend><div className="flex flex-wrap gap-1.5">
      <Field label="Data da PCR"><TextInput type="date" value={s.pcrData||''} onChange={pcrData=>set({pcrData})}/></Field>
      <Field label="Hora"><input aria-label="Hora da PCR" type="time" value={s.pcrHora||''} onChange={e=>set({pcrHora:e.target.value})} className="rounded border bg-background px-2 py-1"/></Field>
      <Field label="Ciclos de RCP"><TextInput type="number" value={s.pcrCiclos||''} onChange={pcrCiclos=>set({pcrCiclos})}/></Field>
    </div></fieldset>}
   </div>}
 </Section>
}

export function Metas({ s, update }: SectionProps) {
  const planos=s.metasHistoricoP6||[]
  const status:MetaP6Status[]=['Planejada','Em andamento','Alcançada','Não alcançada','Suspensa']
  const normalizar=(m:MetaP6):MetaP6=>({...m,categoria:m.categoria||'Clínica',prazo:m.prazo||'',status:m.status||(m.alcancada?'Alcançada':'Planejada'),plano:m.plano||'',observacoes:m.observacoes||''})
  const alterar=(id:string,patch:Partial<MetaP6>)=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).map(m=>m.id===id?{...m,...patch,...(patch.status?{alcancada:patch.status==='Alcançada'}:{})}:m)}))
  const adicionar=()=>update(st=>({...st,metasHistoricoP6:[...(st.metasHistoricoP6||[]),{id:`${Date.now()}`,descricao:'',data:new Date().toLocaleDateString('en-CA'),alcancada:false,categoria:'Clínica',indicador:'',linhaBase:'',alvo:'',valorAtual:'',unidade:'',prazo:'',status:'Planejada',plano:'',observacoes:''}]}))
  return <Section index={10} title="Metas">
    <div className="space-y-2">
      {planos.map((raw,i)=>{const m=normalizar(raw);return <article key={m.id} className="rounded-md border border-emerald-700/25 bg-emerald-50/40 p-2 dark:bg-emerald-950/15">
        <header className="flex list-none flex-wrap items-center justify-between gap-2 text-xs font-semibold"><span>{m.descricao||`Meta ${i+1}`}</span><span className="rounded-full bg-emerald-700/10 px-2 py-1">{m.status}</span></header>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="text-[11px] font-medium">Área<select className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.categoria} onChange={e=>alterar(m.id,{categoria:e.target.value})}>{['Clínica','Ventilatória','Hemodinâmica','Neurológica','Infecciosa','Renal','Nutricional','Mobilidade','Alta / transição','Outra'].map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="text-[11px] font-medium">Status<select className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.status} onChange={e=>alterar(m.id,{status:e.target.value as MetaP6Status})}>{status.map(x=><option key={x}>{x}</option>)}</select></label>
          <label className="col-span-2 text-[11px] font-medium">Necessidade / problema prioritário<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.descricao} onChange={e=>alterar(m.id,{descricao:e.target.value})} placeholder="Problema ou necessidade atual"/></label>
          <label className="col-span-2 text-[11px] font-medium">Ações para alcançar a meta<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={2} value={m.plano||''} onChange={e=>alterar(m.id,{plano:e.target.value})} placeholder="Ações acordadas pela equipe para este cuidado"/></label>
          <label className="text-[11px] font-medium">Reavaliar em<input type="date" className="mt-1 h-8 w-full rounded-md border bg-card px-2 text-xs" value={m.prazo||''} onChange={e=>alterar(m.id,{prazo:e.target.value})}/></label>
          <label className="text-[11px] font-medium">Evolução do plantão<textarea className="mt-1 w-full rounded-md border bg-card p-2 text-xs" rows={1} value={m.observacoes||''} onChange={e=>alterar(m.id,{observacoes:e.target.value})} placeholder="Atualização breve"/></label>
        </div>
<div className="mt-2 flex justify-end"><button type="button" className="rounded border border-destructive/40 px-2 py-1 text-xs text-destructive" onClick={()=>update(st=>({...st,metasHistoricoP6:(st.metasHistoricoP6||[]).filter(x=>x.id!==m.id)}))}>Excluir meta</button></div>
      </article>})}
      <div className="flex justify-end"><button type="button" className="p6-meta-adicionar w-fit rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" onClick={adicionar}>+ Adicionar meta</button></div>
    </div>
  </Section>
}

export function Condutas({s,update,numero=0,setor='UTI'}:SectionProps & {setor?:string}){
 const identidade=identidadeCondutas(numero,setor,s)
 return <Section index={9} title="Condutas"><CondutasEditor identidade={identidade} dados={s} value={s.condutas||[]} onSave={texto=>update(st=>identidadeCondutas(numero,setor,st)===identidade?{...st,condutas:texto===''?[]:texto.split('\n'),condutasAtualizadasEmP6:new Date().toISOString()}:st)}/></Section>
}




