import {plantaoAtual,formatarDataHoraRegistro} from '@/lib/plantao-atual'
import { FotoClinica } from '../foto-clinica'
import { downloadPrescricaoModeloPdf, downloadTextPdf } from '@/lib/pdf-download'
import { useId, useState } from 'react'
import { Clock, RotateCcw, FileText, Save } from 'lucide-react'
import {ultimaEvolucaoPaciente} from '@/lib/ultima-evolucao-paciente'
import { doseAutocompleteOptions, MEDICATION_DOSES } from '@/lib/medication-options'
import { APRESENTACOES_INJETAVEIS, apresentacoesParaMedicamento, opcoesApresentacoes } from '@/lib/medication-presentations'
import { mesmoConteudo } from '@/lib/confirmar-salvamento'
import { ANTIBIOTICOS, DVAS, SEDATIVOS, emptyAtb, MEDICAMENTOS, itemPontualOuCondicional, resumirPrescricao, prescricaoAuto, nomeProfilaxiaAtual, prescricaoItemOculto, prescricaoVisualAtual, removerItemPrescricao, ordenarItensPrescricaoPdf, setGrowingList, prescricaoSemDuplicatas, juntarPrescricao, atualizarPrescricaoManual } from '@/lib/uti'
import { AutoCompleteInput, Section, TextInput } from '../form'
import type { SectionProps } from '../types'
import type { LeitoState } from '@/lib/uti'

const destinosImportacao = {
  prescricao: 'Só prescrição', atb: 'Antibióticos', tev: 'Profilaxia TEV',
  lamg: 'Profilaxia LAMG', dieta: 'Dieta', hidratacao: 'Hidratação EV', agua: 'Água filtrada oral/gavagem',
  sedacao: 'Sedação', dva: 'Drogas vasoativas',
} as const
type DestinoImportacao = keyof typeof destinosImportacao

const normalImportacao = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const inicioItem = (texto: string) => texto.trim().replace(/^\d+\s*[.)-]\s*/, '')
const reconhecerNome = (texto: string, nomes: readonly string[]) => [...nomes].sort((a,b)=>b.length-a.length).find(nome=>{
  const inicio = normalImportacao(nome)
  const linha = normalImportacao(inicioItem(texto))
  return linha.startsWith(inicio) && !/[a-z]/.test(linha[inicio.length] || '')
})
function separarPrescricao(texto: string): string[] {
  const nomes = [...MEDICAMENTOS, ...ANTIBIOTICOS, ...DVAS.map(d=>d.n), ...SEDATIVOS.map(d=>d.n),
    'Dieta', 'SF 0,9%', 'SF 0.9%', 'Soro fisiológico', 'Ringer lactato', 'Ringer',
    'Hidratação EV', 'Hidratação venosa', 'Água filtrada', 'SF', 'Heparina', 'Enoxa', 'Clexane', 'Tramal', 'Nitroprussiato']
  const alternativas = [...new Set(nomes.map(normalImportacao))].sort((a,b)=>b.length-a.length)
    .map(nome=>nome.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')).join('|')
  const inicio = new RegExp('(?:^|\\s+)(?:'+alternativas+')(?=\\s|[:;,]|$)','g')
  const itens: string[] = []
  const adicionar = (trecho: string) => {
    if (itens.length && /^(?:\[|[+(]|\b(?:ev|vo|im|sc|d\s*[01i]|in[ií]cio)\b)/i.test(trecho)) itens[itens.length-1] += " "+trecho
    else if(trecho) itens.push(trecho)
  }
  for (const bloco of texto.split(/[\r\n\t;]+| {2,}/).map(x=>x.trim()).filter(Boolean)) {
    const normal = normalImportacao(bloco)
    let corte = 0
    for (const marca of normal.matchAll(inicio)) {
      const pos = marca.index! + marca[0].search(/\S/)
      if (pos===0) continue
      const anterior = normal.slice(corte,pos).trim()
      if (!anterior || /(?:\+|\b(?:em|com|de|diluir))$/.test(anterior) || /^\d+[.)-]?$/.test(anterior)) continue
      adicionar(bloco.slice(corte,pos).trim())
      corte = pos
    }
    adicionar(bloco.slice(corte).trim())
  }
  return itens
}
function sugerirDestino(texto: string): DestinoImportacao {
  const linha = normalImportacao(inicioItem(texto))
  if (reconhecerNome(texto, ANTIBIOTICOS)) return 'atb'
  if (/^(?:heparina|enoxaparina|clexane|enoxa)\b/.test(linha)) return 'tev'
  if (/^(?:omeprazol|pantoprazol)\b/.test(linha)) return 'lamg'
  if (/^agua filtrada\b/.test(linha)) return 'agua'
  if (/^dieta\b/.test(linha)) return 'dieta'
  if (/^(?:hidratacao (?:ev|venosa)|ringer(?: lactato)?|soro fisiologico|sf)\b/.test(linha)) return 'hidratacao'
  if (reconhecerNome(texto, DVAS.flatMap(d=>[d.n,d.k,...(d.k==='nipride'?['nitroprussiato']:[])]))) return 'dva'
  if (/^(?:propofol|midazolam|fentanil|precedex|dexmedetomidina|cetamina|ketamina)\b/.test(linha)) return 'sedacao'
  return 'prescricao'
}
function inicioAntibiotico(texto: string, dataPrescricao: string) {
  const data = normalImportacao(texto).match(/\b(?:d\s*[01i]|(?:data\s+de\s+)?inicio)\s*[:=–-]?\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?\b/)
  if (!data) return ''
  const [,dia,mes,ano] = data
  const iso = (ano?.length===2 ? '20'+ano : ano || dataPrescricao.slice(0,4))+'-'+mes.padStart(2,'0')+'-'+dia.padStart(2,'0')
  const dt = new Date(iso+'T00:00:00Z')
  return Number.isFinite(dt.valueOf()) && dt.toISOString().slice(0,10)===iso ? iso : ''
}
function aplicarItensImportados(st: LeitoState, itens: {texto:string;destino:DestinoImportacao}[], data: string): LeitoState {
  const next = {...st, atbs:[...st.atbs], sedo:{...st.sedo}, dva:{...st.dva}}
  const manuais = st.prescManual.filter(Boolean)
  for (const {texto,destino} of itens) {
    const linha = inicioItem(texto)
    const nome = reconhecerNome(linha,[...MEDICAMENTOS,'Heparina','Enoxa','Clexane','Tramal']) || linha.split(/\s+\d/)[0].trim()
    if (!nome) continue
    if (destino==='atb') {
      const inicio = inicioAntibiotico(linha,data)
      const existente = next.atbs.findIndex(atb=>normalImportacao(atb.nome.trim())===normalImportacao(nome))
      if (existente>=0) {
        if (!next.atbs[existente].data && inicio) next.atbs[existente] = {...next.atbs[existente],data:inicio}
        next.atbSim = true
        continue
      }
      const ativos = next.atbs.filter(atb=>atb.nome.trim())
      if (ativos.length<10) {
        next.atbs = [...ativos,{...emptyAtb(),nome,data:inicio}]
        next.atbSim = true
        continue
      }
    }
    if (destino==='tev' && !next.tevTxt) {next.tevSim=true;next.tevTxt=nome;continue}
    if (destino==='lamg' && !next.lamgTxt) {next.lamgSim=true;next.lamgTxt=nome;continue}
    if (destino==='dieta' && !next.dietaVia) {
      const dieta = linha.replace(/^dieta\s*[:–-]?\s*/i,'').trim()
      if(dieta){next.dietaVia=/^zero\b/i.test(dieta)?'Zero':dieta;continue}
    }
    if (destino==='hidratacao' || destino==='agua') {
      const velocidade = linha.match(/(\d+(?:[.,]\d+)?)\s*m[lL]\s*(?:\/\s*|por\s+)?h(?:ora)?\b/i)?.[1] || ''
      const volume = linha.match(/(\d+(?:[.,]\d+)?)\s*ml\b(?!\s*(?:\/\s*|por\s+)?h(?:ora)?\b)/i)?.[1] || ''
      const horas = linha.match(/\b(\d+(?:[.,]\d+)?)\s*(?:h?\s*\/\s*\1\s*h|em\s+\1\s*(?:h|horas?)|h(?=\s+de\s+\1))/i)?.[1]
        || linha.match(/(?:a cada|de)\s+(\d+(?:[.,]\d+)?)\s*(?:h|horas?)\b/i)?.[1] || ''
      const h = Number(horas.replace(',','.'))
      const total = volume && h>0 ? String(Number((Number(volume.replace(',','.'))*24/h).toFixed(2))) : ''
      const oral = destino==='agua'
      const temEv = next.hidroVia==='venosa'||next.hidroVia==='ambas'
      const temOral = next.hidroVia==='oral_gavagem'||next.hidroVia==='ambas'
      if ((oral && temOral) || (!oral && temEv)) { manuais.push(texto); continue }
      if (oral) {
        if (temEv) {
          next.hidroVenosaSol=next.hidroSol
          next.hidroVenosaVol=next.hidroVol
          next.hidroVenosaMlH=next.hidroMlH
          next.hidroVia='ambas'
        } else {
          next.hidroVia='oral_gavagem'
          next.hidroSol='Água filtrada'
          next.hidroDoseMl=volume
          next.hidroIntervaloH=horas
        }
        next.hidroOralSol='Água filtrada'
        next.hidroOralDoseMl=volume
        next.hidroOralIntervaloH=horas
      } else {
        const solucao = linha.replace(/^hidrata[cç][aã]o\s+(?:ev|venosa)\s*[:–-]?\s*/i,'').split(/\s+\d+(?:[.,]\d+)?\s*ml\b/i)[0].trim()
        if (!solucao) { manuais.push(texto); continue }
        if (temOral) {
          next.hidroOralSol=next.hidroSol
          next.hidroOralDoseMl=next.hidroDoseMl
          next.hidroOralIntervaloH=next.hidroIntervaloH
          next.hidroVia='ambas'
        } else next.hidroVia='venosa'
        next.hidroSol=solucao
        next.hidroVol=total
        next.hidroMlH=velocidade
        next.hidroVenosaSol=solucao
        next.hidroVenosaVol=total
        next.hidroVenosaMlH=velocidade
        if (volume && !total) manuais.push(texto)
      }
      continue
    }
    if (destino==='dva') {
      const droga = DVAS.find(d=>reconhecerNome(linha,[d.n,d.k,...(d.k==='nipride'?['Nitroprussiato']:[])]))
      if(droga){next.dvaSim=true;next.dva[droga.k]={...(next.dva[droga.k] ?? {conc:'',vazao:''}),on:true,textoImportado:linha};continue}
    }
    if (destino==='sedacao') {
      const droga = SEDATIVOS.find(d=>reconhecerNome(linha,[d.n,...(d.k==='precedex'?['Dexmedetomidina']:d.k==='ketamina'?['Ketamina']:d.k==='tramadol'?['Tramal']:[])]))
      if(droga){next.sedoSim=true;next.sedo[droga.k]={...(next.sedo[droga.k] ?? {vazao:''}),on:true,textoImportado:linha};continue}
    }
    manuais.push(texto)
  }
  return atualizarPrescricaoManual(next,[...manuais,''])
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


const limparCondicionais=(s:string)=>s.replace(/\b(?:ACM|SOS|S\/?N|SE NECESS[ÁA]RIO|A CRIT[ÉE]RIO M[ÉE]DICO)\b/gi,'').replace(/\s{2,}/g,' ').trim()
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
const FORMATOS_MEDICAMENTOS = Object.entries(APRESENTACOES_INJETAVEIS).flatMap(([medicamento,dados])=>
 dados.opcoes.map(apresentacao=>({
  medicamento, apresentacao,
  texto:medicamento+' '+apresentacao
   .replace(/^(?:Frasco-ampola|Ampola|Frasco|Seringa|Bolsa)\s+/i,'')
   .replace(/\s+\([^)]*(?:mg|mcg|UI)\/mL[^)]*\)\s*$/i,'')
   .trim()
 }))
)
const OPCOES_MEDICAMENTOS_COM_APRESENTACOES=Array.from(new Set([
 ...FORMATOS_MEDICAMENTOS.map(item=>item.texto),...OPCOES_MEDICAMENTOS
]))
// Mostra somente o item a prescrever: os valores clínicos ficam nos tópicos de origem.
function linhaAutomaticaBasicaP6(origem:string,s:SectionProps['s']):string{
 const linha=origem.trim()
 if(/^Hidrata[çc][aã]o Venosa\s*:/i.test(linha)){
   return linha.replace(/^Hidrata[çc][aã]o Venosa\s*:\s*/i,'').split(/\s+[—–]\s+/)[0].trim()
 }
 if(/^Hidrata[çc][aã]o Oral\/Gavagem\s*:/i.test(linha)){
   const solucao=linha.replace(/^Hidrata[çc][aã]o Oral\/Gavagem\s*:\s*/i,'').split(/\s+[—–]\s+/)[0].trim()
   if(/^[aá]gua\b/i.test(solucao)){
     const dose=s.hidroVia==='ambas'?s.hidroOralDoseMl:s.hidroDoseMl
     const intervalo=s.hidroVia==='ambas'?s.hidroOralIntervaloH:s.hidroIntervaloH
     return [solucao+' por gavagem',dose?dose+' mL':'',intervalo?'a cada '+intervalo+' h':''].filter(Boolean).join(' ')
   }
   return solucao
 }
 if(/^Antibi[oó]tico\s*:/i.test(linha)){
   return linha.replace(/^Antibi[oó]tico\s*:\s*/i,'').replace(/\s*\(In[ií]cio:\s*[^)]*\)/ig,'').split(/\s+[—–]\s+/)[0].trim()
 }
 // Dieta e diálise não são medicamentos; seus dados próprios permanecem intactos.
 if(/^(?:Dieta\b|Hemodi[aá]lise\b)/i.test(linha))return linha
 // Sedação, DVA, profilaxias e demais fármacos: sem concentração/vazão do tópico.
 return linha.split(/\s+[—–]\s+/)[0].trim()
}
function sugestaoApresentacao(texto:string){
 return FORMATOS_MEDICAMENTOS.find(item=>item.texto===texto)||null
}
function prefixoComApresentacao(valor:string,apresentacao:string){
 return FORMATOS_MEDICAMENTOS.find(item=>item.apresentacao===apresentacao&&
  (valor===item.texto||valor.startsWith(item.texto+' ')))?.texto||''
}
const APRAZAMENTOS_PRESCRICAO=['1/1h','2/2h','3/3h','4/4h','6/6h','8/8h','12/12h','24/24h','48/48h','72/72h','Dose única'] as const
const VIAS_PRESCRICAO=['Oral (VO)','Sonda gástrica/enteral (SNG/SNE)','Gastrostomia/jejunostomia','Intravenosa (EV/IV)','Intramuscular (IM)','Subcutânea (SC)','Sublingual (SL)','Bucal','Inalatória/nebulização','Nasal','Retal','Tópica','Transdérmica','Oftálmica','Otológica','Intradérmica','Intraóssea','Intratecal','Intra-articular','Epidural/peridural','Intraperitoneal','Intravesical','Vaginal','Uretral','Outra via (especificar abaixo)'] as const
const APRESENTACOES_PRESCRICAO=['Comprimido','Cápsula','Ampola','Frasco-ampola','Frasco','Gotas','Sachê','Seringa','Bolsa','Bisnaga','Outro'] as const
function EscolherApresentacao({medicamento,valor,onChange,indice}:{medicamento:string;valor:string;onChange:(v:string)=>void;indice:number}){
 const catalogo=apresentacoesParaMedicamento(medicamento)
 const opcoes=opcoesApresentacoes(medicamento,valor)
 return <div className="flex min-w-0 flex-col gap-1 text-xs font-semibold">
  <label htmlFor={`presc-apresentacao-${indice}`}>Apresentação da embalagem (não é a dose)</label>
  <select id={`presc-apresentacao-${indice}`} aria-label={`Apresentação do item ${indice}`} value={valor} onChange={e=>onChange(e.target.value)} className="h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm font-normal">
   <option value="">Selecione a apresentação</option>{opcoes.map(opcao=><option key={opcao} value={opcao}>{opcao}</option>)}
   {!catalogo&&APRESENTACOES_PRESCRICAO.filter(x=>!opcoes.includes(x)).map(opcao=><option key={opcao}>{opcao}</option>)}
  </select>
  <input type="text" aria-label={`Outra apresentação do item ${indice}`} value={valor} onChange={e=>onChange(e.target.value)} placeholder="Outra apresentação: concentração e volume do rótulo" className="h-10 min-w-0 rounded-md border border-input bg-background px-2 text-sm font-normal"/>
  {catalogo&&<a href={catalogo.fonte} target="_blank" rel="noreferrer" className="font-normal underline text-muted-foreground">Conferir fonte e rótulo do produto disponível</a>}
 </div>
}
type ResumoDetalhe = NonNullable<NonNullable<LeitoState['prescEditadosDetalhes']>[string]>
type ResumoCampo = 'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade'

