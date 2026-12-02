'use client'
import {usePremium} from './premium-access'
import {dadosComparacaoIAP6,resumoAtualizacaoIAP6,textoAnteriorAtualizacaoIAP6} from '@/lib/atualizar-caso-ia-p6'
import {admissaoNoSetor} from '@/lib/cadastro-complementar'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {aplicarAliasDicionarioP6,destinosDicionarioP6,termoDesconhecidoDicionarioP6,correcaoDicionarioP6,type AliasClinicoP6} from '@/lib/dicionario-clinico-p6'
import {juntarLinhaUnicaP6} from '@/lib/itens-linha-unica-p6'
import {guardarPosicaoRolagem} from '@/lib/posicao-rolagem'
import { TITULO_ESPECIALISTAS_P6 } from '@/lib/especialidades-p6'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { nomeProfilaxiaAtual, reconcileProblems, type Atb, type DesfechoTipo, type LeitoState } from '@/lib/uti'
import {encontrarAntibioticosP6,antibioticoNoInicioP6} from '@/lib/antibioticos-alias-p6'
import {normalizarNomeDispositivoP6} from '@/lib/nomes-dispositivos-p6'
import {lerInicioAntibioticoP6} from '@/lib/data-antibiotico-p6'
import type { SectionProps } from './types'
import { DESTINOS_CLINICOS, aplicarComplementoClinico, lerInfusaoImportada, drogasImportacao, type RevisaoInfusao } from '@/lib/importacao-clinica'
import { aplicarCulturaImportada, lerCulturaImportada } from '@/lib/culturas-importacao'
import { lerAdmissaoRapida, mesclarLaboratorioDatado, type TrechoRapido } from '@/lib/admissao-rapida'
import { atualizarGasometrias, lerGasometria, interpretarGasometria } from '@/lib/gasometria'
import { formatarTextoImportado,formatarValorImportado } from '@/lib/formatar-texto-importado'
import { lerEvolucaoGeradaP6 } from '@/lib/importacao-evolucao-reversa'
import {trechosSemCobertura} from '@/lib/cobertura-importacao'
import { HistoricoTextosOriginais } from './historico-textos-originais'
import {aplicarProfilaxiasPrescritas} from '@/lib/profilaxias-prescricao'
import {aplicarOrdemBundle,reconhecerOrdemBundle,limparOrdensManuaisEspelhadas} from '@/lib/importacao-bundle-prescricao'
import {adicionarOrdemHospitalar,lerCamposOrdemHospitalar,manutencaoHospitalar,lerPrescricaoHospitalarColada} from '@/lib/prescricao-hospitalar-colada'
import {atualizarDietaHidratacao,linhasDietaHidratacao} from '@/lib/dieta-hidratacao'
import {seccionarPrescricao} from '@/lib/seccionar-prescricao'
import {lerPrescricaoTexto} from '@/lib/importar-prescricao-texto'
import {prepararAtualizacaoImportacao,type ModoAtualizacaoImportacao} from '@/lib/atualizacao-importacao'
import {mesmoConteudo} from '@/lib/confirmar-salvamento'
import {divergenciasIdentidadeImportacao,conferirRevisaoIdentidade} from '@/lib/revisao-identidade-importacao'
import { camposIdentificacaoProntuario } from '@/lib/identidade-prontuario'
import {separarRevisaoPrescricao,divergenciasDaPrescricao,destinosSomentePrescricao} from '@/lib/revisao-somente-prescricao'

type Candidate = RevisaoInfusao & {
  id: string
  campo: string
  destino: string
  valor: string
  evidencia: string
  confianca: 'alta' | 'media' | 'baixa'
  incluir: boolean
  modo: 'substituir' | 'acrescentar'
  data?: string
  dataRetirada?: string
  local?: string
  especialidade?: string
  tipoImagem?: string
  hora?: string
  tipoDesfecho?: string
  origem?: string
  inicio?: number
  fim?: number
  aplicada?: boolean
  descartada?: boolean
  aliasConfirmado?: AliasClinicoP6
  motivo?: string
  anteriorIA?: string
  origemCorrecaoAlias?: string
}
function CamposAdmissaoDefinitiva({row,onChange}:{row:Candidate;onChange:(patch:Partial<Candidate>)=>void}){
 if(!['admissaoImportadaP6','admissaoRascunhoP6'].includes(row.destino))return null
 const definitiva=row.destino==='admissaoImportadaP6'
 return <fieldset className="space-y-2 rounded-md border border-primary/40 bg-primary/5 p-2">
  <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={definitiva} onChange={e=>onChange({destino:e.target.checked?'admissaoImportadaP6':'admissaoRascunhoP6'})}/>Salvar admissão definitivamente no histórico</label>
  {definitiva&&<div className="grid grid-cols-2 gap-2"><label>Data da admissão<input aria-label="Data da admissão a salvar" type="date" value={row.data||''} onChange={e=>onChange({data:e.target.value})} className="block w-full rounded border bg-background p-2"/></label><label>Local / setor<input aria-label="Local da admissão a salvar" required placeholder="Ex.: CTI, Sala Vermelha" value={row.local||''} onChange={e=>onChange({local:e.target.value})} className="block w-full rounded border bg-background p-2"/></label></div>}
 </fieldset>
}
function validarAdmissaoDefinitiva(row:Candidate){
 if(row.destino!=='admissaoImportadaP6')return ''
 if(row.data?.trim()&&!isoDate(row.data))return 'Revise a data da admissão informada.'
 if(!row.local?.trim()||/^admiss[aã]o$/i.test(row.local.trim()))return 'Informe o local / setor da admissão antes de salvar definitivamente.'
 return ''
}
const DESTINOS = [
  ['estadoGeralP6','Condição clínica marcada no documento'],
  ['semDestino','Sem destino — não aplicar'],
  ...DESTINOS_CLINICOS,
  ['nomeCompleto','Nome completo'],
  ['prontuario','Prontuário'],
  ['sexo','Sexo'],
  ['idade','Idade'],
  ['peso','Peso'],
  ['dataNascimento','Data de nascimento'],
  ['admissaoHospital','Admissão hospitalar'],
  ['admissaoSetor','Admissão no setor'],
  ['diag','Diagnóstico principal'],
  ['diagSecundaria','Diagnóstico secundário'],
  ['cid','CID'],
  ['dataIctus','Data do ictus'],
  ['antecedentes','Antecedentes'],
  ['alergias','Alergias'],
  ['procedencia','Procedência'],
  ['reconciliacaoMedicamentosa','Reconciliação medicamentosa'],
  ['hdaP6','HDA'],
  ['admissaoRascunhoP6','Admissão — texto em rascunho'],
  ['admissaoImportadaP6','Admissão por setor'],
  ['evolucaoRascunhoP6','Evolução de hoje — texto em rascunho'],
  ['exameFisicoP6','Exame físico'],
  ['outrosLaboratorios','Laboratório corrido'],
  ['laboratorioDatadoP6','Laboratório por data'],
  ['gasometriaP6','Gasometria'],
  ['exameImagemP6','Exame de imagem'],
  ['culturasP6','Cultura'],
  ['tevTxt','Profilaxia TEV'],
  ['lamgTxt','Profilaxia LAMG'],
  ['atbAtualP6','Antibiótico atual'],
  ['atbPrevioP6','Antibiótico prévio'],
  ['dispositivoAtivoP6','Cateter, dispositivo ou cuidado em uso'],
  ['dispositivoRetiradoP6','Dispositivo retirado / cuidado encerrado'],
  ['dietaVia','Via da dieta'],
  ['dietaTipo','Tipo de dieta'],
  ['dietaVazao','Vazão da dieta'],
  ['hidroVia','Via da hidratação'],
  ['hidroSol','Solução de hidratação'],
  ['hidratacaoPrescritaP6','Hidratação — solução e vazão prescritas'],
  ['fc','Frequência cardíaca'],
  ['pa','Pressão arterial'],
  ['fr','Frequência respiratória'],
  ['spo2','Saturação'],
  ['temp','Temperatura'],
  ['glicemiaValor','Glicemia'],
  ['balanco','Balanço hídrico'],
  ['prescManualP6','Prescrição — item em texto'],
  ['pendOutrasTexto','Pendência — texto'],
  ['pendenciasP6','Lista de pendências'],
  ['problemasAtivosP6','Lista de problemas ativos'],
  ['condutasP6','Conduta / procedimento'],
  ['metasP6','Meta / objetivo'],
  ['desfechoP6','Desfecho'],
  ['avaliacaoEspecialistaP6',TITULO_ESPECIALISTAS_P6],
] as const
const labels = Object.fromEntries(DESTINOS) as Record<string,string>
const KEYS = new Set<string>(DESTINOS.map(([key])=>key))
const CAMPOS_TEXTO = new Set(['antecedentes','alergias','reconciliacaoMedicamentosa','hdaP6','admissaoRascunhoP6','evolucaoRascunhoP6','outrosLaboratorios','pendOutrasTexto','metasP6'])
const DATE_TARGETS = new Set(['dataNascimento','admissaoHospital','admissaoSetor','dataIctus'])
const BLOCOS = [
  ['Identificação', ['nomeCompleto','dataNascimento','idade','sexo','peso','prontuario','diag','diagSecundaria','cid','antecedentes','alergias','procedencia','reconciliacaoMedicamentosa','admissaoHospital','admissaoSetor','dataIctus']],
  ['HDA e admissões', ['hdaP6','admissaoImportadaP6','admissaoRascunhoP6']],
  ['Evolução e exame físico', ['evolucaoRascunhoP6','exameFisicoP6']],
  ['Laboratório', ['laboratorioDatadoP6','outrosLaboratorios']],
  ['Gasometria', ['gasometriaP6']],
  ['Culturas', ['culturasP6']],
  ['Imagens', ['exameImagemP6']],
  [TITULO_ESPECIALISTAS_P6, ['avaliacaoEspecialistaP6']],
  ['Suporte respiratório', ['suporteRespiratorioP6']],
  ['Drogas vasoativas', ['vasoativoP6','dvaSituacaoP6']],
  ['Sedação', ['sedativoP6','sedacaoSituacaoP6']],
  ['Dispositivos', ['dispositivoAtivoP6','dispositivoRetiradoP6']],
  ['Dieta e profilaxias', ['dietaVia','dietaTipo','dietaVazao','hidratacaoPrescritaP6','tevTxt','lamgTxt']],
  ['Antibióticos', ['atbAtualP6','atbPrevioP6']],
  ['Prescrição', ['prescManualP6']],
  ['Problemas ativos', ['problemasAtivosP6']],
  ['Condutas', ['condutasP6']],
  ['Metas', ['metasP6']],
  ['Pendências', ['pendenciasP6','pendOutrasTexto']],
] as const
const blocoPorDestino = new Map<string,string>(BLOCOS.flatMap(([bloco, destinos])=>destinos.map(destino=>[destino,bloco] as const)))
const ordemBlocos = [...BLOCOS.map(([bloco])=>bloco),'Outros campos','Trechos sem destino']
function agruparSugestoes(rows:Candidate[]) {
  const grupos = new Map<string,Candidate[]>()
  for(const row of rows){
    if(row.aplicada||row.descartada)continue
    const bloco = row.destino==='semDestino'?'Trechos sem destino':blocoPorDestino.get(row.destino)||'Outros campos'
    const existentes=grupos.get(bloco)
    if(existentes)existentes.push(row)
    else grupos.set(bloco,[row])
  }
  return ordemBlocos.flatMap(titulo=>{
    const itens=grupos.get(titulo)
    return itens?[{titulo,itens}]:[]
  })
}

