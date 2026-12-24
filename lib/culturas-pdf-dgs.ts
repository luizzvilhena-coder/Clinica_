import type {Frame} from 'playwright-core'
import {normalizar,type PacientePortal} from './portal-imagem'
import {procedimentoCultura} from './culturas-diagnogest'

type ItemPdf={str:string;transform:number[]}
type DocumentoPdf={numPages:number;getPage:(n:number)=>Promise<{getTextContent:()=>Promise<{items:ItemPdf[]}>}>}

// A camada de texto do visualizador só contém as páginas visíveis.
// Ler cada página do PDF já aberto, inclusive as últimas, sem enviar o
// documento para outro serviço ou guardar cópias no eClinic.
export async function paginasCulturasDgs(tela:Frame,limite:number){
 if(!tela.url().startsWith('https://dgs.shiftcloud.com.br/'))return null
 return tela.evaluate(async prazo=>{
  const app=(window as Window&{PDFViewerApplication?:{pdfDocument?:DocumentoPdf;pdfViewer?:{pdfDocument?:DocumentoPdf}}}).PDFViewerApplication
  const doc=app?.pdfDocument||app?.pdfViewer?.pdfDocument
  if(!doc||!doc.numPages)return null
  const paginas:string[]=[]
  const fim=Date.now()+prazo
  for(let n=1;n<=doc.numPages;n++){
   const ms=fim-Date.now()
   if(ms<=0)throw Error('tempo')
   let timer=0
   const pagina=await Promise.race([
    doc.getPage(n).then(p=>p.getTextContent()),
    new Promise<never>((_,falhar)=>{timer=window.setTimeout(()=>falhar(Error('tempo')),ms)})
   ]).finally(()=>window.clearTimeout(timer))
   const itens=pagina.items.filter(i=>i.str?.trim()&&i.transform?.length>=6)
    .sort((a,b)=>b.transform[5]-a.transform[5])
   const linhas:{y:number;partes:ItemPdf[]}[]=[]
   for(const item of itens){
    const y=item.transform[5]
    const anterior=linhas.at(-1)
    if(anterior&&Math.abs(anterior.y-y)<2.2)anterior.partes.push(item)
    else linhas.push({y,partes:[item]})
   }
   paginas.push(linhas.map(l=>l.partes.sort((a,b)=>a.transform[4]-b.transform[4]).map(c=>c.str.trim()).join(' ')).join('\n'))
  }
  return paginas
 },Math.max(1,limite-Date.now()))
}

const nome=(v:string)=>normalizar(v).replace(/['’.-]/g,' ').replace(/\s+/g,' ').trim()
export function gruposPdfCulturas(paginas:string[],p:PacientePortal,pedido:string,conferirUnidade:(texto:string)=>void){
 const grupos:string[][][]=[]
 for(const pagina of paginas){
  const linhas=pagina.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
  const cab=normalizar(pagina)
  const ordem=cab.match(/\bO\.?\s*S\.?\s*[:#]\s*(\d+(?:[-./]\d+)*)/)?.[1]
  const paciente=cab.match(/\bPACIENTE[.:\s]+(.+?)(?=\s+(?:O\.?\s*S\.?\s*:|IDADE|SEXO|NASCIMENTO|DATA DE NASCIMENTO|CADASTRO|FILIACAO|REGISTRO|CPF))/)?.[1]
  const nasc=cab.match(/(?:IDADE\s*\/\s*SEXO|(?:DT\.?|DATA DE)?\s*NASCIMENTO)[.:\s]+(\d\d\/\d\d\/\d{4})/)?.[1]
  if(ordem&&ordem!==pedido)throw Error('troca')
  if(paciente&&nome(paciente)!==nome(p.nomeCompleto))throw Error('nome')
  if(nasc&&nasc!==p.dataNascimento.split('-').reverse().join('/'))throw Error('nascimento')
  const unidade=cab.match(/\bUNIDADE[.:\s]+(.+?)(?=\s+(?:CONVENIO|EMISSAO|SOLICITANTE|FILIACAO|CADASTRO|N[°º]? PAG)|$)/)?.[1]
  if(unidade)conferirUnidade(unidade)
  let grupo:string[][]|undefined
  for(const linha of linhas){
   const t=normalizar(linha)
   if(/^(?:VALOR(?:ES)? DE REFERENCIA|REFERENCIA|ASSINATURA|LIBERADO ELETRONICAMENTE|OS VALORES DOS TESTES|PACIENTE|SOLICITANTE|FILIACAO|CONVENIO|EMISSAO)\b/.test(t)){grupo=undefined;continue}
   if(/^(?:MATERIAL|METODO|COLETA|LIBERACAO|RESULTADO|GERME|MICRORGANISMO|MICROORGANISMO|OBSERVACAO|NOTA)\b/.test(t)){
    if(grupo)grupo.push(linha.split(/\s+(?=(?:coleta|libera[cç][aã]o)[.:\s]+\d\d\/)/i))
    continue
   }
   if(procedimentoCultura(linha)&&!(grupo&&/^(ANTIBIOGRAMA|ATB|TSA)\b/.test(t))){
    if(!paciente||!nasc||!ordem)throw Error('cabecalho')
    grupo=[[linha]]
    grupos.push(grupo)
   }else if(grupo)grupo.push([linha])
  }
 }
 return grupos
}