const VIAS_RESUMO: Array<[string,string]> = [
  ['', '—'], ['EV', 'EV'], ['VO', 'VO'], ['SNG/SNE', 'SNG/SNE'], ['GTT/JT', 'GTT/JT'],
  ['IM', 'IM'], ['SC', 'SC'], ['SL', 'SL'], ['INAL', 'Inalatória'], ['NASAL', 'Nasal'],
  ['RETAL', 'Retal'], ['TÓPICA', 'Tópica'], ['TD', 'Transdérmica'], ['OFTAL', 'Oftálmica'],
  ['OTO', 'Otológica'], ['ID', 'Intradérmica'], ['IO', 'Intraóssea'], ['IT', 'Intratecal'],
  ['IA', 'Intra-articular'], ['OUTRA', 'Outra'],
]
const HORARIOS_RESUMO = ['', '1/1h','2/2h','3/3h','4/4h','6/6h','8/8h','12/12h','24/24h','48/48h','72/72h','Dose única']
const VIA_SIGLA: Record<string,string> = {
  'Oral (VO)':'VO', 'Sonda gástrica/enteral (SNG/SNE)':'SNG/SNE', 'Gastrostomia/jejunostomia':'GTT/JT',
  'Intravenosa (EV/IV)':'EV', 'Intramuscular (IM)':'IM', 'Subcutânea (SC)':'SC', 'Sublingual (SL)':'SL',
  'Bucal':'BUCAL', 'Inalatória/nebulização':'INAL', 'Nasal':'NASAL', 'Retal':'RETAL', 'Tópica':'TÓPICA',
  'Transdérmica':'TD', 'Oftálmica':'OFTAL', 'Otológica':'OTO', 'Intradérmica':'ID', 'Intraóssea':'IO',
  'Intratecal':'IT', 'Intra-articular':'IA', 'Outra via (especificar abaixo)':'OUTRA',
}