function norm(v:unknown) { return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR') }
function novoId() {
  if(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function')return crypto.randomUUID()
  return 'p6-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)
}

const ESPECIALIDADES_P6: Array<[RegExp,string]> = [
  [/\b(?:cipe|cip|cirurg(?:ia|ica)\s+pediatrica)\b/,'Cirurgia Pediátrica'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+torac(?:ica|o)?\b/,'Cirurgia Torácica'],
  [/\b(?:cirurg(?:ia|ica|ico|iao|a)\s+)?vascular\b/,'Vascular'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\s+geral\b/,'Cirurgia Geral'],
  [/\bnefro(?:logia|logista|logo)?\b/,'Nefrologia'],
  [/\bcardio(?:logia|logista|logo)?\b/,'Cardiologia'],
  [/\bneurocirurg(?:ia|iao|ica|ico)?\b/,'Neurocirurgia'],
  [/\bneuro(?:logia|logista|logo)?\b/,'Neurologia'],
  [/\bcirurg(?:ia|ica|ico|iao|a)\b/,'Cirurgia Geral'],
  [/\binfecto(?:logia|logista|logo)?\b/,'Infectologia'],
  [/\bpneumo(?:logia|logista|logo)?\b/,'Pneumologia'],
  [/\buro(?:logia|logista|logo)?\b/,'Urologia'],
  [/\bnutri(?:cao|cionista)?\b/,'Nutrição'],
  [/\bfisio(?:terapia|terapeuta)?\b/,'Fisioterapia'],
  [/\bgastro(?:enterologia|enterologista)?\b/,'Gastroenterologia'],
  [/\bhemato(?:logia|logista)?\b/,'Hematologia'],
  [/\bonco(?:logia|logista)?\b/,'Oncologia'],
  [/\bpaliativ(?:ista|a|o|idade)?\b/,'Medicina Paliativa'],
  [/\bendocrino(?:logia|logista)?\b/,'Endocrinologia']
]
function inferirEspecialidade(...textos:(string|undefined)[]) {
  const texto=norm(textos.filter(Boolean).join(' '))
  return ESPECIALIDADES_P6.find(([pattern])=>pattern.test(texto))?.[1]||''
}
function resolverEspecialidade(explicita:string|undefined,...fontes:(string|undefined)[]) {
  const raw=explicita?.trim()||''
  return inferirEspecialidade(raw)||raw||inferirEspecialidade(...fontes)
}
function pareceParecerEspecialista(...fontes:string[]) {
  const texto=norm(fontes.join(' '))
  return /\b(?:parecer|avaliacao|interconsultas?|consultoria|acompanhamento|seguimento)\b/.test(texto)||
    /\b(?:nefro|cardio|neuro|cipe|cip|cirurg(?:ia|ica)(?:\s+pediatrica)?|infecto|pneumo|uro|nutri|fisio|gastro|hemato|onco|paliativ|endocrino)\b.{0,70}\b(?:cd|conduta|sugiro|recomendo|orientacao)\b/.test(texto)
}
function isoDate(raw?:string) {
  if (!raw) return ''
  const value=raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const m=value.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
  if (!m) return ''
  let year=Number(m[3]); if (year<100) year += year>=50?1900:2000
  const month=Number(m[2]), day=Number(m[1])
  const d=new Date(year,month-1,day)
  return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day?year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'):''
}
function textDate(raw:string) {
  const m=raw.match(/(?:in[ií]cio|admiss[aã]o|coleta|implante|retirada|parecer|data)?[^\n]{0,48}\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})\b/i)
  return isoDate(m?.[1])
}
function localizarTrecho(texto:string,...candidatos:string[]) {
  for(const candidato of candidatos.map(x=>x.trim()).filter(x=>x.length>=4)){
    const exato=texto.indexOf(candidato)
    if(exato>=0)return {inicio:exato,fim:exato+candidato.length}
    let normalizado='', inicios:number[]=[], fins:number[]=[]
    for(let i=0;i<texto.length;i++){
      const caractere=texto[i]
      if(/\s/.test(caractere)){
        if(normalizado.endsWith(' '))fins[fins.length-1]=i+1
        else{normalizado+=' ';inicios.push(i);fins.push(i+1)}
        continue
      }
      const partes=caractere.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
      for(const parte of partes){normalizado+=parte;inicios.push(i);fins.push(i+1)}
    }
    const alvo=candidato.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').replace(/\s+/g,' ').trim()
    const pos=normalizado.indexOf(alvo)
    if(pos>=0&&alvo.length)return {inicio:inicios[pos],fim:fins[pos+alvo.length-1]}
  }
  return null
}
function destinoSugeridoTrecho(value:string) {
  const prefixo=norm(value.slice(0,240)).replace(/^[#>*•\s-]+/,'')
  if(/^admissao(?:\s+(?:grande\s+sala|sala\s+vermelha|uti|cti|hospitalar|no\s+setor))?\s*[:—–-]/.test(prefixo))return 'admissaoRascunhoP6'
  if(/^evolucao(?:\s+[^:]{0,60})?\s*[:—–-]/.test(prefixo))return 'evolucaoRascunhoP6'
  if(/^exame\s+fisico\s*[:—–-]/.test(prefixo))return 'exameFisicoP6'
  if(/^parecer(?:\s+de\s+especialista)?|^avaliacao\s+de\s+especialista/.test(prefixo))return 'avaliacaoEspecialistaP6'
  return 'semDestino'
}

type AppliedSnapshot = { before: LeitoState; after: LeitoState }
function copyLeito(value:LeitoState):LeitoState {
  return JSON.parse(JSON.stringify(value)) as LeitoState
}
function sameJson(a:unknown,b:unknown) {
  if(a===b)return true
  try{return JSON.stringify(a)===JSON.stringify(b)}catch{return false}
}

function formatAtb(raw:string, data?:string):Atb {
  const text=raw.trim()
  const found=antibioticoNoInicioP6(text)||encontrarAntibioticosP6(text)[0]
  if(found?.abreviaturaAmbigua)throw Error('Confirme o nome completo do antibiótico '+found.termo+' antes de importar.')
  const nomeBase=found?.nome||text
  const dose=found?text.slice(found.fim).trim().replace(/^[\s:—–-]+/,''):''
  const intervalo=dose.match(/\b(4\/4|6\/6|8\/8|12\/12|18\/18|24\/24|36\/36|48\/48|72\/72)\s*h\b/i)?.[0]?.toUpperCase()||''
  const marcado=lerInicioAntibioticoP6(text)
  if(marcado.trecho&&!marcado.data)throw Error('Data de início inválida: '+marcado.trecho)
  const inicio=marcado.data||data||textDate(text)
  const sufixo=dose.replace(marcado.trecho,'').replace(/\s*\(?\s*(?:in[ií]cio\s*:?\s*)?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\s*\)?/ig,'').replace(/\b(4\/4|6\/6|8\/8|12\/12|18\/18|24\/24|36\/36|48\/48|72\/72)\s*h\b/ig,'').trim()
  return {nome:sufixo?nomeBase+' — '+sufixo:nomeBase,data:inicio,conc:'',vazao:'',aprazamento:intervalo}
}
function appendText(current:string, value:string, modo:string) {
  if(modo==='acrescentar'&&(current.trim()===value.trim()||current.trim().endsWith('\n\n'+value.trim())))return current.trim()
  if (modo==='acrescentar'&&current.trim()) return current.trim()+'\n\n'+value.trim()
  return value.trim()
}
function currentValue(s:LeitoState, key:string) {
  const st=s as LeitoState&Record<string,any>
  if (key==='sedativoP6') return Object.entries(s.sedo||{}).filter(([,x])=>x.on).map(([k,x])=>k+': '+(x.conc||'—')+' / '+(x.vazao||'—')+' mL/h').join(' · ')
  if (key==='vasoativoP6') return Object.entries(s.dva||{}).filter(([,x])=>x.on!==false&&(x.on||x.conc||x.vazao)).map(([k,x])=>k+': '+(x.conc||'—')+' / '+(x.vazao||'—')+' mL/h').join(' · ')
  if (key==='atbAtualP6') return (s.atbs||[]).filter(x=>x.nome).map(x=>x.nome).join(' · ')
  if (key==='atbPrevioP6') return (s.atbsPrev||[]).filter(x=>x.nome).map(x=>x.nome).join(' · ')
  if (key==='prescManualP6') return (s.prescManual||[]).filter(Boolean).join(' · ')
  if (key==='exameImagemP6') return (s.examesImagem||[]).map(x=>x.tipo+': '+x.laudo).join(' · ')
  if (key==='culturasP6') return [...Object.entries(s.culturas||{}).flatMap(([tipo,grupo])=>[grupo,...(grupo.coletas||[])].filter(x=>x.on&&x.detalhe).map(x=>tipo+': '+x.detalhe)),...(s.outrasCulturas||[]).map(x=>x.texto).filter(Boolean)].join(' · ')
  if (key==='dispositivoAtivoP6'||key==='dispositivoRetiradoP6') return (s.p6Integracoes?.dispositivos||[]).filter(x=>key==='dispositivoRetiradoP6'?!!x.retirado:!x.retirado).map(x=>x.nome).join(' · ')
  if (key==='condutasP6') return (s.condutas||[]).filter(Boolean).join(' · ')
  if (key==='avaliacaoEspecialistaP6') return (Array.isArray(s.avaliacoesEspecialistasP6)?s.avaliacoesEspecialistasP6:[]).map(x=>x.especialidade+': '+x.conduta).join(' · ')
  if (key==='metasP6') return (s.metas||[]).filter(Boolean).join(' · ')
  if (key==='desfechoP6') return [s.desfecho?.tipo,s.desfecho?.data,s.desfecho?.observacoes].filter(Boolean).join(' · ')
  return String(st[key]??'')
}
function mergeAtbs(list:Atb[], raw:string, data?:string, unicoPorNome=false) {
  const hits=encontrarAntibioticosP6(raw)
  if(hits.some(h=>h.abreviaturaAmbigua))throw Error('Confirme os nomes completos: '+hits.filter(h=>h.abreviaturaAmbigua).map(h=>h.termo+' (possível '+h.nome+')').join('; '))
  const starts=hits.filter((item,index)=>hits.findIndex(other=>other.indice===item.indice)===index)
  const candidates=starts.length>1?starts.map((item,index)=>raw.slice(item.indice,starts[index+1]?.indice??raw.length).replace(/\s*(?:\+|;|\bmais|\be)\s*$/i,'').trim()).filter(Boolean):raw.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean)
  const added=candidates.map(x=>formatAtb(x,candidates.length===1?data:undefined))
  const out=[...list.filter(x=>x.nome)]
  for(const item of added){
    const base=(nome:string)=>norm(nome.split(' — ')[0])
    const index=out.findIndex(old=>unicoPorNome?base(old.nome)===base(item.nome):norm(old.nome)===norm(item.nome)&&old.data===item.data)
    if(index<0)out.push(item)
    else if(unicoPorNome&&item.data&&!out[index].data)out[index]={...out[index],data:item.data}
  }
  return out.length?out:[{nome:'',data:'',conc:'',vazao:''}]
}
// Uma prescrição de outro paciente não pode escapar da conferência só porque o cabeçalho foi desmarcado.
function identidadeParaConferencia(rows:Candidate[]){return rows.map(row=>row.origem==='prescricao-hospitalar'&&camposIdentificacaoProntuario.some(c=>c===row.destino)?{...row,incluir:true,descartada:false}:row)}
function conferirIdentidadeDaImportacao(prev:LeitoState, rows:Candidate[],confirmadas:ReadonlySet<string>=new Set()) {
  conferirRevisaoIdentidade(prev,identidadeParaConferencia(rows),confirmadas)
}

function applyRows(prev:LeitoState, rows:Candidate[], contexto:Candidate[]=rows,identidadeConfirmada=false,setorAtual='') {
  const next={...prev} as LeitoState&Record<string,any>
  const camposLivres:Record<string,unknown>=next
  const selected=rows.filter(x=>x.incluir&&x.destino!=='semDestino'&&x.valor.trim())
  const nomeDocumento=selected.find(row=>row.origem==='evolucao-gerada'&&row.destino==='nomeCompleto')?.valor
  if(!identidadeConfirmada&&nomeDocumento&&prev.nomeCompleto?.trim()&&norm(nomeDocumento)!==norm(prev.nomeCompleto)){
    throw Error('O nome no documento é diferente do paciente deste leito. Revise a identificação antes de importar.')
  }
  const textosSubstituidos=new Set<string>()
  for (const row of selected) {
    const key=row.destino, value=row.origem==='prescricao-hospitalar'?row.valor.trim():formatarValorImportado(row.destino,row.valor), date=row.destino==='admissaoImportadaP6'?isoDate(row.data):isoDate(row.data)||(['leitura-rapida','planilha','prescricao-hospitalar'].includes(row.origem||'')?'':textDate(value))
    if(key==='admissaoSetor'&&setorAtual){const origem=row.local||row.evidencia||'';if(/\b(?:uti|cti|sala vermelha|sv|grande sala)\b/i.test(origem)&&!admissaoNoSetor(origem,setorAtual))continue}
    if (key==='admissaoImportadaP6') {
      const atuais=(next.admissoesP6||[]) as {id:string;local:string;data:string;texto:string}[]
      const local=row.local?.trim()||'Admissão'
      if(date&&admissaoNoSetor(local,setorAtual))next.admissaoSetor=date
      if(!atuais.some(x=>norm(x.local)===norm(local)&&x.data===date&&norm(x.texto)===norm(value))) {
        next.admissoesP6=[...atuais,{id:novoId(),local,data:date,texto:value}]
      }
      continue
    }
    if (key==='gasometriaP6') {
      const gas=lerGasometria(value)
      if(!Object.values(gas.valores).some(Boolean))throw Error('Confira os valores da gasometria.')
      Object.assign(next,atualizarGasometrias(next,[{...gas,data:date||gas.data}]))
      continue
    }
    if (key==='laboratorioDatadoP6') {
      if(date)next.labHistory=mesclarLaboratorioDatado(next.labHistory||[],date,value)
      continue
    }
    if (key==='problemasAtivosP6') {
      const atuais=next.p6Problemas||[]
      const itens=new Map(value.split(/[\n;]+/).map(x=>x.trim().replace(/^(?:[-–—•]|\d+[.)])\s+/,'')).filter(Boolean).map(x=>[norm(x),x]))
      const novos=[...itens].filter(([chave])=>!atuais.some(x=>norm(x.nome)===chave)).map(([,nome])=>({id:novoId(),nome,detalhe:'',status:'Ativo'}))
      if(novos.length)next.p6Problemas=[...atuais,...novos]
      continue
    }
    if (key==='pendenciasP6') {
      const atuais=next.p6Pendencias||[]
      const itens=new Map(value.split(/[\n;]+/).map(x=>x.trim().replace(/^(?:[-–—•]|\d+[.)])\s+/,'')).filter(Boolean).map(x=>[norm(x),x]))
      const novas=[...itens].filter(([chave])=>!atuais.some(x=>norm(x.nome)===chave)).map(([,nome])=>({id:novoId(),nome,detalhe:'',prazo:'',status:'Pendente'}))
      if(novas.length)next.p6Pendencias=[...atuais,...novas]
      continue
    }
    const complemento=aplicarComplementoClinico(next,key,value,{...row,data:date})
    if(complemento){Object.assign(next,complemento);continue}
    if (DATE_TARGETS.has(key)) { next[key]=isoDate(value)||date; continue }
    if (key==='sexo') { const sx=norm(value); camposLivres.sexo=/^(m|masculino|homem)$/.test(sx)?'Masculino':/^(f|feminino|mulher)$/.test(sx)?'Feminino':value; continue }
    if (key==='hidroVia') { const via=norm(value); camposLivres.hidroVia=/mista|ambas|oral.*venosa|venosa.*oral/.test(via)?'ambas':/venosa|endovenosa|intravenosa|ev|iv/.test(via)?'venosa':/oral|gavagem|sonda|sng|sne/.test(via)?'oral_gavagem':value; continue }
    if (key==='dietaVia') {
      const pedido=aplicarOrdemBundle(next,'DIETA '+value.replace(/^DIETA\s*/i,''))
      if(pedido.tipo==='dieta'){Object.assign(next,pedido.estado);continue}
    }
    if (key==='atbAtualP6'||key==='atbPrevioP6') {
      if(/^(?:[-—–]|nenhum|nenhuma|nao|sem(?: antibioticos?)?)$/i.test(norm(value))){if(key==='atbAtualP6')next.atbSim=false;else next.atbPrevSim=false;continue}
      if(key==='atbAtualP6') next.atbs=mergeAtbs(next.atbs||[],value,date,true)
      else next.atbsPrev=mergeAtbs(next.atbsPrev||[],value,date)
      if(key==='atbAtualP6')next.atbSim=true;else next.atbPrevSim=true
      continue
    }
    if (key==='tevTxt'||key==='lamgTxt') {
      const tipo=key==='tevTxt'?'tev':'lamg'
      const negativo=/\b(?:nao (?:indicad[oa]|usar|prescrever|administrar)|contraindicad[oa]|sem (?:profilaxia|uso|heparina|enoxaparina|omeprazol)|suspens[ao]|suspend[ea]r)\b/.test(norm(value))
      next[key]=value
      next[tipo==='tev'?'tevSim':'lamgSim']=!negativo&&['Enoxaparina','Heparina não fracionada','Omeprazol','Pantoprazol','Famotidina'].includes(nomeProfilaxiaAtual(value,tipo))
      continue
    }
    if (key==='hdaP6') {
      const anterior=String(next.hdaP6||'')
      const jaImportado=anterior===value||(row.modo==='acrescentar'&&anterior.endsWith('\n\n'+value))
      const texto=jaImportado?anterior:appendText(anterior,value,row.modo)
      const historico=(next.hdaHistoricoP6||[]) as {id:string;data:string;texto:string}[]
      if(historico.at(-1)?.texto!==texto){
        const registradaEm=new Date().toLocaleDateString('sv-SE')
        next.hdaDataP6=registradaEm
        next.hdaHistoricoP6=[...historico,{id:novoId(),data:registradaEm,texto}]
      }
      next.hdaP6=texto
      continue
    }
    if (key==='metasP6') {
      const atuais=(next.metas||[]).filter(Boolean), itens=value.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean)
      next.metas=[...atuais,...itens.filter(x=>!atuais.some(y=>norm(x)===norm(y)))]
      const planos=next.metasHistoricoP6||[]
      const descricoes=new Map(itens.map(x=>x.replace(/^(?:[-–—•]|\d+[.)])\s+/,'')).filter(Boolean).map(x=>[norm(x),x]))
      const novos=[...descricoes].filter(([chave])=>!planos.some(x=>norm(x.descricao)===chave)).map(([,descricao])=>({id:novoId(),descricao,data:date,alcancada:false,status:'Planejada' as const}))
      if(novos.length)next.metasHistoricoP6=[...planos,...novos]
      continue
    }
    if (key==='desfechoP6') {
      const atual=next.desfecho||{tipo:'',data:'',hora:'',observacoes:''}
      const tipos=['Óbito','Transferência externa','Transferência interna','Transferência à UTI','Alta']
      next.desfecho={...atual,tipo:tipos.includes(row.tipoDesfecho||'')?row.tipoDesfecho as DesfechoTipo:atual.tipo,data:date||atual.data,hora:row.hora||atual.hora,observacoes:appendText(atual.observacoes||'',value,'acrescentar')}
      continue
    }
    if (key==='exameImagemP6') {
      const atuais=next.examesImagem||[]
      const tipo=row.tipoImagem?.trim()||value.match(/\b(RX|TC|TOMOGRAFIA|ULTRASSOM|USG|RESSONÂNCIA|RM)\b/i)?.[0]||'Exame importado'
      if(!atuais.some(x=>x.data===date&&norm(x.tipo)===norm(tipo)&&norm(x.laudo)===norm(value))) {
        next.examesImagem=[...atuais,{id:novoId(),tipo,data:date,laudo:value,solicitado:false}]
      }
      continue
    }
    if (key==='culturasP6') {
      Object.assign(next,aplicarCulturaImportada(next,value,date))
      continue
    }
    if (key==='dispositivoAtivoP6'||key==='dispositivoRetiradoP6') {
      const old=next.p6Integracoes||{}, list=old.dispositivos||[]
      const retirada=key==='dispositivoRetiradoP6'?(isoDate(row.dataRetirada)||date||''):undefined
      const nomes=value.split(/[\n;]+/).map(x=>normalizarNomeDispositivoP6(x.trim())).filter(Boolean)
      const novos=nomes.filter(nome=>!list.some((x:any)=>norm(normalizarNomeDispositivoP6(x.nome))===norm(nome)&&x.data===date&&norm(x.local||'')===norm(row.local||'')&&(x.retirado||'')===(retirada||''))).map(nome=>({id:novoId(),nome,data:date,local:row.local||'',debito:'',aspecto:'',revisao:'',justificativa:'',...(retirada?{retirado:retirada}:{})}))
      if(novos.length)next.p6Integracoes={...old,dispositivos:[...list,...novos]}
      continue
    }
    if (key==='avaliacaoEspecialistaP6') {
      const atuaisRaw=Array.isArray(next.avaliacoesEspecialistasP6)?next.avaliacoesEspecialistasP6:[]
      const atuais=atuaisRaw
        .filter((x:any)=>x&&typeof x==='object'&&!Array.isArray(x))
        .map((x:any)=>({
          ...x,
          id:typeof x.id==='string'&&x.id?x.id:novoId(),
          especialidade:typeof x.especialidade==='string'?x.especialidade:'',
          data:typeof x.data==='string'?x.data:'',
          conduta:typeof x.conduta==='string'?x.conduta:'',
          solicitacao:typeof x.solicitacao==='string'?x.solicitacao:''
        }))
      const especialidade=resolverEspecialidade(row.especialidade,row.evidencia,row.valor)||String(row.especialidade||'Especialidade não informada').trim()
      const conduta=value.replace(/^\s*(?:[-•]\s*)?(?:NEFRO(?:LOGIA)?|CARDIO(?:LOGIA)?|NEURO(?:LOGIA)?|CIPE|CIP|CIRURGIA(?: GERAL| TORÁCICA| PEDI[AÁ]TRICA)?|INFECTO(?:LOGIA)?|PNEUMO(?:LOGIA)?|URO(?:LOGIA)?|NUTRI(?:ÇÃO)?|FISIO(?:TERAPIA)?|GASTRO(?:ENTEROLOGIA)?|HEMATO(?:LOGIA)?|ONCO(?:LOGIA)?|ESPECIALISTA)\b\s*(?:\(\s*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\s*\)|\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})?\s*(?:[-—:]?\s*(?:CD|CONDUTA|PARECER)\s*:?\s*)?/i,'').trim()||value
      const importacaoId=novoId()
      const existente=atuais.findIndex((x:any)=>x.data===date&&norm(x.especialidade)===norm(especialidade)&&norm(x.conduta)===norm(conduta))
      if(existente>=0){
        const atualizadas=[...atuais]
        atualizadas[existente]={...atuais[existente],especialidade:atuais[existente].especialidade||especialidade,data:atuais[existente].data||date,conduta:atuais[existente].conduta||conduta,solicitacao:atuais[existente].solicitacao||'',origem:'importacao-prontuario',importacaoId}
        next.avaliacoesEspecialistasP6=atualizadas
      }else next.avaliacoesEspecialistasP6=[...atuais,{id:novoId(),especialidade,data:date,conduta,solicitacao:'',origem:'importacao-prontuario',importacaoId}]
      continue
    }
    if(key==='hidratacaoPrescritaP6'){
      const h=manutencaoHospitalar(value);if(!h)throw Error('Selecione uma solução de manutenção com vazão explícita, ou destine o item à Prescrição.')
      const ambas=next.hidroVia==='oral_gavagem'||next.hidroVia==='ambas'
      const patch=ambas?{hidroVia:'ambas' as const,hidroVenosaSol:h.solucao,hidroVenosaMlH:h.vazao,hidroVenosaDoseMl:'',hidroVenosaIntervaloMin:'',hidroOralSol:next.hidroOralSol||next.hidroSol,hidroOralDoseMl:next.hidroOralDoseMl||next.hidroDoseMl,hidroOralIntervaloH:next.hidroOralIntervaloH||next.hidroIntervaloH}:{hidroVia:'venosa' as const,hidroSol:h.solucao,hidroMlH:h.vazao,hidroVenosaDoseUnicaMl:'',hidroVenosaIntervaloUnicoMin:''}
      Object.assign(next,atualizarDietaHidratacao(next,patch))
      const auto=linhasDietaHidratacao(next).find(x=>/^Hidratação Venosa:/.test(x));if(auto){next.prescEditados={...next.prescEditados,[auto]:value};next.prescEditadosDetalhes={...next.prescEditadosDetalhes,[auto]:seccionarPrescricao(value).detalhes}}
      continue
    }
    if (key==='prescManualP6') {
      if(row.origem==='prescricao-hospitalar'&&lerCamposOrdemHospitalar(value)){Object.assign(next,adicionarOrdemHospitalar(next,value));continue}
      if(row.origem==='prescricao-hospitalar'){const lista=[...(next.prescManual||[])];if(!lista.some(x=>norm(x)===norm(value))){const livre=lista.findIndex(x=>!x.trim());if(livre<0)lista.push(value,'');else{lista[livre]=value;if(livre===lista.length-1)lista.push('')}}next.prescManual=lista;continue}
      const leituraOrdem=lerPrescricaoTexto(value)
      const items=row.origem==='planilha'||leituraOrdem.itens.length<=1?[value]:leituraOrdem.itens.map(x=>x.original)
      const manuais:string[]=[]
      for(const texto of items){const atual=aplicarOrdemBundle(next,texto);Object.assign(next,atual.estado);if(atual.manterNaPrescricao)manuais.push(texto)}
      Object.assign(next,limparOrdensManuaisEspelhadas(next,items))
      const atuais=(next.prescManual||[]).filter(Boolean)
      for(const texto of manuais){
        const tipo=reconhecerOrdemBundle(texto)
        const indice=tipo?.tipo==='atb'?atuais.findIndex(x=>{const atual=reconhecerOrdemBundle(x);return atual?.tipo==='atb'&&atual.nome===tipo.nome}):-1
        if(indice>=0){atuais[indice]=texto;continue}
        if(!atuais.some(x=>norm(x)===norm(texto)))atuais.push(texto)
      }
      next.prescManual=[...atuais,'']
      Object.assign(next,aplicarProfilaxiasPrescritas(next,manuais,contexto.filter(x=>x.incluir&&!x.descartada&&['lamgTxt','tevTxt'].includes(x.destino)).map(x=>x.destino)))
      continue
    }
    if (key==='condutasP6') { const items=value.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean); const atuais=(next.condutas||[]).filter(Boolean); next.condutas=[...atuais,...items.filter(x=>!atuais.some(y=>norm(x)===norm(y))),'']; continue }
    if (key==='exameFisicoP6') {
      const old=next.examesFisicosP6||[]
      const partes={geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''}
      const aliases:Record<string,keyof typeof partes>={GERAL:'geral',NEUROLOGICO:'neurologico',AP:'respiratorio',RESPIRATORIO:'respiratorio',AC:'cardiovascular',CARDIOVASCULAR:'cardiovascular',ABD:'abdominal',ABDOMINAL:'abdominal',GU:'geniturinario',GENITURINARIO:'geniturinario',EXTREMIDADES:'extremidades'}
      let ultimo:keyof typeof partes='geral',reconhecido=false
      for(const linha of value.split(/\r?\n/)){
        const m=linha.match(/^\s*(GERAL|NEUROL[ÓO]GICO|AP|RESPIRAT[ÓO]RIO|AC|CARDIOVASCULAR|ABD|ABDOMINAL|GU|GENITURIN[ÁA]RIO|EXTREMIDADES)\s*:\s*(.*)$/i)
        if(m){
          ultimo=aliases[norm(m[1]).toUpperCase()]||'geral'
          partes[ultimo]=[partes[ultimo],m[2].trim()].filter(Boolean).join('\n')
          reconhecido=true
        }else if(linha.trim())partes[ultimo]=[partes[ultimo],linha.trim()].filter(Boolean).join('\n')
      }
      if(!reconhecido)partes.geral=value
      next.examesFisicosP6=[...old,{id:novoId(),data:date,...partes}]
      continue
    }
    if (!KEYS.has(key)) continue
    const dest=key
    const oldValue=String(next[dest]??'')
    const modoEfetivo=CAMPOS_TEXTO.has(dest)&&textosSubstituidos.has(dest)?'acrescentar':row.modo
    next[dest]=appendText(oldValue,value,modoEfetivo)
    if(CAMPOS_TEXTO.has(dest))textosSubstituidos.add(dest)
  }
  const nasc=String(next.dataNascimento||'')
  if (nasc&&/^\d{4}-\d{2}-\d{2}$/.test(nasc)) {
    const [y,m,d]=nasc.split('-').map(Number), birth=new Date(y,m-1,d), today=new Date()
    if(birth.getFullYear()===y&&birth.getMonth()===m-1&&birth.getDate()===d&&birth<=today){
      let age=today.getFullYear()-y
      if(today.getMonth()<m-1||(today.getMonth()===m-1&&today.getDate()<d))age--
      next.idade=String(age)
    }
  }
  for(const campo of ['diagSecundaria','procedencia','reconciliacaoMedicamentosa','antecedentes','alergias'] as const)if(typeof next[campo]==='string'&&next[campo]!==prev[campo])Object.assign(next,{[campo]:juntarLinhaUnicaP6(next[campo]!)})
  return next as LeitoState
}

