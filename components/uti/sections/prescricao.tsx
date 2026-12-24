import {ConfirmacaoPrescricaoP6,useConfirmacaoPrescricaoP6} from '../confirmacao-prescricao-p6'
import {aplicarSelecaoPendenteP6,selecaoConfirmadaP6,desfazerSelecaoPendenteP6} from '@/lib/selecao-prescricao-pendente-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {classeCardPrescricao} from '@/lib/prescricao-card-p6'
import {RegistrosAntibioticosP6} from '../antibioticos-registros-p6'
import {prepararPhmPrescricaoP6,type PedidoPhmPrescricaoP6} from '@/lib/phm-prescricao-p6'
import {chavePacientePhm} from '@/lib/phm-pdf'
import {PhmPrescricaoP6} from '../phm-prescricao-p6'
import '../prescricao-layout.css'
import {AdicionarCuidadosPrescricaoP6,LinhaCuidadoPrescricaoP6} from '../cuidados-prescricao-p6'
import {itemPrescricaoCuidadoP6,textoCuidadoPdfP6} from '@/lib/cuidados-prescricao-p6'
import {HEMOCOMPONENTES_P6,lerQuantidadeHemocomponenteP6,identificarHemocomponenteP6} from '@/lib/hemocomponentes-prescricao-p6'
import {InformacoesHemocomponente,LinhaHemocomponentePrescricaoP6} from '../hemocomponentes-prescricao-p6'
import {flushSync} from 'react-dom'
import {sincronizarCamposTexto} from '../campo-texto-fluido'
import {EntradaPrescricaoFluida,AreaPrescricaoFluida} from '../entrada-prescricao-fluida'
import {HistoricoPrescricaoPorDataP6} from '../historico-prescricao-por-data-p6'
import {ultimaDataAcrescimosP6} from '@/lib/historico-prescricao-p6'
import {AdicionarAcrescimosDoDiaP6} from '../adicionar-acrescimos-do-dia-p6'
import {editarAcrescimoP6,removerAcrescimoP6,adicionarAcrescimosNaPrescricaoP6,type AcrescimoPrescricaoP6} from '@/lib/prescricao-acrescimos-p6'
import {type EdicoesAtbP6,prepararEdicoesAtbP6,ajustarQuantidadeAntibioticosPrescricaoP6,antibioticosAusentesDaPrescricaoP6,moverAntibioticosParaPreviosEmLoteP6,reincluirAntibioticosPrescricaoP6} from '@/lib/reincluir-antibioticos-prescricao-p6'
import {diaAntibioticoP6} from '@/lib/antibiotico-resumo-p6'
import {useDicionarioClinicoP6} from '@/lib/dicionario-clinico-cliente-p6'
import {nomeCadastradoP6,nomesCadastradosP6} from '@/lib/dicionario-clinico-p6'
import {DietaHidratacao} from '../dieta-hidratacao'
import {linhasDietaHidratacao,textoSolucaoPrescricaoP6} from '@/lib/dieta-hidratacao'
import {lerNptPrescricaoP6} from '@/lib/npt-prescricao-p6'
import {nomeAntibioticoCardP6,antibioticoNoInicioP6,somenteNomeAntibioticoP6} from '@/lib/antibioticos-alias-p6'
import {lerProfilaxiaPrescrita} from '@/lib/profilaxias-prescricao'
import {sinonimosAntiP6} from '@/lib/catalogo-antimicrobianos-p6'
import {ANTIMICROBIANOS,emptyAtb,atualizarLamgPrescricao} from '@/lib/uti'
import {ProfilaxiasAtb} from './terapias'
import {DoseEspecificaPrescricao,useNomesIndicacoesP6,type ReferenciaDoseP6} from '../dose-especifica-prescricao'
import {usePremium} from '../premium-access'
import {aplicarOrdemBundle,reconhecerOrdemBundle} from '@/lib/importacao-bundle-prescricao'
import {aplicarProfilaxiasPrescritas} from '@/lib/profilaxias-prescricao'
import {separarAdministracao} from '@/lib/prescricao-administracao'
import {completarViaPrescricaoP6,detalhesApresentacaoP6,alertaRenalEnoxaparinaP6,alertaInteracaoClopidogrelP6,alertaViaHeparinaP6} from '@/lib/prescricao-vias-alertas-p6'
import {detalhesInfusaoPrescricaoP6} from '@/lib/prescricao-infusoes-p6'
import {PrescricaoPadrao} from '../prescricao-padrao'
import {adicionarPrescricaoPadrao,ordenarPrescricaoSOS,itemPrescricaoSOS} from '@/lib/prescricao-padrao'
import {AjusteRenalAtbPopup,identificarAtbRenal} from '../ajuste-renal-atb'
import {seccionarPrescricao,unidadeApresentacao} from '@/lib/seccionar-prescricao'
import {plantaoAtual,formatarDataHoraRegistro} from '@/lib/plantao-atual'
import { downloadPrescricaoModeloPdf, downloadTextPdf } from '@/lib/pdf-download'
import { useEffect, useId, useMemo, useState, useRef, type ReactNode } from 'react'
import { RotateCcw, FileText, Save } from 'lucide-react'
import { doseAutocompleteOptions, MEDICATION_DOSES } from '@/lib/medication-options'
import { APRESENTACOES_INJETAVEIS, apresentacoesParaMedicamento, opcoesApresentacoes } from '@/lib/medication-presentations'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { chaveMedicamentoPrescricao,atualizarPrescricaoAutomaticaP6, MEDICAMENTOS, itemPontualOuCondicional, resumirPrescricao, prescricaoAuto, nomeProfilaxiaAtual, prescricaoItemOculto, prescricaoVisualAtual, removerItemPrescricao, ordenarItensPrescricaoPdf, setGrowingList, prescricaoSemDuplicatas, juntarPrescricao, atualizarPrescricaoManual } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'
import type { LeitoState } from '@/lib/uti'

function sincronizarMedicamento(s:LeitoState,texto:string){
 const ordem=reconhecerOrdemBundle(texto)
 return aplicarProfilaxiasPrescritas(ordem?.tipo==='atb'?aplicarOrdemBundle(s,texto).estado:s,[texto])
}
export function NumberedList({
  items,
  offset = 0,
  label,
  onChange,
  wide = false,
}: {
  items: string[]
  offset?: number
  label: string
  onChange: (index: number, value: string) => void
  wide?: boolean
}) {
  return (
    <ol className={wide ? "flex flex-col gap-1" : "flex flex-col gap-2"}>
      {items.map((value, i) => (
        <li key={i} className="flex w-full min-w-0 items-start gap-1">
          <span className="w-5 shrink-0 pt-2 text-right text-sm font-semibold tabular-nums text-primary">
            {offset + i + 1}.
          </span>
          {wide ? <textarea aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(e)=>onChange(i,e.target.value)} onBlur={e=>onChange(i,e.target.value.toLocaleUpperCase('pt-BR'))} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();onChange(i,e.currentTarget.value.toLocaleUpperCase('pt-BR'))}}} rows={1} placeholder={`${label} ${offset + i + 1}`} className="min-h-10 w-full min-w-0 flex-1 resize-y rounded-md border border-input bg-background px-2 py-1.5 text-sm leading-6" /> : <TextInput aria-label={`${label} ${offset + i + 1}`} value={value} onChange={(v) => onChange(i, v)} placeholder={`${label} ${offset + i + 1}`} />}
        </li>
      ))}
    </ol>
  )
}


const limparCondicionais=(s:string)=>s.replace(/\b(?:ACM|SOS|S\/?N|SE NECESS[ÁA]RIO|A CRIT[ÉE]RIO M[ÉE]DICO)\b/gi,'').replace(/[^\S\r\n]{2,}/g,' ').trim()
// Exibe um resumo limpo sem mexer nos valores editáveis dos tópicos azuis.
// Dose, via e intervalo continuam visíveis; concentração e vazão ficam nos campos clínicos.
const resumoExibicaoPrescricao=(valor:string)=>{
 let texto=resumirPrescricao(valor)
 texto=texto.replace(/^\s*ANTIBI[ÓO]TICO\s*:\s*/i,'')
 texto=texto.replace(/^\s*HIDRATA[ÇC][ÃA]O\s+ORAL\s*\/\s*GAVAGEM\s*:\s*/i,'ÁGUA POR GAVAGEM — ')
 texto=texto.replace(/^(ÁGUA POR GAVAGEM\s*[—-]\s*)(?:ÁGUA|AGUA)\s+FILTRADA\s*(?:[—-]\s*)?/i,'$1')
 texto=texto.replace(/^\s*HIDRATA[ÇC][ÃA]O\s+VENOSA\s*:\s*/i,'')
 texto=texto.replace(/\s*[—-]?\s*(?:CONCENTRA[ÇC][ÃA]O|VAZ[ÃA]O)\s*:\s*[^—;]+(?=\s*[—;]|$)/gi,'')
 texto=texto.replace(/\s*[—-]\s*\d+(?:[.,]\d+)?\s*ml\s*\/\s*h(?:ora)?\b/gi,'')
 texto=texto.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(_,ano,mes,dia)=>`${dia}/${mes}/${ano}`)
 return texto.replace(/\s*[—-]\s*[—-]\s*/g,' — ').replace(/\s{2,}/g,' ').replace(/[\s—-]+$/,'').trim()
}
const normalizarChecagem=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()
const normalizarNomeMedicamento=(s:string)=>normalizarChecagem(s)
const sugestoesDoseAntibiotico=(sourceText:string)=>{
 if(!/^ANTIBI[ÓO]TICO\s*:/i.test(sourceText))return null
 const conteudo=sourceText.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,'')
 const data=conteudo.match(/\(\s*IN[IÍ]CIO\s*:\s*([^)]*)\)/i)?.[1]?.trim()||''
 const nome=conteudo.replace(/\s*\(\s*IN[IÍ]CIO\s*:[^)]*\)/i,'').split(/\s+[—–-]\s+/)[0].trim()
 const chave=Object.keys(MEDICATION_DOSES).find(item=>normalizarNomeMedicamento(item)===normalizarNomeMedicamento(nome))
 return chave?{nome,data,doses:MEDICATION_DOSES[chave]}:null
}
function formatarLinhaPrescricaoPdf(valor:string){
 const original=valor.trim()
 if(!original)return ''
 const data=original.match(/\(\s*IN[IÍ]CIO\s*:\s*(\d{2}\/\d{2}\/\d{4})\s*\)/i)?.[1]||''
 const sos=/\b(?:SOS|SN|S\s*\/\s*N|SE NECESS[ÁA]RIO)\b/i.test(original)
 const acm=/\bACM\b|A CRIT[ÉE]RIO M[ÉE]DICO/i.test(original)
 let texto=original
  .replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,'')
  .replace(/\(\s*IN[IÍ]CIO\s*:[^)]*\)/ig,'')
  .replace(/\b(?:SOS|SN|ACM|S\s*\/\s*N|SE NECESS[ÁA]RIO|A CRIT[ÉE]RIO M[ÉE]DICO)\b/ig,' ')
  .replace(/\bMODO\s*:\s*/ig,'— ')
  // Vírgula como separador entre campos sai; vírgula decimal (0,9) permanece.
  .replace(/,\s+/g,' ')
  .replace(/\s+[—–]\s+/g,' — ')
  .replace(/\s{2,}/g,' ')
  .replace(/^[\s—-]+|[\s—-]+$/g,'')
 if(data)texto+=`${texto?' ':''}DI ${data}`
 if(sos)texto+=' SOS'
 else if(acm)texto+=' ACM'
 return texto.toLocaleUpperCase('pt-BR').replace(/\s{2,}/g,' ').trim()
}
function organizarMedicamento(linha:string){
 let texto=limparCondicionais(linha.replace(/^\s*(?:[-•*]|\d+[.)-])\s*/,'').trim())
 if(!texto)return ''
 const colunas=texto.split(/\t|\s*;\s*|\s*\|\s*/).map(limparCondicionais).filter(Boolean)
 // Keep explicit concentration and infusion flow for topic integration.
 const doseRe=/\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|UI|u)\s*\/\s*ml\b|\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|ml|UI|u|ampolas?|comprimidos?|cp|gotas?)\b/i
 const aprazRe=/\b\d+(?:[.,]\d+)?\s*ml\s*\/\s*h(?:ora)?\b|\b(?:\d{1,2}\s*\/\s*\d{1,2}\s*h?|\d{1,2}:\d{2}(?:\s*[-,\/]\s*\d{1,2}:\d{2})*|(?:a cada|de)\s*\d{1,2}\s*h(?:oras)?|\d\s*x\s*(?:ao|por)\s*dia|di[áa]rio|por\s+\d+\s+dias?)\b/i
 const qtdRe=/\b\d+(?:[.,]\d+)?\s*(?:ampolas?|amp\.?|comprimidos?|cp\.?|cps\.?)\b/i
 if(colunas.length>=2){
   const med=colunas[0]
   const dose=colunas.find(x=>doseRe.test(x))||''
   const apraz=colunas.find(x=>aprazRe.test(x))||''
   const qtd=colunas.find(x=>qtdRe.test(x))||''
   return [med,dose,apraz,qtd].filter(Boolean).join(' — ')
 }
 const qtd=texto.match(qtdRe)?.[0]||''
 if(qtd)texto=texto.replace(qtd,' ')
 const apraz=texto.match(aprazRe)?.[0]||''
 if(apraz)texto=texto.replace(apraz,' ')
 const dose=texto.match(doseRe)?.[0]||''
 if(dose)texto=texto.replace(dose,' ')
 const via=texto.match(/\b(?:EV|IV|VO|IM|SC|SL|SNE|SNG|ORAL|ENDOVENOSA|INTRAVENOSA|SUBCUT[ÂA]NEA|INALAT[ÓO]RIA)\b/i)?.[0]||''
 if(via)texto=texto.replace(via,' ')
 const nome=texto.replace(/^[\s,:—-]+|[\s,:—-]+$/g,'').replace(/\s{2,}/g,' ')
 return nome?[nome,dose,apraz,qtd].filter(Boolean).join(' — '):''
}

const OPCOES_MEDICAMENTOS = doseAutocompleteOptions([...MEDICAMENTOS,...Object.keys(APRESENTACOES_INJETAVEIS)])
// O nome e a apresentação selecionados compõem a linha editável da prescrição.
// A apresentação é uma informação de embalagem, não uma dose administrada.
const FORMATOS_MEDICAMENTOS_BASE = Object.entries(APRESENTACOES_INJETAVEIS).flatMap(([medicamento,dados])=>
 dados.opcoes.map(apresentacao=>({
  medicamento, apresentacao,
  texto:medicamento+' '+apresentacao
   .replace(/^(?:Frasco-ampola|Ampola|Frasco|Seringa|Bolsa)\s+/i,'')
   .replace(/\s+\([^)]*(?:mg|mcg|UI)\/mL[^)]*\)\s*$/i,'')
   .trim()
 }))
)
const SINONIMOS_APRESENTACOES_P6:Record<string,string[]>={'Soro fisiológico 0,9%':['SF 0,9%','NaCl 0,9%'],'Soro glicosado 5%':['SG 5%'],'Soro glicosado 10%':['SG 10%'],'Glicose 25%':['SG 25%'],'Glicose 50%':['SG 50%'],'Cloreto de sódio':['NaCl'],'Cloreto de potássio':['KCl'],'Sulfato de magnésio':['MgSO4'],'Ringer lactato':['RL'],'Albumina humana 20%':['Albumina 20%'],'Albumina humana 5%':['Albumina 5%'],'Albumina humana 25%':['Albumina 25%']}
const FORMATOS_MEDICAMENTOS=FORMATOS_MEDICAMENTOS_BASE.flatMap(item=>[item,...(SINONIMOS_APRESENTACOES_P6[item.medicamento]||[]).map(nome=>({...item,texto:item.texto.replace(item.medicamento,nome)}))])
const OPCOES_MEDICAMENTOS_COM_APRESENTACOES=Array.from(new Set([...FORMATOS_MEDICAMENTOS.map(item=>item.texto),...OPCOES_MEDICAMENTOS,...HEMOCOMPONENTES_P6.map(h=>h.nome)].map(x=>x.toLocaleUpperCase('pt-BR'))))
// Mostra somente o item a prescrever: os valores clínicos ficam nos tópicos de origem.
function linhaAutomaticaBasicaP6(origem:string,s:SectionProps['s']):string{
 const linha=origem.trim()
 if(/^Hidrata[çc][aã]o\b/i.test(linha))return textoSolucaoPrescricaoP6(linha)
 if(/^Antibi[oó]tico\s*:/i.test(linha)){
   return linha.replace(/^Antibi[oó]tico\s*:\s*/i,'').replace(/\s*\(In[ií]cio:\s*[^)]*\)/ig,'').split(/\s+[—–]\s+/)[0].trim()
 }
 // Dieta e diálise não são medicamentos; seus dados próprios permanecem intactos.
 if(/^(?:Dieta\b|Hemodi[aá]lise\b)/i.test(linha))return linha
 // Sedação, DVA, profilaxias e demais fármacos: sem concentração/vazão do tópico.
 return linha.split(/\s+[—–]\s+/)[0].trim()
}
function sugestaoApresentacao(texto:string){
 const formato=FORMATOS_MEDICAMENTOS.find(item=>item.texto.toLocaleUpperCase('pt-BR')===texto.trim().toLocaleUpperCase('pt-BR'));if(formato)return formato
 const medicamento=[...MEDICAMENTOS,...Object.keys(APRESENTACOES_INJETAVEIS)].find(nome=>nome.toLocaleUpperCase('pt-BR')===texto.trim().toLocaleUpperCase('pt-BR'));if(!medicamento)return null
 const opcoes=apresentacoesParaMedicamento(texto)?.opcoes||[]
 return {medicamento,apresentacao:opcoes.length===1?opcoes[0]:'',texto:medicamento}
}