function CompactoDetalhesPrescricao({
  detalhe,
  onChange,
}: {
  detalhe: ResumoDetalhe
  onChange: (campo: ResumoCampo, valor: string) => void
}) {
  const via = VIA_SIGLA[detalhe.via || ''] || detalhe.via || ''
  return <div className="mt-1 grid w-full grid-cols-4 gap-1 border-t border-current/15 pt-1 text-[10px]">
    <label className="flex min-w-0 items-center gap-1 font-semibold">Dose
      <input aria-label="Dose" value={detalhe.dose || ''} onChange={e=>onChange('dose',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border bg-background px-1.5 text-[10px] font-normal" />
    </label>
    <label className="flex min-w-0 items-center gap-1 font-semibold">Qtd.
      <input aria-label="Quantidade" type="number" min="0" step="0.5" value={detalhe.quantidade || ''} onChange={e=>onChange('quantidade',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border bg-background px-1.5 text-[10px] font-normal" />
    </label>
    <label className="flex min-w-0 items-center gap-1 font-semibold">Horário
      <select aria-label="Horário" value={detalhe.aprazamento || ''} onChange={e=>onChange('aprazamento',e.target.value)} className="h-7 min-w-0 flex-1 rounded border bg-background px-1 text-[10px] font-normal">
        {HORARIOS_RESUMO.map(opcao=><option key={opcao} value={opcao}>{opcao || '—'}</option>)}
      </select>
    </label>
    <label className="flex min-w-0 items-center gap-1 font-semibold">Via
      <select aria-label="Via" value={via} onChange={e=>onChange('via',e.target.value)} className="h-7 min-w-0 flex-1 rounded border bg-background px-1 text-[10px] font-normal">
        {VIAS_RESUMO.map(([valor,label])=><option key={valor} value={valor}>{label}</option>)}
      </select>
    </label>
    <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Apresentação
      <select aria-label="Apresentação" value={detalhe.apresentacao || ''} onChange={e=>onChange('apresentacao',e.target.value)} className="h-7 min-w-0 flex-1 rounded border bg-background px-1 text-[10px] font-normal">
        <option value="">—</option>{APRESENTACOES_PRESCRICAO.map(opcao=><option key={opcao}>{opcao}</option>)}
      </select>
    </label>
    <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Diluição
      <input aria-label="Diluição" value={detalhe.diluicao || ''} onChange={e=>onChange('diluicao',e.target.value)} placeholder="Ex.: 100 mL SF" className="h-7 min-w-0 flex-1 rounded border bg-background px-1.5 text-[10px] font-normal" />
    </label>
    <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Modo
      <input aria-label="Modo de administração" value={detalhe.modoAdministracao || ''} onChange={e=>onChange('modoAdministracao',e.target.value)} placeholder="Ex.: correr em 3 horas" className="h-7 min-w-0 flex-1 rounded border bg-background px-1.5 text-[10px] font-normal" />
    </label>
  </div>
}

/** Versão compacta do tópico principal para o atalho Resumo por tópico. */
export function PrescricaoResumo({ s, update, confirmarSalvamento }: SectionProps) {
  const [abertos,setAbertos]=useState<Record<string,boolean>>({})
  const [salvando,setSalvando]=useState(false)
  const [status,setStatus]=useState('')
  const itens=prescricaoVisualAtual(s).filter(item=>item.texto?.trim())

  const chaveItem=(item: {sourceText?:string; index?:number}, i:number)=>item.sourceText||('manual-'+(item.index ?? i))
  const detalheItem=(item: {sourceText?:string; index?:number}, i:number):ResumoDetalhe => {
    const chave=item.sourceText ? item.sourceText : String(item.index ?? i)
    return (item.sourceText ? s.prescEditadosDetalhes?.[chave] : s.prescManualDetalhes?.[chave]) || {}
  }
  const alterarTexto=(item: {sourceText?:string; index?:number}, valor:string)=>update(old=>{
    if(item.sourceText)return {...old,prescEditados:{...(old.prescEditados||{}),[item.sourceText]:valor}}
    if(item.index!==undefined)return {...old,prescManual:old.prescManual.map((texto,index)=>index===item.index?valor:texto)}
    return old
  })
  const alterarDetalhe=(item: {sourceText?:string; index?:number}, i:number, campo:ResumoCampo, valor:string)=>update(old=>{
    const chave=item.sourceText ? item.sourceText : String(item.index ?? i)
    const origem=item.sourceText ? 'prescEditadosDetalhes' : 'prescManualDetalhes'
    const todos={...(old[origem]||{})} as Record<string,ResumoDetalhe>
    const atual={...(todos[chave]||{}),[campo]:valor}
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade)delete todos[chave]
    else todos[chave]=atual
    return {...old,[origem]:todos}
  })
  const salvar=async()=>{
    setSalvando(true);setStatus('SALVANDO...')
    const ok=await confirmarSalvamento?.(()=>true)
    setSalvando(false);setStatus(ok===false?'Confira a conexão e tente novamente.':'PRESCRIÇÃO SALVA')
    window.setTimeout(()=>setStatus(''),2500)
  }
  return <div className="space-y-1.5">
    {itens.length===0?<p className="rounded border p-2 text-xs text-muted-foreground">Nenhum medicamento registrado neste leito.</p>:<ol className="space-y-1">{itens.map((item,i)=>{
      const chave=chaveItem(item,i), detalhe=detalheItem(item,i), aberto=!!abertos[chave]
      const cor=item.origem==='topico'?'border-sky-400/80 bg-sky-50 text-slate-900 dark:bg-sky-950/50 dark:text-sky-100':'border-emerald-400/80 bg-emerald-50 text-slate-900 dark:bg-emerald-950/50 dark:text-emerald-100'
      const resumo=[detalhe.dose,detalhe.quantidade,detalhe.apresentacao,detalhe.aprazamento,VIA_SIGLA[detalhe.via||'']||detalhe.via].filter(Boolean).join(' · ')
      return <li key={chave} className={"min-w-0 rounded border px-1.5 py-1 text-[11px] leading-tight "+cor}>
        <div className="flex min-w-0 items-center gap-1">
          <span className="w-4 shrink-0 text-right font-bold">{i+1}.</span>
          <div className="min-w-0 flex-1">
            <AutoCompleteInput value={item.texto} onChange={valor=>alterarTexto(item,valor)} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione medicamento e apresentação" ariaLabel={'Item de prescrição '+(i+1)}/>
          </div>
          <button type="button" aria-expanded={aberto} aria-label={'Abrir horário e via da medicação '+(i+1)} className="max-w-[42%] min-w-0 rounded border border-current/30 px-1.5 py-0.5 font-semibold" onClick={()=>setAbertos(v=>({...v,[chave]:!v[chave]}))}><span className="block truncate">{resumo||'Horário e via'} {aberto?'▴':'▾'}</span></button>
        </div>
        {aberto&&<CompactoDetalhesPrescricao detalhe={detalhe} onChange={(campo,valor)=>alterarDetalhe(item,i,campo,valor)}/>}
      </li>
    })}</ol>}
    <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-1.5">
      <span role="status" className="text-[10px] font-semibold text-muted-foreground">{status}</span>
      <button type="button" className="p6-save-prescricao rounded border-2 border-[#056579] bg-[#056579] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-sm disabled:opacity-60" onClick={()=>void salvar()} disabled={salvando}>{salvando?'SALVANDO...':'💾 SALVAR PRESCRIÇÃO'}</button>
    </div>
  </div>
}

export function Prescricao({ s, set, update, confirmarSalvamento, hoje, hospital, profissional }: SectionProps) {
  const [evolucaoAberta,setEvolucaoAberta]=useState(false)
  const [avisoEvolucao,setAvisoEvolucao]=useState('')
  const evolucaoId=useId()
  const evolucaoSalva=ultimaEvolucaoPaciente(s)
  const copiarEvolucao=async()=>{
    if(!evolucaoSalva)return
    try{await navigator.clipboard.writeText(evolucaoSalva.texto);setAvisoEvolucao('Evolução copiada.')}
    catch{setAvisoEvolucao('Não foi possível copiar. Selecione o texto para copiar.')}
  }
  const [abaPrescricao,setAbaPrescricao]=useState<'atual'|'acrescimos'>('atual')
  const [dataPrescricao,setDataPrescricao]=useState(hoje)
  const [dataAcrescimo,setDataAcrescimo]=useState(hoje)
  const [historicoAberto,setHistoricoAberto]=useState(false)
  const [verificacaoAberta,setVerificacaoAberta]=useState(false)
  const [historicoAcrescimosAberto,setHistoricoAcrescimosAberto]=useState(false)
  const [avisoAcrescimo,setAvisoAcrescimo]=useState('')
  const [destinosRevisados,setDestinosRevisados]=useState<Record<number,DestinoImportacao>>({})
  const [importacaoPrescricaoAberta,setImportacaoPrescricaoAberta]=useState(false)
  const [salvandoPrescricao,setSalvandoPrescricao]=useState(false)
  const [avisoPrescricao,setAvisoPrescricao]=useState('')
  const [edicaoItem,setEdicaoItem]=useState<{source:string;value:string;sos:boolean;acm:boolean}|null>(null)
  const [pdfEditorAberto,setPdfEditorAberto]=useState(false)
  const [itensPdfDraft,setItensPdfDraft]=useState<string[]>([])
  const [detalhesAbertos,setDetalhesAbertos]=useState<Record<string,boolean>>({})
 const salvarPrescricaoDia=async()=>{
  if(!s.nomeCompleto?.trim()){window.alert('Identifique o paciente antes de salvar a prescrição.');return}
  const snapshot={prescManual:[...s.prescManual],prescManualMarcadores:s.prescManualMarcadores,prescManualDetalhes:s.prescManualDetalhes,prescEditados:s.prescEditados,prescEditadosMarcadores:s.prescEditadosMarcadores,prescEditadosDetalhes:s.prescEditadosDetalhes,prescOcultos:s.prescOcultos,atbs:[...(s.atbs||[])],atbSim:s.atbSim,tevSim:s.tevSim,tevTxt:s.tevTxt,lamgSim:s.lamgSim,lamgTxt:s.lamgTxt,dietaVia:s.dietaVia,dietaTipo:s.dietaTipo,dietaVazao:s.dietaVazao,hidroVia:s.hidroVia,hidroSol:s.hidroSol,hidroVol:s.hidroVol,hidroMlH:s.hidroMlH,hidroDoseMl:s.hidroDoseMl,hidroIntervaloH:s.hidroIntervaloH,hidroOralSol:s.hidroOralSol,hidroOralDoseMl:s.hidroOralDoseMl,hidroOralIntervaloH:s.hidroOralIntervaloH,hidroVenosaSol:s.hidroVenosaSol,hidroVenosaVol:s.hidroVenosaVol,hidroVenosaMlH:s.hidroVenosaMlH}
  const atual={id:crypto.randomUUID(),data:dataPrescricao,profissional:profissional?.trim()||'Profissional não registrado',salvoEm:new Date().toISOString(),turno:plantaoAtual().turno,itens:todosComMarcadores.map(item=>item.texto),antibioticos:(s.atbs||[]).filter(a=>a.nome.trim()).map(a=>({...a})),snapshot}
  if(!window.confirm('Salvar prescrição de '+dataPrescricao+' para '+s.nomeCompleto+'?'))return
  setSalvandoPrescricao(true);setAvisoPrescricao('SALVANDO NO BANCO...')
  update(old=>({...old,prescricaoHistorico:[...(old.prescricaoHistorico||[]),atual].sort((a,b)=>a.data.localeCompare(b.data))}))
  const confirmou=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoHistorico?.some(item=>item.id===atual.id&&mesmoConteudo(item,atual))))
  setSalvandoPrescricao(false)
  setAvisoPrescricao(confirmou?'PRESCRIÇÃO SALVA NO BANCO':'PRESCRIÇÃO AINDA NÃO CONFIRMADA NO BANCO. CONFIRA A CONEXÃO E TENTE NOVAMENTE.')
 }
 const replicarUltimaPrescricao=()=>{
  const ultima=[...(s.prescricaoHistorico||[])].sort((a,b)=>(b.salvoEm||b.data).localeCompare(a.salvoEm||a.data))[0]
  if(!ultima){window.alert('Não há prescrição salva para replicar.');return}
  if(!window.confirm('Replicar a prescrição salva de '+ultima.data+'? Os itens e detalhes atuais serão substituídos.'))return
  const snap=ultima.snapshot
  update(old=>snap?({...old,...snap}):({...old,prescManual:[...ultima.itens],prescOcultos:prescricaoAuto(old),atbs:[...ultima.antibioticos],atbSim:ultima.antibioticos.length>0}))
  setDataPrescricao(ultima.data)
  setAvisoPrescricao('PRESCRIÇÃO DE '+ultima.data+' REPLICADA. CONFIRA OS ITENS ANTES DE SALVAR.')
 }
 const [manter,setManter]=useState<Record<string,boolean>>({})
 const escolhas=s.prescEscolhas||{}
  const [ocultarSOS,setOcultarSOS]=useState(true),[ocultarACM,setOcultarACM]=useState(true),[lote,setLote]=useState(''),[conferir,setConferir]=useState<string[]>([]),[alertas,setAlertas]=useState<string[]>([]),[decisoes,setDecisoes]=useState<Record<number,'revisar'|'manter'|'editar'|'ignorar'>>({})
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
  const visivel=(v:string)=>!itemPontualOuCondicional(v)||!!manter[v]
  const semOcultos=(v:string)=>{const x=resumirPrescricao(v);return !(ocultarSOS&&/\b(?:SOS|SN|S\/N|SE NECESSÁRIO)\b/i.test(x))&&!(ocultarACM&&/\bACM\b|A CRITÉRIO MÉDICO/i.test(x))}
  const todosComMarcadores=prescricaoVisualAtual(s)
    .map(item=>{
      const editado=!!item.sourceText&&Object.prototype.hasOwnProperty.call(s.prescEditados||{},item.sourceText)
      const marcadores=item.sourceText?s.prescEditadosMarcadores?.[item.sourceText]:item.index!==undefined?s.prescManualMarcadores?.[String(item.index)]:undefined
      const conteudo=editado?item.texto:item.sourceText?linhaAutomaticaBasicaP6(item.sourceText,s):resumoExibicaoPrescricao(item.texto)
      const fonte=item.sourceText||item.texto
      const fonteNormal=fonte.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim()
      const ehProfilaxia=(s.tevSim&&fonteNormal===nomeProfilaxiaAtual(s.tevTxt,'tev').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'))||(s.lamgSim&&fonteNormal===nomeProfilaxiaAtual(s.lamgTxt,'lamg').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'))
      const semSOSACM=/DIETA|HIDRATA[ÇC]|PROFILAXIA|ANTIBI[ÓO]TICO/i.test(fonte)||ehProfilaxia
      const sufixos=semSOSACM?[]:[marcadores?.sos?'SOS':'',marcadores?.acm?'ACM':''].filter(Boolean)
      const detalhes=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:item.index!==undefined?s.prescManualDetalhes?.[String(item.index)]:undefined
      const codigosVia=(detalhes?.via?.match(/\(([^)]*)\)/)?.[1]||'').split('/').map(x=>x.trim()).filter(Boolean)
      const viaJaInformada=codigosVia.some(codigo=>new RegExp(`\\b${codigo}\\b`,'i').test(conteudo))
      const apresentacaoJaNoTexto=!!detalhes?.apresentacao&&!!prefixoComApresentacao(conteudo,detalhes.apresentacao)
      const quantidade=detalhes?.quantidade?`${detalhes.quantidade} ${apresentacaoJaNoTexto?'unidade(s)':detalhes.apresentacao||'unidade(s)'}`:apresentacaoJaNoTexto?'':detalhes?.apresentacao||''
      const textoManual=item.index!==undefined&&!item.sourceText
      const orientacoes=textoManual?[]:[detalhes?.dose?.trim()?detalhes.dose.trim():'',quantidade,detalhes?.via&&!viaJaInformada?detalhes.via:'',detalhes?.diluicao?.trim()?`+ ${detalhes.diluicao.trim()}`:'',detalhes?.aprazamento,detalhes?.modoAdministracao?.trim()?`— ${detalhes.modoAdministracao.trim()}`:'',...sufixos].filter(Boolean)
      const textoFinal=textoManual?item.texto.trim():item.sourceText?conteudo.trim():[conteudo.replace(/^ANTIBI[ÓO]TICO\s*:\s*/i,''),...orientacoes].join(' ')
      return {texto:textoFinal,origem:item.origem==='topico'?'tópico':'adicionada',index:item.index,sourceText:item.sourceText,editado,visivelNaLista:visivel(item.texto)&&semOcultos(item.texto),semSOSACM}
    })
    .filter(item=>item.texto)
  const todosVisual=todosComMarcadores.filter(item=>item.visivelNaLista)
  // A edição feita na linha azul também é a versão enviada ao PDF.
  const todos=todosVisual.map(item=>item.texto).filter(Boolean)
  const abrirEditorPdf=()=>{
    const linhas=todosComMarcadores.map(item=>item.texto.trim())
    setItensPdfDraft(ordenarItensPrescricaoPdf(linhas))
    setPdfEditorAberto(true)
  }
  const gerarModeloPrescricao=(lista:string[],data=dataPrescricao)=>{
    const filename='prescricao-leito-'+String(s.nomeCompleto||'paciente').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')+'.pdf'
    const hospitalDoGuia=typeof window!=='undefined'?(window.localStorage.getItem('uti-painel:hospital')||hospital||'').trim():(hospital||'').trim()
    try{
      downloadPrescricaoModeloPdf(filename,{nomeCompleto:s.nomeCompleto,idade:s.idade,prontuario:s.prontuario,setor:'UTI',data,hospital:hospitalDoGuia,profissional},lista)
      return true
    }catch(error){
      console.error('Falha no modelo gráfico da prescrição; gerando versão simplificada.',error)
      try{
        downloadTextPdf(filename,'PRESCRIÇÃO MÉDICA',[{heading:'IDENTIFICAÇÃO',lines:[hospitalDoGuia,s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',[s.idade?String(s.idade)+' ANOS':'',s.prontuario?'PRONTUÁRIO '+s.prontuario:'','UTI',data].filter(Boolean).join(' | ')]},{heading:'MEDICAÇÕES / PRESCRIÇÃO',lines:lista.length?lista:['Nenhum item informado.']}])
        window.alert('O modelo gráfico não pôde ser criado neste aparelho. Baixei a versão simplificada da prescrição.')
        return true
      }catch(fallbackError){
        console.error('Falha ao gerar também a versão simplificada da prescrição.',fallbackError)
        window.alert('Não foi possível gerar o PDF agora. Tente novamente após atualizar a página.')
        return false
      }
    }
  }
  const medicamentosAtivos=[...autoComHidratacao,...manuais].filter(Boolean)
  const atualizarMarcadorManual=(index:number,tipo:'sos'|'acm',checked:boolean)=>update(old=>{
    const chave=String(index),marcadores={...(old.prescManualMarcadores||{})},flags={...(marcadores[chave]||{}),[tipo]:checked}
    if(!flags.sos&&!flags.acm)delete marcadores[chave]
    else marcadores[chave]=flags
    return {...old,prescManualMarcadores:marcadores}
  })
  const atualizarDetalheManual=(index:number,campo:'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade',valor:string)=>update(old=>{
    const chave=String(index),detalhes={...(old.prescManualDetalhes||{})},atual={...(detalhes[chave]||{}),[campo]:valor}
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade)delete detalhes[chave]
    else detalhes[chave]=atual
    return {...old,prescManualDetalhes:detalhes}
  })
  const atualizarDetalheAuto=(sourceText:string,campo:'via'|'aprazamento'|'dose'|'diluicao'|'modoAdministracao'|'apresentacao'|'quantidade',valor:string)=>update(old=>{
    const detalhes={...(old.prescEditadosDetalhes||{})},atual={...(detalhes[sourceText]||{}),[campo]:valor}
    if(!atual.via&&!atual.aprazamento&&!atual.dose?.trim()&&!atual.diluicao?.trim()&&!atual.modoAdministracao?.trim()&&!atual.apresentacao&&!atual.quantidade)delete detalhes[sourceText]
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
  const removerItemDaPrescricao = (item: { texto:string; origem:string; index?:number; sourceText?:string }) => update(old => removerItemPrescricao(old,{...item,origem:item.origem==='tópico'?'topico':'adicionada'}))
  const removerPrescManual=(index:number)=>{const texto=s.prescManual[index]||'';if(texto.trim())removerItemDaPrescricao({texto,origem:'adicionada',index})}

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

  const itensAcrescimo=(s.prescricaoAcrescimos||[]).find(registro=>registro.data===dataAcrescimo)?.itens||['']
  const atualizarItensAcrescimo=(linhas:string[])=>update(old=>{
    const registros=[...(old.prescricaoAcrescimos||[])].filter(registro=>registro.data!==dataAcrescimo)
    if(linhas.some(item=>item.trim()))registros.push({data:dataAcrescimo,itens:linhas})
    return {...old,prescricaoAcrescimos:registros.sort((a,b)=>a.data.localeCompare(b.data))}
  })
  const gerarAcrescimo=async()=>{
    const linhas=itensAcrescimo.filter(item=>item.trim()).map(formatarLinhaPrescricaoPdf)
    if(!dataAcrescimo||!linhas.length)return
    if(!gerarModeloPrescricao(linhas,dataAcrescimo))return
    const registro={id:crypto.randomUUID(),data:dataAcrescimo,geradoEm:new Date().toISOString(),itens:linhas}
    update(old=>({...old,prescricaoAcrescimosHistorico:[...(old.prescricaoAcrescimosHistorico||[]),registro]}))
    setAvisoAcrescimo('REGISTRANDO NO HISTÓRICO...')
    const confirmou=await confirmarSalvamento?.(dados=>Boolean(dados.prescricaoAcrescimosHistorico?.some(item=>item.id===registro.id&&mesmoConteudo(item,registro))))
    setAvisoAcrescimo(confirmou?'ACRÉSCIMO SALVO NO HISTÓRICO':'HISTÓRICO AINDA NÃO CONFIRMADO NO BANCO. MANTENHA ESTA ABA ABERTA E TENTE SALVAR TUDO.')
  }
  if(abaPrescricao==='acrescimos')return <Section index={4} title="Prescrição Médica"><div className="mb-2 grid grid-cols-2 gap-1 rounded-md border p-1"><button type="button" className="rounded border px-3 py-2 text-sm font-semibold" onClick={()=>setAbaPrescricao('atual')}>Prescrição atual</button><span className="rounded bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground">Acréscimos</span></div><div className="space-y-3 rounded-md border border-primary/30 p-3"><div><h3 className="text-base font-bold">Acréscimos de medicações</h3><p className="mt-1 text-xs text-muted-foreground">Inclua aqui apenas as medicações acrescentadas para a data selecionada. As alterações ficam vinculadas ao leito e são salvas com os dados do prontuário.</p></div><ol className="space-y-2">{itensAcrescimo.map((item,index)=><li key={index} className="flex items-center gap-2 rounded border p-2"><span className="w-6 shrink-0 text-right text-xs font-bold text-primary">{index+1}.</span><div className="min-w-0 flex-1"><AutoCompleteInput value={item} onChange={value=>atualizarItensAcrescimo(setGrowingList(itensAcrescimo,index,value))} options={OPCOES_MEDICAMENTOS} placeholder="Medicação, dose e orientação" ariaLabel={`Medicação acrescentada ${index+1}`}/></div>{item.trim()&&<button type="button" aria-label={`Remover acréscimo ${item}`} className="rounded border border-destructive/40 px-3 py-2 font-bold text-destructive" onClick={()=>atualizarItensAcrescimo(itensAcrescimo.filter((_,i)=>i!==index))}>×</button>}</li>)}</ol><div className="p6-acrescimos-adicionar flex flex-wrap items-end justify-between gap-x-8 gap-y-2"><button type="button" className="min-h-12 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>atualizarItensAcrescimo([...itensAcrescimo,''])}>+ Adicionar medicação</button><label className="flex min-w-0 flex-col gap-1 text-xs font-semibold">Data do acréscimo<input aria-label="Data do acréscimo" type="date" value={dataAcrescimo} onChange={e=>setDataAcrescimo(e.target.value)} className="h-10 rounded border bg-background px-2 text-sm font-normal"/></label></div><div className="p6-acrescimos-documentos grid grid-cols-2 items-stretch gap-2 border-t pt-3"><button type="button" className="w-full rounded bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" disabled={!dataAcrescimo||!itensAcrescimo.some(item=>item.trim())} onClick={()=>void gerarAcrescimo()}>Gerar PDF do acréscimo</button><button type="button" className="w-full rounded border border-primary px-4 py-2 text-sm font-semibold text-primary" aria-expanded={historicoAcrescimosAberto} onClick={()=>setHistoricoAcrescimosAberto(v=>!v)}><Clock aria-hidden="true" className="p6-historico-icone"/>Consultar histórico de acréscimos ({(s.prescricaoAcrescimosHistorico||[]).length}) {historicoAcrescimosAberto?"▴":"▾"}</button>{avisoAcrescimo&&<span role="status" className="col-span-2 w-full text-xs font-semibold">{avisoAcrescimo}</span>}</div></div>{historicoAcrescimosAberto&&<div className="mt-3 rounded border border-primary/30 p-3"><h4 className="text-sm font-bold">PDFs de acréscimo gerados</h4>{(s.prescricaoAcrescimosHistorico||[]).length===0?<p className="mt-1 text-xs text-muted-foreground">Nenhum PDF de acréscimo gerado ainda.</p>:<div className="mt-2 space-y-2">{[...(s.prescricaoAcrescimosHistorico||[])].sort((a,b)=>b.geradoEm.localeCompare(a.geradoEm)).map(registro=><details key={registro.id} className="rounded border p-2 text-xs"><summary className="cursor-pointer font-semibold">{registro.data.split("-").reverse().join("/")} · gerado em {formatarDataHoraRegistro(registro.geradoEm)} · {registro.itens.length} item(ns)</summary><ol className="mt-2 list-decimal space-y-1 pl-5">{registro.itens.map((item,i)=><li key={i}>{item}</li>)}</ol><button type="button" className="mt-2 rounded border px-2 py-1 font-semibold" onClick={()=>gerarModeloPrescricao(registro.itens,registro.data)}>Abrir PDF novamente</button></details>)}</div>}</div>}<div className="mt-3 rounded border p-3"><h4 className="text-sm font-bold">Rascunhos de acréscimos por data</h4>{(s.prescricaoAcrescimos||[]).filter(registro=>registro.data!==dataAcrescimo&&registro.itens.some(item=>item.trim())).length===0?<p className="mt-1 text-xs text-muted-foreground">Não há acréscimos em outras datas.</p>:<ul className="mt-2 space-y-2">{(s.prescricaoAcrescimos||[]).filter(registro=>registro.data!==dataAcrescimo&&registro.itens.some(item=>item.trim())).map(registro=><li key={registro.data} className="rounded border p-2 text-xs"><strong>{registro.data}</strong><p className="mt-1">{registro.itens.filter(Boolean).join(' · ')}</p></li>)}</ul>}</div></Section>

  return (
    <Section index={4} title="Prescrição Médica"><div className="mb-2 grid grid-cols-2 gap-1 rounded-md border p-1"><span className="rounded bg-primary px-3 py-2 text-center text-sm font-semibold text-primary-foreground">Prescrição atual</span><button type="button" className="rounded border px-3 py-2 text-sm font-semibold" onClick={()=>{setDataAcrescimo(hoje);setAbaPrescricao('acrescimos')}}>Acréscimos</button></div>{pares.length>0&&<div className="mb-2 rounded border p-2 text-xs"><strong>Conferir itens repetidos entre tópicos</strong>{pares.map(p=><div key={p.i+'-'+p.j} className="my-2 rounded border p-2"><p>Tópico: {p.a}</p><p>Prescrição: {p.m}</p><div className="flex flex-wrap gap-2">{(['topico','prescricao','ambos'] as const).map(op=><button type="button" key={op} className={'rounded border px-2 py-1 '+(escolhas[p.i+'-'+p.j]===op?'bg-primary text-primary-foreground':'')} onClick={()=>set({prescEscolhas:{...escolhas,[p.i+'-'+p.j]:op}})}>{op==='ambos'?'Manter os dois':op==='topico'?'Exibir tópico':'Exibir prescrição'}</button>)}</div><p className="text-[10px]">A seleção controla o resumo. Revise os campos de origem antes de alterá-los.</p></div>)}</div>}
      {opcionais.length>0&&<div className="mb-2 rounded border p-2 text-xs"><strong>SOS, ACM e doses pontuais</strong>{opcionais.map((v,i)=><label key={i} className="mt-2 flex items-center gap-2"><input type="checkbox" checked={!!manter[v]} onChange={e=>setManter(prev=>({...prev,[v]:e.target.checked}))}/> Quero manter — {resumirPrescricao(v)}</label>)}</div>}
      <div className="rounded-md border border-primary/20 bg-primary/5 p-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[9px] font-semibold text-primary">Itens da prescrição</p><div className="flex flex-wrap gap-2 text-[9px]"><span className="rounded border border-sky-300 bg-sky-50 px-1.5 py-0.5 text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200">Tópicos automáticos</span><span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">Adicionada/colada</span></div></div><div className="my-1 flex flex-wrap gap-3 text-[10px]"><label><input type="checkbox" checked={ocultarSOS} onChange={e=>setOcultarSOS(e.target.checked)}/> Ocultar SOS/SN</label><label><input type="checkbox" checked={ocultarACM} onChange={e=>setOcultarACM(e.target.checked)}/> Ocultar ACM</label></div>
        {todos.length === 0 ? (
          <p className="mt-1.5 text-sm italic text-muted-foreground">
            Preencha os tópicos acima ou adicione um item para carregar a prescrição...
          </p>
        ) : (
          <ol className="mt-1 flex flex-col gap-0.5 text-[10px] leading-tight">
            {todosVisual.map((item, i) => {
              const detalhes=item.sourceText?s.prescEditadosDetalhes?.[item.sourceText]:undefined
              const detalheKey=item.sourceText?`auto-${item.sourceText}`:''
              const aberto=!!detalhesAbertos[detalheKey]
              const doseAtb=item.sourceText?sugestoesDoseAntibiotico(item.sourceText):null
              const resumo=[detalhes?.dose,detalhes?.quantidade?`${detalhes.quantidade}${detalhes.apresentacao?' '+detalhes.apresentacao:' un.'}`:detalhes?.apresentacao,detalhes?.via,detalhes?.diluicao,detalhes?.aprazamento,detalhes?.modoAdministracao?.trim()?`Modo: ${detalhes.modoAdministracao.trim().slice(0,24)}${detalhes.modoAdministracao.trim().length>24?'…':''}`:''].filter(Boolean).join(' · ')||'Definir aprazamento e via'
              const textoPrincipal=item.texto.trim()
              const textoEdicao=item.sourceText&&edicaoItem?.source===item.sourceText?edicaoItem.value:''
              const formatoSelecionado=textoEdicao?FORMATOS_MEDICAMENTOS.slice().sort((a,b)=>b.texto.length-a.texto.length).find(op=>textoEdicao.toLocaleLowerCase('pt-BR')===op.texto.toLocaleLowerCase('pt-BR')||textoEdicao.toLocaleLowerCase('pt-BR').startsWith(op.texto.toLocaleLowerCase('pt-BR')+' '))?.texto||'':''
              return <li key={item.sourceText||item.index||i} className={'p6-prescricao-item flex flex-wrap items-center gap-1 rounded border px-1 py-0.5 '+(item.origem==='tópico'?(i%2===0?'border-sky-300/80 bg-sky-50/90 dark:border-sky-800/80 dark:bg-sky-950/25':'border-sky-400/90 bg-sky-100/90 dark:border-sky-700/90 dark:bg-sky-900/35'):(i%2===0?'border-emerald-300/80 bg-emerald-50/90 dark:border-emerald-800/80 dark:bg-emerald-950/25':'border-emerald-400/90 bg-emerald-100/90 dark:border-emerald-700/90 dark:bg-emerald-900/35'))}>
                <span className="w-5 shrink-0 text-right font-semibold tabular-nums">{i + 1}.</span>
                {item.origem==='tópico'&&item.sourceText&&edicaoItem?.source===item.sourceText ?
                  <div className="min-w-[130px] flex-[1_1_180px]">
                    {formatoSelecionado?
                      <div className="flex min-w-0 flex-wrap items-center gap-1">
                        <span className="text-[11px] font-bold">{formatoSelecionado}</span>
                        <input type="text" aria-label={`Complemento livre do item automático ${i+1}`} value={edicaoItem.value.slice(formatoSelecionado.length).trimStart()} onChange={e=>setEdicaoItem(v=>v?{...v,value:formatoSelecionado+(e.target.value?' '+e.target.value:'')}:v)} placeholder="Dose, diluição, via e horários (livre)" className="h-8 min-w-[120px] flex-[1_1_150px] rounded border border-sky-500 bg-background px-2 text-xs"/>
                        <button type="button" className="rounded border px-1.5 py-1 text-[10px] font-semibold" onClick={()=>setEdicaoItem(v=>v?{...v,value:linhaAutomaticaBasicaP6(item.sourceText!,s)}:v)}>Trocar</button>
                      </div>
                    :<AutoCompleteInput autoFocus value={edicaoItem.value} onChange={value=>setEdicaoItem(v=>v?{...v,value}:v)} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione apresentação ou digite livremente" ariaLabel={`Escolher medicação e apresentação do item automático ${i+1}`}/>}
                  </div>
                : item.origem==='tópico'&&item.sourceText?
                  <button type="button" title="Escolher apresentação e completar livremente" aria-label={`Editar apresentação e texto de ${textoPrincipal}`} className="min-w-0 flex-1 break-words text-left font-medium" onClick={()=>setEdicaoItem({source:item.sourceText!,value:item.texto,sos:!!s.prescEditadosMarcadores?.[item.sourceText!]?.sos,acm:!!s.prescEditadosMarcadores?.[item.sourceText!]?.acm})}>{textoPrincipal}</button>
                :<span className="min-w-0 flex-1 break-words line-clamp-2" title={textoPrincipal}>{textoPrincipal}</span>}
                {item.origem==='tópico'&&item.sourceText&&edicaoItem?.source===item.sourceText ? <>{!item.semSOSACM&&<><label className="flex shrink-0 items-center gap-1 text-[10px] font-semibold"><input type="checkbox" aria-label="Marcar como SOS" checked={edicaoItem.sos} onChange={e=>setEdicaoItem(v=>v?{...v,sos:e.target.checked}:v)}/>SOS</label><label className="flex shrink-0 items-center gap-1 text-[10px] font-semibold"><input type="checkbox" aria-label="Marcar como ACM" checked={edicaoItem.acm} onChange={e=>setEdicaoItem(v=>v?{...v,acm:e.target.checked}:v)}/>ACM</label></>}<button type="button" aria-label="Confirmar edição" title="Aplicar edição" className="rounded border border-sky-600 px-2 py-0.5 text-xs font-bold text-sky-800 dark:text-sky-200" onClick={()=>{update(old=>({...old,prescEditados:{...(old.prescEditados||{}),[item.sourceText!]:edicaoItem.value},prescEditadosMarcadores:{...(old.prescEditadosMarcadores||{}),[item.sourceText!]:{sos:edicaoItem.sos,acm:edicaoItem.acm}}}));setEdicaoItem(null)}}>✓</button><button type="button" aria-label="Cancelar edição" title="Cancelar edição" className="rounded border px-2 py-0.5 text-xs" onClick={()=>setEdicaoItem(null)}>↩</button></> : item.origem==='tópico'&&item.sourceText&&<>{!item.semSOSACM&&<><label className="flex shrink-0 items-center gap-1 text-[10px] font-semibold"><input type="checkbox" aria-label={`Marcar ${item.texto} como SOS`} checked={!!s.prescEditadosMarcadores?.[item.sourceText]?.sos} onChange={e=>atualizarMarcadorAuto(item.sourceText!,'sos',e.target.checked)}/>SOS</label><label className="flex shrink-0 items-center gap-1 text-[10px] font-semibold"><input type="checkbox" aria-label={`Marcar ${item.texto} como ACM`} checked={!!s.prescEditadosMarcadores?.[item.sourceText]?.acm} onChange={e=>atualizarMarcadorAuto(item.sourceText!,'acm',e.target.checked)}/>ACM</label></>}<button type="button" aria-label={`Editar ${item.texto}`} title="Editar item da prescrição" className="rounded border border-sky-500 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:text-sky-200" onClick={()=>{const flags=s.prescEditadosMarcadores?.[item.sourceText!]||{};setEdicaoItem({source:item.sourceText!,value:item.texto,sos:!!flags.sos,acm:!!flags.acm})}}>✎</button><button type="button" aria-expanded={aberto} aria-label={`Editar aprazamento, via e administração de ${item.texto}`} title={resumo} className="min-w-0 max-w-[42%] rounded border border-primary/40 px-1.5 py-0.5 text-[10px] font-semibold leading-tight text-primary" onClick={()=>setDetalhesAbertos(v=>({...v,[detalheKey]:!v[detalheKey]}))}>Horário e via {aberto?'▴':'▾'}</button></>}
                <button type="button" aria-label={`Remover ${item.texto} somente da prescrição`} title="Remover somente da prescrição; mantém o tópico clínico" className="rounded border border-destructive/40 px-2 py-0.5 text-xs font-bold text-destructive" onClick={()=>removerItemDaPrescricao(item)}>×</button>
                {doseAtb&&edicaoItem?.source===item.sourceText&&<div className="flex w-full flex-wrap items-center gap-1 border-t border-sky-300/70 pt-1 text-[10px]"><span className="font-semibold">Sugestões de dose:</span>{doseAtb.doses.map(dose=><button type="button" key={dose} className="rounded border border-sky-500/50 bg-white/70 px-1.5 py-0.5 hover:bg-sky-100 dark:bg-slate-900/60 dark:hover:bg-sky-950" onClick={()=>update(old=>({...old,prescEditados:{...(old.prescEditados||{}),[item.sourceText!]:`${doseAtb.nome} ${dose}${doseAtb.data?` (Início: ${doseAtb.data})`:''}`}}))}>{dose}</button>)}</div>}
                {item.origem==='tópico'&&item.sourceText&&aberto&&<div className="grid w-full grid-cols-4 gap-1 border-t border-sky-300/70 pt-1 text-[10px]">
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Dose
                    <input type="text" aria-label={'Dose do item '+(i+1)} value={detalhes?.dose||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'dose',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Qtd.
                    <input type="number" min="0" step="0.5" aria-label={'Quantidade do item '+(i+1)} value={detalhes?.quantidade||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'quantidade',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Horário
                    <select aria-label={'Horário do item '+(i+1)} value={detalhes?.aprazamento||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'aprazamento',e.target.value)} className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal">
                      <option value="">—</option>{HORARIOS_RESUMO.map(opcao=><option key={opcao} value={opcao}>{opcao||'—'}</option>)}
                    </select>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Via
                    <select aria-label={'Via do item '+(i+1)} value={VIA_SIGLA[detalhes?.via||'']||detalhes?.via||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'via',e.target.value)} className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal">
                      {VIAS_RESUMO.map(([valor,label])=><option key={valor} value={valor}>{label}</option>)}
                    </select>
                  </label>
                  <div className="col-span-4 min-w-0">
                    <EscolherApresentacao medicamento={textoPrincipal} valor={detalhes?.apresentacao||''} onChange={v=>atualizarDetalheAuto(item.sourceText!,'apresentacao',v)} indice={i}/>
                  </div>
                  <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Diluição
                    <input type="text" aria-label={'Diluição do item '+(i+1)} value={detalhes?.diluicao||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'diluicao',e.target.value)} placeholder="Ex.: 100 mL SF" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Modo
                    <input type="text" aria-label={'Modo de administração do item '+(i+1)} value={detalhes?.modoAdministracao||''} onChange={e=>atualizarDetalheAuto(item.sourceText!,'modoAdministracao',e.target.value)} placeholder="Ex.: correr em 3 horas" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <button type="button" className="col-span-4 justify-self-start rounded bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground" onClick={()=>setDetalhesAbertos(v=>({...v,[detalheKey]:false}))}>Confirmar detalhes</button>
                </div>}
              </li>
            })}
          </ol>
        )}

        <div className="mt-2 border-t border-primary/20 pt-2">
          <ol className="flex flex-col gap-0.5">
            {s.prescManual.map((value,i)=>{
              const detalhes=s.prescManualDetalhes?.[String(i)]||{}
              const detalheKey=`manual-${i}`
              const aberto=!!detalhesAbertos[detalheKey]
              const prefixo=prefixoComApresentacao(value,detalhes.apresentacao||'')
              return <li key={i} className="p6-prescricao-manual-item flex flex-wrap items-center gap-1 rounded-md border border-border/60 px-1.5 py-1">
                <span className="w-5 shrink-0 text-right text-[10px] font-semibold text-primary">{autoComHidratacao.length+i+1}.</span>
                <div className="min-w-0 flex-[1_1_180px]">
                  {prefixo?(
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      <span className="shrink-0 text-[11px] font-semibold leading-tight">{prefixo}</span>
                      <input type="text" aria-label={`Complemento livre da medicação ${i+1}`} value={value.slice(prefixo.length).trimStart()} onChange={e=>update(p=>atualizarPrescricaoManual(p,setGrowingList(p.prescManual,i,prefixo+(e.target.value?' '+e.target.value:''))))} placeholder="2 mL + 100 mL de SF EV" className="h-8 min-w-[100px] flex-[1_1_140px] rounded-md border border-input bg-background px-2 text-xs"/>
                      <button type="button" title="Trocar apresentação" aria-label={`Trocar medicação ${i+1}`} className="shrink-0 rounded border px-1.5 py-1 text-[10px] text-primary" onClick={()=>update(p=>{
                        const atualizado=atualizarPrescricaoManual(p,setGrowingList(p.prescManual,i,''))
                        const chave=String(i),detalhes={...(atualizado.prescManualDetalhes||{})}
                        if(detalhes[chave])detalhes[chave]={...detalhes[chave],apresentacao:''}
                        return {...atualizado,prescManualDetalhes:detalhes}
                      })}>Trocar</button>
                    </div>
                  ):(
                    <AutoCompleteInput value={value} onChange={v=>update(p=>{
                      const escolhida=sugestaoApresentacao(v)
                      const atualizado=atualizarPrescricaoManual(p,setGrowingList(p.prescManual,i,escolhida?.texto||v))
                      return escolhida?{...atualizado,prescManualDetalhes:{...(atualizado.prescManualDetalhes||{}),[String(i)]:{...(atualizado.prescManualDetalhes?.[String(i)]||{}),apresentacao:escolhida.apresentacao}}}:atualizado
                    })} options={OPCOES_MEDICAMENTOS_COM_APRESENTACOES} inlineSuggestions placeholder="Selecione medicamento e apresentação" ariaLabel={`Item de prescrição ${autoComHidratacao.length+i+1}`}/>
                  )}
                </div>
                {value.trim()&&<button type="button" aria-expanded={aberto} aria-label={`Editar aprazamento e via da medicação ${i+1}`} className="shrink-0 rounded border border-primary/40 px-1.5 py-1 text-[10px] font-semibold leading-tight text-primary" onClick={()=>setDetalhesAbertos(v=>({...v,[detalheKey]:!v[detalheKey]}))}>Horário e via {aberto?'▴':'▾'}</button>}
                {value.trim()&&<button type="button" aria-label={`Remover ${value}`} title="Remover medicamento" className="rounded border border-destructive/40 px-1.5 py-0.5 text-xs font-bold text-destructive" onClick={()=>removerPrescManual(i)}>×</button>}
                {value.trim()&&aberto&&<div className="grid w-full grid-cols-4 gap-1 border-t border-border/60 pt-1 text-[10px]">
                  <div className="col-span-4 flex flex-wrap gap-2">
                    <label className="flex items-center gap-1 font-semibold"><input type="checkbox" aria-label={'Marcar '+value+' como SOS'} checked={!!s.prescManualMarcadores?.[String(i)]?.sos} onChange={e=>atualizarMarcadorManual(i,'sos',e.target.checked)}/>SOS</label>
                    <label className="flex items-center gap-1 font-semibold"><input type="checkbox" aria-label={'Marcar '+value+' como ACM'} checked={!!s.prescManualMarcadores?.[String(i)]?.acm} onChange={e=>atualizarMarcadorManual(i,'acm',e.target.checked)}/>ACM</label>
                  </div>
                  <p className="col-span-4 text-[10px] text-muted-foreground">A linha manual e o PDF usam somente o texto digitado. Se quiser imprimir SOS, via ou horários, escreva no complemento livre.</p>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Dose
                    <input type="text" aria-label={'Dose da medicação '+(i+1)} value={detalhes.dose||''} onChange={e=>atualizarDetalheManual(i,'dose',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Qtd.
                    <input type="number" min="0" step="0.5" aria-label={'Quantidade de '+value} value={detalhes.quantidade||''} onChange={e=>atualizarDetalheManual(i,'quantidade',e.target.value)} placeholder="—" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Horário
                    <select aria-label={'Horário do item '+(i+1)} value={detalhes.aprazamento||''} onChange={e=>atualizarDetalheManual(i,'aprazamento',e.target.value)} className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal">
                      <option value="">—</option>{HORARIOS_RESUMO.map(opcao=><option key={opcao} value={opcao}>{opcao||'—'}</option>)}
                    </select>
                  </label>
                  <label className="flex min-w-0 items-center gap-1 font-semibold">Via
                    <select aria-label={'Via do item '+(i+1)} value={VIA_SIGLA[detalhes.via||'']||detalhes.via||''} onChange={e=>atualizarDetalheManual(i,'via',e.target.value)} className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal">
                      {VIAS_RESUMO.map(([valor,label])=><option key={valor} value={valor}>{label}</option>)}
                    </select>
                  </label>
                  <div className="col-span-4 min-w-0">
                    <EscolherApresentacao medicamento={value} valor={detalhes.apresentacao||''} onChange={v=>atualizarDetalheManual(i,'apresentacao',v)} indice={1000+i}/>
                  </div>
                  <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Diluição
                    <input type="text" aria-label={'Diluição do item '+(i+1)} value={detalhes.diluicao||''} onChange={e=>atualizarDetalheManual(i,'diluicao',e.target.value)} placeholder="Ex.: 100 mL SF" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <label className="col-span-4 flex min-w-0 items-center gap-1 font-semibold">Modo
                    <input type="text" aria-label={'Modo de administração do item '+(i+1)} value={detalhes.modoAdministracao||''} onChange={e=>atualizarDetalheManual(i,'modoAdministracao',e.target.value)} placeholder="Ex.: correr em 3 horas" className="h-7 min-w-0 flex-1 rounded border border-input bg-background px-1 text-[10px] font-normal"/>
                  </label>
                  <button type="button" className="col-span-4 justify-self-start rounded bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground" onClick={()=>setDetalhesAbertos(v=>({...v,[detalheKey]:false}))}>Confirmar detalhes</button>
                </div>}
              </li>
            })}
          </ol>
        </div>
        <div className="p6-prescricao-acoes mt-2 grid grid-cols-2 items-stretch gap-2 border-t border-primary/30 pt-2 sm:grid-cols-3">
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold" aria-expanded={historicoAberto} onClick={()=>setHistoricoAberto(v=>!v)}><Clock aria-hidden="true" className="p6-historico-icone"/>Histórico ({(s.prescricaoHistorico||[]).length})</button>
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold" onClick={replicarUltimaPrescricao}><RotateCcw aria-hidden="true" className="size-4 shrink-0"/>Replicar última</button>
          <button type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold text-primary" aria-expanded={evolucaoAberta} aria-controls={evolucaoId} onClick={()=>{setEvolucaoAberta(v=>!v);setAvisoEvolucao('')}}><FileText aria-hidden="true" className="size-4 shrink-0"/>Última evolução salva</button>
          <label className="p6-prescricao-data flex min-w-0 flex-col justify-center text-[10px] font-semibold"><span className="sr-only">Data da prescrição</span><input aria-label="Data da prescrição atual" title="Data da prescrição" type="date" value={dataPrescricao} onChange={e=>setDataPrescricao(e.target.value)} className="h-10 w-full min-w-0 rounded-md border bg-background px-1.5 text-xs font-normal"/></label>
          <button type="button" className="p6-prescricao-acao p6-save-prescricao rounded-md border-2 border-[#056579] bg-[#056579] px-3 text-xs font-bold text-white shadow-sm" onClick={()=>void salvarPrescricaoDia()} disabled={salvandoPrescricao}><Save aria-hidden="true" className="size-4 shrink-0"/>{salvandoPrescricao?'SALVANDO...':'SALVAR PRESCRIÇÃO'}</button>
          <button type="button" aria-label="Gerar PDF da prescrição" className="p6-prescricao-acao rounded-md bg-[#056579] px-3 text-xs font-bold text-white shadow-sm hover:bg-[#034b5a]" onClick={abrirEditorPdf}>Gerar PDF</button>
        </div>
        <div className="p6-prescricao-secundarias my-2 grid grid-cols-2 items-stretch gap-2">
          <button data-p6-import type="button" className="p6-prescricao-acao rounded-md border border-primary/40 bg-card px-3 text-xs font-semibold text-primary" aria-expanded={importacaoPrescricaoAberta} onClick={()=>setImportacaoPrescricaoAberta(v=>!v)}>Importar prescrição {importacaoPrescricaoAberta?'▴':'▾'}</button>
          <button type="button" className="p6-prescricao-acao rounded-md border border-amber-500/50 bg-card px-3 text-left text-xs font-semibold" aria-expanded={verificacaoAberta} onClick={()=>setVerificacaoAberta(v=>!v)}><span className="p6-alerta-vermelho" aria-hidden="true">!</span><span>Verificar alergias e interações<span className="block text-[10px] font-normal">{alergiasComCorrespondencia.length+alertasInteracao.length?`${alergiasComCorrespondencia.length+alertasInteracao.length} alerta(s) automático(s)`:'Sem alerta automático'}</span></span></button>
        </div><div className="my-1.5 text-xs">{historicoAberto&&<div className="mt-2 space-y-1">{(s.prescricaoHistorico||[]).map(x=><details key={x.id||x.salvoEm||x.data} className="rounded border p-2"><summary className="cursor-pointer font-semibold">{x.data.split('-').reverse().join('/')} · {x.profissional||'Profissional não registrado'} · {x.turno||(x.salvoEm?plantaoAtual(new Date(x.salvoEm)).turno:'Período não registrado')}<span className="block font-normal text-muted-foreground">{formatarDataHoraRegistro(x.salvoEm)} · {x.itens.length} item(ns)</span></summary><div className="mt-2 space-y-2"><p>ATB: {x.antibioticos.map(a=>a.nome).join(', ')||'Nenhum'}</p><ol className="list-decimal space-y-1 pl-5">{x.itens.map((item,i)=><li key={i} className="whitespace-pre-wrap">{item}</li>)}</ol><button type="button" aria-label={`Apagar prescrição de ${x.data}`} className="shrink-0 rounded border border-destructive/40 px-2 py-1 text-destructive" onClick={()=>{if(window.confirm(`Apagar a prescrição salva de ${x.data}?`))update(st=>({...st,prescricaoHistorico:(st.prescricaoHistorico||[]).filter(item=>(item.id||item.salvoEm||item.data)!==(x.id||x.salvoEm||x.data))}))}}>Apagar</button></div></details>)}</div>}{avisoPrescricao&&<p role={avisoPrescricao.includes("AINDA NÃO")?"alert":"status"} className={"mt-2 rounded border p-2 text-sm font-bold "+(avisoPrescricao.includes("AINDA NÃO")?"border-red-600 text-red-700":"border-emerald-600 text-emerald-800")}>{avisoPrescricao}</p>}</div>{importacaoPrescricaoAberta&&<div className="mb-2 rounded border p-2"><div className="space-y-2"><FotoClinica tipo="prescricao" s={s} set={set} update={update} hoje={hoje}/><textarea aria-label="Colar prescrição" rows={4} value={lote} onChange={e=>setLote(e.target.value)} placeholder="Uma medicação por linha; revise antes de salvar" className="w-full rounded border bg-background p-2 text-xs"/><button data-p6-import type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>{const linhas=separarPrescricao(lote);const normal=(x:string)=>x.toLocaleUpperCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim();const atuais=[...autoComHidratacao,...s.prescManual].filter(Boolean);const duplicadas=linhas.map((x,i)=>[i,x] as const).filter(([,x])=>atuais.some(y=>normal(x).split(' ')[0]===normal(y).split(' ')[0]));setAlertas(duplicadas.map(([,x])=>'Conferir possível duplicidade: '+x));setConferir(linhas);setDestinosRevisados({});setDecisoes(Object.fromEntries(linhas.map((_,i)=>[i,duplicadas.some(([j])=>j===i)?'revisar':'manter'])) as Record<number,'revisar'|'manter'|'ignorar'>)}}>Verificar prescrição</button>{alertas.map((x,i)=><p key={i} className="text-xs text-amber-700">{x}</p>)}{conferir.map((x,i)=><div key={i} className="flex flex-wrap items-center gap-1"><input aria-label={'Item importado '+(i+1)} value={x} onChange={e=>setConferir(a=>a.map((v,j)=>i===j?e.target.value:v))} className="min-w-0 flex-1 rounded border bg-background p-2 text-xs"/><select aria-label={'Decisão do item '+(i+1)} value={decisoes[i]||'manter'} onChange={e=>setDecisoes(a=>({...a,[i]:e.target.value as 'revisar'|'manter'|'ignorar'}))} className="rounded border bg-background p-2 text-xs"><option value="revisar">Revisar</option><option value="manter">Manter</option><option value="ignorar">Ignorar</option></select><select aria-label={'Destino do item '+(i+1)} value={destinosRevisados[i]||sugerirDestino(x)} onChange={e=>setDestinosRevisados(a=>({...a,[i]:e.target.value as DestinoImportacao}))} className="rounded border bg-background p-2 text-xs">{Object.entries(destinosImportacao).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>{(destinosRevisados[i]||sugerirDestino(x))==='atb'&&<small>Início: {inicioAntibiotico(x,dataPrescricao).split('-').reverse().join('/')||'sem data explícita'}</small>}</div>)}{conferir.length>0&&<button type="button" disabled={conferir.every((_,i)=>decisoes[i]==='revisar')} className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-50" onClick={()=>{
  const aprovados=conferir.flatMap((texto,i)=>!texto.trim()||decisoes[i]==='revisar'||decisoes[i]==='ignorar'?[]:[{texto,destino:destinosRevisados[i]||sugerirDestino(texto)}])
  if(aprovados.length)update(st=>aplicarItensImportados(st,aprovados,dataPrescricao))
  const pendentes=conferir.flatMap((texto,i)=>decisoes[i]==='revisar'?[{texto,destino:destinosRevisados[i]}]:[])
  setConferir(pendentes.map(item=>item.texto))
  setDecisoes(Object.fromEntries(pendentes.map((_,i)=>[i,'revisar'])))
  setDestinosRevisados(Object.fromEntries(pendentes.flatMap((item,i)=>item.destino?[[i,item.destino]]:[])))
  setLote(pendentes.map(item=>item.texto).join('\n'))
  setAlertas([])
  if(!pendentes.length)setImportacaoPrescricaoAberta(false)
}}>Confirmar inclusão e preencher tópicos reconhecidos</button>}</div></div>}
      </div>
      {evolucaoAberta&&<section id={evolucaoId} aria-label="Última evolução salva do paciente" className="p6-ultima-evolucao-prescricao space-y-2 rounded-lg border border-primary p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="p6-field-label">Última evolução salva</strong><button type="button" className="rounded-md border px-3 py-2 text-xs font-semibold" onClick={()=>setEvolucaoAberta(false)}>Fechar evolução</button></div>
        {evolucaoSalva?<><p className="text-xs text-muted-foreground">{s.nomeCompleto||'Paciente deste leito'}{evolucaoSalva.data?' · '+formatarDataHoraRegistro(evolucaoSalva.data):''}{evolucaoSalva.profissional?' · '+evolucaoSalva.profissional:''}</p><textarea readOnly aria-label="Texto da última evolução salva" value={evolucaoSalva.texto} rows={12} className="p6-texto-evolucao-consulta w-full resize-y rounded-md border bg-background p-2 text-sm leading-relaxed"/><button type="button" className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" onClick={()=>void copiarEvolucao()}>Copiar evolução</button>{avisoEvolucao&&<p role="status" className="text-xs">{avisoEvolucao}</p>}</>:<p className="text-sm text-muted-foreground">Nenhuma evolução salva para este paciente.</p>}
      </section>}
      {pdfEditorAberto&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-labelledby="p6-prescricao-pdf-titulo" onClick={()=>setPdfEditorAberto(false)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPdfEditorAberto(false)}}}><div onClick={e=>e.stopPropagation()} className="p6-clinical-dialog-panel flex max-h-[92vh] w-full max-w-3xl flex-col rounded-lg bg-background p-4 shadow-xl"><div className="p6-clinical-dialog-title mb-3 flex items-center justify-between gap-2"><h3 id="p6-prescricao-pdf-titulo" className="text-base font-bold">REVISAR PRESCRIÇÃO — PDF</h3><button type="button" aria-label="Fechar editor" className="rounded border px-3 py-1" onClick={()=>setPdfEditorAberto(false)}>×</button></div><p className="mb-2 text-xs text-muted-foreground">Edite o conteúdo antes de salvar. Itens SOS vão para o fim do PDF.</p><textarea aria-label="Conteúdo editável do PDF da prescrição" rows={Math.min(18,Math.max(8,itensPdfDraft.length+2))} value={itensPdfDraft.join('\n')} onChange={e=>setItensPdfDraft(e.target.value.split(/\r?\n/))} className="min-h-52 w-full flex-1 resize-y rounded-md border bg-background p-3 text-sm"/><div className="p6-clinical-dialog-actions mt-3 flex flex-wrap justify-end gap-2"><button type="button" className="rounded-md border px-4 py-2 text-sm" onClick={()=>setPdfEditorAberto(false)}>Cancelar</button><button type="button" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>{if(gerarModeloPrescricao(ordenarItensPrescricaoPdf(itensPdfDraft.map(x=>x.trim()).filter(Boolean))))setPdfEditorAberto(false)}}>Salvar e gerar PDF</button></div></div></div>}
      {verificacaoAberta&&<section aria-label="Verificação de alergias e interações" className="mt-2 rounded-lg border border-amber-500/40 bg-amber-50/70 p-2 text-xs text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
        <div className="mt-2 space-y-2 border-t border-amber-700/20 pt-2">
        {s.alergias.trim()?<p><b>Alergias registradas:</b> {s.alergias}</p>:<p className="font-semibold">Alergias não registradas. Confirme com paciente/família e complete Identificação antes de prescrever.</p>}
        {alergiasComCorrespondencia.map((x,i)=><p key={'al'+i} role="alert" className="rounded-md border border-red-500/50 bg-red-50 p-2 font-semibold text-red-900 dark:bg-red-950/40 dark:text-red-100">Possível correspondência: alergia “{x.alergia}” e prescrição “{x.item}”. Confirme substância, reação e histórico antes de administrar.</p>)}
        {alertasInteracao.map((x,i)=><p key={'int'+i} role="alert" className="rounded-md border border-amber-600/50 bg-amber-100/70 p-2 dark:bg-amber-900/30">⚠ {x}</p>)}
        {!alergiasComCorrespondencia.length&&!alertasInteracao.length&&<p>Nenhuma regra automática reconhecida para os itens atuais; isso não exclui alergia ou interação.</p>}
        <p className="border-t border-amber-700/20 pt-2 text-[10px] leading-relaxed">Avisos pontuais para conferência; não substituem análise clínica, reconciliação medicamentosa ou base completa de interações. Referências oficiais: <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=42c92fcc-21d2-d32a-e063-6294a90a8312" target="_blank" rel="noreferrer">cloreto de potássio</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=11d06acd-1351-4afd-a16a-f035758e2a27" target="_blank" rel="noreferrer">espironolactona</a> · <a className="underline" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d978e06e-b758-460b-81d3-69f7a5b89b00" target="_blank" rel="noreferrer">enoxaparina</a>.</p>
        </div>
      </section>}
    </Section>
  )
}