type LeituraLocal = { texto:string; trechos:TrechoRapido[]; tempoMs:number }

function sugestoesLocais(trechos:TrechoRapido[]):Candidate[] {
  return trechos.map((trecho,index)=>({
    ...trecho,
    valor:trecho.origem==='prescricao-hospitalar'?trecho.valor:formatarValorImportado(trecho.destino,trecho.valor),
    id:'local-'+index,
    campo:labels[trecho.destino],
    confianca:trecho.destino==='semDestino'?'baixa':'alta',
    incluir:trecho.destino!=='semDestino',
    modo:trecho.origem==='prescricao-hospitalar'&&['prescManualP6','condutasP6'].includes(trecho.destino)?'acrescentar':'substituir',
    origem:trecho.origem||'leitura-rapida',
  }))
}

function avisoLeitura({trechos,tempoMs}:LeituraLocal) {
  const restantes=trechos.filter(trecho=>trecho.destino==='semDestino').length
  const ms=tempoMs.toLocaleString('pt-BR',{maximumFractionDigits:1})
  const revisao=restantes?' Trechos sem destino para revisão: '+restantes+'.':''
  return (trechos.some(t=>t.origem==='prescricao-hospitalar')?'Prescrição hospitalar reconhecida. Confira cada destino; cuidados encerrados ficam sem destino. ':trechos.some(t=>t.origem==='planilha')?'Formato de planilha reconhecido. ':'')+'Leitura local em '+ms+' ms. Sugestões reconhecidas: '+(trechos.length-restantes)+'.'+revisao
}