const nomeNaPrevia=(texto:string)=>(sugestaoApresentacao(texto)?.medicamento||limparCondicionais(texto)).toLocaleUpperCase('pt-BR')
function prefixoComApresentacao(valor:string,apresentacao:string){
 return FORMATOS_MEDICAMENTOS.find(item=>item.apresentacao===apresentacao&&
  (valor===item.texto||valor.startsWith(item.texto+' ')))?.texto||''
}
const APRAZAMENTOS_PRESCRICAO=['1/1h','2/2h','3/3h','4/4h','6/6h','8/8h','12/12h','24/24h','48/48h','72/72h','Contínuo','Dose única'] as const
const VIAS_PRESCRICAO=['Oral (VO)','Sonda gástrica/enteral (SNG/SNE)','Gastrostomia/jejunostomia','Intravenosa (EV/IV)','Intramuscular (IM)','Subcutânea (SC)','Sublingual (SL)','Bucal','Inalatória/nebulização','Nasal','Retal','Tópica','Transdérmica','Oftálmica','Otológica','Intradérmica','Intraóssea','Intratecal','Intra-articular','Epidural/peridural','Intraperitoneal','Intravesical','Vaginal','Uretral','Outra via (especificar abaixo)'] as const
const APRESENTACOES_PRESCRICAO=['Comprimido','Cápsula','Ampola','Frasco-ampola','Frasco','Gotas','Sachê','Seringa','Bolsa','Bisnaga','Outro'] as const
function QuantidadeInput({value,onChange,label}:{value:string;onChange:(v:string)=>void;label:string}){
 const id=useId()
 return <><EntradaPrescricaoFluida aria-label={label} type="text" list={id} value={value} onValueChange={onChange} placeholder="—" className="h-7 w-12 min-w-0 rounded border bg-background px-1 text-[10px] font-normal"/><datalist id={id}>{['1/4','1/2','0,5','1','1,5','2','3','4'].map(v=><option key={v} value={v}/>)}</datalist></>
}
function sugestaoDetalhes(texto:string){
 const selecionada=sugestaoApresentacao(texto),catalogo=apresentacoesParaMedicamento(texto),apresentacao=selecionada?.apresentacao||(catalogo?.opcoes.length===1?catalogo.opcoes[0]:'')
 const fonte=texto+' '+apresentacao
 const via=fonte.match(/\b(EV|IV|VO|IM|SC|SL|SNG|SNE)\b/i)?.[1]?.toUpperCase().replace('IV','EV')||(/comprimido|cápsula/i.test(fonte)?'VO':'')
 const aprazamento=texto.match(/\b(\d{1,2})\s*\/\s*\1\s*h\b/i)?.[0]?.replace(/\s/g,'')||''
 return {apresentacao,via,aprazamento,unidade:seccionarPrescricao(texto).detalhes.unidade}
}
function contextoViaPrescricaoP6(s:LeitoState,texto:string){
 const perfil=lerProfilaxiaPrescrita(texto)
 return s.tevSim&&perfil?.campo==='tevTxt'&&perfil.nome===nomeProfilaxiaAtual(s.tevTxt,'tev')?(Number(s.idade)>=18?'tev':'tev-sem-dose'):''
}
function detalhesPrescricaoP6(texto:string,salvos:ResumoDetalhe={},contexto='',infusao?:ResumoDetalhe|null):ResumoDetalhe{
 const base={...sugestaoDetalhes(texto),...infusao,...salvos,via:salvos.via??infusao?.via}
 return completarViaPrescricaoP6(texto,base,contexto)
}
function atualizarCampoPrescricaoP6(texto:string,salvos:ResumoDetalhe,campo:ResumoCampo,valor:string,contexto=''):ResumoDetalhe{
 const atual={...separarAdministracao(salvos),[campo]:valor,camposAdministracaoSeparados:true,...(campo==='apresentacao'?{unidade:unidadeApresentacao(valor)}:{})}
 if((campo==='quantidade'||campo==='unidade')&&/\b(?:HEPARINA|HNF)\b/i.test(texto))atual.dose=undefined
 return campo==='apresentacao'?detalhesApresentacaoP6(texto,atual,valor,contexto):atual
}
function atualizarCampoInfusaoP6(s:LeitoState,texto:string,source:string|undefined,salvos:ResumoDetalhe,campo:ResumoCampo,valor:string){
 const atual=atualizarCampoPrescricaoP6(texto,salvos,campo,valor,contextoViaPrescricaoP6(s,source||texto))
 const infusao=campo==='apresentacao'?detalhesInfusaoPrescricaoP6(s,texto,source,valor):null
 return infusao?{...atual,...infusao}:atual
}
function AlertasMedicacaoPrescricaoP6({s,texto,detalhe={},setor='',adicionais=[],aberto=false}:{s:LeitoState;texto:string;detalhe?:ResumoDetalhe;setor?:string;adicionais?:string[];aberto?:boolean}){
 const ativos=[...prescricaoVisualAtual(s).map(i=>i.texto),...adicionais]
 const interacao=/\b(?:CLOPIDOGREL|OMEPRAZOL|ESOMEPRAZOL)\b/i.test(texto)?alertaInteracaoClopidogrelP6(ativos):null
 const avisos=[aberto?alertaRenalEnoxaparinaP6(s,texto,setor==='Pediatria'):null,interacao,alertaViaHeparinaP6(texto,detalhe.apresentacao||'',detalhe.via||'')].filter((x):x is NonNullable<typeof x>=>!!x)
 return avisos.length?<div className="w-full space-y-1 text-[11px] normal-case">{avisos.map(a=><p key={a.id} role="alert" className="rounded border border-amber-500/50 bg-amber-50 px-2 py-1 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">⚠ {a.texto} <a href={a.fonte} target="_blank" rel="noreferrer" className="underline">Referência</a></p>)}</div>:null
}
function EscolherApresentacao({medicamento,valor,onChange,indice}:{medicamento:string;valor:string;onChange:(v:string)=>void;indice:number}){
 const [personalizada,setPersonalizada]=useState(false)
 const catalogo=apresentacoesParaMedicamento(medicamento)
 const opcoes=opcoesApresentacoes(medicamento,valor)
 useEffect(()=>{if(!personalizada&&!valor&&catalogo?.opcoes.length===1)onChange(catalogo.opcoes[0])},[medicamento,valor,personalizada])
 return <div className="flex min-w-0 flex-col gap-1 text-xs font-semibold">
  <label className="p6-rx-apresentacao-titulo" htmlFor={`presc-apresentacao-${indice}`}>Apresentação da embalagem (não é a dose)</label>
  <select id={`presc-apresentacao-${indice}`} aria-label={`Apresentação do item ${indice}`} value={personalizada?'__personalizada__':valor} onChange={e=>{if(e.target.value==='__personalizada__'){setPersonalizada(true);return}setPersonalizada(false);onChange(e.target.value)}} className="uppercase h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm font-normal">
   <option value="">SELECIONE A APRESENTAÇÃO</option>{opcoes.map(opcao=><option key={opcao} value={opcao}>{opcao.toLocaleUpperCase('pt-BR')}</option>)}
   {!catalogo&&APRESENTACOES_PRESCRICAO.filter(x=>!opcoes.includes(x)).map(opcao=><option key={opcao} value={opcao}>{opcao.toLocaleUpperCase('pt-BR')}</option>)}
   <option value="__personalizada__">OUTRA APRESENTAÇÃO / INFORMAR EMBALAGEM</option>
  </select>
  {personalizada&&<EntradaPrescricaoFluida aria-label="Apresentação personalizada" value={valor} onValueChange={onChange} placeholder="CONCENTRAÇÃO E VOLUME DA EMBALAGEM" className="h-10 min-w-0 rounded border bg-background px-2 text-sm font-normal"/>}

 </div>
}
type ResumoDetalhe = NonNullable<NonNullable<LeitoState['prescEditadosDetalhes']>[string]>
type ResumoCampo = 'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade'|'unidade'

const VIAS_RESUMO: Array<[string,string]> = [
  ['', '—'], ['EV', 'EV'], ['VO', 'VO'], ['SNG', 'SNG'], ['SNE', 'SNE'], ['SNG/SNE', 'SNG/SNE'], ['GTT/JT', 'GTT/JT'],
  ['IM', 'IM'], ['SC', 'SC'], ['SL', 'SL'], ['INAL', 'Inalatória'], ['NASAL', 'Nasal'],
  ['RETAL', 'Retal'], ['TÓPICA', 'Tópica'], ['TD', 'Transdérmica'], ['OFTAL', 'Oftálmica'],
  ['OTO', 'Otológica'], ['ID', 'Intradérmica'], ['IO', 'Intraóssea'], ['IT', 'Intratecal'],
  ['IA', 'Intra-articular'], ['OUTRA', 'Outra'],
]
const HORARIOS_RESUMO = ['', '1/1h','2/2h','3/3h','4/4h','6/6h','8/8h','12/12h','24/24h','48/48h','72/72h','Contínuo','Dose única','SOS','ACM']
const VIA_SIGLA: Record<string,string> = {
  'Oral (VO)':'VO', 'Sonda gástrica/enteral (SNG/SNE)':'SNG/SNE', 'Gastrostomia/jejunostomia':'GTT/JT',
  'Intravenosa (EV/IV)':'EV', 'Intramuscular (IM)':'IM', 'Subcutânea (SC)':'SC', 'Sublingual (SL)':'SL',
  'Bucal':'BUCAL', 'Inalatória/nebulização':'INAL', 'Nasal':'NASAL', 'Retal':'RETAL', 'Tópica':'TÓPICA',
  'Transdérmica':'TD', 'Oftálmica':'OFTAL', 'Otológica':'OTO', 'Intradérmica':'ID', 'Intraóssea':'IO',
  'Intratecal':'IT', 'Intra-articular':'IA', 'Outra via (especificar abaixo)':'OUTRA',
}

export function formatarLinhaCardPrescricao(texto:string,detalhe:ResumoDetalhe={}){
 texto=textoSolucaoPrescricaoP6(texto)
 if(/^Dieta\b/i.test(texto))return texto.toLocaleUpperCase('pt-BR')
 detalhe=separarAdministracao(detalhesPrescricaoP6(texto,detalhe))
 const normal=(v:string)=>v.toLocaleUpperCase('pt-BR').replace(/[\s-]+/g,'')
 const medida=/\b\d+(?:[.,]\d+)?\s*(?:MCG|µG|MG|NG|G|UI|U\.?I\.?|MEQ|MMOL|%)(?:\s*\/\s*(?:\d+(?:[.,]\d+)?\s*)?(?:ML|KG|MIN|H|MG|G|UI))?/i
 const selecionada=sugestaoApresentacao(texto)
 let nome=nomeNaPrevia(texto)
 const jaTemDose=medida.test(nome)
 const dose=detalhe.dose?.trim()||(/\b(?:HEPARINA|HNF)\b/i.test(texto)?'':((detalhe.apresentacao||selecionada?.apresentacao||'').match(medida)?.[0]||''))
 if(dose&&!jaTemDose)nome+=' '+dose
 const unidade=(detalhe.unidade||unidadeApresentacao(detalhe.apresentacao||selecionada?.apresentacao||'')).replace(/-/g,' ')
 const via=VIA_SIGLA[detalhe.via||'']||detalhe.via||''
 const qtd=detalhe.quantidade?[detalhe.quantidade,unidade].filter(Boolean).join(' '):''
 const viaNoNome=via&&new RegExp('\\b'+via.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i').test(nome)
 let diluicao=detalhe.diluicao?.trim()||''
 if(via)diluicao=diluicao.replace(new RegExp('\\s+'+via.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$','i'),'')
 if(diluicao&&!/^SEM DILUI/i.test(diluicao))diluicao='+ '+diluicao.replace(/^\+\s*/,'')
 const partes=[qtd&&(!unidade||!normal(nome).includes(normal(qtd)))?qtd:'',diluicao&&!normal(nome).includes(normal(diluicao))?diluicao:'',via&&!viaNoNome?via:'',detalhe.aprazamento&&!normal(nome).includes(normal(detalhe.aprazamento))?detalhe.aprazamento:''].filter(Boolean)
 const modos=[detalhe.modoAdministracao].filter((v):v is string=>!!v?.trim()).filter((v,i,a)=>a.indexOf(v)===i&&!normal(nome).includes(normal(v)))
 const instrucoes=[partes.join(' '),...modos].filter(Boolean).join(', ')
 return textoSolucaoPrescricaoP6([nome,instrucoes].filter(Boolean).join(', ')).toLocaleUpperCase('pt-BR')
}
function CompactoDetalhesPrescricao({detalhe,onChange,medicamento='',flags,onFlags,onConfirm,premium=false,setor='',onAplicarReferencia}:{detalhe:ResumoDetalhe;onChange:(campo:ResumoCampo,valor:string)=>void;medicamento?:string;flags?:{sos?:boolean;acm?:boolean};onFlags?:(tipo:'sos'|'acm',valor:boolean)=>void;onConfirm?:()=>void;premium?:boolean;setor?:string;onAplicarReferencia?:(ref:ReferenciaDoseP6)=>void}){
 const modoAdministracaoId=useId()
 const confirmarAtual=useRef(onConfirm);confirmarAtual.current=onConfirm
 detalhe=separarAdministracao(detalhe)
 const via=VIA_SIGLA[detalhe.via||'']||detalhe.via||''
 const condicionais=[flags?.sos&&'SOS',flags?.acm&&'ACM'].filter(Boolean) as string[]
 const horario=condicionais.length===1&&!detalhe.aprazamento?condicionais[0]:[detalhe.aprazamento,...condicionais].filter(Boolean).join(' · ')
 const mudarHorario=(valor:string)=>{
  const condicional=valor==='SOS'||valor==='ACM'
  onChange('aprazamento',condicional&&onFlags?'':valor)
  onFlags?.('sos',valor==='SOS');onFlags?.('acm',valor==='ACM')
 }
 const campo='uppercase h-7 min-w-0 rounded border bg-background px-1 text-[10px] font-normal'
 return <div className="p6-prescricao-detalhes mt-1 flex w-full min-w-0 max-w-full flex-wrap items-end gap-2 uppercase border-t border-current/15 pt-1 text-[10px] text-black dark:text-white [&_input]:text-black [&_select]:text-black [&_textarea]:text-black [&_input]:dark:text-white [&_select]:dark:text-white [&_textarea]:dark:text-white">
  <div className="p6-rx-administracao">
  <label className="p6-rx-quantidade flex w-12 flex-col font-semibold">Qtd.<QuantidadeInput label="Quantidade" value={detalhe.quantidade||''} onChange={v=>onChange('quantidade',v)}/></label>
  <label className="p6-rx-unidade flex min-w-24 flex-1 flex-col font-semibold">UNIDADE<select aria-label="Unidade: ampola, comprimido e outras" className={campo} value={detalhe.unidade||unidadeApresentacao(detalhe.apresentacao||'')} onChange={e=>onChange('unidade',e.target.value)}><option value="">Selecionar</option>{APRESENTACOES_PRESCRICAO.map(x=><option key={x} value={x}>{x.toLocaleUpperCase('pt-BR')}</option>)}<option value="mL">ML</option><option value="Unidade">UNIDADE</option><option value="UI">UI (INSULINA)</option></select></label>
  <label className="p6-rx-diluicao flex min-w-24 flex-[2] flex-col font-semibold">DILUIÇÃO<EntradaPrescricaoFluida aria-label="Diluição" className={campo} value={detalhe.diluicao||''} onValueChange={v=>onChange('diluicao',v)} placeholder="+ 250 ML SF"/></label>
  <label className="flex min-w-20 flex-1 flex-col font-semibold">Horário<select aria-label="Horário" className={campo} value={horario} onChange={e=>mudarHorario(e.target.value)}>{horario&&!HORARIOS_RESUMO.includes(horario)&&<option value={horario}>{horario.replace(/ACM/g,'A critério médico')}</option>}{HORARIOS_RESUMO.map(x=><option key={x} value={x}>{x==='ACM'?'A critério médico':x||'—'}</option>)}</select></label>
  <label className="flex w-20 flex-col font-semibold">Via<select aria-label="Via" className={campo} value={via} onChange={e=>onChange('via',e.target.value)}>{via&&!VIAS_RESUMO.some(([v])=>v===via)&&<option value={via}>{via} — conferir</option>}{VIAS_RESUMO.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>

  </div>
  <div className="p6-rx-apresentacao-modo">
  <div className="p6-rx-apresentacao w-full"><EscolherApresentacao medicamento={medicamento} valor={detalhe.apresentacao||''} onChange={v=>onChange('apresentacao',v)} indice={0}/></div>
  <div className="p6-rx-modo w-full min-w-0"><label className="p6-rx-modo-titulo" htmlFor={modoAdministracaoId}>MODO DE ADMINISTRAÇÃO</label><AreaPrescricaoFluida id={modoAdministracaoId} rows={1} aria-label="Modo de administração" className={campo+' h-auto min-h-7 resize-y whitespace-pre-wrap'} value={detalhe.modoAdministracao||''} onValueChange={v=>onChange('modoAdministracao',v)} placeholder="VELOCIDADE, CONDIÇÃO DE USO E ORIENTAÇÕES"/>{onConfirm&&<button type="button" data-p6-acao="principal" aria-label="Confirmar e fechar edição da medicação" title="Confirmar e fechar edição" className="p6-prescricao-confirmar shrink-0 rounded border border-primary bg-primary px-3 font-bold text-primary-foreground" onClick={()=>{flushSync(()=>sincronizarCamposTexto());confirmarAtual.current?.()}}>✓</button>}</div>

  </div>

  {detalhe.textoOriginal&&<p className="w-full text-muted-foreground">Posologia importada: {detalhe.dose||'não identificada'}. <span>{detalhe.revisaoImportacao}</span></p>}
 </div>
}




export function LinhasPrescricaoResumoLeitosP6({s,hoje,onRenal}:{s:LeitoState;hoje:string;onRenal:(texto:string)=>void}){
 const itens=ordenarPrescricaoSOS(prescricaoVisualAtual(s).filter(i=>i.texto.trim()&&!itemPrescricaoSOS(i,s)&&!itemPrescricaoCuidadoP6(i)),s)
 if(!itens.length)return <p>Sem medicações na prescrição</p>
 return <ol className="flex flex-col gap-0.5" aria-label="Itens da prescrição no resumo">{itens.map((item,i)=>{
  const nome=item.sourceText?(s.prescEditados?.[item.sourceText]||item.texto):(s.prescManual[item.index??i]||item.texto)
  const d=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:s.prescManualDetalhes?.[String(item.index)]
  const cuidado=itemPrescricaoCuidadoP6(item),hemo=identificarHemocomponenteP6(nome),sos=itemPrescricaoSOS(item,s)
  const texto=cuidado?[nome.replace(/^CUIDADOS?\s*:\s*/i,''),d?.aprazamento,d?.modoAdministracao].filter(Boolean).join(' · '):formatarLinhaCardPrescricao(nome,d)
  return <li key={item.sourceText||'manual-'+item.index} className={classeCardPrescricao(i,sos,cuidado)}><span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i+1}.</span><span className="min-w-0 flex-1 whitespace-pre-wrap break-words uppercase">{texto}<DataAntibioticoPrescricaoP6 s={s} texto={item.sourceText||nome} hoje={hoje}/>{sos&&<b className="ml-1">SOS</b>}</span>{hemo&&<InformacoesHemocomponente produto={hemo}/>} {identificarAtbRenal(nome)&&<button type="button" className="p6-atb-ajuste-renal rounded !border-0 !shadow-none px-1 text-amber-800" onClick={()=>onRenal(nome)} data-p6-acao="secundaria">Dose e ajuste renal</button>}</li>
 })}</ol>
}

function marcadoresAcrescimoP6(texto:string,flags?:{sos?:boolean;acm?:boolean}){
 return {sos:/\b(?:SOS|SN|S\s*\/\s*N|SE NECESS[ÁA]RIO)\b/i.test(texto),acm:/\bACM\b|A CRIT[ÉE]RIO M[ÉE]DICO/i.test(texto),...flags}
}
function linhaAcrescimoP6(texto:string,index:number,registro:AcrescimoPrescricaoP6){
 const detalhe=detalhesPrescricaoP6(texto,registro.detalhes?.[String(index)])
 const flags=marcadoresAcrescimoP6(texto,registro.marcadores?.[String(index)])
 return [formatarLinhaCardPrescricao(texto,detalhe),flags?.sos?'SOS':'',flags?.acm?'ACM':''].filter(Boolean).join(' ')
}

function ItemAcrescimoPrescricaoP6({texto,index,detalhe,flags,onTexto,onDetalhe,onFlags,onRemover,premium,setor,nomes,onReferencia,dados,adicionais,aberto,onAbrir,onFechar}:{
 texto:string;index:number;detalhe:ResumoDetalhe;flags?:{sos?:boolean;acm?:boolean}
 onTexto:(texto:string,apresentacao?:string)=>void
 onDetalhe:(campo:ResumoCampo,valor:string)=>void
 onFlags:(tipo:'sos'|'acm',valor:boolean)=>void
 onRemover:()=>void;premium:boolean;setor:string;dados:LeitoState;adicionais:string[]
 nomes:ReturnType<typeof useNomesIndicacoesP6>
 onReferencia:(referencia:ReferenciaDoseP6)=>void
 aberto:boolean;onAbrir:()=>boolean;onFechar:()=>void
}){
 const [editando,setEditando]=useState(false)
 const detalhes=detalhesPrescricaoP6(texto,detalhe)
 flags=marcadoresAcrescimoP6(texto,flags)
 const editar=()=>{if(onAbrir())setEditando(true)}
 const confirmar=()=>{onTexto(texto.toLocaleUpperCase('pt-BR'));setEditando(false);onFechar()}
 return <li className={classeCardPrescricao(index,!!flags?.sos)+' p6-prescricao-manual-item'}>
  <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{index+1}.</span>
  <div className={aberto&&editando?'min-w-[130px] flex-[1_1_180px]':'min-w-0 flex-1'}>
   {texto.trim()&&!(aberto&&editando)?<button type="button" aria-expanded={aberto} className="w-full min-w-0 whitespace-pre-wrap break-words text-left text-[10px] font-medium" onClick={editar}>{formatarLinhaCardPrescricao(texto,detalhes)}{flags?.sos&&<b className="ml-1 font-bold text-blue-950 dark:text-blue-100">SOS</b>}{flags?.acm&&<b className="ml-1">ACM</b>}</button>:<AutoCompleteInput confirmarAoPausar={false} value={texto} onChange={valor=>{
    if(!aberto&&!onAbrir())return
    const escolhida=sugestaoApresentacao(valor)
    onTexto(escolhida?.medicamento.toLocaleUpperCase('pt-BR')||valor,escolhida?.apresentacao)
    setEditando(!escolhida)
   }} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione a medicação ou escreva livremente" ariaLabel={'Medicação acrescentada '+(index+1)}/>}
  </div>

  {texto.trim()&&<button data-p6-x type="button" aria-label={'Remover acréscimo '+texto} title="Remover medicamento" className="p6-prescricao-acao-item inline-grid size-7 shrink-0 place-items-center rounded border border-destructive/40 text-xs font-bold text-destructive" onClick={onRemover} data-p6-acao="remover">×</button>}
  {texto.trim()&&<AlertasMedicacaoPrescricaoP6 s={dados} texto={texto} detalhe={detalhes} setor={setor} adicionais={adicionais} aberto={aberto}/>} {texto.trim()&&aberto&&<CompactoDetalhesPrescricao medicamento={texto} detalhe={detalhes} flags={flags} onFlags={onFlags} onChange={onDetalhe} onConfirm={confirmar}/>}
  {texto.trim()&&aberto&&premium&&<DoseEspecificaPrescricao medicamento={texto} setor={setor} apresentacao={detalhes.apresentacao||''} nomes={nomes} onAplicar={onReferencia}/>}
 </li>
}

const categoriasPrescricaoP6=['dieta','hidratacao','tev','lamg','atb'] as const
type CategoriaPrescricaoP6=typeof categoriasPrescricaoP6[number]

function useEditorLinhasPrescricaoP6(identidade:string){
 const [selecao,setSelecao]=useState<{identidade:string;chave:string}|null>(null)
 const [envios,setEnvios]=useState<{identidade:string;linhas:string[]}>({identidade,linhas:[]})
 const chave=selecao?.identidade===identidade?selecao.chave:null
 const enviando=envios.identidade===identidade?envios.linhas:[]
 const abrir=(proxima:string)=>{
  if(enviando.includes(proxima))return false
  setSelecao({identidade,chave:proxima})
  return true
 }
 const fechar=(linha?:string)=>setSelecao(atual=>atual?.identidade!==identidade||linha&&atual.chave!==linha?atual:null)
 const props=(linha:string)=>({
  aberto:chave===linha,
  onAbrir:()=>abrir(linha),
  onFechar:()=>fechar(linha),
  onEnviando:(valor:boolean)=>setEnvios(atual=>{
   if(!valor&&atual.identidade!==identidade)return atual
   const outras=atual.identidade===identidade?atual.linhas.filter(l=>l!==linha):[]
   return {identidade,linhas:valor?[...outras,linha]:outras}
  }),
 })
 // Manter a linha montada até a confirmação, mesmo com outro editor aberto.
 const pendentes=categoriasPrescricaoP6.filter(c=>chave==='base-'+c||enviando.includes('base-'+c))
 return {chave,abrir,fechar,props,pendentes}
}

type EditorLinhasPrescricaoP6=ReturnType<typeof useEditorLinhasPrescricaoP6>
const rotulosBaseP6={dieta:'DIETA',hidratacao:'HIDRATAÇÃO',tev:'PROFILAXIA DE TEV',lamg:'PROFILAXIA DE LAMG',atb:'ANTIMICROBIANOS'}
type ItemBaseP6={texto:string;sourceText?:string;index?:number}
function categoriaItemPrescricaoP6(s:LeitoState,item:ItemBaseP6):CategoriaPrescricaoP6|undefined{
 const linha=item.sourceText??(item.index!==undefined?s.prescManual[item.index]:item.texto)??''
 if(/^Dieta\b/i.test(linha)&&s.dietaVia)return 'dieta'
 if(/^Hidrata[çc][aã]o\b/i.test(linha)&&(s.hidroVia||s.restricaoHidrica))return 'hidratacao'
 const p=lerProfilaxiaPrescrita(linha)
 if(s.tevSim&&s.tevTxt&&((p?.campo==='tevTxt'&&p.nome===nomeProfilaxiaAtual(s.tevTxt,'tev'))||linha===nomeProfilaxiaAtual(s.tevTxt,'tev')))return 'tev'
 if(s.lamgSim&&s.lamgTxt&&((p?.campo==='lamgTxt'&&p.nome===nomeProfilaxiaAtual(s.lamgTxt,'lamg'))||linha===nomeProfilaxiaAtual(s.lamgTxt,'lamg')))return 'lamg'
 const atb=antibioticoNoInicioP6(linha)
 if(s.atbSim&&atb&&!atb.abreviaturaAmbigua&&s.atbs.some(a=>nomeAntibioticoCardP6(a.nome)===atb.nome))return 'atb'
 return undefined
}
function categoriaResolvidaPrescricaoP6(s:LeitoState,c:CategoriaPrescricaoP6){
 if(c==='dieta')return !!s.dietaVia
 if(c==='hidratacao')return !!s.hidroVia||!!s.restricaoHidrica||!!s.confirmacoes?.hidro
 if(c==='tev')return s.tevSim||!!s.confirmacoes?.tev
 if(c==='lamg')return s.lamgSim||!!s.confirmacoes?.lamg
 return s.atbSim||!!s.confirmacoes?.atb||s.atbsPrev.some(a=>!!a.nome.trim())
}
function organizarLinhasPrescricaoP6<T extends ItemBaseP6>(s:LeitoState,itens:T[],pendentes:CategoriaPrescricaoP6[]=[]){
 const rows:{item:T|null;categoria?:CategoriaPrescricaoP6;primeiro?:boolean;numero:number}[]=[]
 for(const categoria of categoriasPrescricaoP6){
  const grupo=itens.filter(i=>categoriaItemPrescricaoP6(s,i)===categoria)
  if(pendentes.includes(categoria)){rows.push({item:null,categoria,primeiro:true,numero:rows.length+1});continue}
  if(!categoriaResolvidaPrescricaoP6(s,categoria))rows.push({item:null,categoria,primeiro:true,numero:rows.length+1})
  for(const [i,item] of grupo.entries())rows.push({item,categoria,primeiro:i===0,numero:rows.length+1})
 }
 for(const item of itens.filter(i=>!categoriaItemPrescricaoP6(s,i)))rows.push({item,numero:rows.length+1})
 return rows
}
function tituloBasePrescricaoP6(s:LeitoState,c:CategoriaPrescricaoP6){
 const rotulo=rotulosBaseP6[c]
 const titulo=(valor:string)=>rotulo+' · '+valor
 if(c==='dieta'||c==='hidratacao'){
  const linhas=linhasDietaHidratacao(s)
   .filter(x=>c==='dieta'?/^Dieta\b/i.test(x):/^Hidrata/i.test(x))
   .map(x=>x.replace(c==='dieta'?/^Dieta\b\s*:?\s*/i:/^Hidratação\b\s*:?\s*/i,''))
  if(linhas.length)return titulo(linhas.join(' · '))
  if(c==='hidratacao'&&s.confirmacoes?.hidro&&!s.hidroVia)return titulo('Não')
 }
 if(c==='tev'||c==='lamg'){
  const sim=c==='tev'?s.tevSim:s.lamgSim,txt=c==='tev'?s.tevTxt:s.lamgTxt
  if(sim&&txt)return titulo(nomeProfilaxiaAtual(txt,c))
  if(!sim&&s.confirmacoes?.[c])return titulo('Não')
 }
 if(c==='atb'){
  const atuais=s.atbSim?s.atbs.filter(a=>a.nome.trim()).length:0
  const previos=s.atbPrevSim?s.atbsPrev.filter(a=>a.nome.trim()).length:0
  if(atuais||previos||s.confirmacoes?.atb)return titulo(atuais+' '+(atuais===1?'atual':'atuais')+', '+previos+' '+(previos===1?'prévio':'prévios'))
 }
 return titulo('Selecionar')
}
function DataAntibioticoPrescricaoP6({s,texto,hoje}:{s:LeitoState;texto:string;hoje:string}){
 const reconhecido=antibioticoNoInicioP6(texto)
 if(!reconhecido||reconhecido.abreviaturaAmbigua||!s.atbSim)return null
 const atb=s.atbs.find(a=>nomeAntibioticoCardP6(a.nome)===reconhecido.nome)
 if(!atb?.data)return null
 const dias=diaAntibioticoP6(atb.data,hoje)
 return <span aria-label={'Início e dia do antimicrobiano '+reconhecido.nome} className="ml-1 text-[10px] font-semibold text-primary">({dias!==null&&dias>=0?'D'+dias+' · ':''}{atb.data.split('-').reverse().join('/')})</span>
}
type ItemExclusaoPrescricaoP6={texto:string;index?:number;sourceText?:string}
function assinaturaExclusaoPrescricaoP6(s:LeitoState,item:ItemExclusaoPrescricaoP6){
 const atual=prescricaoVisualAtual(s).find(i=>item.sourceText?i.sourceText===item.sourceText:i.index===item.index)
 if(!atual)return ''
 const chave=item.sourceText??String(item.index),detalhes=item.sourceText?s.prescEditadosDetalhes?.[chave]:s.prescManualDetalhes?.[chave]
 return JSON.stringify([atual.texto,detalhes||{}])
}
type PropsBaseP6=Pick<SectionProps,'setor'|'s'|'set'|'update'|'hoje'|'confirmarSalvamento'>
const ATB_PRIORITARIOS_PRESCRICAO_P6=['Ceftriaxona','Metronidazol']
function SeletorBasePrescricaoP6({setor,s,set,update,hoje,confirmarSalvamento,categoria,onPrevios}:{categoria:CategoriaPrescricaoP6;onPrevios?:(aberto:boolean)=>void}&PropsBaseP6){
 const [novo,setNovo]=useState('')
 const [dataNovo,setDataNovo]=useState(hoje)
 const [adicionando,setAdicionando]=useState(false)
 const [previos,setPrevios]=useState(false)
 const {aliases}=useDicionarioClinicoP6(categoria==='atb')
 const catalogoAtb=[...ATB_PRIORITARIOS_PRESCRICAO_P6,...new Set([...ANTIMICROBIANOS,...sinonimosAntiP6.map(([nome])=>nome),...nomesCadastradosP6('ANTIBIOTICOS',aliases)].filter(n=>!ATB_PRIORITARIOS_PRESCRICAO_P6.some(p=>normalizarChecagem(p)===normalizarChecagem(n))))]
 if(categoria==='dieta')return <DietaHidratacao s={s} set={set} parte="dieta" prescricao/>
 if(categoria==='hidratacao')return <DietaHidratacao s={s} set={set} parte="hidratacao" prescricao/>
 if(categoria==='tev'||categoria==='lamg'){
  const ativa=categoria==='tev'?s.tevSim:s.lamgSim
  const selecionada=ativa?nomeProfilaxiaAtual(categoria==='tev'?s.tevTxt:s.lamgTxt,categoria):s.confirmacoes?.[categoria]?'__nao__':''
  const opcoes=categoria==='tev'?['Enoxaparina','Heparina não fracionada']:['Omeprazol','Pantoprazol','Famotidina']
  const escolher=(nome:string)=>{if(!nome)return;const sim=nome!=='__nao__';update(st=>{
   const confirmacoes={...st.confirmacoes,[categoria]:true}
   if(categoria==='tev')return sim?{...st,tevSim:true,tevTxt:nome,confirmacoes,prescOcultos:(st.prescOcultos||[]).filter(x=>nomeProfilaxiaAtual(x,'tev')!==nome)}:{...st,tevSim:false,confirmacoes}
   return {...(sim?atualizarLamgPrescricao(st,true,nome):atualizarLamgPrescricao(st,false)),confirmacoes}
  })}
  return <div className="w-full space-y-1 text-xs"><label className="flex flex-col gap-1 font-semibold">{rotulosBaseP6[categoria]}<select aria-label={rotulosBaseP6[categoria]} className="w-full rounded border bg-background px-2 py-1 text-black dark:text-white" value={selecionada} onChange={e=>escolher(e.target.value)}>
   <option value="" disabled>Selecionar medicação</option><option value="__nao__">Não</option>
   {selecionada&&selecionada!=='__nao__'&&!opcoes.includes(selecionada)&&<option value={selecionada}>{selecionada}</option>}
   {opcoes.map(n=><option key={n}>{n}</option>)}
  </select></label>{selecionada==='__nao__'&&<p className="text-muted-foreground">A seleção clínica não exclui ordens manuais já existentes; confira a lista.</p>}</div>
 }
 const sim=s.atbSim,confirmado=sim||s.confirmacoes?.atb
 const mudar=(valor:boolean,limpar=false)=>update(st=>{
  const next={...st,atbSim:valor,confirmacoes:{...st.confirmacoes,atb:!limpar}}
  return valor?reincluirAntibioticosPrescricaoP6(next,next.atbs.map(a=>a.nome)):next
 })
 const nomeNovo=somenteNomeAntibioticoP6(novo)||nomeCadastradoP6('ANTIBIOTICOS',novo,aliases)
 const adicionar=()=>{if(!nomeNovo||previos)return
  update(st=>reincluirAntibioticosPrescricaoP6({...st,atbSim:true,confirmacoes:{...st.confirmacoes,atb:true},atbs:st.atbs.some(a=>nomeAntibioticoCardP6(a.nome)===nomeNovo)?st.atbs:[...st.atbs.filter(a=>a.nome.trim()),{...emptyAtb(),nome:nomeNovo,data:dataNovo}]},[nomeNovo]))
  setNovo('');setDataNovo(hoje);setAdicionando(false)
 }
 const alternarPrevios=()=>{setPrevios(!previos);setAdicionando(false);onPrevios?.(!previos)}
 return <div className="p6-atb-seletor w-full space-y-2 text-xs" data-p6-frame="none">
  {!previos&&<>
   <div className="flex items-center gap-1"><span className="flex-1 font-semibold">Antimicrobianos atuais</span>{[true,false].map(v=><button type="button" key={String(v)} aria-pressed={!!confirmado&&sim===v} className={'rounded border px-3 py-1 '+(confirmado&&sim===v?'bg-primary text-primary-foreground':'bg-card')} onClick={()=>mudar(confirmado&&sim===v?false:v,!!confirmado&&sim===v)}>{v?'SIM':'NÃO'}</button>)}</div>
   {antibioticosAusentesDaPrescricaoP6(s).length>0&&<p className="p6-atb-aviso text-muted-foreground">Há antimicrobianos fora da prescrição. Confira a lista.</p>}
   {sim&&<>
    <RegistrosAntibioticosP6 pediatria={setor==='Pediatria'} s={s} update={update} confirmarSalvamento={confirmarSalvamento} mostrarVazios={false}/>
    <div className="flex justify-center" data-p6-acoes="linha"><button type="button" aria-expanded={adicionando} className="rounded border border-primary px-4 py-2 font-semibold" onClick={()=>setAdicionando(v=>!v)} data-p6-acao="incluir">+ Adicionar antimicrobiano</button></div>
    {adicionando&&<div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,auto)_auto] items-end gap-1">
     <div className="min-w-0"><AutoCompleteInput autoFocus sugestoesIniciais={ATB_PRIORITARIOS_PRESCRICAO_P6} confirmarAoPausar={false} value={novo} onChange={setNovo} options={catalogoAtb} placeholder="Selecionar antimicrobiano" ariaLabel="Selecionar antimicrobiano"/></div>
     <label className="flex min-w-0 flex-col text-[10px]">Início / D1<input aria-label="Data de início do novo antimicrobiano" type="date" value={dataNovo} onChange={e=>setDataNovo(e.target.value)} className="h-10 min-w-0 max-w-full rounded border bg-background px-1"/></label>
     <button type="button" aria-label="Adicionar antimicrobiano selecionado" disabled={!nomeNovo} className="h-10 rounded border px-2 disabled:opacity-40" onClick={adicionar} data-p6-acao="incluir">Adicionar</button>
    </div>}
   </>}
   {!sim&&confirmado&&<p className="text-muted-foreground">A seleção clínica não exclui ordens manuais já existentes; confira a lista.</p>}
  </>}
  <button type="button" className={(previos?'':'p6-atb-previos-titulo ')+'rounded border px-3 py-1 font-semibold'} aria-expanded={previos} onClick={alternarPrevios}>{previos?'Voltar aos antimicrobianos atuais':'Antimicrobianos prévios'}</button>
  {previos&&<ProfilaxiasAtb s={s} set={set} update={update} hoje={hoje} confirmarSalvamento={confirmarSalvamento} part="atb-previo" prescricao/>}
 </div>
}
function AntibioticosPorQuantidadePrescricaoP6({s,update,setor,edicoes}:{edicoes:EdicoesAtbP6;setor?:string;s:LeitoState;update:PropsBaseP6['update']}){
 const [painel,setPainel]=useState<'atuais'|'previos'|null>(null)
 const [selecionados,setSelecionados]=useState<Set<number>|null>(null)
 const [revisando,setRevisando]=useState(false)
 const [ciente,setCiente]=useState(false)
 const [aviso,setAviso]=useState('')
 const estadoAntesDeMover=useRef<LeitoState['atbs']>([])
 const nomeados=s.atbSim?s.atbs.flatMap((a,indice)=>a.nome.trim()?[{atb:a,indice}]:[]):[]
 const quantidade=s.atbSim?s.atbs.length:0
 const fecharMovimento=()=>{setSelecionados(null);setRevisando(false);setCiente(false);setAviso('')}
 const alternar=(aberto:'atuais'|'previos')=>{
  const seguinte=painel===aberto?null:aberto
  setPainel(seguinte);fecharMovimento()
 }
 const mudarQuantidade=(valor:string)=>{
  const n=Number(valor)
  // Retirar primeiro as vagas vazias, sem descartar uma linha já digitada.
  const ordenado=n<quantidade?{...s,atbs:[...s.atbs].sort((a,b)=>Number(!!(b.nome.trim()||edicoes.get(b)?.nome.trim()))-Number(!!(a.nome.trim()||edicoes.get(a)?.nome.trim())))}:s
  const plano=ajustarQuantidadeAntibioticosPrescricaoP6(ordenado,n)
  setAviso(plano.erro||'')
  if(!plano.erro)update(()=>plano.estado)
 }
 const iniciarMovimento=()=>{
  const {estado,erro}=prepararEdicoesAtbP6(s,edicoes)
  if(erro||estado.atbs.some(a=>!a.nome.trim())){setAviso(erro||'Preencha os nomes ou reduza a quantidade antes de mover.');return}
  update(()=>estado)
  edicoes.clear()
  estadoAntesDeMover.current=estado.atbs.map(a=>({...a}))
  fecharMovimento();setSelecionados(new Set())
 }
 const confirmarMovimento=()=>{
  if(!revisando||!ciente||!selecionados?.size)return
  const alvos=[...selecionados].map(indice=>({indice,original:estadoAntesDeMover.current[indice]}))
  const plano=moverAntibioticosParaPreviosEmLoteP6(s,alvos)
  if(plano.erro){setAviso(plano.erro);return}
  update(atual=>moverAntibioticosParaPreviosEmLoteP6(atual,alvos).estado)
  fecharMovimento();setAviso('Movidos no rascunho. Use Salvar para salvar as alterações na prescrição.')
 }
 const titulo='p6-atb-aba-p6 block w-full rounded border border-primary/40 px-2 py-1 text-left font-semibold'
 return <div className="p6-atb-prescricao-compacto w-full min-w-0 space-y-2 text-xs" data-p6-frame="none">
  <button type="button" className={titulo} aria-expanded={painel==='atuais'} onClick={()=>alternar('atuais')}>Antimicrobianos atuais{nomeados.length?' · '+nomeados.length:''}</button>
  {painel==='atuais'&&<section aria-label="Antimicrobianos atuais" className="w-full min-w-0 space-y-2 rounded border border-primary/40 p-2">
   <div className="flex justify-end">
    <label className="flex flex-wrap items-center justify-end gap-2 font-semibold">Número de antimicrobianos<select aria-label="Número de antimicrobianos atuais" className="rounded border bg-background px-2 py-1" value={s.atbSim||s.confirmacoes?.atb?quantidade:""} disabled={!!selecionados} onChange={e=>mudarQuantidade(e.target.value)}>
     <option value="" disabled>Selecionar</option>
     {Array.from({length:Math.max(8,quantidade)+1},(_,n)=><option key={n} value={n} disabled={n<nomeados.length}>{n}</option>)}
    </select></label>
   </div>
   {selecionados?<fieldset className="p6-atb-selecao-mover min-w-0 space-y-2 rounded border p-2">
    <legend className="px-1 font-semibold">Selecione os antimicrobianos que deseja mover</legend>
    <div role="group" aria-label="Antimicrobianos para mover" className="flex flex-wrap justify-end gap-1.5">
     {estadoAntesDeMover.current.map((atb,indice)=><button key={indice} type="button" aria-pressed={selecionados.has(indice)} disabled={revisando} className="p6-atb-escolha max-w-full rounded border px-2 py-1 font-semibold" onClick={()=>setSelecionados(atual=>{const n=new Set(atual);if(n.has(indice))n.delete(indice);else n.add(indice);return n})}>{nomeAntibioticoCardP6(atb.nome)}</button>)}
    </div>
    {revisando&&<div className="space-y-1 rounded border border-amber-500 p-2" aria-label="Revisar movimento de antimicrobianos">
     <p role="status">Mover para prévios: {estadoAntesDeMover.current.filter((_,i)=>selecionados.has(i)).map(a=>nomeAntibioticoCardP6(a.nome)).join(', ')}. Eles deixarão de constar como atuais após salvar a prescrição.</p>
     <label className="flex items-start justify-end gap-2"><input type="checkbox" checked={ciente} onChange={e=>setCiente(e.target.checked)}/> Confirmo os antimicrobianos listados</label>
    </div>}
    <div className="flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1" onClick={()=>{if(revisando){setRevisando(false);setCiente(false);setAviso('')}else fecharMovimento()}} data-p6-acao="cancelar">{revisando?'Voltar à seleção':'Cancelar'}</button>
     {revisando?<button type="button" className="p6-acao-azul rounded border px-2 py-1 font-semibold" disabled={!ciente} onClick={confirmarMovimento} data-p6-acao="principal">Mover selecionados</button>:<button type="button" className="rounded border border-primary px-2 py-1 font-semibold" disabled={!selecionados.size} onClick={()=>{setCiente(false);setRevisando(true)}} data-p6-acao="principal">Confirmar seleção</button>}
    </div>
   </fieldset>:<RegistrosAntibioticosP6 pediatria={setor==='Pediatria'} s={s} update={update} compacto edicoes={edicoes}/>}
   {nomeados.length>0&&!selecionados&&<div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="p6-atb-mover-lote ml-auto rounded border border-primary px-3 py-1 font-semibold" onClick={iniciarMovimento} data-p6-acao="secundaria">Mover para prévios</button></div>}
   {aviso&&<p role="status">{aviso}</p>}
  </section>}
  <button type="button" className={titulo+' p6-atb-previos-titulo'} aria-expanded={painel==='previos'} onClick={()=>alternar('previos')}>Antimicrobianos prévios</button>
  {painel==='previos'&&<section aria-label="Antimicrobianos prévios" className="w-full min-w-0 space-y-2 rounded border border-primary/40 bg-primary/5 p-2">
   {s.atbPrevSim&&<RegistrosAntibioticosP6 s={s} update={update} previos compacto edicoes={edicoes}/>}
   <div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded border px-2 py-1" onClick={()=>update(atual=>({...atual,atbPrevSim:true,confirmacoes:{...atual.confirmacoes,atbPrev:true},atbsPrev:atual.atbsPrev.some(a=>!a.nome.trim()&&!edicoes.get(a)?.nome.trim())?atual.atbsPrev:[...atual.atbsPrev,emptyAtb()]}))} data-p6-acao="incluir">+ Adicionar antimicrobiano prévio</button></div>
  </section>}
 </div>
}

export function GestaoAntibioticosPrescricaoP6(props:PropsBaseP6){return <SeletorBasePrescricaoP6 {...props} categoria="atb"/>}

function SelecoesAcimaPrescricaoP6({editor,...props}:PropsBaseP6&{editor:EditorLinhasPrescricaoP6}){
 const resolvidas=categoriasPrescricaoP6.filter(c=>editor.chave==='selecao-'+c||(!editor.pendentes.includes(c)&&categoriaResolvidaPrescricaoP6(props.s,c)))
 if(!resolvidas.length)return null
 return <div aria-label="Seleções da prescrição" className="p6-prescricao-selecoes mb-2 space-y-1">{resolvidas.map(c=><LinhaBasePrescricaoP6 key={c} {...props} {...editor.props('selecao-'+c)} categoria={c}/>)}</div>
}
function LinhaBasePrescricaoP6({setor,categoria,numero,s,update,hoje,confirmarSalvamento,aberto,onAbrir,onFechar,onEnviando}:{categoria:CategoriaPrescricaoP6;numero?:number}&PropsBaseP6&ReturnType<EditorLinhasPrescricaoP6['props']>){
 const [rascunho,setRascunho]=useState(s),[ocupado,setOcupado]=useState(false),[erro,setErro]=useState('')
 const edicoesAtb=useRef<EdicoesAtbP6>(new Map())
 const base=useRef(s),atual=useRef(s),montado=useRef(true),ocupadoRef=useRef(false)
 const identidade=identidadeCondutas(0,'',s),identidadeAtual=useRef(identidade);identidadeAtual.current=identidade
 useEffect(()=>{montado.current=true;return()=>{montado.current=false}},[])
 const mudar=(fn:(st:LeitoState)=>LeitoState)=>{atual.current=fn(atual.current);setRascunho(atual.current)}
 const fechar=()=>{if(ocupadoRef.current)return;setErro('');onFechar()}
 const alternar=()=>{
  if(aberto){fechar();return}
  if(!onAbrir())return
  if(erro&&identidadeCondutas(0,'',base.current)===identidade)return
  edicoesAtb.current.clear();base.current=s;atual.current=s;setRascunho(s);setErro('')
 }
 const confirmar=async()=>{
  if(ocupadoRef.current)return
  flushSync(sincronizarCamposTexto)
  const plano=categoria==='atb'?prepararEdicoesAtbP6(atual.current,edicoesAtb.current):{estado:atual.current,erro:''}
  if(plano.erro){setErro(plano.erro);return}
  let draft=plano.estado
  if(categoria==='atb'&&draft.atbPrevSim&&draft.atbsPrev.some(a=>!a.nome.trim())){
   // Descartar somente vagas novas totalmente vazias, nunca um registro ou uma data digitada.
   const previos=draft.atbsPrev.filter(a=>a.nome.trim()||a.data||a.fim||(base.current.atbPrevSim&&base.current.atbsPrev.includes(a)))
   if(!previos.length&&!base.current.atbPrevSim){
    draft={...draft,atbPrevSim:false,atbsPrev:base.current.atbsPrev,confirmacoes:{...draft.confirmacoes,atbPrev:base.current.confirmacoes?.atbPrev??false}}
   }else if(previos.length)draft={...draft,atbsPrev:previos}
  }
  if(!categoriaResolvidaPrescricaoP6(draft,categoria)||
   categoria==='tev'&&draft.tevSim&&!draft.tevTxt?.trim()||
   categoria==='lamg'&&draft.lamgSim&&!draft.lamgTxt?.trim()||
   categoria==='atb'&&draft.atbSim&&(!draft.atbs.length||draft.atbs.some(a=>!a.nome.trim()))){setErro(categoria==='atb'?'Preencha os nomes ou ajuste a quantidade antes de salvar.':'Selecione o item antes de confirmar.');return}
  if(categoria==='atb'&&draft.atbPrevSim&&draft.atbsPrev.some(a=>!a.nome.trim())&&(!base.current.atbPrevSim||!mesmoConteudo(draft.atbsPrev,base.current.atbsPrev))){
   setErro('Preencha o nome do antimicrobiano prévio.');return
  }
  const inicio=base.current,paciente=identidadeCondutas(0,'',inicio)
  let aplicado:LeitoState|undefined,antes:LeitoState|undefined
  ocupadoRef.current=true;onEnviando(true);setOcupado(true);setErro('')
  try{
   flushSync(()=>update(st=>{antes=st;aplicado=aplicarSelecaoPendenteP6(inicio,draft,st);return aplicado}))
   if(!aplicado)throw Error('Não foi possível incluir o item. Tente novamente.')
   const esperado=aplicado
   const ok=confirmarSalvamento?await confirmarSalvamento(banco=>selecaoConfirmadaP6(antes!,esperado,banco)):true
   if(!ok)throw Error('Inclusão não confirmada. Abra a linha para conferir o rascunho e tente novamente.')
   if(montado.current&&identidadeAtual.current===paciente)onFechar()
  }catch(e){
   if(aplicado&&antes)update(st=>desfazerSelecaoPendenteP6(antes!,aplicado!,st))
   if(montado.current&&identidadeAtual.current===paciente)setErro(e instanceof Error?e.message:'Falha na inclusão. Os dados digitados foram mantidos.')
  }finally{ocupadoRef.current=false;onEnviando(false);if(montado.current)setOcupado(false)}
 }
 const Caixa=numero===undefined?'div':'li'
 return <Caixa className={numero===undefined?'p6-prescricao-item flex min-w-0 flex-wrap items-center gap-1 rounded border p-2':classeCardPrescricao(numero-1)} data-selecao-prescricao={numero===undefined?categoria:undefined} data-inclusao-prescricao={numero===undefined?undefined:categoria}>
  {numero!==undefined&&<span className="w-5 shrink-0 text-right font-semibold tabular-nums">{numero}.</span>}
  <button type="button" disabled={ocupado} aria-expanded={aberto} data-p6-ui-keep="true" className="p6-prescricao-selecao-titulo min-w-0 flex-1 whitespace-pre-wrap break-words text-left text-[10px] font-medium uppercase" onClick={alternar}>{tituloBasePrescricaoP6(s,categoria)}</button>
  {!aberto&&ocupado&&<span role="status" className="text-xs font-semibold text-primary">Salvando…</span>}
  {!aberto&&erro&&<p role="alert" className="w-full text-xs text-destructive">{erro}</p>}
  {aberto&&<fieldset disabled={ocupado} data-p6-frame="none" className="w-full min-w-0 border-0 p-0 pt-1">
   {categoria==='atb'?<AntibioticosPorQuantidadePrescricaoP6 edicoes={edicoesAtb.current} setor={setor} s={rascunho} update={mudar}/>:<SeletorBasePrescricaoP6 s={rascunho} set={patch=>mudar(st=>({...st,...patch}))} update={mudar} hoje={hoje} categoria={categoria}/>}
   {erro&&<p role="alert" className="mt-1 text-destructive">{erro}</p>}
   <div className="p6-prescricao-inclusao-acoes mt-2 flex justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-1" onClick={fechar} data-p6-acao="cancelar">Cancelar</button><button type="button" className="p6-acao-azul rounded border border-primary bg-primary px-3 py-1 font-bold text-primary-foreground" onClick={()=>void confirmar()} data-p6-acao="principal">{categoria==='atb'?(ocupado?'Salvando…':'Salvar'):(ocupado?'Confirmando…':'Confirmar')}</button></div>
  </fieldset>}
 </Caixa>
}

function aplicarReferenciaDoseP6(s:LeitoState,source:string|undefined,index:number|undefined,referencia:ReferenciaDoseP6):LeitoState{
 const chave=source??(index===undefined?'':String(index))
 if(!chave||!source&&(index===undefined||!s.prescManual[index]?.trim()))return s
 const campo=source?'prescEditadosDetalhes':'prescManualDetalhes'
 const existentes=s[campo]||{}
 return {...s,[campo]:{...existentes,[chave]:{...separarAdministracao(existentes[chave]||{}),...referencia,dose:'',textoOriginal:undefined,revisaoImportacao:undefined,camposAdministracaoSeparados:true}}}
}

/** Versão compacta do tópico principal para o atalho Resumo por tópico. */
export function PrescricaoResumo(props:SectionProps){return <ConfirmacaoPrescricaoP6 identidade={identidadeCondutas(props.numero??0,props.setor||'',props.s)} numero={props.numero} setor={props.setor||''}><PrescricaoResumoConteudo {...props}/></ConfirmacaoPrescricaoP6>}
export function Prescricao(props:SectionProps){return <ConfirmacaoPrescricaoP6 identidade={identidadeCondutas(props.numero??0,props.setor||'',props.s)} numero={props.numero} setor={props.setor||''}><PrescricaoConteudo {...props}/></ConfirmacaoPrescricaoP6>}
function PrescricaoResumoConteudo({ s, set, update, confirmarSalvamento, hoje, numero, setor='', premium:premiumProp }: SectionProps) {
 const confirmarAcao=useConfirmacaoPrescricaoP6(),estadoExclusaoRef=useRef(s);estadoExclusaoRef.current=s
  const excluirItem=(item:Parameters<typeof removerItemPrescricao>[1],perguntar=true)=>{const assinatura=assinaturaExclusaoPrescricaoP6(s,item),acao=()=>{update(old=>removerItemPrescricao(old,item));editor.fechar();setEditando(null)};if(!perguntar){acao();return}confirmarAcao({titulo:'Confirmar exclusão de '+item.texto+'?',validar:()=>!!assinatura&&assinaturaExclusaoPrescricaoP6(estadoExclusaoRef.current,item)===assinatura,acao})}
  const acessoPremium=usePremium(),premium=premiumProp===true||acessoPremium
  const nomesIndicacoes=useNomesIndicacoesP6(premium&&!(Number(s.idade)>0&&Number(s.idade)<18),setor)
  const [renalResumo,setRenalResumo]=useState<string|null>(null)
  const editor=useEditorLinhasPrescricaoP6(identidadeCondutas(numero??0,setor,s))
  const [editando,setEditando]=useState<string|null>(null)
  const [salvando,setSalvando]=useState(false)
  const [status,setStatus]=useState('')
  useEffect(()=>{
    if(status!=='PRESCRIÇÃO SALVA')return
    const id=window.setTimeout(()=>setStatus(''),2500)
    return ()=>window.clearTimeout(id)
  },[status])
  const itens=ordenarPrescricaoSOS(prescricaoVisualAtual(s).filter(item=>item.texto?.trim()),s)
  const linhasBase=organizarLinhasPrescricaoP6(s,itens,editor.pendentes)

  const chaveItem=(item: {sourceText?:string; index?:number}, i:number)=>item.sourceText?'auto-'+item.sourceText:'manual-'+(item.index??i)
  const detalheItem=(item: {sourceText?:string; index?:number}, i:number):ResumoDetalhe => {
    const chave=item.sourceText ? item.sourceText : String(item.index ?? i)
    const texto=item.sourceText?(s.prescEditados?.[item.sourceText]||item.sourceText):(s.prescManual[item.index??i]||'');return detalhesPrescricaoP6(texto,(item.sourceText?s.prescEditadosDetalhes?.[chave]:s.prescManualDetalhes?.[chave])||{},contextoViaPrescricaoP6(s,texto),detalhesInfusaoPrescricaoP6(s,texto,item.sourceText))
  }
  const alterarTexto=(item: {sourceText?:string; index?:number}, valor:string)=>{
    const escolhida=sugestaoApresentacao(valor),nome=escolhida?.medicamento.toLocaleUpperCase('pt-BR')||valor
    if(escolhida)setEditando(null)
    update(old=>{
      const detalhes=escolhida?{...atualizarCampoPrescricaoP6(escolhida.medicamento,{},'apresentacao',escolhida.apresentacao,contextoViaPrescricaoP6(s,escolhida.medicamento))}:null
      if(item.sourceText)return {...old,prescEditados:{...(old.prescEditados||{}),[item.sourceText]:nome},prescEditadosDetalhes:{...old.prescEditadosDetalhes,[item.sourceText]:nome.trim().toUpperCase()===(old.prescEditados?.[item.sourceText]||item.sourceText).trim().toUpperCase()?old.prescEditadosDetalhes?.[item.sourceText]||{}:{}},...(detalhes?{prescEditadosDetalhes:{...(old.prescEditadosDetalhes||{}),[item.sourceText]:{...(nome.trim().toUpperCase()===(old.prescEditados?.[item.sourceText]||item.sourceText).trim().toUpperCase()?old.prescEditadosDetalhes?.[item.sourceText]:{}),...detalhes}}}:{})}
      if(item.index!==undefined)return {...sincronizarMedicamento(atualizarPrescricaoManual(old,old.prescManual.map((texto,index)=>index===item.index?nome:texto)),nome),...(detalhes?{prescManualDetalhes:{...(old.prescManualDetalhes||{}),[String(item.index)]:{...detalhes}}}:{})}
      return old
    })
  }
  const alterarDetalhe=(item: {sourceText?:string; index?:number}, i:number, campo:ResumoCampo, valor:string)=>update(old=>{
    if(!item.sourceText&&old.prescManual[item.index??i]!==s.prescManual[item.index??i]){window.alert('A lista da prescrição mudou em outro dispositivo. Confira a linha e repita a edição.');return old}
    const chave=item.sourceText ? item.sourceText : String(item.index ?? i)
    const origem=item.sourceText ? 'prescEditadosDetalhes' : 'prescManualDetalhes'
    const todos={...(old[origem]||{})} as Record<string,ResumoDetalhe>
    const texto=item.sourceText?(old.prescEditados?.[item.sourceText]||item.sourceText):(old.prescManual[item.index??i]||'');const atual=atualizarCampoInfusaoP6(old,texto,item.sourceText,todos[chave]||{},campo,valor)
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade&&!atual.unidade&&!atual.textoOriginal)delete todos[chave]
    else todos[chave]=atual
    return {...old,[origem]:todos}
  })
  // A apresentação já foi aplicada na edição; confirmar não deve recriar os detalhes.
  const concluirTexto=(item:{sourceText?:string;index?:number;texto:string})=>update(old=>{
    if(item.sourceText)return {...old,prescEditados:{...old.prescEditados,[item.sourceText]:(old.prescEditados?.[item.sourceText]||item.texto).toLocaleUpperCase('pt-BR')}}
    if(item.index!==undefined)return {...old,prescManual:old.prescManual.map((texto,i)=>i===item.index?texto.toLocaleUpperCase('pt-BR'):texto)}
    return old
  })
  const salvar=async()=>{
    if(salvando)return
    flushSync(sincronizarCamposTexto)
    const campos=(st:LeitoState)=>({
      itens:prescricaoVisualAtual(st),manuais:st.prescManualDetalhes,automaticos:st.prescEditadosDetalhes,
      marcadores:st.prescManualMarcadores,marcadoresAuto:st.prescEditadosMarcadores,
      antibioticos:st.atbs,ocultos:st.prescOcultos,editados:st.prescEditados
    })
    const esperado=campos(estadoExclusaoRef.current)
    setSalvando(true);setStatus('SALVANDO… VOCÊ PODE CONTINUAR EDITANDO.')
    try{
      const ok=await confirmarSalvamento?.(banco=>mesmoConteudo(campos(banco),esperado))
      const mudou=!mesmoConteudo(campos(estadoExclusaoRef.current),esperado)
      setStatus(!ok?'SALVAMENTO NÃO CONFIRMADO. CONFIRA A PRESCRIÇÃO E TENTE NOVAMENTE.':mudou?'VERSÃO ANTERIOR SALVA. HÁ NOVAS ALTERAÇÕES.':'PRESCRIÇÃO SALVA')
    }catch{setStatus('FALHA AO CONFIRMAR O SALVAMENTO.')}
    finally{setSalvando(false)}
  }
  return <div className="p6-prescricao-resumo space-y-1.5">{renalResumo&&<AjusteRenalAtbPopup fixo pediatria={setor==='Pediatria'} medicamento={renalResumo} dados={s} onClose={()=>setRenalResumo(null)}/>}
    <SelecoesAcimaPrescricaoP6 setor={setor} editor={editor} s={s} set={set} update={update} hoje={hoje} confirmarSalvamento={confirmarSalvamento}/><ol className="space-y-1">{linhasBase.map(({item,categoria,numero},i)=>{
      if(!item&&categoria)return <LinhaBasePrescricaoP6 setor={setor} key={categoria} categoria={categoria} numero={numero} s={s} set={set} update={update} hoje={hoje} confirmarSalvamento={confirmarSalvamento} {...editor.props('base-'+categoria)}/>
      if(!item)return null
      if(identificarHemocomponenteP6(item.texto)&&item.index!==undefined)return <LinhaHemocomponentePrescricaoP6 key={'hemo-'+item.index} {...editor.props(chaveItem(item,i))} s={s} update={update} index={item.index} numero={numero} onRemover={()=>excluirItem(item)} onCancelarNovo={()=>excluirItem(item,false)}/>
      if(itemPrescricaoCuidadoP6(item)&&item.index!==undefined)return <LinhaCuidadoPrescricaoP6 key={'cuidado-'+item.index} {...editor.props(chaveItem(item,i))} s={s} update={update} index={item.index} numero={numero} onRemover={()=>excluirItem(item)}/>
      const chave=chaveItem(item,i), detalhe=detalheItem(item,i), aberto=editor.chave===chave
      const editar=()=>{if(editor.abrir(chave))setEditando(chave)}
      return <li key={chave} className={classeCardPrescricao(i,itemPrescricaoSOS(item,s))}>
        <div className="flex w-full min-w-0 items-center gap-1">
          <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{numero}.</span>
          <div className="min-w-0 flex-1">
            <>{aberto&&editando===chave?<AutoCompleteInput confirmarAoPausar={false} value={item.texto} onChange={valor=>alterarTexto(item,valor)} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione medicamento e apresentação" ariaLabel={'Item de prescrição '+(i+1)}/>:<button type="button" aria-expanded={aberto} className="w-full min-w-0 whitespace-pre-wrap break-words text-left uppercase" onClick={editar}>{formatarLinhaCardPrescricao(item.texto,detalhe)}<DataAntibioticoPrescricaoP6 s={s} texto={item.sourceText||item.texto} hoje={hoje}/>{itemPrescricaoSOS(item,s)&&<b className="ml-1 font-bold text-blue-950 dark:text-blue-100">SOS</b>}</button>}</>
          </div>
          <button data-p6-x type="button" className="p6-prescricao-acao-item inline-grid size-7 shrink-0 place-items-center rounded border border-destructive/40 text-destructive" aria-label={'Remover '+item.texto} onClick={()=>excluirItem(item)} data-p6-acao="remover">×</button>

        </div>
        <AlertasMedicacaoPrescricaoP6 s={s} texto={item.texto} detalhe={detalhe} setor={setor} aberto={aberto}/>{aberto&&identificarAtbRenal(item.texto)&&<button type="button" className="p6-atb-ajuste-renal rounded !border-0 !shadow-none bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" onClick={()=>setRenalResumo(item.texto)} data-p6-acao="secundaria">Dose e ajuste renal</button>}
        {aberto&&<CompactoDetalhesPrescricao premium={premium&&!(Number(s.idade)>0&&Number(s.idade)<18)} setor={setor} onAplicarReferencia={ref=>update(old=>aplicarReferenciaDoseP6(old,item.sourceText,item.index,ref))} medicamento={item.texto} detalhe={detalhe} onConfirm={()=>{concluirTexto(item);setEditando(null);editor.fechar(chave)}} flags={item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:s.prescManualMarcadores?.[String(item.index)]} onFlags={(tipo,valor)=>update(old=>{const origem=item.sourceText?'prescEditadosMarcadores':'prescManualMarcadores',k=item.sourceText||String(item.index);return {...old,[origem]:{...(old[origem]||{}),[k]:{...(old[origem]?.[k]||{}),[tipo]:valor}}}})} onChange={(campo,valor)=>alterarDetalhe(item,i,campo,valor)}/>}
        {aberto&&premium&&!(Number(s.idade)>0&&Number(s.idade)<18)&&<DoseEspecificaPrescricao medicamento={item.texto} setor={setor} apresentacao={detalhe.apresentacao||''} nomes={nomesIndicacoes} onAplicar={ref=>update(old=>aplicarReferenciaDoseP6(old,item.sourceText,item.index,ref))}/>}
      </li>
    })}<AdicionarCuidadosPrescricaoP6 {...editor.props('adicionar-cuidados')} s={s} update={update}/></ol>
    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5">
      <span role="status" className="text-[10px] font-semibold text-muted-foreground">{status}</span>
      <button type="button" className="p6-prescricao-acao p6-save-prescricao rounded-md border border-green-800 bg-green-800 px-3 text-xs font-bold text-white disabled:opacity-60" onClick={()=>void salvar()} disabled={salvando} data-p6-acao="principal"><Save aria-hidden="true" className="size-4 shrink-0"/><span>{salvando?'SALVANDO...':'SALVAR PRESCRIÇÃO'}</span></button>
    </div>
  </div>
}

function AbasPrescricaoP6({atual,onAtual,onAcrescimos}:{atual:boolean;onAtual:()=>void;onAcrescimos:()=>void}){
 const classe=(ativa:boolean)=>'rounded border border-primary px-3 py-2 text-center text-sm font-semibold '+(ativa?'bg-primary text-primary-foreground':'bg-background')
 return <div className="p6-prescricao-abas mb-2 grid grid-cols-2 gap-1" data-p6-frame="none" aria-label="Visualização da prescrição">
  <button type="button" aria-pressed={atual} className={classe(atual)} onClick={atual?undefined:onAtual}>Prescrição atual</button>
  <button type="button" aria-pressed={!atual} className={classe(!atual)} onClick={atual?onAcrescimos:undefined}>Acréscimos</button>
 </div>
}

function PrescricaoConteudo({ s, set, update, confirmarSalvamento, hoje, hospital, profissional, numero, setor='', premium:premiumProp }: SectionProps) {
 const confirmarAcao=useConfirmacaoPrescricaoP6(),estadoExclusaoRef=useRef(s);estadoExclusaoRef.current=s
  const acessoPremium=usePremium(),premium=premiumProp===true||acessoPremium
  const nomesIndicacoes=useNomesIndicacoesP6(premium&&!(Number(s.idade)>0&&Number(s.idade)<18),setor)
  const [evolucaoAberta,setEvolucaoAberta]=useState(false)
  const [avisoEvolucao,setAvisoEvolucao]=useState('')
  const evolucaoId=useId()
  const historicoRef=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(evolucaoAberta)historicoRef.current?.scrollIntoView({behavior:'smooth',block:'start'})
  },[evolucaoAberta])
  const ultimaPrescricao=[...(s.prescricaoHistorico||[])].sort((a,b)=>(b.salvoEm||b.data).localeCompare(a.salvoEm||a.data))[0]
  const evolucaoSalva=ultimaPrescricao?{texto:ultimaPrescricao.itens.join('\n'),data:ultimaPrescricao.salvoEm||ultimaPrescricao.data,profissional:ultimaPrescricao.profissional}:null
  const copiarEvolucao=async()=>{
    if(!evolucaoSalva)return
    try{await navigator.clipboard.writeText(evolucaoSalva.texto.toLocaleUpperCase('pt-BR'));setAvisoEvolucao('Prescrição copiada.')}
    catch{setAvisoEvolucao('Não foi possível copiar. Selecione o texto para copiar.')}
  }
  const [abaPrescricao,setAbaPrescricao]=useState<'atual'|'acrescimos'>('atual')
  const [dataPrescricao,setDataPrescricao]=useState(s.prescricaoDataAtualP6||hoje)
  const [dataAcrescimo,setDataAcrescimo]=useState(hoje)
  const [salvandoAcrescimo,setSalvandoAcrescimo]=useState(false)
  const [adicionarAcrescimosAberto,setAdicionarAcrescimosAberto]=useState(false)
  const [dataAdicionarAcrescimos,setDataAdicionarAcrescimos]=useState('')
  const prescricaoEditorRef=useRef<HTMLDivElement>(null)
  const [verificacaoAberta,setVerificacaoAberta]=useState(false)
  const [avisoAcrescimo,setAvisoAcrescimo]=useState('')
  const [salvandoPrescricao,setSalvandoPrescricao]=useState(false)
  const [avisoPrescricao,setAvisoPrescricao]=useState('')
  const [padraoAberto,setPadraoAberto]=useState(false)
  const [phmPrescricao,setPhmPrescricao]=useState<{pedido:PedidoPhmPrescricaoP6;contexto:string;data:string}|null>(null)
  const contextoPhm=chavePacientePhm(s)+'|'+String(numero)+'|'+setor
  useEffect(()=>setPhmPrescricao(null),[contextoPhm])
  const [antibioticoRenal,setAntibioticoRenal]=useState<string|null>(null)
  const editor=useEditorLinhasPrescricaoP6(identidadeCondutas(numero??0,setor,s))
  const [manualEmEdicao,setManualEmEdicao]=useState<number|null>(null)
  const [edicaoItem,setEdicaoItem]=useState<{source:string;value:string}|null>(null)
  const [pdfEditorAberto,setPdfEditorAberto]=useState(false)
  const [itensPdfDraft,setItensPdfDraft]=useState<string[]>([])
  const [pdfPendente,setPdfPendente]=useState<NonNullable<LeitoState['prescricaoHistorico']>[number]|null>(null)
 const salvarPrescricaoDia=async()=>{
  if(!s.nomeCompleto?.trim()){window.alert('Identifique o paciente antes de salvar a prescrição.');return}
  const snapshot={prescManual:[...s.prescManual],prescManualMarcadores:s.prescManualMarcadores,prescManualDetalhes:s.prescManualDetalhes,prescEditados:s.prescEditados,prescEditadosMarcadores:s.prescEditadosMarcadores,prescEditadosDetalhes:s.prescEditadosDetalhes,prescOcultos:s.prescOcultos,atbs:[...(s.atbs||[])],atbSim:s.atbSim,tevSim:s.tevSim,tevTxt:s.tevTxt,lamgSim:s.lamgSim,lamgTxt:s.lamgTxt,dietaVia:s.dietaVia,dietaTipo:s.dietaTipo,dietaVazao:s.dietaVazao,dietaNptP6:lerNptPrescricaoP6(s),dietaHorario:s.dietaHorario,dietaDrc:s.dietaDrc,dietaDiabetico:s.dietaDiabetico,dietaHipertenso:s.dietaHipertenso,aporteMeta:s.aporteMeta,aporteUnidade:s.aporteUnidade,aporteConcentracao:s.aporteConcentracao,hidroVenosaDoseMl:s.hidroVenosaDoseMl,hidroVenosaIntervaloMin:s.hidroVenosaIntervaloMin,hidroVenosaDoseUnicaMl:s.hidroVenosaDoseUnicaMl,hidroVenosaIntervaloUnicoMin:s.hidroVenosaIntervaloUnicoMin,hidroVia:s.hidroVia,restricaoHidrica:s.restricaoHidrica,limiteHidrico24h:s.limiteHidrico24h,hidroSol:s.hidroSol,hidroVol:s.hidroVol,hidroMlH:s.hidroMlH,hidroDoseMl:s.hidroDoseMl,hidroIntervaloH:s.hidroIntervaloH,hidroOralSol:s.hidroOralSol,hidroOralDoseMl:s.hidroOralDoseMl,hidroOralIntervaloH:s.hidroOralIntervaloH,hidroVenosaSol:s.hidroVenosaSol,hidroVenosaVol:s.hidroVenosaVol,hidroVenosaMlH:s.hidroVenosaMlH}
  const atual={id:crypto.randomUUID(),data:dataPrescricao,profissional:profissional?.trim()||'Profissional não registrado',salvoEm:new Date().toISOString(),turno:plantaoAtual().turno,itens:todosComMarcadores.map(item=>item.texto),antibioticos:(s.atbs||[]).filter(a=>a.nome.trim()).map(a=>({...a})),snapshot}
  if(!window.confirm('Salvar rascunho da prescrição de '+dataPrescricao+' para '+s.nomeCompleto+'?'))return
  setSalvandoPrescricao(true);setAvisoPrescricao('SALVANDO RASCUNHO… VOCÊ PODE CONTINUAR EDITANDO.')
  try{
   update(old=>({...old,prescricaoDataAtualP6:dataPrescricao,prescricaoRascunhoP6:atual}))
   const confirmou=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoRascunhoP6?.id===atual.id&&mesmoConteudo(dados.prescricaoRascunhoP6,atual)))
   setAvisoPrescricao(confirmou?'RASCUNHO DE '+dataPrescricao.split('-').reverse().join('/')+' SALVO. A PRESCRIÇÃO ATUAL É REGISTRADA AO GERAR O PDF':'PRESCRIÇÃO AINDA NÃO CONFIRMADA NO BANCO. CONFIRA A CONEXÃO E TENTE NOVAMENTE.')
  }catch{setAvisoPrescricao('FALHA AO CONFIRMAR O RASCUNHO. CONFIRA A PRESCRIÇÃO E TENTE NOVAMENTE.')}
  finally{setSalvandoPrescricao(false)}
 }
 const replicarPrescricao=(ultima:NonNullable<LeitoState['prescricaoHistorico']>[number])=>{
  if(!window.confirm('Replicar a prescrição salva de '+ultima.data+'? Os itens e detalhes atuais serão substituídos.'))return
  const snap=ultima.snapshot
  update(old=>snap?({...old,...snap,dietaNptP6:snap.dietaNptP6,prescricaoDataAtualP6:ultima.data}):({...old,dietaNptP6:undefined,prescManual:[...ultima.itens],prescOcultos:prescricaoAuto(old),atbs:[...ultima.antibioticos],atbSim:ultima.antibioticos.length>0,prescricaoDataAtualP6:ultima.data}))
  setDataPrescricao(ultima.data);setAbaPrescricao('atual')
  setAvisoPrescricao('PRESCRIÇÃO DE '+ultima.data+' REPLICADA. CONFIRA OS ITENS ANTES DE SALVAR.')
 }
 const replicarUltimaPrescricao=()=>{
  if(!ultimaPrescricao){window.alert('Não há prescrição salva para replicar.');return}
  replicarPrescricao(ultimaPrescricao)
 }
 const abrirAcrescimosDoDia=(data=ultimaDataAcrescimosP6(s)||ultimaPrescricao?.data||dataPrescricao)=>{
  setDataAdicionarAcrescimos(data);setAdicionarAcrescimosAberto(true)
  requestAnimationFrame(()=>requestAnimationFrame(()=>prescricaoEditorRef.current?.querySelector('[aria-label="Adicionar acréscimos do dia à prescrição"]')?.scrollIntoView({block:'nearest'})))
 }
 const [manter,setManter]=useState<Record<string,boolean>>({})
 const escolhas=s.prescEscolhas||{}
  const ocultarSOS=false,ocultarACM=false;const [lote,setLote]=useState(''),[conferir,setConferir]=useState<string[]>([]),[alertas,setAlertas]=useState<string[]>([]),[decisoes,setDecisoes]=useState<Record<number,'revisar'|'manter'|'editar'|'ignorar'>>({})
  const ocultos = s.prescOcultos || []
  const auto = prescricaoAuto(s).filter(item => !prescricaoItemOculto(item, ocultos))
  const manuais = s.prescManual.filter((item) => item.trim() !== '')
  const hidratacao = s.hidroVia ? `Hidratação ${s.hidroVia === 'venosa' ? 'Venosa' : 'Oral/Gavagem'}${s.hidroSol ? `: ${s.hidroSol}` : ''}${s.hidroDoseMl ? ` — ${s.hidroDoseMl} mL por administração` : ''}${s.hidroIntervaloH ? ` a cada ${s.hidroIntervaloH}h` : ''}${s.hidroVol ? ` — ${s.hidroVol} ml/24h` : ''}${s.hidroMlH ? ` — ${s.hidroMlH} ml/h` : ''}` : ''
  const autoComHidratacaoBase = hidratacao && !auto.some(x => x.startsWith('Hidratação')) ? [...auto, hidratacao] : auto
  const autoComHidratacao = autoComHidratacaoBase.filter(item => !prescricaoItemOculto(item, ocultos))
  const pares=autoComHidratacao.flatMap((a,i)=>manuais.map((m,j)=>({a,m,i,j})).filter(p=>p.a.toLowerCase().split(':').pop()?.trim().split(' ')[0]===p.m.toLowerCase().trim().split(' ')[0] && p.a!==p.m))
  const removidosA=pares.filter(p=>escolhas[p.i+'-'+p.j]==='prescricao').map(p=>p.a)
  const removidosM=pares.filter(p=>escolhas[p.i+'-'+p.j]==='topico').map(p=>p.m)
  const itens=juntarPrescricao(autoComHidratacao.filter(v=>!removidosA.includes(v)),manuais.filter(v=>!removidosM.includes(v)))
  const opcionais=itens.filter(itemPontualOuCondicional)
  const visivel=(_v:string)=>true
  const semOcultos=(v:string)=>{const x=resumirPrescricao(v);return !(ocultarSOS&&/\b(?:SOS|SN|S\/N|SE NECESSÁRIO)\b/i.test(x))&&!(ocultarACM&&/\bACM\b|A CRITÉRIO MÉDICO/i.test(x))}
  const todosComMarcadores=useMemo(()=>ordenarPrescricaoSOS(prescricaoVisualAtual(s)
    .map(item=>{
      const editado=!!item.sourceText&&Object.prototype.hasOwnProperty.call(s.prescEditados||{},item.sourceText)
      const marcadores=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:item.index!==undefined?s.prescManualMarcadores?.[String(item.index)]:undefined
      const conteudo=editado?item.texto:item.sourceText?linhaAutomaticaBasicaP6(item.sourceText,s):item.texto.trim()
      const fonte=item.sourceText||item.texto
      const fonteNormal=fonte.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()
      const ehProfilaxia=(s.tevSim&&fonteNormal===nomeProfilaxiaAtual(s.tevTxt,'tev').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'))||(s.lamgSim&&fonteNormal===nomeProfilaxiaAtual(s.lamgTxt,'lamg').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'))
      const semSOSACM=/DIETA|HIDRATA[ÇC]|PROFILAXIA|ANTIBI[ÓO]TICO/i.test(fonte)||ehProfilaxia
      const sufixos=semSOSACM?[]:[(marcadores?.sos||/\bSOS\b|\bS\/N\b/i.test(conteudo))?'SOS':'',(marcadores?.acm||/\bACM\b/i.test(conteudo))?'ACM':''].filter(Boolean)
      const detalhes=detalhesPrescricaoP6(conteudo,(item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:item.index!==undefined?s.prescManualDetalhes?.[String(item.index)]:undefined)||{},contextoViaPrescricaoP6(s,fonte),detalhesInfusaoPrescricaoP6(s,conteudo,item.sourceText))
      const cuidado=itemPrescricaoCuidadoP6(item),original=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:item.index===undefined?undefined:s.prescManualDetalhes?.[String(item.index)]
      const linhaBase=cuidado?[conteudo,original?.aprazamento,original?.modoAdministracao].filter(Boolean).join(' · '):formatarLinhaCardPrescricao(conteudo,detalhes)
      const textoFinal=[linhaBase,...sufixos.filter(flag=>!new RegExp('\\b'+flag+'\\b','i').test(linhaBase))].filter(Boolean).join(' ')

      return {texto:textoFinal,textoPdf:cuidado?[conteudo,original?.aprazamento].filter(Boolean).join(' · '):textoFinal,origem:item.origem==='topico'?'tópico':'adicionada',index:item.index,sourceText:item.sourceText,editado,visivelNaLista:visivel(item.texto)&&semOcultos(item.texto)&&!(ocultarSOS&&itemPrescricaoSOS(item,s)),semSOSACM}
    })
    .filter(item=>item.texto),s),[s,ocultarSOS,ocultarACM])
  const itensVisiveis=todosComMarcadores.filter(item=>item.visivelNaLista)
  const indiceNovo=s.prescManual.reduce((ultimo,v,i)=>!v.trim()?i:ultimo,-1)
  const linhasVisuais=organizarLinhasPrescricaoP6(s,itensVisiveis,editor.pendentes)
  const primeiroSOS=linhasVisuais.findIndex(l=>l.item&&itemPrescricaoSOS(l.item,s))
  // Separe as categorias clínicas, mas preserve a linha de inclusão entre horário e SOS.
  linhasVisuais.splice(primeiroSOS<0?linhasVisuais.length:primeiroSOS,0,{item:null,numero:0})
  const linhasMedicacoes=linhasVisuais.filter(linha=>linha.item||!linha.categoria)
  const posicaoAdicao=linhasMedicacoes.findIndex(linha=>!linha.item)
  const todos=itensVisiveis.map(item=>item.texto).filter(Boolean)
  const abrirEditorPdf=()=>{
    if(s.prescManual.some((nome,i)=>identificarHemocomponenteP6(nome)&&!lerQuantidadeHemocomponenteP6(s.prescManualDetalhes?.[String(i)]?.dose||''))){setAvisoPrescricao('Confirme a quantidade manual do hemocomponente antes de gerar o PDF.');return}
    const linhas=todosComMarcadores.map(item=>item.textoPdf.trim())
    setItensPdfDraft(ordenarItensPrescricaoPdf(linhas))
    setPdfEditorAberto(true)
  }
  const gerarModeloPrescricao=(lista:string[],data=dataPrescricao)=>{
    const filename='prescricao-leito-'+String(s.nomeCompleto||'paciente').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')+'.pdf'
    const hospitalDoGuia=typeof window!=='undefined'?(window.localStorage.getItem('uti-painel:hospital')||hospital||'').trim():(hospital||'').trim()
    try{
      downloadPrescricaoModeloPdf(filename,{nomeCompleto:s.nomeCompleto,idade:s.idade,prontuario:s.prontuario,setor,data,hospital:hospitalDoGuia,profissional},lista)
      return true
    }catch(error){
      console.error('Falha no modelo gráfico da prescrição; gerando versão simplificada.',error)
      try{
        downloadTextPdf(filename,'PRESCRIÇÃO MÉDICA',[{heading:'IDENTIFICAÇÃO',lines:[hospitalDoGuia,s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',[s.idade?String(s.idade)+' ANOS':'',s.prontuario?'PRONTUÁRIO '+s.prontuario:'',setor,data].filter(Boolean).join(' | ')]},{heading:'MEDICAÇÕES / PRESCRIÇÃO',lines:lista.length?lista.map(linha=>itemPrescricaoCuidadoP6({texto:linha})?textoCuidadoPdfP6(linha):linha):['Nenhum item informado.']}])
        window.alert('O modelo gráfico não pôde ser criado neste aparelho. Baixei a versão simplificada da prescrição.')
        return true
      }catch(fallbackError){
        console.error('Falha ao gerar também a versão simplificada da prescrição.',fallbackError)
        window.alert('Não foi possível gerar o PDF agora. Tente novamente após atualizar a página.')
        return false
      }
    }
  }
  const registrarPdfAtual=async(registro:NonNullable<LeitoState['prescricaoHistorico']>[number])=>{
    if(salvandoPrescricao)return
    if(!gerarModeloPrescricao(registro.itens,registro.data))return
    const pedido=prepararPhmPrescricaoP6(s,registro.itens,numero,setor,registro.data)
    if(pedido)setPhmPrescricao({pedido,contexto:contextoPhm,data:registro.data})
    setPdfPendente(null);setPdfEditorAberto(false);setSalvandoPrescricao(true)
    try{
      update(old=>({...old,prescricaoDataAtualP6:registro.data,prescricaoHistorico:[...(old.prescricaoHistorico||[]),registro]}))
      const ok=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoHistorico?.some(r=>r.id===registro.id&&mesmoConteudo(r,registro))))
      setAvisoPrescricao(ok?'PDF GERADO E PRESCRIÇÃO ATUAL SALVA NO BANCO':'PDF GERADO. A GRAVAÇÃO AINDA NÃO FOI CONFIRMADA NO BANCO.')
    }catch{setAvisoPrescricao('PDF GERADO. FALHA AO CONFIRMAR A GRAVAÇÃO NO BANCO.')}
    finally{setSalvandoPrescricao(false)}
  }
  const solicitarPdfAtual=()=>{
    if(salvandoPrescricao)return
    if(!s.nomeCompleto?.trim()||!dataPrescricao){window.alert('Informe o paciente e a data da prescrição.');return}
    const snapshot={prescManual:[...s.prescManual],prescManualMarcadores:s.prescManualMarcadores,prescManualDetalhes:s.prescManualDetalhes,prescEditados:s.prescEditados,prescEditadosMarcadores:s.prescEditadosMarcadores,prescEditadosDetalhes:s.prescEditadosDetalhes,prescOcultos:s.prescOcultos,atbs:[...(s.atbs||[])],atbSim:s.atbSim,tevSim:s.tevSim,tevTxt:s.tevTxt,lamgSim:s.lamgSim,lamgTxt:s.lamgTxt,dietaVia:s.dietaVia,dietaTipo:s.dietaTipo,dietaVazao:s.dietaVazao,dietaNptP6:lerNptPrescricaoP6(s),dietaHorario:s.dietaHorario,dietaDrc:s.dietaDrc,dietaDiabetico:s.dietaDiabetico,dietaHipertenso:s.dietaHipertenso,aporteMeta:s.aporteMeta,aporteUnidade:s.aporteUnidade,aporteConcentracao:s.aporteConcentracao,hidroVenosaDoseMl:s.hidroVenosaDoseMl,hidroVenosaIntervaloMin:s.hidroVenosaIntervaloMin,hidroVenosaDoseUnicaMl:s.hidroVenosaDoseUnicaMl,hidroVenosaIntervaloUnicoMin:s.hidroVenosaIntervaloUnicoMin,hidroVia:s.hidroVia,restricaoHidrica:s.restricaoHidrica,limiteHidrico24h:s.limiteHidrico24h,hidroSol:s.hidroSol,hidroVol:s.hidroVol,hidroMlH:s.hidroMlH,hidroDoseMl:s.hidroDoseMl,hidroIntervaloH:s.hidroIntervaloH,hidroOralSol:s.hidroOralSol,hidroOralDoseMl:s.hidroOralDoseMl,hidroOralIntervaloH:s.hidroOralIntervaloH,hidroVenosaSol:s.hidroVenosaSol,hidroVenosaVol:s.hidroVenosaVol,hidroVenosaMlH:s.hidroVenosaMlH}
    const registro={id:crypto.randomUUID(),data:dataPrescricao,salvoEm:new Date().toISOString(),profissional:profissional?.trim()||'Profissional não registrado',turno:plantaoAtual().turno,itens:ordenarItensPrescricaoPdf(itensPdfDraft.map(x=>x.trim()).filter(Boolean)),antibioticos:(s.atbs||[]).filter(a=>a.nome.trim()).map(a=>({...a})),snapshot}
    if(!registro.itens.length)return
    if((s.prescricaoHistorico||[]).some(r=>r.data===dataPrescricao)){setPdfPendente(JSON.parse(JSON.stringify(registro)));return}
    void registrarPdfAtual(registro)
  }
  const medicamentosAtivos:string[]=todosComMarcadores.map((i:{texto:string})=>i.texto).filter(Boolean)
  const atualizarMarcadorManual=(index:number,tipo:'sos'|'acm',checked:boolean)=>update(old=>{
    const chave=String(index),marcadores={...(old.prescManualMarcadores||{})},flags={...(marcadores[chave]||{}),[tipo]:checked}
    if(!flags.sos&&!flags.acm)delete marcadores[chave]
    else marcadores[chave]=flags
    return {...old,prescManualMarcadores:marcadores}
  })
  const atualizarDetalheManual=(index:number,campo:'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade'|'unidade',valor:string)=>update(old=>{
    if(old.prescManual[index]!==s.prescManual[index]){window.alert('A lista da prescrição mudou em outro dispositivo. Confira a linha e repita a edição.');return old}
    const chave=String(index),detalhes={...(old.prescManualDetalhes||{})},texto=old.prescManual[index]||'',atual=atualizarCampoPrescricaoP6(texto,detalhes[chave]||{},campo,valor,contextoViaPrescricaoP6(old,texto))
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade&&!atual.unidade&&!atual.textoOriginal)delete detalhes[chave]
    else detalhes[chave]=atual
    return {...old,prescManualDetalhes:detalhes}
  })
  const atualizarDetalheAuto=(sourceText:string,campo:'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade'|'unidade',valor:string)=>update(old=>{
    const detalhes={...(old.prescEditadosDetalhes||{})},texto=old.prescEditados?.[sourceText]||sourceText,atual=atualizarCampoInfusaoP6(old,texto,sourceText,detalhes[sourceText]||{},campo,valor)
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade&&!atual.unidade&&!atual.textoOriginal)delete detalhes[sourceText]
    else detalhes[sourceText]=atual
    return {...old,prescEditadosDetalhes:detalhes}
  })
  const atualizarMarcadorAuto=(sourceText:string,tipo:'sos'|'acm',checked:boolean)=>update(old=>{
    const marcadores={...(old.prescEditadosMarcadores||{})}
    const flags={...(marcadores[sourceText]||{}),[tipo]:checked}
    if(!flags.sos&&!flags.acm)delete marcadores[sourceText]
    else marcadores[sourceText]=flags
    return {...old,prescEditadosMarcadores:marcadores}
  })
  const removerItemDaPrescricao = (item: { texto:string; origem:string; index?:number; sourceText?:string },perguntar=true) => {const assinatura=assinaturaExclusaoPrescricaoP6(s,item),acao=()=>{update(old => removerItemPrescricao(old,{...item,origem:item.origem==='tópico'?'topico':'adicionada'}));editor.fechar();setManualEmEdicao(null);setEdicaoItem(null)};if(!perguntar){acao();return}confirmarAcao({titulo:'Confirmar exclusão de '+item.texto+'?',validar:()=>!!assinatura&&assinaturaExclusaoPrescricaoP6(estadoExclusaoRef.current,item)===assinatura,acao})}
  const removerPrescManual=(index:number,perguntar=true)=>{const texto=s.prescManual[index]||'';if(texto.trim())removerItemDaPrescricao({texto,origem:'adicionada',index},perguntar)}

  const alergias=s.alergias.split(/[\n,;]+/).map(x=>normalizarChecagem(x.replace(/^\s*(?:ALERGIA(?:S)?\s*(?:A|:)?|ALERGICO(?:S)?\s*A|ALERGICA(?:S)?\s*A|ANAFILAXIA\s*A)\s*/,''))).filter(x=>x.length>=3)
  const alergiasComCorrespondencia=alergias.flatMap(alergia=>medicamentosAtivos.filter(item=>{
    const med=normalizarChecagem(item)
    if(med.includes(alergia))return true
    if(/PENICILINA|BETA LACTAM/.test(alergia))return /AMOXICILINA|AMPICILINA|PIPERACILINA|BENZILPENICILINA/.test(med)
    if(/SULFA|SULFONAMIDA/.test(alergia))return /SULFAMETOXAZOL|SULFADIAZINA/.test(med)
    if(/DIPIRONA|METAMIZOL/.test(alergia))return /DIPIRONA|METAMIZOL/.test(med)
    return false
  }).map(item=>({alergia,item})))
  const tem=(regex:RegExp)=>medicamentosAtivos.some(item=>regex.test(normalizarChecagem(item)))
  const alertasInteracao:string[]=[]
  const bloqueioRaass=/\b(CAPTOPRIL|ENALAPRIL|LISINOPRIL|RAMIPRIL|LOSARTANA|VALSARTANA|CANDESARTANA|OLMESARTANA|TELMISARTANA|ALISQUIRENO)\b/
  const poupadorPotassio=/\b(ESPIRONOLACTONA|EPLERENONA|AMILORIDA|TRIANTERENO)\b/
  const suplementoPotassio=/\b(KCL|CLORETO DE POTASSIO|POTASSIO)\b/
  const hemostasia=/\b(AAS|ASPIRINA|ACIDO ACETILSALICILICO|CLOPIDOGREL|TICAGRELOR|PRASUGREL|DIPIRIDAMOL|CETOROLACO|KETOROLACO|IBUPROFENO|NAPROXENO|DICLOFENACO|ANTI INFLAMATORIO)\b/
  if((tem(suplementoPotassio)&&tem(bloqueioRaass))||(tem(suplementoPotassio)&&tem(poupadorPotassio))||(tem(bloqueioRaass)&&tem(poupadorPotassio)))alertasInteracao.push('Potássio associado a medicamento que retém potássio (IECA/BRA/espironolactona/eplerenona): conferir indicação e monitorização de potássio e função renal.')
  if(tem(/\b(ENOXAPARINA|HEPARINA|HNF)\b/)&&tem(hemostasia))alertasInteracao.push('Anticoagulante associado a antiagregante ou AINE: pode aumentar o risco de sangramento; revisar indicação e monitorização.')

  const registroAcrescimo=(s.prescricaoAcrescimos||[]).find(registro=>registro.data===dataAcrescimo)||{data:dataAcrescimo,itens:['']}
  const interacaoClopidogrel=alertaInteracaoClopidogrelP6(medicamentosAtivos);if(interacaoClopidogrel)alertasInteracao.push(interacaoClopidogrel.texto)
  const itensAcrescimo=registroAcrescimo.itens
  const itensAcrescimoVisiveis=itensAcrescimo.some(item=>!item.trim())?itensAcrescimo:[...itensAcrescimo,'']
  const editarAcrescimo=(editar:(registro:AcrescimoPrescricaoP6)=>AcrescimoPrescricaoP6)=>update(old=>editarAcrescimoP6(old,dataAcrescimo,editar))
  const [versaoItensAcrescimo,setVersaoItensAcrescimo]=useState(0)
  const textoAcrescimo=(index:number,texto:string,apresentacao?:string)=>editarAcrescimo(registro=>{
   const mudou=chaveMedicamentoPrescricao(registro.itens[index]||'')!==chaveMedicamentoPrescricao(texto)
   const anterior=mudou?{}:registro.detalhes?.[String(index)]||{}
   return {...registro,itens:setGrowingList(registro.itens,index,texto),detalhes:{...registro.detalhes,[String(index)]:apresentacao?atualizarCampoPrescricaoP6(texto,anterior,'apresentacao',apresentacao):anterior},...(mudou?{marcadores:{...registro.marcadores,[String(index)]:{}}}:{})}
  })
  const detalheAcrescimo=(index:number,patch:ResumoDetalhe)=>editarAcrescimo(registro=>{const texto=registro.itens[index]||'',atual={...separarAdministracao(registro.detalhes?.[String(index)]||{}),...patch,camposAdministracaoSeparados:true};const detalhe=patch.apresentacao!==undefined?atualizarCampoPrescricaoP6(texto,atual,'apresentacao',patch.apresentacao):atual;return {...registro,detalhes:{...registro.detalhes,[String(index)]:detalhe}}})
  const marcadorAcrescimo=(index:number,tipo:'sos'|'acm',valor:boolean)=>editarAcrescimo(registro=>({...registro,marcadores:{...registro.marcadores,[String(index)]:{...registro.marcadores?.[String(index)],[tipo]:valor}}}))

  const salvarAcrescimos=async(gerarPdf=false)=>{
    const linhas=itensAcrescimo.map((item,index)=>item.trim()?formatarLinhaPrescricaoPdf(linhaAcrescimoP6(item,index,registroAcrescimo)):'').filter(Boolean)
    if(salvandoAcrescimo||!dataAcrescimo||!linhas.length)return
    if(!gerarPdf){
      setSalvandoAcrescimo(true)
      try{
        const rascunho=JSON.parse(JSON.stringify(registroAcrescimo)) as AcrescimoPrescricaoP6
        update(old=>editarAcrescimoP6(old,dataAcrescimo,()=>rascunho))
        const ok=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoAcrescimos?.some(r=>r.data===dataAcrescimo&&mesmoConteudo(r,rascunho))))
        setAvisoAcrescimo(ok?'RASCUNHO SALVO. O HISTÓRICO É REGISTRADO AO GERAR O PDF.':'RASCUNHO MANTIDO; SALVAMENTO AINDA NÃO CONFIRMADO.')
      }catch{setAvisoAcrescimo('FALHA AO CONFIRMAR O RASCUNHO. OS ITENS FORAM MANTIDOS.')}
      finally{setSalvandoAcrescimo(false)}
      return
    }
    if(!gerarModeloPrescricao(linhas,dataAcrescimo))return
    const snapshot=JSON.parse(JSON.stringify(registroAcrescimo)) as AcrescimoPrescricaoP6
    const registro={id:crypto.randomUUID(),data:dataAcrescimo,geradoEm:new Date().toISOString(),itens:linhas,snapshot,turno:plantaoAtual().turno,profissional:profissional?.trim()||'Profissional não registrado'}
    setSalvandoAcrescimo(true);setAvisoAcrescimo('SALVANDO ACRÉSCIMOS...')
    try{
      update(old=>({...old,prescricaoAcrescimosHistorico:[...(old.prescricaoAcrescimosHistorico||[]),registro]}))
      const confirmou=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoAcrescimosHistorico?.some(item=>item.id===registro.id&&mesmoConteudo(item,registro))))
      setAvisoAcrescimo(confirmou?'ACRÉSCIMOS SALVOS NO HISTÓRICO':'SALVAMENTO AINDA NÃO CONFIRMADO NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE SALVAR NOVAMENTE.')
    }catch{setAvisoAcrescimo('FALHA AO CONFIRMAR O SALVAMENTO. OS ITENS FORAM MANTIDOS. TENTE NOVAMENTE.')}
    finally{setSalvandoAcrescimo(false)}
  }
  const gerarAcrescimo=()=>salvarAcrescimos(true)
  const renderAutomatico=(item:typeof itensVisiveis[number],i:number)=>{
              const baseDetalhes=item.sourceText?(s.prescEditados?.[item.sourceText]??linhaAutomaticaBasicaP6(item.sourceText,s)):item.texto
              const detalhes=detalhesPrescricaoP6(baseDetalhes,(item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:undefined)||{},contextoViaPrescricaoP6(s,item.sourceText||baseDetalhes),detalhesInfusaoPrescricaoP6(s,baseDetalhes,item.sourceText))
              const detalheKey=item.sourceText?`auto-${item.sourceText}`:''
              const aberto=editor.chave===detalheKey
              const textoPrincipal=baseDetalhes.trim()
              const editar=()=>{
                const fonte=item.sourceText
                if(!fonte||!editor.abrir(detalheKey))return
                setEdicaoItem(atual=>atual?.source===fonte?atual:{source:fonte,value:textoPrincipal})
              }
              return <li key={detalheKey} className={classeCardPrescricao(i,itemPrescricaoSOS(item,s))} data-p6-rx-sos={itemPrescricaoSOS(item,s)}>
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i+1}.</span>
                {item.sourceText&&aberto&&edicaoItem?.source===item.sourceText?
                  <div className="min-w-[130px] flex-[1_1_180px]">
                    <AutoCompleteInput confirmarAoPausar={false} autoFocus value={edicaoItem.value} onChange={value=>{const escolhida=sugestaoApresentacao(value);if(escolhida){update(old=>({...old,prescEditados:{...(old.prescEditados||{}),[item.sourceText!]:escolhida.medicamento.toLocaleUpperCase('pt-BR')},prescEditadosDetalhes:{...(old.prescEditadosDetalhes||{}),[item.sourceText!]:{...atualizarCampoPrescricaoP6(escolhida.medicamento,{},'apresentacao',escolhida.apresentacao,contextoViaPrescricaoP6(s,escolhida.medicamento))}}}));setEdicaoItem(null)}else setEdicaoItem(atual=>atual&&atual.source===item.sourceText?{...atual,value}:atual)}} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione a medicação" ariaLabel={`Escolher medicação e apresentação do item automático ${i+1}`}/>
                  </div>
                :<button type="button" aria-expanded={aberto} aria-label={`Editar apresentação e texto de ${textoPrincipal}`} className="min-w-0 flex-1 whitespace-pre-wrap break-words text-left text-[10px] font-medium" onClick={editar}>{formatarLinhaCardPrescricao(textoPrincipal,detalhes)}<DataAntibioticoPrescricaoP6 s={s} texto={item.sourceText||textoPrincipal} hoje={hoje}/>{itemPrescricaoSOS(item,s)&&<b className="ml-1 font-bold text-blue-950 dark:text-blue-100">SOS</b>}</button>}

                <button data-p6-x type="button" aria-label={`Remover ${item.texto} somente da prescrição`} title="Remover somente da prescrição; mantém o tópico clínico" className="p6-prescricao-acao-item inline-grid size-7 shrink-0 place-items-center rounded border border-destructive/40 text-xs font-bold text-destructive" onClick={()=>removerItemDaPrescricao(item)} data-p6-acao="remover">×</button>
                <AlertasMedicacaoPrescricaoP6 s={s} texto={textoPrincipal} detalhe={detalhes} setor={setor} aberto={aberto}/>{aberto&&identificarAtbRenal(textoPrincipal)&&<button type="button" className="p6-atb-ajuste-renal rounded !border-0 !shadow-none bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" onClick={()=>setAntibioticoRenal(textoPrincipal)} data-p6-acao="secundaria">Dose e ajuste renal</button>}

                {item.sourceText&&aberto&&<CompactoDetalhesPrescricao premium={premium&&!(Number(s.idade)>0&&Number(s.idade)<18)} setor={setor} onAplicarReferencia={ref=>update(old=>aplicarReferenciaDoseP6(old,item.sourceText,undefined,ref))} medicamento={textoPrincipal} detalhe={detalhes} onConfirm={()=>{if(edicaoItem?.source===item.sourceText)update(old=>atualizarPrescricaoAutomaticaP6(old,item.sourceText!,(edicaoItem?.value||textoPrincipal).toLocaleUpperCase('pt-BR')));setEdicaoItem(null);editor.fechar(detalheKey)}} flags={s.prescEditadosMarcadores?.[item.sourceText]} onFlags={(tipo,valor)=>atualizarMarcadorAuto(item.sourceText!,tipo,valor)} onChange={(campo,valor)=>atualizarDetalheAuto(item.sourceText!,campo,valor)}/>}
                {aberto&&premium&&item.sourceText&&!(Number(s.idade)>0&&Number(s.idade)<18)&&<DoseEspecificaPrescricao medicamento={textoPrincipal} setor={setor} apresentacao={detalhes.apresentacao||''} nomes={nomesIndicacoes} onAplicar={ref=>update(old=>aplicarReferenciaDoseP6(old,item.sourceText,undefined,ref))}/>}

              </li>
  }
  const renderManual=(value:string,i:number,numero:number)=>{
              const detalheKey=`manual-${i}`
              if(identificarHemocomponenteP6(value))return <LinhaHemocomponentePrescricaoP6 key={"hemo-"+i} {...editor.props(detalheKey)} s={s} update={update} index={i} numero={numero} onRemover={()=>removerPrescManual(i)} onCancelarNovo={()=>removerPrescManual(i,false)}/>
              if(itemPrescricaoCuidadoP6({texto:value}))return <LinhaCuidadoPrescricaoP6 key={'cuidado-'+i} {...editor.props(detalheKey)} s={s} update={update} index={i} numero={numero} onRemover={()=>removerPrescManual(i)}/>
              const detalhes=detalhesPrescricaoP6(value,s.prescManualDetalhes?.[String(i)]||{},contextoViaPrescricaoP6(s,value))
              const aberto=editor.chave===detalheKey,editando=aberto&&manualEmEdicao===i
              const editar=()=>{if(editor.abrir(detalheKey))setManualEmEdicao(i)}
              return <li key={detalheKey} className={classeCardPrescricao(numero-1,itemPrescricaoSOS({texto:value,index:i},s))+' p6-prescricao-manual-item'} data-p6-prescricao-manual-index={i} data-p6-rx-sos={itemPrescricaoSOS({texto:value,index:i},s)}>
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{numero?numero+'.':'+'}</span>
                <div className={editando?"min-w-[130px] flex-[1_1_180px]":"min-w-0 flex-1"}>
                  {value.trim()&&!editando?<button type="button" aria-expanded={aberto} className="w-full min-w-0 whitespace-pre-wrap break-words text-left text-[10px] font-medium" onClick={editar}>{formatarLinhaCardPrescricao(value,detalhes)}<DataAntibioticoPrescricaoP6 s={s} texto={value} hoje={hoje}/>{itemPrescricaoSOS({texto:value,index:i},s)&&<b className="ml-1 font-bold text-blue-950 dark:text-blue-100">SOS</b>}</button>:<AutoCompleteInput confirmarAoPausar={false} value={value} onChange={v=>{if(!aberto&&!editor.abrir(detalheKey))return;const escolhida=sugestaoApresentacao(v);setManualEmEdicao(escolhida?null:i);update(p=>{const atualizado=sincronizarMedicamento(atualizarPrescricaoManual(p,setGrowingList(p.prescManual,i,escolhida?.medicamento.toLocaleUpperCase('pt-BR')||v)),escolhida?.medicamento||'');return escolhida?{...atualizado,prescManualDetalhes:{...(atualizado.prescManualDetalhes||{}),[String(i)]:{...(atualizado.prescManualDetalhes?.[String(i)]||{}),...atualizarCampoPrescricaoP6(escolhida.medicamento,{},'apresentacao',escolhida.apresentacao,contextoViaPrescricaoP6(s,escolhida.medicamento))}}}:atualizado})}} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder={numero?"Selecione a medicação":"Adicionar medicação"} ariaLabel={numero?`Item de prescrição ${numero}`:"Adicionar medicação"}/>}

                </div>


                {value.trim()&&<button data-p6-x type="button" aria-label={`Remover ${value}`} title="Remover medicamento" className="p6-prescricao-acao-item inline-grid size-7 shrink-0 place-items-center rounded border border-destructive/40 text-xs font-bold text-destructive" onClick={()=>removerPrescManual(i)} data-p6-acao="remover">×</button>}
                {value.trim()&&<AlertasMedicacaoPrescricaoP6 s={s} texto={value} detalhe={detalhes} setor={setor} aberto={aberto}/>} {value.trim()&&aberto&&identificarAtbRenal(value)&&<button type="button" className="p6-atb-ajuste-renal rounded !border-0 !shadow-none bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 underline underline-offset-2 dark:text-amber-200" onClick={()=>setAntibioticoRenal(value)} data-p6-acao="secundaria">Dose e ajuste renal</button>}
                {value.trim()&&aberto&&<CompactoDetalhesPrescricao premium={premium&&!(Number(s.idade)>0&&Number(s.idade)<18)} setor={setor} onAplicarReferencia={ref=>update(old=>aplicarReferenciaDoseP6(old,undefined,i,ref))} medicamento={value} detalhe={detalhes} onConfirm={()=>{update(old=>sincronizarMedicamento({...old,prescManual:old.prescManual.map((t,n)=>n===i?t.toLocaleUpperCase('pt-BR'):t)},value));setManualEmEdicao(null);editor.fechar(detalheKey)}} flags={s.prescManualMarcadores?.[String(i)]} onFlags={(tipo,valor)=>atualizarMarcadorManual(i,tipo,valor)} onChange={(campo,valor)=>atualizarDetalheManual(i,campo,valor)}/>}
                {aberto&&premium&&value.trim()&&!(Number(s.idade)>0&&Number(s.idade)<18)&&<DoseEspecificaPrescricao medicamento={value} setor={setor} apresentacao={detalhes.apresentacao||''} nomes={nomesIndicacoes} onAplicar={ref=>update(old=>aplicarReferenciaDoseP6(old,undefined,i,ref))}/>}

              </li>
  }
  const historicoPorData=(somentePrescricoes=false,somenteAcrescimos=false)=><HistoricoPrescricaoPorDataP6 somenteAcrescimos={somenteAcrescimos} somentePrescricoes={somentePrescricoes} s={s} onReplicar={replicarPrescricao} onAdicionarAcrescimos={data=>{setAbaPrescricao('atual');abrirAcrescimosDoDia(data)}} onPdfAcrescimo={registro=>gerarModeloPrescricao(registro.itens,registro.data)}/>
  const abrirAbaAtual=()=>{editor.fechar();setAbaPrescricao('atual')}
  const abrirAbaAcrescimos=()=>{editor.fechar();setDataAcrescimo(hoje);setAbaPrescricao('acrescimos')}
  if(abaPrescricao==='acrescimos')return <Section index={4} title="Prescrição Médica"><AbasPrescricaoP6 atual={false} onAtual={abrirAbaAtual} onAcrescimos={abrirAbaAcrescimos}/><div className="p6-prescricao-conteudo space-y-3 p-2" data-p6-frame="none"><div><h3 className="text-base font-bold">Acréscimos de medicações</h3><p className="mt-1 text-xs text-muted-foreground">Inclua aqui apenas as medicações acrescentadas para a data selecionada. As alterações ficam vinculadas ao leito e são salvas com os dados do prontuário.</p></div><ol className="space-y-0.5 text-[11px]">{itensAcrescimoVisiveis.map((item,index)=><ItemAcrescimoPrescricaoP6 {...editor.props('acrescimo-'+dataAcrescimo+'-'+index)} dados={s} adicionais={itensAcrescimo} key={dataAcrescimo+':'+versaoItensAcrescimo+':'+index} texto={item} index={index} detalhe={registroAcrescimo.detalhes?.[String(index)]||{}} flags={registroAcrescimo.marcadores?.[String(index)]} onTexto={(texto,apresentacao)=>textoAcrescimo(index,texto,apresentacao)} onDetalhe={(campo,valor)=>detalheAcrescimo(index,{[campo]:valor,...(campo==='apresentacao'?{unidade:unidadeApresentacao(valor)}:{})})} onFlags={(tipo,valor)=>marcadorAcrescimo(index,tipo,valor)} onRemover={()=>confirmarAcao({titulo:'Confirmar exclusão de '+(item.trim()||'item do acréscimo')+'?',validar:()=>JSON.stringify((estadoExclusaoRef.current.prescricaoAcrescimos||[]).find(r=>r.data===dataAcrescimo))===JSON.stringify(registroAcrescimo),acao:()=>{update(old=>removerAcrescimoP6(old,dataAcrescimo,index));setVersaoItensAcrescimo(v=>v+1);editor.fechar()}})} premium={premium&&!(Number(s.idade)>0&&Number(s.idade)<18)} setor={setor} nomes={nomesIndicacoes} onReferencia={ref=>detalheAcrescimo(index,{...ref,dose:'',textoOriginal:undefined,revisaoImportacao:undefined})}/>)}</ol><div className="p6-acrescimos-documentos p6-acrescimos-rodape grid grid-cols-3 items-end gap-2 border-t pt-3"><label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">Data do acréscimo<input aria-label="Data do acréscimo" type="date" value={dataAcrescimo} onChange={e=>{editor.fechar();setDataAcrescimo(e.target.value)}} className="h-10 w-full min-w-0 rounded border bg-background px-2 text-sm font-normal"/></label>