export function ImportarProntuarioP6({s,update,leituraInicial,confirmarSalvamento,somentePrescricao:prescricaoInicial=false,setor=''}:Pick<SectionProps,'s'|'update'>&{setor?:string;leituraInicial?:LeituraLocal;confirmarSalvamento?:(confere:(dados:LeitoState)=>boolean)=>Promise<boolean>;somentePrescricao?:boolean}) {
  const [modoPrescricao,setModoPrescricao]=useState(()=>prescricaoInicial||Boolean(leituraInicial?.trechos.some(t=>t.origem==='prescricao-hospitalar')))
  const [identidadeDocumento,setIdentidadeDocumento]=useState<TrechoRapido[]>(()=>modoPrescricao?separarRevisaoPrescricao(leituraInicial?.trechos||[]).identidade:[])
  const [identidadeMultipla,setIdentidadeMultipla]=useState(()=>modoPrescricao&&separarRevisaoPrescricao(leituraInicial?.trechos||[]).multipla)
  const destinosDisponiveis=modoPrescricao?DESTINOS.filter(([key])=>destinosSomentePrescricao.has(key)):DESTINOS
  const [texto,setTexto]=useState(leituraInicial?.texto||'')
  const importacaoAtualRef=useRef(novoId())
  const [textoRevisado,setTextoRevisado]=useState(leituraInicial?.texto||'')
  const textoRevisadoRef=useRef(leituraInicial?.texto||'')
  const [rows,setRows]=useState<Candidate[]>(()=>leituraInicial?sugestoesLocais(modoPrescricao?separarRevisaoPrescricao(leituraInicial.trechos).itens:leituraInicial.trechos):[])
  const [indice,setIndice]=useState(0)
  const [detalhado,setDetalhado]=useState(false)
  const [aplicadas,setAplicadas]=useState(0)
  const [descartadas,setDescartadas]=useState(0)
  const premium=usePremium()
  const [atualizarComIA,setAtualizarComIA]=useState(false)
  const baseIARef=useRef('')
  const pendenteIARef=useRef<LeitoState|undefined>(undefined)
  const itensPendentesIARef=useRef('')
  const [pendenciasIA,setPendenciasIA]=useState<string[]>([])
  const [modoAtualizacao,setModoAtualizacao]=useState<ModoAtualizacaoImportacao>('campos')
  const [identidadesConfirmadas,setIdentidadesConfirmadas]=useState<Set<string>>(()=>new Set())
  const [aplicando,setAplicando]=useState(false)
  const camposAplicadosRef=useRef(new Set<string>())
  const [busy,setBusy]=useState(false)
  const [erro,setErro]=useState('')
  const [aviso,setAviso]=useState(()=>leituraInicial?avisoLeitura(leituraInicial):'')
  const [aba,setAba]=useState<'texto'|'trechos'>(leituraInicial?'trechos':'texto')
  const [selecao,setSelecao]=useState<{inicio:number;fim:number}|null>(null)
  const [selecaoAlterada,setSelecaoAlterada]=useState(false)
  const [arrastandoAlca,setArrastandoAlca]=useState(false)
  const [alcas,setAlcas]=useState<{inicio:{x:number;y:number};fim:{x:number;y:number}}|null>(null)
  const origemRef=useRef<HTMLTextAreaElement|null>(null)
  const caixaFonteRef=useRef<HTMLDivElement|null>(null)
  const espelhoFonteRef=useRef<HTMLPreElement|null>(null)
  const trechoMarcadoRef=useRef<HTMLSpanElement|null>(null)
  const alcaAtivaRef=useRef<'inicio'|'fim'|null>(null)
  const selecaoProgramaticaRef=useRef(false)
  const selecaoInicialRef=useRef<{inicio:number;fim:number}|null>(null)
  const [layoutFonte,setLayoutFonte]=useState(0)
  const selecaoRef=useRef<{inicio:number;fim:number}|null>(null)
  const timerEspelhoRef=useRef<ReturnType<typeof setTimeout>|null>(null)
  const espelhoPendenteRef=useRef<string|null>(null)
  const espelhoFinalRef=useRef<string|null>(null)
  const frameRolagemRef=useRef<number|null>(null)
  const frameMedidaRef=useRef<number|null>(null)
  const coordenadasAlcaRef=useRef<{x:number;y:number}|null>(null)
  const destinoRef=useRef<HTMLDivElement|null>(null)
  const importadorRef=useRef<HTMLDivElement|null>(null)
  const restaurarRolagemRef=useRef<null|(()=>void)>(null)
  function preservarRolagem(){if(!restaurarRolagemRef.current)restaurarRolagemRef.current=guardarPosicaoRolagem(importadorRef.current)}
  useLayoutEffect(()=>{const restaurar=restaurarRolagemRef.current;restaurarRolagemRef.current=null;restaurar?.()})
  function mudarAba(proxima:'texto'|'trechos'){preservarRolagem();setAba(proxima)}
  function mudarIndice(proximo:number){preservarRolagem();setIndice(proximo)}
  useEffect(()=>()=> {
    if(timerEspelhoRef.current)clearTimeout(timerEspelhoRef.current)
    if(frameRolagemRef.current!==null)cancelAnimationFrame(frameRolagemRef.current)
    if(frameMedidaRef.current!==null)cancelAnimationFrame(frameMedidaRef.current)
  },[])
  function pararEspelho() {
    if(timerEspelhoRef.current)clearTimeout(timerEspelhoRef.current)
    timerEspelhoRef.current=null
  }
  function aplicarEspelhoPendente() {
    pararEspelho()
    const valor=espelhoPendenteRef.current
    espelhoPendenteRef.current=null
    if(valor===null||!atual)return
    espelhoFinalRef.current=valor
    setRows(prev=>prev.map(row=>row.id===atual.id?{...row,valor}:row))
  }
  function agendarEspelho(valor:string) {
    espelhoPendenteRef.current=valor
    pararEspelho()
    timerEspelhoRef.current=setTimeout(()=>aplicarEspelhoPendente(),280)
  }
  function sincronizarFonte() {
    const origem=origemRef.current, espelho=espelhoFonteRef.current
    if(!origem||!espelho)return
    // A largura da caixa nativa exclui a barra de rolagem; usar a mesma largura
    // no espelho impede que as linhas quebrem em posições diferentes.
    espelho.style.width=origem.clientWidth+'px'
    espelho.style.transform='translateY(-'+origem.scrollTop+'px)'
    if(frameMedidaRef.current===null)frameMedidaRef.current=requestAnimationFrame(()=>{
      frameMedidaRef.current=null
      setLayoutFonte(n=>n+1)
    })
  }
  function pararRolagemAlca() {
    if(frameRolagemRef.current!==null)cancelAnimationFrame(frameRolagemRef.current)
    frameRolagemRef.current=null
    coordenadasAlcaRef.current=null
  }
  function rolarFonteLentamente() {
    frameRolagemRef.current=null
    const origem=origemRef.current, ponto=coordenadasAlcaRef.current
    if(!alcaAtivaRef.current||!origem||!ponto)return
    const area=origem.getBoundingClientRect()
    const margem=42
    const direcao=ponto.y<area.top+margem?-1:ponto.y>area.bottom-margem?1:0
    if(direcao) {
      const anterior=origem.scrollTop
      origem.scrollTop+=direcao*2
      if(origem.scrollTop!==anterior) {
        sincronizarFonte()
        moverAlca(ponto.x,Math.max(area.top+2,Math.min(area.bottom-2,ponto.y)))
      }
    }
    frameRolagemRef.current=requestAnimationFrame(rolarFonteLentamente)
  }
  function iniciarRolagemAlca(x:number,y:number) {
    coordenadasAlcaRef.current={x,y}
    if(frameRolagemRef.current===null)frameRolagemRef.current=requestAnimationFrame(rolarFonteLentamente)
  }
  const aplicacoesRef=useRef<Map<string,AppliedSnapshot>>(new Map())
  const atual=rows[indice]
  const dicionario=useDicionarioClinicoP6()
  const [propostaAlias,setPropostaAlias]=useState<{id:string;origem:string;destino:string;alias?:AliasClinicoP6;normalizado:string}|null>(null)
  const topicoAlias=destinosDicionarioP6[atual?.destino||'']||''
  const origemAlias=atual?.destino==='exameImagemP6'?atual.tipoImagem||'':atual?.valor||''
  useEffect(()=>{setPropostaAlias(null);if(!atual||atual.aplicada||atual.descartada||!topicoAlias||aba!=='trechos')return;let ativo=true;const id=atual.id,destino=atual.destino;const local=aplicarAliasDicionarioP6(topicoAlias,origemAlias,dicionario.aliases);if(local!==origemAlias){setPropostaAlias({id,origem:origemAlias,destino,normalizado:local});return}if(!termoDesconhecidoDicionarioP6(topicoAlias,origemAlias))return;const timer=setTimeout(()=>{void dicionario.consultar(topicoAlias,origemAlias).then(alias=>{if(!ativo||!alias)return;const normalizado=aplicarAliasDicionarioP6(topicoAlias,origemAlias,[alias]);if(normalizado!==origemAlias)setPropostaAlias({id,origem:origemAlias,destino,alias,normalizado})})},1400);return()=>{ativo=false;clearTimeout(timer)}},[atual?.id,atual?.destino,atual?.aplicada,atual?.descartada,origemAlias,topicoAlias,aba,dicionario.aliases])
  const aprenderAliases=async(itens:Candidate[])=>{for(const row of itens){const alias=row.aliasConfirmado;const valor=row.destino==='exameImagemP6'?row.tipoImagem||'':row.valor;const t=destinosDicionarioP6[row.destino];if(alias&&t===alias.topico&&valor.trim().toLocaleUpperCase('pt-BR').startsWith(alias.canonico.toLocaleUpperCase('pt-BR'))){await dicionario.confirmar(alias);continue}if(t&&row.origemCorrecaoAlias){const correcao=correcaoDicionarioP6(t,row.origemCorrecaoAlias,valor);if(correcao)await dicionario.corrigir(correcao)}}}
  const blocos=agruparSugestoes(rows)
  const bloco=blocos[0]
  function atualizarTextoRevisado(value:string) {
    textoRevisadoRef.current=value
    setTextoRevisado(value)
  }
  useEffect(()=>{
    if(aba!=='trechos'||!detalhado||!atual)return
    const origem=origemRef.current
    if(!origem)return
    const textoAtual=textoRevisadoRef.current
    const salvoInicio=Math.max(0,Math.min(textoAtual.length,atual.inicio??0))
    const salvoFim=Math.max(salvoInicio,Math.min(textoAtual.length,atual.fim??salvoInicio))
    const salvo=textoAtual.slice(salvoInicio,salvoFim).trim()
    const salvoConfere=salvo&&[atual.valor,atual.evidencia].some(item=>item&&norm(salvo)===norm(item.trim()))
    const localizado=salvoConfere?{inicio:salvoInicio,fim:salvoFim}:localizarTrecho(textoAtual,atual.valor,atual.evidencia)
    const inicio=localizado?.inicio??salvoInicio
    const fim=localizado?.fim??salvoFim
    pararEspelho()
    espelhoPendenteRef.current=null
    espelhoFinalRef.current=null
    setSelecaoAlterada(false)
    if(fim>inicio){
      selecaoProgramaticaRef.current=true
      selecaoInicialRef.current={inicio,fim}
      origem.setSelectionRange(inicio,fim)
      selecaoRef.current={inicio,fim}
      setSelecao({inicio,fim})
      requestAnimationFrame(()=>{selecaoProgramaticaRef.current=false})
    }else{selecaoRef.current=null;setSelecao(null)}
    requestAnimationFrame(sincronizarFonte)
  },[aba,detalhado,atual?.id,atual?.inicio,atual?.fim])
  useEffect(()=>{
    if(aba!=='trechos'||typeof ResizeObserver==='undefined')return
    const caixa=caixaFonteRef.current
    if(!caixa)return
    const observer=new ResizeObserver(sincronizarFonte)
    observer.observe(caixa)
    if(origemRef.current)observer.observe(origemRef.current)
    sincronizarFonte()
    return ()=>observer.disconnect()
  },[aba])
  useLayoutEffect(()=>{
    if(aba!=='trechos'||!selecao)return
    const caixa=caixaFonteRef.current
    const marcado=trechoMarcadoRef.current
    if(!caixa||!marcado)return
    const partes=marcado.getClientRects()
    if(!partes.length)return
    const externo=caixa.getBoundingClientRect()
    const primeiro=partes[0], ultimo=partes[partes.length-1]
    setAlcas({
      inicio:{x:primeiro.left-externo.left,y:primeiro.top-externo.top},
      fim:{x:ultimo.right-externo.left,y:ultimo.top-externo.top}
    })
  },[aba,selecao?.inicio,selecao?.fim,textoRevisado,layoutFonte])
  function patch(id:string,patchValue:Partial<Candidate>) {
    if(modoPrescricao&&patchValue.destino&&!destinosSomentePrescricao.has(patchValue.destino))return
    if('valor' in patchValue){pararEspelho();espelhoPendenteRef.current=null;espelhoFinalRef.current=null}
    setRows(prev=>prev.map(row=>{
      if(row.id!==id)return row
      const next={...row,...('destino' in patchValue&&patchValue.destino!==row.destino?{origemCorrecaoAlias:undefined}:('valor' in patchValue||'tipoImagem' in patchValue)?{origemCorrecaoAlias:row.origemCorrecaoAlias??(row.destino==='exameImagemP6'?row.tipoImagem||'':row.valor)}:{}),...('valor' in patchValue||'destino' in patchValue?{medicamento:undefined,concentracao:undefined,vazao:undefined,situacao:undefined}:{}),...('valor' in patchValue||'destino' in patchValue||'tipoImagem' in patchValue?{aliasConfirmado:undefined}:{}),...patchValue}
      if(next.destino==='avaliacaoEspecialistaP6'&&!next.especialidade?.trim())next.especialidade=inferirEspecialidade(next.evidencia,next.valor)
      return next
    }))
    setErro('')
    setAviso('')
  }
  function selecionarTrecho(inicio:number,fim:number) {
    const textoAtual=textoRevisadoRef.current
    const a=Math.max(0,Math.min(textoAtual.length,inicio))
    const b=Math.max(a,Math.min(textoAtual.length,fim))
    if(a===b)return
    selecaoInicialRef.current=null
    selecaoRef.current={inicio:a,fim:b}
    setSelecao({inicio:a,fim:b})
    setSelecaoAlterada(true)
    agendarEspelho(textoAtual.slice(a,b).trim())
    setErro('')
  }
  function capturarSelecao(origem:HTMLTextAreaElement,manual=false) {
    const inicio=origem.selectionStart, fim=origem.selectionEnd
    if(!manual&&(selecaoProgramaticaRef.current||(selecaoInicialRef.current?.inicio===inicio&&selecaoInicialRef.current?.fim===fim)))return
    if(manual)selecaoInicialRef.current=null
    if(fim>inicio)selecionarTrecho(inicio,fim)
  }
  function editarTextoFonte(novoTexto:string) {
    const anterior=textoRevisadoRef.current
    const range=selecaoRef.current
    let inicio=0
    while(inicio<anterior.length&&inicio<novoTexto.length&&anterior[inicio]===novoTexto[inicio])inicio++
    let fimIgual=0
    while(fimIgual<anterior.length-inicio&&fimIgual<novoTexto.length-inicio&&anterior[anterior.length-1-fimIgual]===novoTexto[novoTexto.length-1-fimIgual])fimIgual++
    const fimAntigo=anterior.length-fimIgual
    const fimNovo=novoTexto.length-fimIgual
    atualizarTextoRevisado(novoTexto)
    selecaoInicialRef.current=null
    if(range){
      const ajustar=(pos:number,final:boolean)=>pos<=inicio?pos:pos>=fimAntigo?pos+novoTexto.length-anterior.length:(final?fimNovo:inicio)
      const a=Math.max(0,Math.min(novoTexto.length,ajustar(range.inicio,false)))
      const b=Math.max(a,Math.min(novoTexto.length,ajustar(range.fim,true)))
      selecaoRef.current={inicio:a,fim:b}
      setSelecao({inicio:a,fim:b})
      setSelecaoAlterada(true)
      agendarEspelho(novoTexto.slice(a,b).trim())
    }
  }
  function moverAlca(x:number,y:number) {
    const lado=alcaAtivaRef.current
    const espelho=espelhoFonteRef.current
    const range=selecaoRef.current
    if(!lado||!espelho||!range)return
    const doc=document as Document & {
      caretPositionFromPoint?: (x:number,y:number)=>{offsetNode:Node;offset:number}|null
      caretRangeFromPoint?: (x:number,y:number)=>Range|null
    }
    const ponto=doc.caretPositionFromPoint?.(x,y)
    const rangePonto=ponto?null:doc.caretRangeFromPoint?.(x,y)
    const node=ponto?.offsetNode??rangePonto?.startContainer
    const deslocamento=ponto?.offset??rangePonto?.startOffset
    if(!node||deslocamento===undefined||!espelho.contains(node))return
    const rangeDom=document.createRange()
    rangeDom.selectNodeContents(espelho)
    try{rangeDom.setEnd(node,deslocamento)}catch{return}
    const indiceTexto=rangeDom.toString().length
    if(lado==='inicio')selecionarTrecho(Math.min(indiceTexto,range.fim-1),range.fim)
    else selecionarTrecho(range.inicio,Math.max(indiceTexto,range.inicio+1))
  }
  function confirmarTrecho() {
    aplicarEspelhoPendente()
    const range=selecaoRef.current
    if(!((espelhoFinalRef.current??atual?.valor)||'').trim()){
      setErro('Selecione ou escreva o conteúdo antes de confirmar o trecho.');return
    }
    if(selecaoAlterada&&range&&atual){
      const valor=textoRevisadoRef.current.slice(range.inicio,range.fim).trim()
      setRows(prev=>prev.map(row=>row.id===atual.id?{...row,inicio:range.inicio,fim:range.fim,evidencia:valor}:row))
    }
    destinoRef.current?.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  function textoSelecionado() {
    if(!selecao)return null
    const cru=textoRevisado.slice(selecao.inicio,selecao.fim)
    const valor=cru.trim()
    if(!valor)return null
    const inicio=selecao.inicio+cru.length-cru.trimStart().length
    return {valor,inicio,fim:inicio+valor.length}
  }
  function criarSugestaoDaSelecao() {
    const trecho=textoSelecionado()
    if(!trecho){setErro('Selecione um trecho do texto original primeiro.');return}
    const sugerido=destinoSugeridoTrecho(trecho.valor)
    const destino=modoPrescricao&&!destinosSomentePrescricao.has(sugerido)?'semDestino':sugerido
    const nova:Candidate={
      id:novoId(),
      campo:destino==='semDestino'?'Trecho selecionado manualmente':labels[destino]||'Trecho selecionado manualmente',
      destino,
      valor:trecho.valor,
      evidencia:trecho.valor,
      confianca:destino==='semDestino'?'baixa':'media',
      incluir:destino!=='semDestino',
      modo:'acrescentar',
      inicio:trecho.inicio,
      fim:trecho.fim
    }
    setRows(prev=>[...prev,nova])
    mudarIndice(rows.length)
    mudarAba('trechos')
    setErro('')
    setAviso(destino==='semDestino'?'Trecho adicionado. Escolha o destino manualmente.':'Trecho adicionado e destino sugerido pelo cabeçalho. Confira antes de aplicar.')
  }
  function avancar(descartou=false) {
    const seguinte=indice+1
    if(descartou){
      setDescartadas(n=>n+1)
      if(atual)setRows(prev=>prev.map(row=>row.id===atual.id?{...row,descartada:true,aplicada:false}:row))
    }
    setErro('')
    pararEspelho()
    espelhoPendenteRef.current=null
    espelhoFinalRef.current=null
    selecaoRef.current=null
    setSelecao(null)
    mudarIndice(seguinte)
    mudarAba('trechos')
    if(seguinte>=rows.length){
      setAviso('Revisão concluída: '+(aplicadas+(descartou?0:1))+' sugestão(ões) aplicadas e '+(descartadas+(descartou?1:0))+' descartada(s). O texto original continua disponível para conferência.')
    }else{
      setAviso(descartou?'Sugestão descartada. Exibindo a próxima.':'Sugestão aplicada ao leito. Exibindo a próxima.')
    }
  }
  function voltarAnterior() {
    const alvo=indice-1
    if(alvo<0)return
    const anterior=rows[alvo]
    if(anterior?.aplicada){
      const registro=aplicacoesRef.current.get(anterior.id)
      if(!registro){setErro('Não consegui reabrir essa aplicação com segurança. O dado foi preservado no leito.');return}
      let conflito=false
      update(prev=>{
        const before=registro.before as LeitoState&Record<string,unknown>
        const after=registro.after as LeitoState&Record<string,unknown>
        const current=prev as LeitoState&Record<string,unknown>
        const keys=new Set([...Object.keys(before),...Object.keys(after)])
        const alteradas=[...keys].filter(key=>!sameJson(before[key],after[key]))
        conflito=alteradas.some(key=>!sameJson(current[key],after[key]))
        if(conflito)return prev
        const restaurado={...prev} as LeitoState&Record<string,unknown>
        for(const key of alteradas)restaurado[key]=before[key]
        return restaurado as LeitoState
      })
      if(conflito){setErro('Esse campo foi alterado depois da importação. Não desfaço automaticamente para preservar sua alteração.');return}
      aplicacoesRef.current.delete(anterior.id)
      setAplicadas(n=>Math.max(0,n-1))
    }
    if(anterior?.descartada)setDescartadas(n=>Math.max(0,n-1))
    camposAplicadosRef.current=new Set(rows.filter(row=>row.aplicada&&row.id!==anterior?.id).map(row=>row.destino))
    setRows(prev=>prev.map(row=>row.id===anterior?.id?{...row,aplicada:false,descartada:false}:row))
    mudarIndice(alvo)
    mudarAba('trechos')
    selecaoRef.current=null
    setSelecao(null)
    setErro('')
    setAviso(anterior?.aplicada?'Aplicação anterior desfeita. Corrija o trecho e aplique novamente.':anterior?.descartada?'Sugestão descartada reaberta para revisão.':'Voltando à sugestão anterior.')
  }
  function guardarFonteImportada(proximo:LeitoState):LeitoState {
    // Arquiva exatamente o texto colado, não os fragmentos ou uma versão limpa.
    if(!texto.trim())return proximo
    const anteriores=proximo.importacoesOriginaisP6||[]
    if(anteriores.some(registro=>registro.id===importacaoAtualRef.current||registro.texto===texto))return proximo
    return {...proximo,importacoesOriginaisP6:[...anteriores,{id:importacaoAtualRef.current,importadoEm:new Date().toISOString(),texto}]}
  }
  async function compararCasoIA(){
    setBusy(true);setPendenciasIA([]);baseIARef.current='';pendenteIARef.current=undefined
    const base=JSON.stringify(resumoAtualizacaoIAP6(s))
    try{
      if(!s.nomeCompleto?.trim()&&!s.iniciais?.trim()&&!s.prontuario?.trim())throw Error('Cadastre ou abra o paciente antes de comparar suas novas informações.')
      const identificacao=lerAdmissaoRapida(texto).filter(t=>['nomeCompleto','dataNascimento','prontuario'].includes(t.destino))
      if(divergenciasIdentidadeImportacao(s,identificacao).length)throw Error('A identificação no texto novo diverge deste paciente. Confira o documento ou use a revisão manual da identificação antes da comparação.')
      const response=await fetch('/api/atualizar-caso-ia-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto,atual:dadosComparacaoIAP6(s),setor})})
      const json=await response.json().catch(()=>({}))
      if(!response.ok)throw Error(json.error||'Não foi possível comparar o caso.')
      const resumo=resumoAtualizacaoIAP6(s) as Record<string,unknown>
      const candidatos:Candidate[]=(json.sugestoes||[]).map((item:any,index:number)=>({id:'atualizacao-ia-'+index,campo:labels[item.campo]||item.campo,destino:KEYS.has(item.campo)?item.campo:'semDestino',valor:String(item.valor||''),evidencia:String(item.evidencia||''),confianca:'media',incluir:KEYS.has(item.campo),modo:item.modo==='acrescentar'?'acrescentar':'substituir',data:item.data||'',local:item.local||'',especialidade:item.especialidade||'',dataRetirada:item.dataRetirada||'',origem:'atualizacao-ia',motivo:item.motivo,anteriorIA:textoAnteriorAtualizacaoIAP6(resumo[item.campo])||'Sem registro neste campo'}))
      baseIARef.current=base;setModoAtualizacao('campos');setRows(candidatos);setPendenciasIA(json.pendencias||[])
      mudarIndice(0);if(candidatos.length)mudarAba('trechos')
      setAviso(candidatos.length?'Comparação concluída. Confira o conteúdo anterior, a proposta e sua origem; desmarque o que não quiser e aplique as atualizações selecionadas.':'Nenhuma alteração segura foi identificada. Confira eventuais pendências abaixo. Nada foi aplicado.')
    }catch(e){setErro(e instanceof Error?e.message:'Falha ao comparar. Nada foi aplicado.')}
    finally{setBusy(false)}
  }
  async function interpretar(forcarIA=false) {
    if(aplicando)return
    setIdentidadesConfirmadas(new Set())
    importacaoAtualRef.current=novoId()
    camposAplicadosRef.current.clear()
    setDetalhado(false)
    setErro('');setAviso('');setRows([]);mudarIndice(0);setAplicadas(0);setDescartadas(0);setSelecao(null);setSelecaoAlterada(false);pararEspelho();pararRolagemAlca();espelhoPendenteRef.current=null;espelhoFinalRef.current=null;aplicacoesRef.current.clear()
    if(!texto.trim()){setErro('Cole o texto do prontuário antes de interpretar.');return}
    atualizarTextoRevisado(texto)
    if(atualizarComIA){await compararCasoIA();return}
    const hospitalar=lerPrescricaoHospitalarColada(texto)
    if(hospitalar||prescricaoInicial){
      if(!hospitalar){setErro('Não foi reconhecida a prescrição hospitalar neste texto. Volte à colagem para revisar.');return}
      const leitura=separarRevisaoPrescricao(hospitalar)
      setModoPrescricao(true);setModoAtualizacao('campos');setIdentidadeDocumento(leitura.identidade);setIdentidadeMultipla(leitura.multipla)
      setRows(sugestoesLocais(leitura.itens));mudarAba('trechos');setAviso('Somente os medicamentos e a hidratação prescrita foram separados. Cabeçalho do paciente não será importado.');return
    }
    setModoPrescricao(false);setIdentidadeDocumento([]);setIdentidadeMultipla(false)
    const reversa=lerEvolucaoGeradaP6(texto)
    if(reversa.length&&!forcarIA){
      const candidatos:Candidate[]=reversa.map((item,index)=>({
        ...item,valor:formatarValorImportado(item.destino,item.valor),id:'evolucao-reversa-'+index,campo:labels[item.destino]||'Trecho não classificado',
        confianca:item.destino==='semDestino'?'baixa':'alta',
        incluir:item.destino!=='semDestino',modo:'substituir',origem:'evolucao-gerada'
      }))
      setRows(candidatos);mudarAba('trechos')
      setAviso('Modelo de evolução reconhecido. Revise os '+candidatos.length+' trechos e confirme cada bloco antes de aplicar; campos vazios não substituem dados salvos.')
      return
    }
    const inicioLeitura=performance.now()
    const trechos=lerAdmissaoRapida(texto)
    if(trechos.some(trecho=>trecho.destino!=='semDestino')&&(!forcarIA||trechos.some(t=>t.origem==='prescricao-hospitalar'))){
      setRows(sugestoesLocais(trechos))
      mudarAba('trechos')
      setAviso(avisoLeitura({texto,trechos,tempoMs:performance.now()-inicioLeitura}))
      return
    }
    setBusy(true)
    try{
      const response=await fetch('/api/importar-prontuario-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto})})
      const json=await response.json().catch(()=>({}))
      if(!response.ok)throw new Error(json.error||'Não foi possível interpretar o prontuário.')
      const parsed=(Array.isArray(json.sugestoes)?json.sugestoes:[]).map((item:any,index:number)=>{
        const campo=String(item.campo||'naoClassificado')
        const valor=String(item.valor||'')
        const evidencia=String(item.evidencia||'')
        const especialidade=resolverEspecialidade(String(item.especialidade||''),evidencia,valor)
        const target=KEYS.has(campo)?campo:'semDestino'
        const destino=target==='semDestino'&&especialidade&&pareceParecerEspecialista(evidencia,valor)?'avaliacaoEspecialistaP6':target
        const range=localizarTrecho(texto,valor,evidencia)
        return {id:String(item.id||('sugestao-'+index)),campo:item.origem==='detector-dispositivo'?'Dispositivo detectado — confirme a situação':labels[campo]||(destino==='avaliacaoEspecialistaP6'?TITULO_ESPECIALISTAS_P6:'Trecho não classificado'),destino,valor,evidencia,confianca:['alta','media','baixa'].includes(item.confianca)?item.confianca:'baixa',incluir:destino!=='semDestino',modo:'substituir',data:String(item.data||''),dataRetirada:String(item.dataRetirada||''),local:String(item.local||''),especialidade,hora:String(item.hora||''),tipoDesfecho:String(item.tipoDesfecho||''),origem:String(item.origem||''),inicio:range?.inicio,fim:range?.fim} as Candidate
      }).filter((item:Candidate)=>item.valor.trim())
      const unknown=(Array.isArray(json.trechosNaoClassificados)?json.trechosNaoClassificados:[]).slice(0,100).map((item:any,index:number)=>{
        const valor=String(typeof item==='string'?item:item.texto||'')
        const evidencia=String(typeof item==='string'?item:item.evidencia||'')
        const especialidade=inferirEspecialidade(evidencia,valor)
        const destino=especialidade&&pareceParecerEspecialista(evidencia,valor)?'avaliacaoEspecialistaP6':'semDestino'
        const range=localizarTrecho(texto,valor,evidencia)
        return {id:'trecho-'+index,campo:destino==='avaliacaoEspecialistaP6'?TITULO_ESPECIALISTAS_P6:'Trecho não classificado',destino,valor,evidencia,especialidade,confianca:'baixa',incluir:destino!=='semDestino',modo:'acrescentar',inicio:range?.inicio,fim:range?.fim} as Candidate
      }).filter((item:Candidate)=>item.valor.trim())
      const locais=sugestoesLocais(trechos).filter(row=>row.destino!=='semDestino')
      const chave=(row:Candidate)=>[row.destino,norm(row.valor),row.data||'',row.especialidade||'',row.local||''].join(':')
      const all=[...new Map([...parsed,...locais].map(row=>[chave(row),row])).values(),...unknown].map(row=>({...row,valor:formatarValorImportado(row.destino,row.valor)}))
      for(const [index,valor]of trechosSemCobertura(texto,all).entries()){
        const range=localizarTrecho(texto,valor)
        all.push({id:'cobertura-'+index,campo:'Trecho do original para revisão',destino:'semDestino',valor,evidencia:valor,confianca:'baixa',incluir:false,modo:'acrescentar',inicio:range?.inicio,fim:range?.fim})
      }
      all.sort((a,b)=>(a.inicio??Number.MAX_SAFE_INTEGER)-(b.inicio??Number.MAX_SAFE_INTEGER))
      if(!all.length){
        const range=localizarTrecho(texto,texto)
        all.push({id:'texto-integral',campo:'Não consegui identificar campos',destino:'semDestino',valor:texto,evidencia:texto.slice(0,500),confianca:'baixa',incluir:false,modo:'acrescentar',inicio:range?.inicio,fim:range?.fim})
        setAviso('Não consegui identificar campos com segurança. O texto completo ficou como sugestão sem destino. Selecione um trecho ou escolha um destino antes de aplicar.')
      }else{
        setAviso('Confira cada recorte. Se faltar um bloco, selecione-o no texto original e crie uma nova sugestão.')
      }
      setRows(all)
      mudarIndice(0)
      mudarAba('trechos')
    }catch(e){setErro(e instanceof Error?e.message:'Falha ao interpretar o prontuário. Nada foi aplicado.')}
    finally{setBusy(false)}
  }
  async function confirmarAdmissoesDefinitivas(itens:Candidate[],esperado?:LeitoState){
    const admissoes=itens.filter(row=>row.destino==='admissaoImportadaP6')
    if(!admissoes.length||!confirmarSalvamento)return true
    const esperadoSalvo=esperado||s
    const identidade=[esperadoSalvo.nomeCompleto,esperadoSalvo.prontuario,esperadoSalvo.dataNascimento,esperadoSalvo.admissaoHospital].join('|')
    setAviso('Confirmando a admissão no banco…')
    let ok=false
    try{ok=await confirmarSalvamento(dados=>[dados.nomeCompleto,dados.prontuario,dados.dataNascimento,dados.admissaoHospital].join('|')===identidade&&admissoes.every(row=>(dados as LeitoState&{admissoesP6?:{local:string;data:string;texto:string}[]}).admissoesP6?.some(a=>a.local===row.local?.trim()&&a.data===isoDate(row.data)&&a.texto===formatarTextoImportado(row.valor))))}catch{}
    if(!ok)setErro('A admissão foi aplicada ao leito, mas a gravação no banco ainda não foi confirmada. Tente aplicar novamente; o registro não será duplicado.')
    else setAviso('Admissão salva definitivamente no histórico e confirmada no banco.')
    return ok
  }
  async function confirmarBloco(pular=false) {
    if(atualizarComIA&&!pular){setErro('Confira as propostas e use Aplicar atualizações selecionadas para salvar a comparação de uma vez.');return}
    if(modoAtualizacao==='tudo'&&!pular){setErro('Use Zerar leito e importar selecionados para aplicar o novo conteúdo de uma vez.');return}
    if(!bloco)return
    const itens=pular?[]:bloco.itens.filter(row=>row.incluir&&row.destino!=='semDestino')
    if(!itens.length&&!pular)return
    const preparados:Candidate[]=[]
    for(const row of itens){
      const erroAdmissao=validarAdmissaoDefinitiva(row);if(erroAdmissao){setErro(erroAdmissao);return}
      const campo=labels[row.destino]||row.campo
      const valor=row.valor.trim()
      if(!valor){setErro('Revise o conteúdo de '+campo+'.');return}
      if(DATE_TARGETS.has(row.destino)&&!isoDate(valor)){
        setErro('Revise a data de '+campo+'.');return
      }
      if(row.destino==='laboratorioDatadoP6'){
        const data=isoDate(row.data)
        if(!data){setErro('Informe a data da coleta no bloco de laboratório.');return}
        if(!mesclarLaboratorioDatado([],data,valor).length){setErro('Revise o laboratório de '+data+'. Nenhum resultado foi reconhecido.');return}
      }
      const especialidade=resolverEspecialidade(row.especialidade,row.evidencia,valor)
      if(row.destino==='avaliacaoEspecialistaP6'&&!especialidade){
        setErro('Informe a especialidade do parecer.');return
      }
      preparados.push({...row,valor,especialidade})
    }
    preservarRolagem()
    let dadosAplicados:LeitoState|undefined
    try{
      if(preparados.length)update(prev=>{
        dadosAplicados=aplicarCamposRevisados(prev,preparados,'campos')
        return dadosAplicados
      })
    }catch(error){
      const detalhe=error instanceof Error?error.message:'Confira os campos selecionados.'
      setErro('O bloco '+bloco.titulo+' não foi aplicado. '+detalhe)
      return
    }
    preparados.forEach(row=>camposAplicadosRef.current.add(row.destino))
    if(!(await confirmarAdmissoesDefinitivas(preparados,dadosAplicados)))return
    void aprenderAliases(preparados)
    preservarRolagem()
    const todosIds=new Set(bloco.itens.map(row=>row.id))
    const aplicadosIds=new Set(preparados.map(row=>row.id))
    setRows(prev=>prev.map(row=>todosIds.has(row.id)?{...row,aplicada:aplicadosIds.has(row.id),descartada:!aplicadosIds.has(row.id)}:row))
    setAplicadas(n=>n+preparados.length)
    setDescartadas(n=>n+bloco.itens.length-preparados.length)
    setErro('')
    setAviso(preparados.some(row=>row.destino==='admissaoImportadaP6')?'Admissão salva no histórico do paciente.':preparados.length?bloco.titulo+' aplicado ao leito.':bloco.titulo+' pulado.')
  }
  async function aplicarAtual() {
    if(atualizarComIA){setErro('Use Aplicar atualizações selecionadas para salvar a comparação de uma vez.');return}
    if(modoAtualizacao==='tudo'){setErro('Use Zerar leito e importar selecionados para aplicar o novo conteúdo de uma vez.');return}
    if(!atual)return
    const range=selecaoRef.current
    const valorAtual=espelhoPendenteRef.current??espelhoFinalRef.current??atual.valor
    const item={...atual,valor:valorAtual,...(selecaoAlterada&&range?{inicio:range.inicio,fim:range.fim,evidencia:textoRevisadoRef.current.slice(range.inicio,range.fim).trim()}:{})}
    aplicarEspelhoPendente()
    const erroAdmissao=validarAdmissaoDefinitiva(item);if(erroAdmissao){setErro(erroAdmissao);return}
    if(!item.valor.trim()){setErro('Selecione ou escreva o conteúdo antes de aplicar.');return}
    if(item.destino==='semDestino'){setErro('Escolha um destino para esta sugestão ou descarte-a para continuar.');return}
    if(item.destino==='laboratorioDatadoP6'){
      const data=isoDate(item.data)
      if(!data){setErro('Informe a data da coleta antes de aplicar ao histórico do laboratório.');return}
      if(!mesclarLaboratorioDatado([],data,item.valor).length){setErro('Nenhum resultado laboratorial foi reconhecido neste trecho.');return}
    }
    if(DATE_TARGETS.has(item.destino)&&!isoDate(item.valor)){
      setErro('Revise a data de '+(labels[atual.destino]||atual.destino)+'. Use AAAA-MM-DD ou altere o destino.')
      return
    }
    const especialidade=resolverEspecialidade(item.especialidade,item.evidencia,item.valor)
    if(item.destino==='avaliacaoEspecialistaP6'&&!especialidade){
      setErro('Não consegui identificar a especialidade no texto. Informe-a ou descarte a sugestão.')
      return
    }
    try{
      preservarRolagem()
      let registro:AppliedSnapshot|null=null
      update(prev=>{
        const before=copyLeito(prev)
        const itens=[{...item,especialidade,incluir:true}]
        const next=aplicarCamposRevisados(prev,itens,'campos')
        registro={before,after:copyLeito(reconcileProblems(prev,next))}
        return next
      })
      camposAplicadosRef.current.add(item.destino)
      if(!(await confirmarAdmissoesDefinitivas([item],(registro as AppliedSnapshot|null)?.after)))return
      void aprenderAliases([item])
      if(registro)aplicacoesRef.current.set(atual.id,registro)
      setRows(prev=>prev.map(row=>row.id===atual.id?{...row,aplicada:true,descartada:false}:row))
      setAplicadas(n=>n+1)
      avancar(false)
    }catch(error){
      console.error('Falha ao aplicar sugestão do prontuário P6',error)
      aplicacoesRef.current.delete(atual.id)
      const detalhe=error instanceof Error?error.message:String(error)
      setErro('Não foi possível aplicar esta sugestão ao leito. Detalhe: '+detalhe.slice(0,220))
    }
  }
  function aplicarCamposRevisados(prev:LeitoState,itens:Candidate[],modo:ModoAtualizacaoImportacao){
    if(atualizarComIA&&(!baseIARef.current||!mesmoConteudo(resumoAtualizacaoIAP6(prev),JSON.parse(baseIARef.current))))throw Error('O prontuário mudou desde a comparação. Releia com IA antes de aplicar para preservar a edição mais recente.')
    const contexto=rows.map(row=>itens.find(item=>item.id===row.id)||row)
    if(modoPrescricao){
      if(modo!=='campos'||itens.some(row=>!destinosSomentePrescricao.has(row.destino)))throw Error('A importação de prescrição não altera a identificação nem zera o leito.')
      if(identidadeMultipla)throw Error('Há mais de um paciente no documento. Cole somente uma prescrição.')
      if(divergenciasDaPrescricao(prev,identidadeDocumento).some(d=>!identidadesConfirmadas.has(d.chave)))throw Error('Confira a identificação do documento e marque a confirmação acima. Nenhum dado de identificação será alterado.')
    }else if(modo==='campos')conferirIdentidadeDaImportacao(prev,contexto,identidadesConfirmadas)
    const base=prepararAtualizacaoImportacao(prev,itens,modo,camposAplicadosRef.current)
    const ajustados=itens.map(row=>{const t=destinosDicionarioP6[row.destino];const normalizado=t?(row.destino==='exameImagemP6'?{...row,tipoImagem:aplicarAliasDicionarioP6(t,row.tipoImagem||'',dicionario.aliases)}:{...row,valor:aplicarAliasDicionarioP6(t,row.valor,dicionario.aliases)}):row;return modo==='campos'&&CAMPOS_TEXTO.has(row.destino)&&camposAplicadosRef.current.has(row.destino)?{...normalizado,modo:'acrescentar' as const}:normalizado})
    return guardarFonteImportada(applyRows(base,ajustados,contexto,true,setor))
  }
  async function aplicarSelecionados(){
    if(aplicando)return
    const itens=rows.filter(row=>row.incluir&&!row.aplicada&&!row.descartada&&row.destino!=='semDestino'&&row.valor.trim())
    if(!itens.length){setErro('Selecione pelo menos um campo reconhecido antes de importar.');return}
    setErro('')
    try{
      for(const key of camposIdentificacaoProntuario){
        const valores=new Set(itens.filter(row=>row.destino===key).map(row=>key==='dataNascimento'?isoDate(row.valor):norm(row.valor).trim()).filter(Boolean))
        if(valores.size>1)throw Error('Há mais de uma identificação selecionada. Confira '+labels[key]+' antes de importar.')
      }
      for(const row of itens){
        if(!KEYS.has(row.destino))throw Error('Confira o destino do campo antes de importar.')
        const erroAdmissao=validarAdmissaoDefinitiva(row);if(erroAdmissao)throw Error(erroAdmissao)
        if(DATE_TARGETS.has(row.destino)&&!isoDate(row.valor))throw Error('Revise a data de '+(labels[row.destino]||row.destino)+'.')
        if(row.destino==='laboratorioDatadoP6'&&(!isoDate(row.data)||!mesclarLaboratorioDatado([],isoDate(row.data),row.valor).length))throw Error('Revise a data e os resultados do laboratório.')
        if(row.destino==='avaliacaoEspecialistaP6'&&!resolverEspecialidade(row.especialidade,row.evidencia,row.valor))throw Error('Informe a especialidade do parecer.')
      }
      preservarRolagem()
      setAplicando(true)
      let esperado:LeitoState|undefined
      if(atualizarComIA&&pendenteIARef.current){
        if(itensPendentesIARef.current!==JSON.stringify(itens))throw Error('Primeiro confirme o salvamento da proposta anterior sem mudar a seleção, ou refaça a comparação.')
        if(!mesmoConteudo(resumoAtualizacaoIAP6(s),resumoAtualizacaoIAP6(pendenteIARef.current)))throw Error('O prontuário mudou após a tentativa de salvar. Refaça a comparação antes de continuar.')
        esperado=pendenteIARef.current
      }else update(prev=>{
        const next=aplicarCamposRevisados(prev,itens,modoAtualizacao)
        esperado=copyLeito(reconcileProblems(prev,next))
        return next
      })
      if(!esperado)throw Error('A edição deste leito não está disponível.')
      if(atualizarComIA){
        pendenteIARef.current=esperado;itensPendentesIARef.current=JSON.stringify(itens)
        setAviso('Confirmando atualização no banco…')
        const confirmado=await confirmarSalvamento?.(dados=>mesmoConteudo(resumoAtualizacaoIAP6(dados),resumoAtualizacaoIAP6(esperado!))&&Boolean(dados.importacoesOriginaisP6?.some(registro=>registro.texto===texto)))
        if(!confirmado){baseIARef.current=JSON.stringify(resumoAtualizacaoIAP6(esperado));throw Error('A atualização está no leito, mas o banco ainda não confirmou. As propostas continuam disponíveis; tente salvar novamente antes de sair.')}
        baseIARef.current=JSON.stringify(resumoAtualizacaoIAP6(esperado));pendenteIARef.current=undefined
      }
      itens.forEach(row=>camposAplicadosRef.current.add(row.destino))
      const ids=new Set(itens.map(row=>row.id))
      setRows(prev=>prev.map(row=>ids.has(row.id)?{...row,aplicada:true,descartada:false}:row))
      setAplicadas(n=>n+itens.length)
      setAviso('Importação aplicada. Confirmando salvamento no banco…')
      const ok=atualizarComIA||await confirmarSalvamento?.(dados=>mesmoConteudo(dados,esperado))
      if(ok)void aprenderAliases(itens)
      setAviso(ok?'Importação confirmada no banco.':'Importação aplicada ao leito; a confirmação no banco ainda está pendente.')
    }catch(error){setErro(error instanceof Error?error.message:'Não foi possível aplicar a importação.')}
    finally{setAplicando(false)}
  }
  function descartarAtual() { if(atual)avancar(true) }
  const divergenciasIdentidade=modoPrescricao?divergenciasDaPrescricao(s,identidadeDocumento):divergenciasIdentidadeImportacao(s,identidadeParaConferencia(rows))
  const botaoAba=(id:'texto'|'trechos',titulo:string,numero:string)=>{
    const selecionada=aba===id
    return <button type="button" role="tab" aria-selected={selecionada} disabled={id!=='texto'&&rows.length===0} onClick={()=>mudarAba(id)} className={'min-h-10 flex-1 rounded-md border px-2 py-2 text-xs font-semibold disabled:opacity-40 '+(selecionada?'border-primary bg-primary text-primary-foreground':'bg-background')}>
      <span className="mr-1 opacity-75">{numero}</span>{titulo}
    </button>
  }
  return <div ref={importadorRef} data-p6-importar-admissao data-p6-sem-rolagem-automatica style={{overflowAnchor:'none'}} className="p6-import-clinical min-w-0 w-full rounded border p-2">
    <p className="text-xs font-semibold">{modoPrescricao?'Importar prescrição — somente medicamentos':'Importar admissão completa — texto corrido'}</p>
    {modoPrescricao&&<p className="text-xs text-muted-foreground">A identificação do leito permanece intacta. Revise apenas os itens prescritos e seus destinos.</p>}
    {modoPrescricao&&identidadeMultipla&&<p role="alert" className="text-xs text-red-700">Mais de uma identificação no documento. Volte à colagem e separe uma prescrição por paciente.</p>}
    {!modoPrescricao&&<fieldset disabled={aplicando||busy||aplicadas>0} className="mt-2 space-y-2 rounded border p-2 text-xs">
      <legend className="font-semibold">Como atualizar este leito?</legend>
      <label className="flex items-start gap-2"><input type="radio" name={'modo-importacao-'+importacaoAtualRef.current} checked={!atualizarComIA&&modoAtualizacao==='campos'} onChange={()=>{if(atualizarComIA){setRows([]);setPendenciasIA([])}setAtualizarComIA(false);setModoAtualizacao('campos')}}/><span><b>Substituir apenas os campos presentes</b><span className="block">Atualiza os campos selecionados e mantém as informações que não vieram no novo texto. Históricos com data são preservados.</span></span></label>
      <label className="flex items-start gap-2"><input type="radio" name={'modo-importacao-'+importacaoAtualRef.current} checked={!atualizarComIA&&modoAtualizacao==='tudo'} onChange={()=>{if(atualizarComIA){setRows([]);setPendenciasIA([])}setAtualizarComIA(false);setModoAtualizacao('tudo')}}/><span><b>Zerar leito e importar novo conteúdo</b><span className="block">Remove os dados atuais e preenche apenas os campos selecionados, em uma única aplicação.</span></span></label>
      {premium&&<label className="flex items-start gap-2"><input type="radio" name={'modo-importacao-'+importacaoAtualRef.current} checked={atualizarComIA} onChange={()=>{setAtualizarComIA(true);setModoAtualizacao('campos');setRows([]);setPendenciasIA([]);setAviso('Cole somente as novas informações. A IA paga compara com o prontuário deste paciente; você revisa antes de salvar.')}}/><span><b>Atualizar caso com IA — Premium</b><span className="block">Compara o prontuário antigo com o texto novo, evita repetições e propõe as mudanças. Usa IA econômica; não zera o leito.</span></span></label>}
    </fieldset>}
    {modoAtualizacao==='campos'&&divergenciasIdentidade.length>0&&<section aria-label="Conferir identificação antes de substituir" className="my-2 space-y-2 rounded border border-primary p-2 text-xs">
      <p className="font-semibold">{modoPrescricao?'Confira a identificação do documento. Os dados do paciente não serão substituídos.':'A identificação tem diferenças. Você pode confirmar a substituição sem zerar o restante do leito.'}</p>
      <div className="overflow-x-auto"><table className="w-full text-left"><thead><tr><th>Campo</th><th>Atual no leito</th><th>Novo texto</th></tr></thead><tbody>{divergenciasIdentidade.map(d=><tr key={d.chave}><th className="pr-2">{labels[d.campo]}</th><td className="px-2">{d.atual}</td><td className="px-2">{d.importado}</td></tr>)}</tbody></table></div>
      <label className="flex items-start gap-2"><input type="checkbox" disabled={aplicando} checked={divergenciasIdentidade.every(d=>identidadesConfirmadas.has(d.chave))} onChange={e=>{const marcar=e.target.checked;setIdentidadesConfirmadas(prev=>{const next=new Set(prev);for(const d of divergenciasIdentidade)if(marcar)next.add(d.chave);else next.delete(d.chave);return next});setErro('')}}/><span>{modoPrescricao?'Conferi: esta prescrição pertence ao paciente deste leito. Importar somente os itens selecionados.':'Confirmo substituir os dados de identificação selecionados'}</span></label>
    </section>}
    {rows.some(row=>row.incluir&&!row.aplicada&&!row.descartada&&row.destino!=='semDestino')&&<button type="button" disabled={aplicando||busy} onClick={()=>void aplicarSelecionados()} className="my-2 rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40">{aplicando?'Confirmando importação…':atualizarComIA?'Aplicar atualizações selecionadas':modoAtualizacao==='tudo'?'Zerar leito e importar selecionados':modoPrescricao?'Importar medicamentos selecionados':'Substituir campos selecionados'}</button>}
    <HistoricoTextosOriginais s={s} update={update} registros={s.importacoesOriginaisP6} onUse={registro=>{
      if(aplicando)return;setIdentidadesConfirmadas(new Set());setAtualizarComIA(false);setPendenciasIA([]);setModoAtualizacao('campos');camposAplicadosRef.current.clear();pararEspelho();setSelecao(null);setTexto(registro.texto);mudarAba('texto');setRows([]);mudarIndice(0);setAplicadas(0);setDescartadas(0);setErro('');setAviso('Original carregado sem alterar o prontuário. Clique em Interpretar para conferir a nova leitura.')
    }} onDelete={id=>{
      if(!window.confirm('Excluir somente esta cópia do texto original? Os campos já importados permanecerão no prontuário.'))return
      update(prev=>({...prev,importacoesOriginaisP6:(prev.importacoesOriginaisP6||[]).filter(item=>item.id!==id)}))
    }}/>
    <div className="mt-2 space-y-2">
      <p className="text-xs text-muted-foreground">Cole o texto, confira os campos já selecionados e confirme um bloco de cada vez.</p>
      <div role="tablist" aria-label="Etapas da importação" className="flex flex-wrap gap-1 rounded-md border bg-muted/30 p-1">
        {botaoAba('texto','Texto original','1')}
        {botaoAba('trechos',detalhado?'Revisar trechos':'Revisar blocos','2')}
      </div>
      {!!erro&&<p role="alert" className="rounded border border-red-500/50 bg-red-500/10 p-2 text-xs text-red-700">{erro}</p>}
      {pendenciasIA.length>0&&<section aria-label="Pendências da comparação" className="rounded border p-2 text-xs"><b>Revisar manualmente — não será aplicado automaticamente</b><ul className="list-disc pl-4">{pendenciasIA.map((p,i)=><li key={i}>{p}</li>)}</ul></section>}
      {!!aviso&&<p role="status" className="rounded border border-primary/30 bg-primary/5 p-2 text-xs">{aviso}</p>}

      {aba==='texto'&&<section role="tabpanel" aria-label="Texto original" className="space-y-2">
        <p className="text-xs font-semibold">Texto corrido completo</p>
        <textarea aria-label="Texto completo do prontuário" disabled={aplicando||busy} rows={12} value={texto} onChange={e=>{setIdentidadesConfirmadas(new Set());if(aplicadas>0)setModoAtualizacao('campos');camposAplicadosRef.current.clear();setAplicadas(0);setDescartadas(0);setTexto(e.target.value);setRows([]);mudarIndice(0);setSelecao(null);mudarAba('texto');setAviso('');setErro('')}} placeholder="Cole aqui o prontuário, evolução ou passagem de plantão..." className="min-h-64 w-full resize-y rounded border bg-background p-3 text-sm leading-relaxed"/>
        <button data-p6-import type="button" disabled={busy||!texto.trim()} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>void interpretar()}>{busy?'Lendo prontuário…':atualizarComIA?'Comparar antigo e novo com IA':'Ler e separar o texto'}</button>
        <button type="button" disabled={busy||!texto.trim()} className="ml-2 rounded border border-primary px-3 py-2 text-xs font-semibold disabled:opacity-40" onClick={()=>void interpretar(true)}>{atualizarComIA?'Refazer comparação com IA':'Revisar prontuário completo com IA'}</button>
      </section>}

      {aba==='trechos'&&rows.length>0&&aplicadas+descartadas===0&&<div className="flex flex-wrap gap-2"><button type="button" className="rounded border px-2 py-1 text-xs" onClick={()=>{preservarRolagem();setDetalhado(v=>!v)}}>{detalhado?'Revisar por blocos':'Abrir revisão detalhada'}</button><button type="button" disabled={busy||aplicando} className="rounded border border-primary px-2 py-1 text-xs font-semibold disabled:opacity-40" onClick={()=>void interpretar(true)}>{busy?'Complementando…':'Complementar leitura com IA'}</button></div>}
      {aba==='trechos'&&!detalhado&&bloco&&<section key={bloco.titulo} role="tabpanel" aria-label={bloco.titulo} className="space-y-3 rounded border bg-muted/20 p-3">
        <div><h3 className="font-semibold">{bloco.titulo}</h3><p className="text-xs text-muted-foreground">{blocos.length} {blocos.length===1?'bloco restante':'blocos restantes'}</p></div>
        {bloco.itens.map(row=>{
          const campo=labels[row.destino]||row.campo
          const contexto=[row.local,row.tipoImagem,row.especialidade,row.data?.split('-').reverse().join('/')].filter(Boolean).join(' · ')
          const inf=['vasoativoP6','sedativoP6'].includes(row.destino)?lerInfusaoImportada(row.destino,row.valor,row):null
          const temData=['gasometriaP6','laboratorioDatadoP6','admissaoImportadaP6','culturasP6','exameImagemP6','avaliacaoEspecialistaP6','exameFisicoP6','dispositivoAtivoP6','dispositivoRetiradoP6','atbAtualP6','atbPrevioP6'].includes(row.destino)
          return <div key={row.id} className="space-y-2 rounded border bg-background p-2">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1 size-4 shrink-0" checked={row.incluir} disabled={row.destino==='semDestino'} onChange={e=>patch(row.id,{incluir:e.target.checked})}/>
              <span className="min-w-0"><b>{campo}{contexto?' · '+contexto:''}</b><span className="block whitespace-pre-wrap break-words">{row.valor}</span></span>
            </label>
            {row.origem==='atualizacao-ia'&&<div className="space-y-1 text-xs"><p><b>O que mudou:</b> {row.motivo}</p><p className="whitespace-pre-wrap"><b>Origem no novo texto:</b> {row.evidencia}</p><details><summary className="cursor-pointer">Ver conteúdo anterior</summary><pre className="whitespace-pre-wrap break-words">{row.anteriorIA}</pre></details></div>}
            {row.origem==='prescricao-hospitalar'&&<label className="block text-xs font-semibold">Destino<select aria-label={'Destino do trecho '+row.id} className="mt-1 block w-full rounded border bg-background p-2" value={row.destino} onChange={e=>patch(row.id,{destino:e.target.value,incluir:e.target.value!=='semDestino',modo:'acrescentar'})}>{destinosDisponiveis.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
            {row.destino==='gasometriaP6'&&row.incluir&&<p className="text-xs text-muted-foreground">{interpretarGasometria(lerGasometria(row.valor))}</p>}
            <CamposAdmissaoDefinitiva row={row} onChange={changes=>patch(row.id,changes)}/>
            {inf&&row.incluir&&<div className="text-xs text-muted-foreground">
              {inf.concentracao&&<span>Concentração {inf.concentracao} {inf.unidade}. </span>}
              {inf.vazao&&<span>Vazão {inf.vazao} mL/h. </span>}
              {inf.situacao==='revisar'&&<label className="block">Situação da infusão<select className="ml-2 rounded border bg-background p-1" value={inf.situacao} onChange={e=>patch(row.id,{situacao:e.target.value})}><option value="revisar">Selecione a situação</option><option value="emuso">Em uso</option><option value="suspenso">Suspensa</option></select></label>}
              {inf.situacao!=='revisar'&&<span>{inf.situacao==='emuso'?'Em uso':'Suspensa'}.</span>}
            </div>}
            <details className="text-xs">
              <summary className="cursor-pointer">Editar campo</summary>
              <div className="mt-2 space-y-2">
                {row.origem!=='prescricao-hospitalar'&&row.destino==='semDestino'&&<label className="block">Destino<select className="block w-full rounded border bg-background p-2" value={row.destino} onChange={e=>patch(row.id,{destino:e.target.value,incluir:e.target.value!=='semDestino'})}>{destinosDisponiveis.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
                <label className="block">Conteúdo<textarea className="block w-full rounded border bg-background p-2" rows={3} value={row.valor} onChange={e=>patch(row.id,{valor:e.target.value})}/></label>
                {temData&&<label className="block">Data<input type="date" className="block rounded border bg-background p-2" value={isoDate(row.data)||''} onChange={e=>patch(row.id,{data:e.target.value})}/></label>}
                {row.destino==='admissaoImportadaP6'&&<label className="block">Setor<input className="block w-full rounded border bg-background p-2" value={row.local||''} onChange={e=>patch(row.id,{local:e.target.value})}/></label>}
                {row.destino==='exameImagemP6'&&<label className="block">Exame<input className="block w-full rounded border bg-background p-2" value={row.tipoImagem||''} onChange={e=>patch(row.id,{tipoImagem:e.target.value})}/></label>}
                {row.destino==='avaliacaoEspecialistaP6'&&<label className="block">Especialidade<input className="block w-full rounded border bg-background p-2" value={row.especialidade||''} onChange={e=>patch(row.id,{especialidade:e.target.value})}/></label>}
                {inf&&<label className="block">Situação da infusão<select className="block rounded border bg-background p-2" value={inf.situacao} onChange={e=>patch(row.id,{situacao:e.target.value})}><option value="revisar">Selecione a situação</option><option value="emuso">Em uso</option><option value="suspenso">Suspensa</option></select></label>}
              </div>
            </details>
          </div>
        })}
        <div className="sticky bottom-0 flex flex-wrap gap-2 border-t bg-background py-2">
          <button type="button" className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" disabled={aplicando||atualizarComIA||modoAtualizacao==='tudo'||!bloco.itens.some(row=>row.incluir&&row.destino!=='semDestino')} onClick={()=>confirmarBloco()}>Aplicar {bloco.titulo} e avançar</button>
          <button type="button" className="rounded border px-3 py-2" onClick={()=>confirmarBloco(true)}>Pular bloco</button>
        </div>
      </section>}
      {aba==='trechos'&&!detalhado&&rows.length>0&&!bloco&&<section role="tabpanel" aria-label="Importação concluída" className="rounded border p-3">
        <b>Revisão concluída</b><p>{aplicadas} sugestões aplicadas · {descartadas} puladas.</p>
      </section>}

      {aba==='trechos'&&detalhado&&atual&&<section role="tabpanel" aria-label="Revisar e ajustar trechos" className="space-y-2">
        {atual.origem==='atualizacao-ia'&&<div className="rounded border p-2 text-xs"><p><b>O que mudou:</b> {atual.motivo}</p><p><b>Origem no novo texto:</b> {atual.evidencia}</p><details><summary>Ver conteúdo anterior</summary><pre className="whitespace-pre-wrap break-words">{atual.anteriorIA}</pre></details></div>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><b className="text-sm">{atual.campo}</b><p className="text-muted-foreground">Trecho {indice+1} de {rows.length} · confiança {atual.confianca}</p></div>
          <div className="flex flex-wrap gap-2">
            {indice>0&&<button type="button" className="rounded border px-3 py-2" onClick={voltarAnterior}>← Voltar à sugestão anterior</button>}
            <button type="button" className="rounded border px-3 py-2" onClick={confirmarTrecho}>Conferir destino ↓</button>
          </div>
        </div>
        <div className="p6-import-review-grid grid min-w-0 gap-3">
          <div className="min-w-0 space-y-1">
            <p className="block font-semibold">Texto completo — arraste as extremidades da marcação ou selecione outro trecho. Você também pode corrigir o texto aqui.</p>
            <div ref={caixaFonteRef} className="relative overflow-hidden rounded border bg-background">
              <div className="absolute inset-px overflow-hidden rounded" style={{pointerEvents:arrastandoAlca?'auto':'none',zIndex:arrastandoAlca?20:0}}>
                <pre ref={espelhoFonteRef} aria-hidden="true" className="m-0 min-h-full box-border whitespace-pre-wrap break-words p-3 font-mono text-sm leading-relaxed text-transparent" style={{overflowWrap:'break-word',wordBreak:'normal',tabSize:8}}>
                  {selecao?<>{textoRevisado.slice(0,selecao.inicio)}<span ref={trechoMarcadoRef} className="bg-sky-300/70 text-transparent">{textoRevisado.slice(selecao.inicio,selecao.fim)}</span>{textoRevisado.slice(selecao.fim)}</>:textoRevisado}
                </pre>
              </div>
              <textarea ref={origemRef} aria-label="Texto completo editável. Ajuste a marcação e confira o conteúdo à direita." rows={18} value={textoRevisado} onChange={e=>editarTextoFonte(e.currentTarget.value)} onSelect={e=>capturarSelecao(e.currentTarget)} onMouseUp={e=>{capturarSelecao(e.currentTarget,true);aplicarEspelhoPendente()}} onKeyUp={e=>{capturarSelecao(e.currentTarget,true);aplicarEspelhoPendente()}} onTouchEnd={e=>{capturarSelecao(e.currentTarget,true);aplicarEspelhoPendente()}} onScroll={sincronizarFonte} onBlur={aplicarEspelhoPendente} style={{pointerEvents:arrastandoAlca?'none':'auto',whiteSpace:'pre-wrap',overflowWrap:'break-word',wordBreak:'normal',tabSize:8}} className="relative z-10 min-h-64 w-full resize-y select-text rounded bg-transparent p-3 font-mono text-sm leading-relaxed text-foreground caret-slate-900 selection:bg-transparent"/>
              {alcas&&selecao&&(['inicio','fim'] as const).map(lado=><button key={lado} type="button" title={lado==='inicio'?'Arrastar o início da marcação':'Arrastar o fim da marcação'} aria-label={lado==='inicio'?'Arrastar início da marcação':'Arrastar fim da marcação'} className="absolute z-30 h-6 w-3 touch-none cursor-ns-resize rounded border-2 border-sky-800 bg-sky-300 shadow-sm" style={{left:Math.max(0,alcas[lado].x-6),top:alcas[lado].y}} onPointerDown={e=>{e.preventDefault();alcaAtivaRef.current=lado;setArrastandoAlca(true);e.currentTarget.setPointerCapture(e.pointerId);iniciarRolagemAlca(e.clientX,e.clientY)}} onPointerMove={e=>{if(alcaAtivaRef.current){coordenadasAlcaRef.current={x:e.clientX,y:e.clientY};moverAlca(e.clientX,e.clientY)}}} onPointerUp={e=>{moverAlca(e.clientX,e.clientY);pararRolagemAlca();alcaAtivaRef.current=null;setArrastandoAlca(false);aplicarEspelhoPendente();if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}} onPointerCancel={()=>{pararRolagemAlca();alcaAtivaRef.current=null;setArrastandoAlca(false);aplicarEspelhoPendente()}}/>)}
            </div>
            <p className="text-muted-foreground">A marcação permanece visível. O texto marcado aparece à direita automaticamente.</p>
            <button type="button" disabled={!selecao} className="rounded border border-primary px-3 py-2 font-semibold disabled:opacity-40" onClick={criarSugestaoDaSelecao}>Criar sugestão com seleção</button>
          </div>
          <div className="min-w-0 space-y-2">
            <label className="block font-semibold">Conteúdo que será enviado<textarea rows={18} className="mt-1 min-h-64 w-full resize-y rounded border bg-background p-3 text-sm leading-relaxed" value={atual.valor} onChange={e=>patch(atual.id,{valor:e.target.value})}/></label>
            <p className="text-muted-foreground">Começa com a leitura do sistema. Ao ajustar a marcação à esquerda, atualiza automaticamente; você também pode editar aqui.</p>
            <button type="button" className="rounded border px-3 py-2" onClick={confirmarTrecho}>Conferir destino ↓</button>
      <div ref={destinoRef} role="tabpanel" aria-label="Confirmar destino e aplicação" className="space-y-2 rounded border-2 border-primary/40 bg-card p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Onde será enviado</b><div className="flex flex-wrap items-center gap-2"><span className="rounded bg-muted px-2 py-1">Trecho {indice+1} de {rows.length}</span>{indice>0&&<button type="button" className="rounded border px-3 py-2" onClick={voltarAnterior}>← Voltar à sugestão anterior</button>}</div></div>
        <label className="block">Destino<select className="mt-1 w-full rounded border bg-background p-2" value={atual.destino} onChange={e=>patch(atual.id,{destino:e.target.value,modo:'acrescentar',incluir:e.target.value!=='semDestino'})}>{destinosDisponiveis.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        {propostaAlias&&propostaAlias.id===atual.id&&propostaAlias.destino===atual.destino&&propostaAlias.origem===origemAlias&&<div className="rounded border p-2 text-xs"><b>Reconhecimento auxiliar: {propostaAlias.alias?.canonico||propostaAlias.normalizado}</b><div className="mt-1 flex gap-2"><button type="button" className="rounded border px-2 py-1" onClick={()=>{patch(atual.id,{...(atual.destino==='exameImagemP6'?{tipoImagem:propostaAlias.normalizado}:{valor:propostaAlias.normalizado}),aliasConfirmado:propostaAlias.alias});setPropostaAlias(null)}}>Usar associação</button><button type="button" className="rounded border px-2 py-1" onClick={()=>{if(propostaAlias.alias)dicionario.rejeitar(propostaAlias.alias);setPropostaAlias(null)}}>Ignorar</button></div></div>}
        <CamposAdmissaoDefinitiva row={atual} onChange={changes=>patch(atual.id,changes)}/>
        {(atual.destino==='sedativoP6'||atual.destino==='vasoativoP6')&&(()=>{const inf=lerInfusaoImportada(atual.destino,atual.valor,atual);return <div className="space-y-2 rounded border p-2"><label className="block">Medicamento<select aria-label="Medicamento da infusão" className="mt-1 w-full rounded border bg-background p-2" value={inf.key} onChange={e=>patch(atual.id,{medicamento:e.target.value,concentracao:undefined})}><option value="">Selecione um medicamento</option>{drogasImportacao(atual.destino).map(d=><option key={d.k} value={d.k}>{d.n}</option>)}</select></label><label className="block">Situação no texto<select aria-label="Situação da infusão" className="mt-1 w-full rounded border bg-background p-2" value={inf.situacao} onChange={e=>patch(atual.id,{situacao:e.target.value})}><option value="revisar">Confirmar situação — não aplicar como uso atual ainda</option><option value="emuso">Em uso atual</option><option value="suspenso">Suspenso / retirado</option></select></label><div className="grid grid-cols-2 gap-2"><label>Concentração final ({inf.unidade})<input aria-label="Concentração final da infusão" inputMode="decimal" className="mt-1 w-full rounded border bg-background p-2" value={inf.concentracao} onChange={e=>patch(atual.id,{concentracao:e.target.value.replace(',','.')})}/></label><label>Vazão (mL/h)<input aria-label="Vazão da infusão" inputMode="decimal" className="mt-1 w-full rounded border bg-background p-2" value={inf.vazao} onChange={e=>patch(atual.id,{vazao:e.target.value.replace(',','.')})}/></label></div><p className="text-muted-foreground">Preencha somente dados explícitos. Dose em mcg/kg/min e preparo em ampolas permanecem no texto original; não são convertidos automaticamente para vazão ou concentração.</p>{inf.multiplas&&<p role="alert" className="text-amber-700">Há mais de um medicamento neste recorte. Ajuste a marcação ou o conteúdo para deixar somente um medicamento.</p>}{inf.unidadeDiferente&&<p className="text-amber-700">A concentração do texto está em outra unidade. Confira antes de preencher {inf.unidade}; o preparo original será preservado no tópico.</p>}</div>})()}
        {atual.destino==='desfechoP6'&&<div className="grid grid-cols-2 gap-2"><label>Tipo de desfecho<select className="mt-1 w-full rounded border bg-background p-2" value={atual.tipoDesfecho||''} onChange={e=>patch(atual.id,{tipoDesfecho:e.target.value})}><option value="">Não informado</option>{['Óbito','Transferência externa','Transferência interna','Transferência à UTI','Alta'].map(tipo=><option key={tipo} value={tipo}>{tipo}</option>)}</select></label><label>Hora<input type="time" className="mt-1 w-full rounded border bg-background p-2" value={atual.hora||''} onChange={e=>patch(atual.id,{hora:e.target.value})}/></label></div>}
        {atual.destino==='avaliacaoEspecialistaP6'&&<label className="block">Especialidade<input className="mt-1 w-full rounded border bg-background p-2" value={atual.especialidade||''} onChange={e=>patch(atual.id,{especialidade:e.target.value})} placeholder="Ex.: Nefrologia"/></label>}
        {atual.destino==='admissaoImportadaP6'&&<label className="block">Setor da admissão<input className="mt-1 w-full rounded border bg-background p-2" value={atual.local||''} onChange={e=>patch(atual.id,{local:e.target.value})}/></label>}
        {atual.destino==='exameImagemP6'&&<label className="block">Nome do exame<input className="mt-1 w-full rounded border bg-background p-2" value={atual.tipoImagem||''} onChange={e=>patch(atual.id,{tipoImagem:e.target.value})}/></label>}
        {atual.destino==='culturasP6'&&<p className="rounded border bg-background p-2">Tipo reconhecido: <b>{lerCulturaImportada(atual.valor).tipo||'Outra cultura'}</b>. Confira o trecho e a data antes de aplicar.</p>}
        {(atual.destino==='sedacaoSituacaoP6'||atual.destino==='dvaSituacaoP6'||atual.destino==='evacuacaoP6'||atual.destino==='exameImagemP6'||atual.destino==='culturasP6'||atual.destino==='dispositivoAtivoP6'||atual.destino==='dispositivoRetiradoP6'||atual.destino==='atbAtualP6'||atual.destino==='atbPrevioP6'||atual.destino==='avaliacaoEspecialistaP6'||atual.destino==='desfechoP6'||atual.destino==='admissaoImportadaP6'||atual.destino==='gasometriaP6'||atual.destino==='laboratorioDatadoP6'||atual.destino==='exameFisicoP6')&&<div className="grid grid-cols-2 gap-2">
          <label>Data explícita<input type="date" className="mt-1 w-full rounded border bg-background p-1.5" value={isoDate(atual.data)||''} onChange={e=>patch(atual.id,{data:e.target.value})}/></label>
          {(atual.destino==='dispositivoAtivoP6'||atual.destino==='dispositivoRetiradoP6')&&<label>Local/lado<input className="mt-1 w-full rounded border bg-background p-1.5" value={atual.local||''} onChange={e=>patch(atual.id,{local:e.target.value})} placeholder="Ex.: dreno torácico esquerdo"/></label>}
          {atual.destino==='dispositivoRetiradoP6'&&<label>Data da retirada<input type="date" className="mt-1 w-full rounded border bg-background p-1.5" value={isoDate(atual.dataRetirada)||''} onChange={e=>patch(atual.id,{dataRetirada:e.target.value})}/></label>}
        </div>}
        {atual.destino!=='semDestino'&&currentValue(s,atual.destino).trim()&&<p className="text-amber-700">Este destino já contém: {currentValue(s,atual.destino).slice(0,220)}{currentValue(s,atual.destino).length>220?'…':''}</p>}
        {CAMPOS_TEXTO.has(atual.destino)&&<label className="flex flex-wrap items-center gap-1">Se já houver conteúdo<select className="rounded border bg-background p-1" value={atual.modo} onChange={e=>patch(atual.id,{modo:e.target.value as Candidate['modo']})}><option value="acrescentar">acrescentar</option><option value="substituir">substituir</option></select></label>}
        <p className="text-muted-foreground">Confira o conteúdo acima e o destino antes de aplicar.</p>
        <div className="flex flex-wrap gap-2 border-t pt-2">
          <button type="button" className="rounded border px-3 py-2" onClick={descartarAtual}>Descartar e próxima</button>
          <button type="button" disabled={aplicando||modoAtualizacao==='tudo'||atual.destino==='semDestino'} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-40" onClick={()=>void aplicarAtual()}>{atual.destino==='admissaoImportadaP6'?'Salvar admissão definitivamente e avançar':'Aplicar ao leito e próxima'}</button>
        </div>
      </div>

          </div>
        </div>
      </section>}

      {aba==='trechos'&&detalhado&&rows.length>0&&!atual&&<section role="tabpanel" aria-label="Importação concluída" className="space-y-2 rounded border bg-muted/30 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2"><b>Revisão concluída</b><button type="button" className="rounded border px-3 py-2" onClick={voltarAnterior}>← Voltar à última sugestão para corrigir</button></div>
        <p>{aplicadas} aplicada(s) · {descartadas} descartada(s). O texto integral de origem continua salvo na primeira etapa.</p>
        <details className="rounded border bg-background p-2">
          <summary className="cursor-pointer font-semibold">Conferir texto integral</summary>
          <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words text-xs">{texto}</pre>
        </details>
      </section>}
    </div>
  </div>
}