<button type="button" className="p6-prescricao-acao p6-acrescimos-pdf rounded-md bg-[#056579] px-3 text-xs font-bold text-white disabled:opacity-50" disabled={salvandoAcrescimo||!dataAcrescimo||!itensAcrescimo.some(item=>item.trim())} onClick={()=>void gerarAcrescimo()} data-p6-acao="documento">Gerar PDF do acréscimo</button>
<button type="button" disabled={salvandoAcrescimo||!dataAcrescimo||!itensAcrescimo.some(item=>item.trim())} className="p6-prescricao-acao p6-save-prescricao rounded-md border border-green-800 bg-green-800 px-3 text-xs font-bold text-white disabled:opacity-50" onClick={()=>void salvarAcrescimos()} data-p6-acao="principal"><span>{salvandoAcrescimo?'Salvando…':'Salvar acréscimos'}</span></button>
{avisoAcrescimo&&<span role="status" className="col-span-full w-full text-xs font-semibold">{avisoAcrescimo}</span>}</div></div>{historicoPorData(false,true)}</Section>

  return (
    <Section index={4} title="Prescrição Médica"><AbasPrescricaoP6 atual={true} onAtual={abrirAbaAtual} onAcrescimos={abrirAbaAcrescimos}/>


      <div ref={prescricaoEditorRef} className="p6-prescricao-conteudo min-w-0 max-w-full p-2" data-p6-frame="none">
        <div className="p6-prescricao-cabecalho-itens mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="p6-prescricao-itens-titulo font-bold text-primary">Itens da prescrição</span><button type="button" className="rounded border border-primary bg-primary px-3 py-2 text-xs font-bold text-primary-foreground" onClick={()=>setPadraoAberto(true)} data-p6-acao="incluir">ADICIONAR PRESCRIÇÃO PADRÃO</button></div>
        {adicionarAcrescimosAberto&&<AdicionarAcrescimosDoDiaP6 s={s} dataInicial={dataAdicionarAcrescimos||dataPrescricao} onFechar={()=>setAdicionarAcrescimosAberto(false)} formatar={item=>linhaAcrescimoP6(item.texto,0,{data:dataPrescricao,itens:[item.texto],detalhes:item.detalhe?{0:item.detalhe}:undefined,marcadores:item.marcadores?{0:item.marcadores}:undefined})} onAdicionar={itens=>{
          update(old=>adicionarAcrescimosNaPrescricaoP6(old,itens));setAdicionarAcrescimosAberto(false);setAvisoPrescricao(itens.length+' ACRÉSCIMO(S) ADICIONADO(S). CONFIRA E SALVE A PRESCRIÇÃO.')
        }}/>}

      {padraoAberto&&<PrescricaoPadrao s={s} onClose={()=>setPadraoAberto(false)} onAdicionar={itens=>{const idade=Number(String(s.idade||'').match(/^\s*(\d+)/)?.[1]);if(Number.isFinite(idade)&&idade<18)throw Error('MODELO DE ADULTOS. UTILIZE PRESCRIÇÃO PEDIÁTRICA INDIVIDUALIZADA.');update(old=>adicionarPrescricaoPadrao(old,itens));setPadraoAberto(false);}}/>}

        {todos.length===0&&<p className="mt-1.5 text-sm text-muted-foreground">Adicione uma medicação ou utilize a prescrição padrão.</p>}
        <SelecoesAcimaPrescricaoP6 setor={setor} editor={editor} s={s} set={set} update={update} hoje={hoje} confirmarSalvamento={confirmarSalvamento}/>
        <ol className="mt-1 flex flex-col gap-0.5 text-[10px] leading-tight">{linhasVisuais.filter(row=>!row.item).map(({numero,categoria})=>categoria?<LinhaBasePrescricaoP6 setor={setor} key={categoria} categoria={categoria} numero={numero} s={s} set={set} update={update} hoje={hoje} confirmarSalvamento={confirmarSalvamento} {...editor.props('base-'+categoria)}/>:null)}</ol>
        <h3 className="p6-prescricao-titulo-medico my-3 text-center text-lg font-extrabold text-primary">Prescrição médica</h3>
        <ol className="p6-prescricao-medicacoes mt-1 flex flex-col gap-0.5 text-[10px] leading-tight">{linhasMedicacoes.map(({item},i)=>{const numero=item?i+1-(i>posicaoAdicao?1:0):0;return item?.sourceText?renderAutomatico(item,numero-1):renderManual(item?.index===undefined?'':s.prescManual[item.index],item?.index??(indiceNovo>=0?indiceNovo:s.prescManual.length),numero)})}<AdicionarCuidadosPrescricaoP6 {...editor.props('adicionar-cuidados')} s={s} update={update}/></ol>

        <div className="p6-prescricao-acoes mt-2 grid grid-cols-2 items-stretch gap-2 border-t border-primary/30 pt-2 sm:grid-cols-3">
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold" onClick={()=>abrirAcrescimosDoDia()} data-p6-acao="incluir">Adicionar acréscimos</button>
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold" onClick={replicarUltimaPrescricao} data-p6-acao="secundaria"><RotateCcw aria-hidden="true" className="size-4 shrink-0"/>Replicar última</button>
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold text-primary" aria-expanded={evolucaoAberta} aria-controls={evolucaoId} onClick={()=>{setEvolucaoAberta(v=>!v);setAvisoEvolucao('')}} data-p6-acao="secundaria"><FileText aria-hidden="true" className="size-4 shrink-0"/>Últimas prescrições salvas</button>
          <label className="p6-prescricao-data flex min-w-0 flex-col justify-center text-[10px] font-semibold"><span className="sr-only">Data da prescrição</span><input aria-label="Data da prescrição atual" title="Data da prescrição" type="date" value={dataPrescricao} onChange={e=>{setDataPrescricao(e.target.value);set({prescricaoDataAtualP6:e.target.value})}} className="h-10 w-full min-w-0 rounded-md border bg-background px-1.5 text-xs font-normal"/></label>
          <button type="button" aria-label="Gerar PDF da prescrição" className="p6-prescricao-acao rounded-md bg-[#056579] px-3 text-xs font-bold text-white shadow-sm hover:bg-[#034b5a]" onClick={abrirEditorPdf} data-p6-acao="documento">Gerar PDF</button>
          <button type="button" className="p6-prescricao-acao p6-save-prescricao rounded-md border border-green-800 bg-green-800 px-3 text-xs font-bold text-white disabled:opacity-60" onClick={()=>void salvarPrescricaoDia()} disabled={salvandoPrescricao} data-p6-acao="principal"><Save aria-hidden="true" className="size-4 shrink-0"/><span>{salvandoPrescricao?'SALVANDO...':'SALVAR PRESCRIÇÃO'}</span></button>
        </div>
        <div className="p6-prescricao-secundarias my-2 grid grid-cols-1 items-stretch gap-2">
          <button type="button" className="p6-prescricao-acao rounded-md border border-amber-500/50 bg-card px-3 text-left text-xs font-semibold" aria-expanded={verificacaoAberta} onClick={()=>setVerificacaoAberta(v=>!v)}><span className="p6-alerta-vermelho" aria-hidden="true">!</span><span>Verificar alergias e interações<span className="block text-[10px] font-normal">{alergiasComCorrespondencia.length+alertasInteracao.length?`${alergiasComCorrespondencia.length+alertasInteracao.length} alerta(s) automático(s)`:'Sem alerta automático'}</span></span></button>
        </div><div className="my-1.5 text-xs">{avisoPrescricao&&<p role={avisoPrescricao.includes("AINDA NÃO")?"alert":"status"} className={"mt-2 rounded border p-2 text-sm font-bold "+(avisoPrescricao.includes("AINDA NÃO")?"border-red-600 text-red-700":"border-emerald-600 text-emerald-800")}>{avisoPrescricao}</p>}</div>
      </div>
      {evolucaoAberta&&<section ref={historicoRef} id={evolucaoId} className="space-y-2 rounded border border-primary p-3" aria-label="Últimas prescrições salvas"><div className="flex justify-end" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>setEvolucaoAberta(false)} data-p6-acao="secundaria">Fechar prescrições</button></div>{historicoPorData(true)}</section>}
      {phmPrescricao&&phmPrescricao.contexto===contextoPhm&&<PhmPrescricaoP6 key={contextoPhm} s={s} numero={numero} hoje={phmPrescricao.data} profissional={profissional} pedido={phmPrescricao.pedido} update={update} onClose={()=>setPhmPrescricao(null)}/>}
      {pdfPendente&&<div className="p6-clinical-dialog fixed inset-0 z-[14000] flex items-center justify-center bg-black/40 p-3" role="alertdialog" aria-modal="true" aria-labelledby="p6-substituir-prescricao" onKeyDown={e=>{if(e.key==='Escape'&&!salvandoPrescricao)setPdfPendente(null)}}><div className="w-full max-w-sm space-y-3 rounded-lg border bg-background p-4 shadow-xl"><strong id="p6-substituir-prescricao" className="block text-sm">Substituir a prescrição anterior?</strong><p className="text-sm">Já existe uma prescrição de {pdfPendente.data.split('-').reverse().join('/')}. Deseja gerar este PDF e registrá-lo como a prescrição atual desta data?</p><div className="flex justify-end gap-2" data-p6-acoes="linha"><button type="button" disabled={salvandoPrescricao} className="rounded border px-4 py-2 text-sm" onClick={()=>setPdfPendente(null)} data-p6-acao="cancelar">Não</button><button type="button" disabled={salvandoPrescricao} className="rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>void registrarPdfAtual(pdfPendente)} data-p6-acao="principal">Sim</button></div></div></div>}
      {pdfEditorAberto&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-labelledby="p6-prescricao-pdf-titulo" onClick={()=>setPdfEditorAberto(false)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPdfEditorAberto(false)}}}><div onClick={e=>e.stopPropagation()} className="p6-clinical-dialog-panel flex max-h-[92vh] w-full max-w-3xl flex-col rounded-lg bg-background p-4 shadow-xl"><div className="p6-clinical-dialog-title mb-3 flex items-center justify-between gap-2"><h3 id="p6-prescricao-pdf-titulo" className="text-base font-bold">REVISAR PRESCRIÇÃO — PDF</h3><button data-p6-x type="button" aria-label="Fechar editor" className="rounded border px-3 py-1" onClick={()=>setPdfEditorAberto(false)} data-p6-acao="fechar">×</button></div><p className="mb-2 text-xs text-muted-foreground">Edite o conteúdo antes de gerar o PDF. A ordem do PDF é: medicações de horário, SOS e cuidados.</p><textarea aria-label="Conteúdo editável do PDF da prescrição" rows={Math.min(18,Math.max(8,itensPdfDraft.length+2))} value={itensPdfDraft.join('\n')} onChange={e=>setItensPdfDraft(e.target.value.split(/\r?\n/))} className="min-h-52 w-full flex-1 resize-y rounded-md border bg-background p-3 text-sm"/><div className="p6-clinical-dialog-actions mt-3 flex flex-wrap justify-end gap-2" data-p6-acoes="linha"><button type="button" className="rounded-md border px-4 py-2 text-sm" onClick={()=>setPdfEditorAberto(false)} data-p6-acao="cancelar">Cancelar</button><button type="button" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" disabled={salvandoPrescricao} onClick={solicitarPdfAtual} data-p6-acao="documento">Gerar PDF</button></div></div></div>}
      {verificacaoAberta&&<section aria-label="Verificação de alergias e interações" className="mt-2 rounded-lg border border-amber-500/40 bg-amber-50/70 p-2 text-xs text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
        <div className="mt-2 space-y-2 border-t border-amber-700/20 pt-2">
        {s.alergias.trim()?<p><b>Alergias registradas:</b> {s.alergias}</p>:<p className="font-semibold">Alergias não registradas. Confirme com paciente/família e complete Identificação antes de prescrever.</p>}
        {alergiasComCorrespondencia.map((x,i)=><p key={'al'+i} role="alert" className="rounded-md border border-red-500/50 bg-red-50 p-2 font-semibold text-red-900 dark:bg-red-950/40 dark:text-red-100">Possível correspondência: alergia “{x.alergia}” e prescrição “{x.item}”. Confirme substância, reação e histórico antes de administrar.</p>)}
        {alertasInteracao.map((x,i)=><p key={'int'+i} role="alert" className="rounded-md border border-amber-600/50 bg-amber-100/70 p-2 dark:bg-amber-900/30">⚠ {x}</p>)}
        {!alergiasComCorrespondencia.length&&!alertasInteracao.length&&<p>Nenhuma regra automática reconhecida para os itens atuais; isso não exclui alergia ou interação.</p>}
        <p className="border-t border-amber-700/20 pt-2 text-[10px] leading-relaxed">Avisos pontuais para conferência; não substituem análise clínica, reconciliação medicamentosa ou base completa de interações. Referências oficiais: <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=42c92fcc-21d2-d32a-e063-6294a90a8312" target="_blank" rel="noreferrer">cloreto de potássio</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=11d06acd-1351-4afd-a16a-f035758e2a27" target="_blank" rel="noreferrer">espironolactona</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d978e06e-b758-460b-81d3-69f7a5b89b00" target="_blank" rel="noreferrer">enoxaparina</a>.</p>
        </div>
      </section>}

      {antibioticoRenal&&<AjusteRenalAtbPopup fixo pediatria={setor==='Pediatria'} medicamento={antibioticoRenal} dados={s} onClose={()=>setAntibioticoRenal(null)}/>}
    </Section>
  )
}





