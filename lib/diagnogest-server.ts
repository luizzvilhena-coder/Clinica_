import {resultadosDisponiveisLaboratorioP6,consultarDataLaboratorioP6} from './datas-disponiveis-laboratorio-p6'
import {pesquisarNomesPacienteP6} from './pesquisa-paciente-portal-p6'
import {historicoLaboratorioForaPeriodoP6,gradeProcedimentosLaboratorioP6,cabecalhoProcedimentosLaboratorioP6} from './situacao-historico-laboratorio-p6'
import {paginasCulturasDgs,gruposPdfCulturas} from './culturas-pdf-dgs'
import {procedimentoCultura,culturasFaltantes,BuscaCulturas} from './culturas-diagnogest'
import type {ConsultaCulturasP6,CulturaDgsP6} from './exames-automaticos-p6'
import {createHash} from 'node:crypto'
import type {Page,Frame,Locator} from 'playwright-core'
import {normalizar,dataValida,type PacientePortal,type UnidadeImagem} from './portal-imagem'
import {aguardarPainel,preencherEntrada,type AcessoPortal,type EtapaPortal} from './mobilemed-server'
import {lerLaboratorioLocalP6,reunirColetas} from './importacao-laboratorio-local-p6'
import {textoResumoLabGasoP6,temResultadosLabGasoP6} from './laboratorio-gasometria-p6'

export const urlDiagnogest='https://dgs.shiftcloud.com.br/shift/lis/diagnogest/elis/s01.iu.web.Login.cls'
const origem=new URL(urlDiagnogest).origin
const dataBR=(s:string)=>s.split('-').reverse().join('/')
const normalNome=(n:string)=>normalizar(n).replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/['’.-]/g,' ').replace(/\s+/g,' ').trim()
type Andamento={id:string;date:string;horaColeta:string;pedido:boolean;situacaoPortal:'pendente'|'incompleto';exame:string}
type DiagnosticoBuscaP6={normalizada:boolean;campoConfere:boolean;linhas:number;vazio:boolean;ocupado:boolean;fichaNome:boolean;fichaNascimento:boolean;maximo:number}
const naoPronto=/\b(?:n[aã]o pront[oa]s?|ainda n[aã]o (?:dispon[ií]vel|liberad[oa])|n[aã]o liberad[oa]|pendentes?|aguardando|em (?:processamento|andamento|an[aá]lise|incuba[cç][aã]o)|a liberar|a coletar|n[aã]o coletad[ao])\b/i
type MetricasCulturas={originais:number;reencontradas:number;ordens:number;listaMudou:boolean;selecionadas:number;grades:number;rotina:number;vazio:boolean}
export type RevisaoPortal={culturasRotina?:BuscaCulturas;metricasCulturas?:MetricasCulturas;pesquisas?:DiagnosticoBuscaP6[];entrada?:string;limite?:number;continuarCulturas?:boolean;naFicha?:(tela:Frame)=>Promise<boolean>;filtroAtivo?:Frame;publicar?:()=>Promise<void>;anteriores?:Set<string>;concluidos?:Set<string>;retomados?:number;andamentos?:Map<string,Andamento>;culturas?:BuscaCulturas;falhas:Set<string>;conferidos?:ColetaPortal[];cnes?:UnidadeImagem;errosNavegacao?:{etapa:string;erro:string;data:string}[]}
export async function diagnosticoNavegacaoDgsP6(page:Page){
 const quadros=[]
 for(const frame of page.frames()){
  if(frame.isDetached()||!frame.url().startsWith(origem+'/'))continue
  try{quadros.push(await frame.evaluate(()=>{
   const visivel=(el:Element)=>!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'
   const limpar=(v:string)=>v.replace(/\s+/g,' ').trim()
   const comando=/^(?:(?:visualizar|ver|abrir|consultar|imprimir|exibir|mostrar|ocultar|selecionar|listar|gerar)\b|[úu]ltim[oa]s?\b|pr[oó]xim[oa]s?\b|anteriores?\b|voltar\b|fechar\b|hist[oó]rico\b|resultados?\b|procedimentos?\b|ordens? de servi[cç]o\b|pedidos?\b)/i
   const botoes=Array.from(document.querySelectorAll<HTMLElement>('button,a,[role=button],input[type=button],input[type=submit]')).filter(visivel).map(el=>{
    const texto=limpar(el.innerText?.trim()||(el instanceof HTMLInputElement?el.value:el.getAttribute('value'))||el.title||el.getAttribute('aria-label')||'')
    return {id:el.id,tag:el.tagName,classe:el.className,texto:(comando.test(texto)||/^control_\d+$/.test(el.id))&&texto.length<90?texto:'',desabilitado:el.matches(':disabled,[aria-disabled=true]')}
   }).filter(el=>el.texto||el.id).slice(0,45)
   const tabelas=Array.from(document.querySelectorAll('table,[role=table],[role=grid]')).filter(visivel).map(t=>({
    id:t.id,linhas:t.querySelectorAll('tr,[role=row]').length,cabecalhos:Array.from(t.querySelectorAll('th,[role=columnheader]'),el=>limpar(el.textContent||'')).filter(s=>s.length<45&&/^(?:data|hora|exame|procedimento|material|amostra|status|situa[cç][aã]o|resultado|coleta|libera[cç][aã]o|pedido|ordem|o\.?s\.?|nascimento|nome|paciente|sexo|selecionar)\b/i.test(s))
   })).slice(0,12)
   const seletores=Array.from(document.querySelectorAll<HTMLSelectElement>('select')).filter(visivel).map(el=>({id:el.id,opcoes:Array.from(el.options).map(o=>({data:o.text.match(/\d\d[./-]\d\d[./-]\d{4}/)?.[0]||'',selecionada:o.selected,desabilitada:o.disabled}))}))
   const forma=(texto:string)=>limpar(texto).replace(/[a-zÀ-ÿ]/gi,'a').replace(/\d/g,'0').slice(0,110)
   const ordens=Array.from(document.querySelectorAll<HTMLElement>('a[id^="campo_"]')).filter(visivel).slice(0,10).map(el=>({selecionada:el.matches('.osMarcada'),forma:forma(el.innerText),pai:forma((el.parentElement?.innerText||'').slice(0,400)),datas:(el.parentElement?.innerText||el.innerText).match(/\d\d[./-]\d\d[./-](?:\d{4}|\d{2})(?!\d)/g)?.slice(0,3)}))
   return {pagina:location.pathname,osDiagnostico:document.body.getAttribute('data-eclinic-os-diagnostico'),laudos:document.querySelectorAll('.scrollHzProcedimento').length,linhasLaudo:document.querySelectorAll('.scrollHzProcedimento .estiloLinha').length,ordensMarcadas:document.querySelectorAll('[data-eclinic-os]').length,ordens,tabelas,seletores,botoes:botoes.filter(b=>b.id.startsWith('control_')||b.texto).slice(0,20),checkboxes:Array.from(document.querySelectorAll<HTMLInputElement>('input[type=checkbox]')).filter(visivel).map(el=>({id:el.id,marcado:el.checked,desabilitado:el.disabled}))}
  }))}catch{}
 }
 return quadros
}
type ReferenciaPedido={material?:string;codigoPedido:string;codigoAmostra:string;procedimento:string;solicitacao:string}

function identidadeLaudo(cabecalho:string,p:PacientePortal){
 const cab=normalizar(cabecalho.replace(/\r?\n+/g,' | ')).replace(/\s*:\s*/g,':')
 const nomes=Array.from(cab.matchAll(/(?:^|[ |])(?:PACIENTE|NOME(?: DO PACIENTE)?):(?:\| )?(.+?)(?=\s*(?:\||$)|\s+(?:SEXO|IDADE|D\.? ?NASC(?:IMENTO)?\.?|DT\.? ?NASC(?:IMENTO)?\.?|NASCIMENTO|DATA (?:DE )?NASC(?:IMENTO)?\.?|D\.?N\.?|PRONTUARIO|REGISTRO|CONVENIO|ATENDIMENTO|MEDICO|DATA|CPF|PEDIDO|UNIDADE|SOLICITANTE|MATRICULA|CODIGO):)/g),m=>normalNome(m[1]))
 const datas=Array.from(cab.matchAll(/(?:NASCIMENTO|NASC\.?|D\.? ?N\.?):(?:\| )?(\d\d[/.-]\d\d[/.-]\d{4})\b/g),m=>m[1].replace(/[.-]/g,'/'))
 if(!nomes.length||!datas.length)return 'cabecalho'
 if(nomes.some(nome=>nome!==normalNome(p.nomeCompleto)))return 'nome'
 if(datas.some(data=>data!==dataBR(p.dataNascimento)))return 'nascimento'
 return ''
}
function rotuloLab(texto:string){
 return normalizar(texto).replace(/[^A-Z0-9]+/g,' ').trim()
}
function identificarUnidade(texto:string){
 const s=rotuloLab(texto)
 const guama=/\b(?:2694778|(?:H?PSM)?GUAMA|MARA ?DE[IY]|HUMBERTO M PEREIRA|HPSM HMP)\b/.test(s)
 const pinotti=/\b(?:2337339|(?:MARIO )?P[IO]NOT{1,2}I|H?PSM ?14(?: DE MARCO)?|14 DE MARCO|HPSM MP)\b/.test(s)
 return guama&&pinotti?'ambiguo':guama?'2694778':pinotti?'2337339':''
}
export function unidadeLab(texto:string,cnes:UnidadeImagem){
 return identificarUnidade(texto)===cnes
}
// O servidor seleciona a conta pelo CNES antes de abrir uma sessão nova.
// Um hospital explicitamente divergente continua impedindo a consulta.
async function conferirUnidadeInformada(page:Frame,cnes:UnidadeImagem){
 const unidades=page.locator('[id=nomeUnidade]:visible,[id=nomeHospital]:visible,[id=nomeInstituicao]:visible,[id=nomeUsuario]:visible')
 const hospital=identificarUnidade((await unidades.allInnerTexts()).join(' '))
 if(hospital==='ambiguo')throw Error('ambiguo')
 if(hospital&&hospital!==cnes)throw Error('divergente')
}
export function resumirDiagnogest(texto:string,p:PacientePortal,hoje:string,coleta?:{date:string;horaColeta:string}){
 const nome=texto.match(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/i)
 const nasc=texto.match(/(?:nascimento|data nasc\.?|d\.?n\.?)\s*:\s*(\d\d\/\d\d\/\d{4})/i)
 if(!nome||normalNome(nome[1])!==normalNome(p.nomeCompleto)||!nasc||nasc[1]!==dataBR(p.dataNascimento))return []
 if(!/(?:data (?:da |de )?)?coleta\s*:?\s*\d{2}\/\d{2}\/\d{4}/i.test(texto)||/\b(?:rascunho|preliminar|não liberado)\b/i.test(texto))return []
 const conteudo=texto.slice(nome.index).trim()
 if(Array.from(conteudo.matchAll(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/gi)).some(m=>normalNome(m[1])!==normalNome(p.nomeCompleto)))return []
 if(Array.from(conteudo.matchAll(/(?:nascimento|data nasc\.?|d\.?n\.?)\s*:\s*(\d\d\/\d\d\/\d{4})/gi)).some(m=>m[1]!==dataBR(p.dataNascimento)))return []
 const limpo=conteudo.split(/\r?\n/).filter(l=>!/(?:paciente|nome|nasc(?:imento)?\.?|prontu[aá]rio|endere[cç]o|solicitante|documento|respons[aá]vel|cpf|rg|assinatura|pedido|telefone|conv[eê]nio)\s*:/i.test(l)).join('\n')
 const {blocos}=lerLaboratorioLocalP6(limpo)
 // A chave vem do campo Coleta do próprio procedimento, antes da leitura
 // do texto. Aplicá-la somente ao conjunto isolado daquela coleta.
 return blocos.map(b=>{
  if(!coleta)return b
  const horaColeta=coleta.horaColeta||b.horaColeta
  return {...b,date:coleta.date,horaColeta,gasometrias:b.gasometrias?.map(g=>({...g,data:coleta.date,horaColeta}))}
 }).filter(b=>dataValida(b.date)&&b.date<=hoje&&(!p.admissaoHospital||b.date>=p.admissaoHospital)&&temResultadosLabGasoP6(b)&&texto.includes(dataBR(b.date))).map(b=>{
  const text=textoResumoLabGasoP6(b,true)
  const id='dg-'+createHash('sha256').update([b.date,b.horaColeta||'',text].join('|')).digest('hex').slice(0,24)
  return {id,text,date:b.date,horaColeta:b.horaColeta,values:b.values,rotulos:b.rotulos,pendencias:b.pendencias?.filter(t=>!/^data (?:da |de )?coleta(?: não identificada)?[.:]?$/i.test(t.trim())),
   gasometrias:b.gasometrias?.map((g,i)=>({...g,id:id+'-g'+i}))}
 })
}
function andamento(ctx:RevisaoPortal|undefined,p:PacientePortal,hoje:string,momento:string,pedido:boolean,situacaoPortal:Andamento['situacaoPortal'],exame='',referencia=''){
 if(!ctx||ctx.culturas)return
 const date=momento.slice(0,10),horaColeta=momento.slice(11,16)
 if(!dataValida(date)||date>hoje||p.admissaoHospital&&date<p.admissaoHospital)return
 const id='dg-s-'+createHash('sha256').update([date,horaColeta,exame,referencia].join('|')).digest('hex').slice(0,24)
 ;(ctx.andamentos??=new Map()).set(id,{id,date,horaColeta,pedido,situacaoPortal,exame})
 return id
}
export function lerLaudoShift(cabecalho:string,grupos:string[][][],p:PacientePortal,hoje:string,ctx?:RevisaoPortal){
 const erro=identidadeLaudo(cabecalho,p)
 if(erro)return {blocos:[],estado:erro}
 const nome=p.nomeCompleto,nasc=dataBR(p.dataNascimento)
 const coletas=new Map<string,{exames:Set<string>,originais:Set<string>}>()
 let pendentes=0,incompletos=0
 for(const grupo of grupos){
  const linhas=grupo.map(l=>l.map(c=>c.replace(/\s+/g,' ').trim()).filter(Boolean)).filter(l=>l.length)
  const titulo=linhas[0]?.[0]
  const campos=linhas.flat()
  const data=campos.join(' ').match(/\bcoleta[.:\s]*(\d\d\/\d\d\/\d{4})(?:\s*(?:[-–]|às)?\s*([01]\d|2[0-3])[:h]([0-5]\d))?/i)
  const liberacao=campos.join(' ').match(/\b(?:libera[cç][aã]o|liberad[oa] em)[.:\s-]*(\d\d\/\d\d\/\d{4})/i)
  if(campos.some(t=>naoPronto.test(t)&&!/não pendente|sem pendência/i.test(t))){
   pendentes++
   if(data)andamento(ctx,p,hoje,ordemPedido(data[0]),false,'pendente',titulo?.slice(0,90))
   continue
  }
  if(!campos.length)continue
  if(!titulo||!data||!liberacao){incompletos++;continue}
  const dia=data[1].split('/').reverse().join('-')
  if(!dataValida(dia)||dia>hoje||(p.admissaoHospital&&dia<p.admissaoHospital))continue
  const hora=data[2]?data[2]+':'+data[3]:''
  const chave=dia+' '+hora
  const coletaAtual=coletas.get(chave)||{exames:new Set<string>(),originais:new Set<string>()}
  coletas.set(chave,coletaAtual)
  coletaAtual.originais.add(linhas.map(l=>l.join('  ')).join('\n'))
  const partes=[titulo,'Coleta: '+data[1]+(hora?' '+hora:'')]
  for(const [rotulo,...valores] of linhas.slice(1)){
   if(/^(?:material|m[eé]todo|coleta|liberação|assinatura|responsável|liberad[oa]|valores? de refer[eê]ncia|resultados? anteriores|histórico|observação|nota)\b/i.test(rotulo))continue
   if(!valores.length&&/^(?:eritrograma|leucograma|plaquetograma)$/i.test(rotulo))continue
   if(!valores.length||!valores[0]||/^(?:valores? de refer[eê]ncia|refer[eê]ncia|resultado anterior)/i.test(valores[0]))continue
   const unidade=valores[1]&&/^(?:%|[µμa-zA-Z]+\/[a-zA-Z0-9³²]+|mm³|s|segundos|fL|pg|UI|milhões\/mm³)$/i.test(valores[1])?valores[1]:''
   partes.push(rotulo.replace(/[.:\s]+$/,'')+': '+valores[0]+(unidade?' '+unidade:''))
  }
  if(partes.length>2)coletaAtual.exames.add(partes.join('\n'))
  else incompletos++
 }
 const leituras:string[]=[]
 const blocos=[...coletas.keys()].sort().reverse().flatMap(chave=>{
  const c=coletas.get(chave)!
  const leitura=[...c.originais].join('\n\n')
  leituras.push(leitura)
  if(!c.exames.size)return []
  const paineis=[...c.exames].flatMap(exame=>{
   try{
    const itens=resumirDiagnogest('Paciente: '+nome+'\nNascimento: '+nasc+'\n'+exame,p,hoje,{date:chave.slice(0,10),horaColeta:chave.slice(11)})
    if(!itens.length)incompletos++
    return itens
   }catch{incompletos++;return []}
  })
  return reunirColetas(paineis).map(b=>{
   const text=textoResumoLabGasoP6(b,true)
   const id='dg-'+createHash('sha256').update([b.date,b.horaColeta||'',text].join('|')).digest('hex').slice(0,24)
   return {...b,id,text,leitura,rotulos:b.rotulos,pendencias:b.pendencias,horaColeta:b.horaColeta,gasometrias:b.gasometrias?.map((g,i)=>({...g,id:id+'-g'+i}))}
  })
 })
 return {blocos,leitura:leituras.join('\n\n'),estado:blocos.length?'liberado':pendentes&&!incompletos?'pendente':'conferir',pendentes,incompletos}
}

type ColetaPortal=ReturnType<typeof resumirDiagnogest>[number]&{leitura?:string}
const horario=(b:ColetaPortal)=>b.date+' '+(b.horaColeta||'')
function recentes(blocos:ColetaPortal[]){
 const unicos=[...new Map(blocos.map(b=>[b.id,b])).values()].sort((a,b)=>horario(b).localeCompare(horario(a)))
 return resultadosDisponiveisLaboratorioP6(unicos)
}

// Na ficha do paciente, "Último resultado" pode mostrar só um pedido.
// Capturar primeiro as datas e voltar à lista após cada laudo.
const rotuloVer=/^\s*(?:visualizar|ver|abrir|consultar)\s+(?:os?\s+)?(?:resultados?|laudos?)\s*$/i
const seletorVer='[title^="Visualizar resultado" i]:visible,[aria-label^="Visualizar resultado" i]:visible,[title^="Visualizar laudo" i]:visible,input[value^="Visualizar resultado" i]:visible'
function verResultado(raiz:Frame|import('playwright-core').Locator){
 return raiz.locator('button:visible,a:visible,[role=button]:visible').filter({hasText:rotuloVer}).or(raiz.locator(seletorVer))
}
function ordemPedido(texto:string){
 const m=texto.match(/\b(\d{2})[/. -](\d{2})[/. -](\d{4}|\d{2})\b(?:\s*(?:às|[-–])?\s*(\d\d:\d\d))?/i)
 if(!m)return ''
 const dia=(m[3].length===2?'20':'')+m[3]+'-'+m[2]+'-'+m[1]
 return dataValida(dia)?dia+' '+(m[4]||''):''
}
function exibirFiltros(tela:Frame){
 return tela.getByText(/^\s*(?:[+▸►]\s*)?(?:exibir|mostrar|abrir)\s+filtros?\b/i)
  .or(tela.locator('[title*="Exibir filtro" i],[aria-label*="Exibir filtro" i],input[value*="Exibir filtro" i]')).filter({visible:true}).first()
}
async function caixaProcedimento(tela:Frame){
 const seletor='input:is([type=text i],[type=search i],:not([type]),[type=""]):visible:enabled:not([readonly])'
 const caixas=tela.locator(seletor)
 // O SHIFT também usa rótulos posicionados visualmente, sem "for" e fora do pai do input.
 const indice=await caixas.evaluateAll(els=>{
  const entradas=els as HTMLInputElement[]
  const nome=/^\s*procedimentos?\s*[:*]?\s*$/i
  const explicitas=entradas.filter(el=>[el.placeholder,el.title,el.getAttribute('aria-label'),...Array.from(el.labels||[],l=>l.innerText)].some(t=>nome.test(t||'')))
  if(explicitas.length===1)return entradas.indexOf(explicitas[0])
  const notas=entradas.map(()=>Infinity)
  for(const el of document.querySelectorAll<HTMLElement>('label,span,div,td,b,strong,font,p,a,legend,nobr,small')){
   if(el.closest('th,[role=columnheader]')||el.childElementCount>3||!nome.test(el.textContent||''))continue
   const rect=el.getBoundingClientRect()
   if(!rect.width||!rect.height||getComputedStyle(el).visibility==='hidden')continue
   for(const [i,campo] of entradas.entries()){
    const r=campo.getBoundingClientRect()
    const y=Math.abs((rect.top+rect.bottom-r.top-r.bottom)/2)
    const dx=r.left-rect.right
    if(dx>=-6&&dx<=280&&y<=Math.max(12,r.height*.55))notas[i]=Math.min(notas[i],Math.abs(dx)+y*3)
   }
  }
  const melhor=Math.min(...notas)
  if(Number.isFinite(melhor)&&notas.indexOf(melhor)===notas.lastIndexOf(melhor))return notas.indexOf(melhor)
  const porNome=entradas.filter(e=>/procedimento/i.test(e.name+' '+e.id+' '+e.placeholder))
  return porNome.length===1?entradas.indexOf(porNome[0]):-1
 })
 return indice>=0?caixas.nth(indice):undefined
}
async function filtrarCulturas(tela:Frame,ctx:RevisaoPortal){
 if(!tela.url().startsWith(origem+'/'))throw Error('origem')
 const abrir=exibirFiltros(tela)
 let campo=await caixaProcedimento(tela)
 if(!campo){
  await abrir.waitFor({timeout:2600}).catch(()=>{})
  if(await abrir.isVisible()){
   await abrir.click({timeout:2000})
  }else if(!await tela.getByText(/^\s*procedimentos?\s*[:*]?\s*$/i).filter({visible:true}).count())return 'abrirFiltros'
  const ate=Date.now()+7500
  do{
   await tela.waitForTimeout(150)
   campo=await caixaProcedimento(tela)
  }while(!campo&&Date.now()<ate)
 }
 if(!campo)return 'campoProcedimento'
 if(!tela.url().startsWith(origem+'/'))throw Error('origem')
 ctx.filtroAtivo=tela
 const termo=await campo.evaluate(el=>el instanceof HTMLInputElement&&el.maxLength>0&&el.maxLength<7?'CULT':'CULTURA')
 await preencherEntrada(campo,termo,'nome')
 const atual=await caixaProcedimento(tela)
 if(!atual||normalizar(await atual.inputValue({timeout:1000}))!==termo)return 'valorProcedimento'
 campo=atual
 await campo.press('Enter',{timeout:2000})
 return ''
}
function nenhumProcedimento(tela:Frame){
 return tela.getByText(/^\s*(?:nada encontrado|(?:nenhuma|n[aã]o (?:h[aá]|existem?|foram? encontradas?)(?: nenhuma)?) (?:ordens? de servi[cç]o|ordem de servi[cç]o|o\.?\s*s\.?)(?: (?:encontradas?|localizadas?|dispon[ií]ve(?:l|is)))?(?: (?:no|para|com|neste) [^.!?]{1,90})?|nenhum(?:a)? (?:procedimento|exame|resultado|registro|solicitação|pedido|dado)(?:s)? (?:foi )?(?:encontrad[oa]s?|localizad[oa]s?|dispon[ií]ve(?:l|is))|sem resultados?)[.!]?\s*$/i).filter({visible:true}).first()
}
async function pedidosDaFicha(tela:Frame,p:PacientePortal,hoje:string,culturas=false,daOrdem=false,aposFiltro=false){
 const linhas=tela.locator('tr:visible,[role=row]:visible,.x-grid-row:visible,.ui-grid-row:visible,.ag-row:visible')
 const metadados=await linhas.evaluateAll((els,emJanela)=>els.map((el,i)=>{
  const tabela=el.closest('table,[role=grid],[role=table]')
  const campos=Array.from(el.querySelectorAll<HTMLElement>(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell')).map(c=>(c.innerText||c.querySelector<HTMLInputElement>('input[readonly],input[disabled]')?.value||c.title||c.querySelector<HTMLElement>('[title]')?.title||'').trim())
  const dicas=Array.from(el.querySelectorAll<HTMLElement>(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell')).flatMap(c=>[c.title,...Array.from(c.querySelectorAll<HTMLElement>('[title],[aria-label]')).map(x=>x.title||x.getAttribute('aria-label')||'')]).filter(Boolean)
  const titulos=Array.from(tabela?.querySelectorAll<HTMLElement>('thead th,[role=columnheader]')||[]).map(c=>c.innerText.trim())
  if(!titulos.length)titulos.push(...Array.from(tabela?.querySelectorAll<HTMLElement>('tr:first-child th')||[]).map(c=>c.innerText.trim()))
  if(emJanela&&!titulos.length){
   const colunas=Array.from(tabela?.querySelectorAll<HTMLElement>('tr:first-child > td')||[]).map(c=>c.innerText.trim())
   if(colunas.some(t=>/^procedimento$/i.test(t))&&colunas.some(t=>/^status$/i.test(t)))titulos.push(...colunas)
  }
  // A entrega prevista pode se repetir em cada procedimento de uma única O.S.
  const excluir=titulos.map(t=>/nasc|libera|emiss|entrega|previs[aã]o|previst[oa]|prazo|agendament/i.test(t))
  const coluna=titulos.findIndex((t,i)=>/data|coleta|entrada|cadastro|atendimento/i.test(t)&&!excluir[i])
  const direto=Array.from(el.querySelectorAll<HTMLElement>('button,a,[role=button],input,[title],[aria-label]')).some(b=>b.getClientRects().length&&(
   /^(?:visualizar|ver|abrir|consultar)\s+(?:os?\s+)?(?:resultados?|laudos?)\s*$/i.test(b.innerText?.trim()||'')||
   [b.title,b.getAttribute('aria-label'),b.getAttribute('value')].some(t=>/^visualizar (?:resultado|laudo)/i.test(t||''))))
  // Sem :scope o próprio tr satisfaz "tr td", descartando toda linha comum.
  return {i,titulos,excluir,campos,dicas,coluna,direto,cabecalho:!!el.querySelector('input[id=ckTodosOSProc]'),caixaDesabilitada:!!el.querySelector<HTMLInputElement>('input[type=checkbox]')?.disabled,laudo:!!el.closest('.scrollHzProcedimento'),aninhada:!!el.querySelector(':scope tr td,:scope [role=row] [role=gridcell]'),texto:(el as HTMLElement).innerText.trim()}
 }),daOrdem)
 const opcoes=[]
 const ocorrencias=new Map<string,number>()
 for(const m of metadados){
  if(m.aninhada||!m.campos.length||m.cabecalho||cabecalhoProcedimentosLaboratorioP6(m.campos))continue
  const procedimentoDaOrdem=gradeProcedimentosLaboratorioP6(m.titulos)
  if(m.laudo&&!procedimentoDaOrdem)continue
  const nasc=m.titulos.findIndex(t=>/nasc/i.test(t))
  if(nasc>=0&&(!m.titulos.some(t=>/procedimento|exame|pedido|coleta|atendimento|protocolo|requisiç/i.test(t))||ordemPedido(m.campos[nasc]||'').slice(0,10)!==p.dataNascimento))continue
  if(daOrdem&&!procedimentoDaOrdem)continue
  const datas=m.campos.map((c,i)=>m.excluir[i]||/libera|entrega|prazo|previs[aã]o/i.test(c)||procedimentoDaOrdem&&!m.titulos[i]?'':ordemPedido(c))
  const indice=datas[m.coluna]?m.coluna:datas.findIndex(Boolean)
  const ordem=datas[indice]||''
  if(!ordem&&!culturas&&!daOrdem||ordem.slice(0,10)>hoje||ordem.slice(0,10)===p.dataNascimento)continue
  if(culturas&&ordem&&p.admissaoHospital&&ordem.slice(0,10)<p.admissaoHospital)continue
  // O retorno de CULT também pode listar só o número e a data do pedido.
  // A sigla pode aparecer pela primeira vez no próprio laudo.
  const pedidoFiltrado=aposFiltro&&!!ordem&&(m.direto||m.titulos.some(t=>/pedido|ordem de servi|^o\.?\s*s\.?$|atendimento|requisiç/i.test(t)))
  if(culturas&&!pedidoFiltrado&&![...m.campos,...m.dicas].some(procedimentoCultura))continue
  const nome=m.titulos.findIndex(t=>/^(?:nome(?: do paciente)?|paciente)$/i.test(t))
  if(nasc>=0&&nome<0)continue
  if(nome>=0&&normalNome(m.campos[nome]||'')!==normalNome(p.nomeCompleto))continue
  const linha=linhas.nth(m.i)
  const botao=verResultado(linha).first()
  const direto=m.direto
  if(!direto&&!culturas&&!m.titulos.some(t=>/pedido|atendimento|protocolo|solicitaç|amostra|coleta|requisiç|ordem de servi|registro|procedimentos?|exames?|resultados?/i.test(t)))continue
  if(!direto&&indice<0&&!culturas&&!daOrdem)continue
  const id=m.campos.join('|')
  const n=ocorrencias.get(id)||0
  ocorrencias.set(id,n+1)
  const exame=m.titulos.findIndex(t=>/\b(?:exame|procedimento|análise|teste)s?\b/i.test(t)&&!/data|hora|status|situaç/i.test(t))
  const codigos=m.titulos.flatMap((t,i)=>/c[oó]digo|sigla|mnem[oô]nico|procedimento|exame/i.test(t)?[m.campos[i]||'']:[])
  const termos=[...new Set(codigos.filter(procedimentoCultura))]
  const identificado=exame>=0&&!!m.campos[exame]?.trim()
  const procedimento=termos.join(' ')||m.dicas.find(procedimentoCultura)||(!identificado&&m.campos.find(procedimentoCultura))||''
  if(culturas&&identificado&&!procedimento&&!pedidoFiltrado)continue
  const coleta=m.titulos.findIndex((t,i)=>/coleta/i.test(t)&&!m.excluir[i])
  const material=m.titulos.findIndex(t=>/material|espécime|sítio|origem da amostra/i.test(t))
  const amostra=m.titulos.findIndex(t=>/amostra/i.test(t))
  const referencia=m.titulos.findIndex(t=>/^(?:(?:n[º°o.]?|c[oó]digo)\s*(?:do\s+)?)?(?:pedido|atendimento|protocolo|o\.?s\.?|requisição)$/i.test(t.trim()))
  const solicitada=m.titulos.findIndex((t,i)=>!m.excluir[i]&&/solicitaç|data (?:do )?pedido|data (?:de )?entrada/i.test(t))
  const status=[...m.campos,...m.dicas].flatMap(c=>c.split(/\r?\n/)).filter(c=>(naoPronto.test(c)||/aguarda coleta/i.test(c))&&!/\b(?:sem pendências?|não pendente|nenhuma pendência)\b/i.test(c))
  if(daOrdem&&m.caixaDesabilitada&&!status.length)status.push('Resultado ainda não disponível')
  const amostraPendente=status.some(t=>/amostra\s*(?:[:–-]\s*)?pendente|coleta\s*pendente|aguard(?:a|ando)\s+(?:a\s+)?(?:coleta|amostra)|a coletar|não coletad[ao]/i.test(t))||/^(?:pendente|aguardando)$/i.test(m.campos[amostra]||'')
  const detalheStatus=[...new Set(status)].join(' · ')
  const pendencia=procedimento&&status.length?
   [[procedimento],['Coleta',amostraPendente?'':m.campos[coleta]||''],['Material',m.campos[material]||''],['Amostra',/pendente|aguardando/i.test(m.campos[amostra]||'')?'':m.campos[amostra]||''],['Situação',detalheStatus]]:undefined
  const solicitacao=ordemPedido(m.campos[solicitada]||'').slice(0,10)
  const codigoPedido=m.campos[referencia]||(culturas&&aposFiltro?m.campos.join(' ').match(/\b\d{1,8}-\d{3,10}-\d{1,9}\b/)?.[0]:'')||''
  const linhaCultura=culturas&&aposFiltro&&!daOrdem&&!direto&&!detalheStatus&&!!ordem&&!!procedimento&&
   !m.titulos.some(t=>/status|situaç|entrega/i.test(t))
  const naoRealizado=m.campos.some(c=>/^\s*n[aã]o realizad[oa]\b/i.test(c))
  if(culturas&&daOrdem&&naoRealizado&&/ATB|ANTIBIOGRAMA/i.test(procedimento))continue
  const codigoAmostra=/pendente|aguardando|não coletad/i.test(m.campos[amostra]||'')?'':m.campos[amostra]||''
  const momentoColeta=ordemPedido(m.campos[coleta]||'')
  const momentoPedido=ordemPedido(m.campos[solicitada]||'')||ordem
  const rotulo=identificado?m.campos[exame].replace(/\s+/g,' ').slice(0,90):''
  opcoes.push({linha,linhaCultura,naoRealizado,rotulo,material:m.campos[material]||'',momentoColeta,momentoPedido,ordem:momentoColeta||momentoPedido||ordem,id:id+'#'+n,direto,pendencia,amostraPendente,detalheStatus,solicitacao,codigoPedido,codigoAmostra,procedimento,identificado,confirmado:nasc>=0&&nome>=0,alvo:direto?botao:indice<0?linha:linha.locator(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell').nth(indice)})
 }
 return opcoes.sort((a,b)=>b.ordem.localeCompare(a.ordem))
}
function marcadorPedido(ctx:RevisaoPortal,p:PacientePortal,id:string){
 return createHash('sha256').update(JSON.stringify([ctx.cnes,p.nomeCompleto,p.dataNascimento,p.admissaoHospital,ctx.culturas?'CULT':'LAB',id])).digest('hex').slice(0,24)
}
// No e-Lis, os cartões são as ordens. A grade abaixo descreve somente os
// procedimentos da ordem selecionada, inclusive seus prazos de entrega.
async function ordensShift(tela:Frame,culturas=false,apenasAtiva=false){
 if(!tela.url().startsWith(origem+'/'))throw Error('origem')
 const dados=await tela.evaluate(({culturas,apenasAtiva})=>{
  const corpo=document.body.innerText
  const numero=/(?:\bO\.?\s*S\.?\s*[:#-]?\s*(\d+(?:[./-]\d+){0,4})\b|\b(\d{1,8}-\d{3,10}-\d{1,9})\b)/i
  // O e-Lis também mostra as OS em links campo_*, com a atual em osMarcada,
  // sem os títulos usados pelo outro layout. A data pode ficar no pai do link.
  const linksOS=Array.from(document.querySelectorAll<HTMLElement>('a[id^="campo_"]')).filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
  const marcados=linksOS.filter(el=>el.matches('.osMarcada'))
  const diagnosticoOS={links:linksOS.length,marcados:marcados.length,cartoes:0,semCodigo:0,multiplosCodigos:0,semData:0,textoExtenso:0}
  if(linksOS.length){
   const cartoes=new Map<string,{el:HTMLElement;data:string}>()
   let ativa=''
   for(const el of linksOS){
    let alvo:HTMLElement|null=el
    for(let nivel=0;alvo&&nivel<3;nivel++,alvo=alvo.parentElement){
     if(alvo===document.body)break
     const texto=(alvo.innerText||alvo.textContent||'').replace(/\s+/g,' ').trim()
     if(!texto||texto.length>2500){diagnosticoOS.textoExtenso++;break}
     const m=texto.match(numero)
     if(!m){diagnosticoOS.semCodigo++;continue}
     const codigo=m[1]||m[2],resto=texto.slice(0,m.index)+' '+texto.slice((m.index||0)+m[0].length)
     const outros=Array.from(resto.matchAll(new RegExp(numero.source,'gi')),m=>m[1]||m[2])
     if(outros.some(outro=>outro!==codigo)){diagnosticoOS.multiplosCodigos++;continue}
     if(marcados.length===1&&el===marcados[0])ativa=codigo
     const data=resto.match(/\b\d\d[./-]\d\d[./-](?:\d{4}|\d{2})(?!\d)(?:\s*(?:às|[-–])?\s*\d\d:\d\d)?/i)?.[0]
     if(data){cartoes.set(codigo,{el,data});break}
     diagnosticoOS.semData++
    }
   }
   // Na exibição filtrada, a janela pode trazer o código da OS sem
   // destacar o link. Exigir um cabeçalho único, sem marcações conflitantes.
   if(culturas){
    const partes=corpo.split(/informa[cç][oõ]es\s+da\s+ordem\s+de\s+servi[cç]o/i)
    if(partes.length===2){
     const cab=partes[1].slice(0,1200).split(/procedimentos?\b/i)[0]
     const codigos=[...cab.matchAll(/\bO\.?\s*S\.?\s*[:#-]?\s*(\d+(?:[./-]\d+){0,4})\b/gi)].map(m=>m[1])
     if(codigos.length===1&&cartoes.has(codigos[0])&&!marcados.length)ativa=codigos[0]
     if(codigos.some(c=>c!==ativa))ativa=''
    }
   }
   diagnosticoOS.cartoes=cartoes.size
   document.body.setAttribute('data-eclinic-os-diagnostico',JSON.stringify(diagnosticoOS))
   if(cartoes.size){
    for(const antigo of document.querySelectorAll('[data-eclinic-os]'))antigo.removeAttribute('data-eclinic-os')
    for(const [codigo,{el}] of cartoes)el.setAttribute('data-eclinic-os',codigo)
    return {ativa,itens:apenasAtiva?[]:[...cartoes].map(([codigo,{data}])=>({codigo,data})),modal:true}
   }
  }
  const titulo=/informa[cç][oõ]es\s+da\s+ordem\s+de\s+servi[cç]o/i
  document.body.setAttribute('data-eclinic-os-diagnostico',JSON.stringify(diagnosticoOS))
  const indice=corpo.search(titulo)
  const itens:{codigo:string;data:string}[]=[]
  const lista=/ordens\s+de\s+servi[cç]o/i.test(indice<0?corpo:corpo.slice(0,indice))
  if(!culturas&&(indice<0||!lista))return {ativa:'',itens}
  const selecionada=indice>=0?corpo.slice(indice,indice+(culturas?550:230)).match(numero):null
  const ativa=selecionada?.[1]||selecionada?.[2]||''
  if(apenasAtiva)return {ativa,itens}
  const cartoes=new Map<string,{el:HTMLElement;data:string}>()
  for(const antigo of document.querySelectorAll('[data-eclinic-os]'))antigo.removeAttribute('data-eclinic-os')
  const elementos=Array.from(document.querySelectorAll<HTMLElement>('body *'))
  const separador=indice<0?undefined:elementos.findLast(el=>el.textContent&&titulo.test(el.textContent)&&el.getClientRects().length)
  if(!separador&&!culturas)return {ativa,itens}
  for(const el of elementos){
   if(el===separador)break
   if(separador&&el.contains(separador)||!el.getClientRects().length||el.closest('script,style,[hidden]'))continue
   if(culturas&&(!separador||!lista)&&(!el.closest('td,th,button,a,li,nav,[role=button],[role=tab],[role=option],[onclick],[tabindex],.slick-slide,.swiper-slide')&&getComputedStyle(el).cursor!=='pointer'||el.closest('.scrollHzProcedimento')))continue
   if((el.textContent?.length||0)>850)continue
   const texto=Array.from(el.childNodes,n=>n instanceof HTMLElement?n.innerText:n.textContent).join(' ').replace(/\s+/g,' ').trim()
   const m=texto.match(numero)
   if(!m)continue
   const codigo=m[1]||m[2]
   const resto=(culturas?texto.slice(0,m.index)+' ':'')+texto.slice((m.index||0)+m[0].length)
   const data=resto.match(/\b\d\d[./-]\d\d[./-]\d{4}(?:\s*(?:às|[-–])?\s*\d\d:\d\d)?/i)?.[0]
   if(!data||numero.test(resto)||/paciente\s*:|exibir filtros|ordens de servi/i.test(texto))continue
   const pai=cartoes.get(codigo)?.el
   if(pai&&(!pai.contains(el)||pai.matches('a,button,[role=button],[onclick]')))continue
   cartoes.set(codigo,{el,data})
  }
  for(const [codigo,{el,data}] of cartoes){
   el.setAttribute('data-eclinic-os',codigo)
   itens.push({codigo,data})
  }
  return {ativa,itens}
 },{culturas,apenasAtiva})
 return {ativa:dados.ativa,modal:'modal' in dados&&dados.modal===true,itens:dados.itens.map(c=>({codigo:c.codigo,ordem:ordemPedido(c.data)})).filter(c=>c.ordem).sort((a,b)=>b.ordem.localeCompare(a.ordem))}
}
async function aguardarOrdensShift(tela:Frame,limite:number){
 let painel=await ordensShift(tela)
 if(painel.itens.length)return painel
 // Os botões chegam antes dos links de OS na resposta assíncrona do e-Lis.
 // Não abrir "Último resultado" enquanto a lista do paciente ainda está montando.
 const links=tela.locator('a[id^="campo_"]:visible')
 const timeout=Math.min(6000,Math.max(0,limite-Date.now()-1000))
 if(timeout)await links.first().waitFor({state:'visible',timeout}).catch(()=>{})
 if(await links.count())painel=await ordensShift(tela)
 return painel
}
async function voltarProcedimentosShift(procedimentos:Locator,visualizar:Locator,carregando:Locator,grade?:Locator){
 if(await procedimentos.isVisible())await procedimentos.click({timeout:1800})
 // A grade e o laudo reutilizam scrollHzProcedimento; esperar o comando da
 // grade, pois a presença da classe não indica qual visualização está aberta.
 const pronta=grade?visualizar.or(grade).first():visualizar
 await pronta.waitFor({state:'visible',timeout:3000})
 await carregando.waitFor({state:'hidden',timeout:2000})
}
async function acionarControleCultura(controle:Locator){
 // No Shift os controles da janela podem ficar sob a faixa fixa de filtros.
 // Acionar só o controle visível e habilitado da ficha de origem.
 await controle.evaluate((el,host)=>{
  if(location.origin!==host||!(el instanceof HTMLElement)||!el.isConnected||
    !el.getClientRects().length||getComputedStyle(el).visibility==='hidden'||
    el.matches(':disabled,[aria-disabled=true],.disabled,[disabled]')||el.closest('[inert],[hidden]'))throw Error('controle')
  el.click()
 },origem,{timeout:1800})
}
async function fecharModalProcedimentosShift(fechar:Locator,culturas=false){
 if(!await fechar.isVisible())return
 if(culturas)await acionarControleCultura(fechar)
 else await fechar.click({timeout:2000})
 await fechar.waitFor({state:'hidden',timeout:2000})
}
type PainelShift=Awaited<ReturnType<typeof ordensShift>>
// O leitor continua na próxima requisição somente se já avançou na lista.
function continuarEmOutroLote(ctx:RevisaoPortal,limite:number){
 if(!ctx.culturas||!ctx.concluidos?.size||ctx.falhas.size||ctx.culturas.parcial||Date.now()+2500<limite)return false
 ctx.continuarCulturas=true
 return true
}
async function lerOrdensShift(tela:Frame,p:PacientePortal,hoje:string,etapa:EtapaPortal,limite:number,ctx:RevisaoPortal,painel:PainelShift,restrito=false){
 const busca=ctx.culturas
 const ordensListadas=painel.itens.length
 let ordensNoPeriodo=0,ordensDeRotina=0
 const blocos:ColetaPortal[]=[]
 const laudo=tela.locator('.scrollHzProcedimento:visible .estiloLinha').first()
 const carregando=tela.locator('[aria-busy=true]:visible,.loading:visible').first()
 const procedimentos=tela.getByText(/^\s*visualizar procedimentos?\s*$/i).filter({visible:true})
  .or(tela.locator('input[value^="Visualizar procedimento" i]:visible,[title^="Visualizar procedimento" i]:visible')).first()
 const visualizar=verResultado(tela).or(tela.getByText(rotuloVer).filter({visible:true})).first()
 const grade=tela.locator('table:visible,[role=table]:visible,[role=grid]:visible')
  .filter({has:tela.locator('th,td,[role=columnheader]').filter({hasText:/^\s*Procedimentos?\s*$/i})})
  .filter({has:tela.locator('th,td,[role=columnheader]').filter({hasText:/^\s*(?:Status|Situação)\s*$/i})}).last()
 async function voltar(){
  await voltarProcedimentosShift(procedimentos,visualizar,carregando,grade)
 }
 // Há versões que só montam os próximos cartões depois de avançar a seta.
 // A paginação de CULT não herda o corte de cinco dias do laboratório.
 async function* ordens(){
  const dias=new Set<string>(),vistos=new Set<string>()
  const proxima=tela.locator('[title*="próximas ordens" i]:visible,[aria-label*="próximas ordens" i]:visible,[title*="ordens anteriores" i]:visible,[aria-label*="ordens anteriores" i]:visible,[title*="próxima O.S" i]:visible,[title*="próximas O.S" i]:visible')
   .or(tela.locator('nav,.slick-slider,.swiper,.carousel,[role=region]').filter({has:tela.locator('[data-eclinic-os]')})
    .locator('.slick-next:visible,.swiper-button-next:visible,.carousel-control-next:visible,[aria-label="Próximo" i]:visible,[title="Próximo" i]:visible,[aria-label="Next" i]:visible'))
  while(painel.itens.length){
   for(const os of painel.itens){
    if(vistos.has(os.codigo))continue
    vistos.add(os.codigo)
    const dia=os.ordem.slice(0,10)
    if(dia>hoje)continue
    if(p.admissaoHospital&&dia<p.admissaoHospital)continue
    if(!busca&&!consultarDataLaboratorioP6(dia,hoje,[...(ctx.conferidos||[]),...blocos]))continue
    yield os
   }
   if(restrito||tela.isDetached()||await proxima.count()!==1||!await proxima.isEnabled()||
      await proxima.evaluate(e=>e.matches('.disabled,.slick-disabled,.swiper-button-disabled,[aria-disabled=true]')))return
   if(continuarEmOutroLote(ctx,limite))return
   if(Date.now()>=limite){ctx.falhas.add('tempo');return}
   if(await procedimentos.isVisible())await voltar()
   if(!await proxima.click({timeout:1800}).then(()=>true,()=>false)){ctx.falhas.add('lista');return}
   const ate=Math.min(limite,Date.now()+2500)
   do{
    await tela.waitForTimeout(200)
    if(await carregando.isVisible())continue
    painel=await ordensShift(tela,!!busca)
    if(painel.itens.some(os=>!vistos.has(os.codigo)))break
   }while(Date.now()<ate)
   if(!painel.itens.some(os=>!vistos.has(os.codigo))){
    if(!painel.itens.length||await carregando.isVisible())ctx.falhas.add('lista')
    return
   }
  }
 }
 let incompletos=0,pendentes=0
 ordensDaFicha:for await(const os of ordens()){
  ordensNoPeriodo++
  const chave=marcadorPedido(ctx,p,'OS|'+os.codigo)
  if(ctx.anteriores?.has(chave)){ctx.retomados=(ctx.retomados||0)+1;continue}
  if(continuarEmOutroLote(ctx,limite))break
  if(Date.now()>=limite){ctx.falhas.add('tempo');break}
  etapa('historico')
  let falha='troca'
  let passo='voltar-procedimentos'
  let nova:Page|undefined
  try{
   if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
   let atual=await ordensShift(tela,!!busca)
   const modal=painel.modal||atual.modal
   if(modal){
    passo='fechar-modal-anterior'
    await fecharModalProcedimentosShift(tela.locator('input[id=control_71]:visible').first(),!!busca)
    atual=await ordensShift(tela,!!busca)
   }else if(await procedimentos.isVisible()||await laudo.isVisible()){
    await voltar()
    atual=await ordensShift(tela,!!busca)
   }
   passo='selecionar-ordem'
   if(modal||atual.ativa!==os.codigo){
    const alvo=tela.locator('[data-eclinic-os="'+os.codigo+'"]')
    if(await alvo.count()!==1)throw Error('troca')
    if(busca&&modal){
     // O carrossel do Shift mantém links fora da área visível. Acionar
     // o próprio link habilitado, sem clicar nas setas sobrepostas.
     const aberto=await alvo.evaluate((a,codigo)=>{
      if(!(a instanceof HTMLAnchorElement)||!a.isConnected||a.getAttribute('data-eclinic-os')!==codigo||
       !a.id.startsWith('campo_')||!a.getClientRects().length||a.matches('[aria-disabled=true],.disabled,[disabled]')||
       a.closest('[inert],[hidden]')||getComputedStyle(a).visibility==='hidden')return false
      a.click()
      return true
     },os.codigo,{timeout:1800})
     if(!aberto)throw Error('troca')
    }else await alvo.click({timeout:2000})
   }
   const ate=Math.min(limite,Date.now()+4000)
   passo='aguardar-grade-da-ordem'
   let lista:Awaited<ReturnType<typeof pedidosDaFicha>>=[]
   let anterior='',estavel=false,apenasRotina=false,selecionada=false
   do{
    await tela.waitForTimeout(busca?100:160)
    if(await carregando.isVisible()||(await ordensShift(tela,!!busca,!!busca)).ativa!==os.codigo){anterior='';continue}
    if(!selecionada&&ctx.metricasCulturas){ctx.metricasCulturas.selecionadas++;selecionada=true}
    if(await procedimentos.isVisible()){await voltar();continue}
    const linhas=await pedidosDaFicha(tela,p,hoje,!!busca,true)
    // Algumas fichas mantêm ordens de rotina na lista filtrada. Uma grade
    // identificada e estável distingue essas ordens de uma falha ao abrir.
    const outras=busca&&!linhas.length?await pedidosDaFicha(tela,p,hoje,false,true):[]
    apenasRotina=outras.length>0&&outras.every(l=>l.identificado&&!l.procedimento)
    const marca=JSON.stringify([linhas.map(l=>l.id),outras.map(l=>l.id)])
    if(marca===anterior&&(linhas.length||apenasRotina||!busca&&await visualizar.isVisible())){lista=linhas;estavel=true;break}
    anterior=marca
   }while(Date.now()<ate)
   if(!estavel||(await ordensShift(tela,!!busca,!!busca)).ativa!==os.codigo)throw Error('troca')
   if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
   const corpo=await tela.locator('body').innerText({timeout:1200})
   passo='conferir-identificacao'
   const erro=identidadeLaudo(corpo.split(/ordens\s+de\s+servi[cç]o/i)[0],p)
   if(erro){ctx.falhas.add(erro);incompletos++;break}

   if(ctx.metricasCulturas)ctx.metricasCulturas.grades++
   if(busca&&apenasRotina){
    ordensDeRotina++
    if(ctx.metricasCulturas)ctx.metricasCulturas.rotina++
    ctx.concluidos?.add(chave)
    continue
   }
   const solicitacao=os.ordem.slice(0,10)
   const prontos=lista.filter(l=>!l.detalheStatus&&(!busca||!l.naoRealizado))
   const anterioresPendentes=busca?.amostras.size||0
   for(const item of lista){
    if(busca)busca.filtrados.add(os.codigo+'|'+item.id)
    if(!item.detalheStatus)continue
    pendentes++
    const culturas=busca||ctx.culturasRotina
    if(culturas&&item.pendencia){
     culturas.ler([item.pendencia],p,hoje,'',{pedido:os.codigo,solicitacao,codigoAmostra:item.codigoAmostra,
      amostraPendente:item.amostraPendente,situacao:item.detalheStatus,procedimento:item.procedimento})
    }
    if(!busca)andamento(ctx,p,hoje,item.momentoColeta||os.ordem,!item.momentoColeta,'pendente',item.rotulo,os.codigo+'|'+item.id)
   }
   const pendenciasLidas=!!busca&&busca.amostras.size-anterioresPendentes===lista.length-prontos.length
   if(lista.length>prontos.length){
    if(!prontos.length&&pendenciasLidas)ctx.concluidos?.add(chave)
    void ctx.publicar?.()
    if(!prontos.length)continue
   }
   const antes=busca&&new Map(busca.amostras)
   const lidas=()=>busca?[...busca.amostras.values()].filter(a=>antes?.get(a.id)!==a):[]
   const abrirSelecao=async(selecao:typeof prontos)=>{
    falha='abertura'
    passo='marcar-procedimentos'
    for(const item of selecao){
     const caixa=item.linha.locator('input[type=checkbox]:visible:enabled').first()
     if(await caixa.isVisible()&&!await caixa.isChecked()){
      if(busca){
       await acionarControleCultura(caixa)
       if(!await caixa.isChecked({timeout:1000}))throw Error('selecao')
      }else await caixa.check({timeout:1200})
     }
    }
    if((await ordensShift(tela,!!busca,!!busca)).ativa!==os.codigo){falha='troca';throw Error(falha)}
    etapa('resultado')
    passo='clicar-visualizar-resultados'
    const abertas=new Set(tela.page().context().pages())
    if(busca)await acionarControleCultura(visualizar)
    else await visualizar.click({timeout:2000})
    let documento:Frame|undefined
    const fim=Math.min(limite,Date.now()+6200)
    passo='aguardar-laudo'
    do{
     await tela.waitForTimeout(busca?100:160)
     nova=tela.page().context().pages().find(pg=>!abertas.has(pg)&&!pg.isClosed())
     for(const f of (nova||tela.page()).frames()){
      if(f.isDetached()||!f.url().startsWith(origem+'/'))continue
      if(busca){
       const paginas=await paginasCulturasDgs(f,fim).catch(e=>{
        if(f.isDetached()||/execution context was destroyed/i.test(String(e)))return null
        throw e
       })
       if(paginas){
        const grupos=gruposPdfCulturas(paginas,p,os.codigo,texto=>{
         const local=identificarUnidade(texto)
         if(local&&local!==ctx.cnes)throw Error('divergente')
        })
        if(!grupos.length)throw Error('leitura')
        const unica=selecao.length===1?selecao[0]:undefined
        busca.ler(grupos,p,hoje,'',{pedido:os.codigo,solicitacao,material:unica?.material,codigoAmostra:unica?.codigoAmostra,procedimento:unica?.procedimento})
        return {blocos:[],estado:'conferir',pendentes:0,incompletos:0}
       }
       if(await f.locator('#viewer.pdfViewer,.pdfViewer .textLayer').count())continue
      }
      const retorno=f.getByText(/^\s*visualizar procedimentos?\s*$/i).filter({visible:true}).or(f.locator('input[value^="Visualizar procedimento" i]:visible,[title^="Visualizar procedimento" i]:visible')).first()
      if(await f.locator('.scrollHzProcedimento:visible .estiloLinha').count()&&(nova||await retorno.isVisible())){documento=f;break}
      if(await f.getByText(/coleta\s*:?\s*\d{2}\/\d{2}/i).first().isVisible()&&
       await f.getByText(/liberação\s*:|liberad[oa] em|assinado em/i).first().isVisible()){documento=f;break}
     }
    }while(!documento&&Date.now()<fim)
    if(!documento)throw Error('abertura')
    await estabilizarLaudo(documento,limite,busca?selecao.length:1)
    const selecionada=(await ordensShift(tela,!!busca,!!busca)).ativa
    passo='conferir-ordem-do-laudo'
    const cab=(await documento.locator('body').innerText({timeout:1500})).split(/imprimir laudo/i).at(-1)||''
    const codigo=cab.match(/(?:^|\s)(?:O\.?\s*S\.?|Ordem de servi[cç]o)\s*[:#-]?\s*(\d+(?:[./-]\d+){0,4})\b/i)?.[1]
    if(selecionada&&selecionada!==os.codigo||!selecionada&&codigo!==os.codigo||codigo&&codigo!==os.codigo&&!/ordens\s+de\s+servi[cç]o/i.test(cab)){
     falha='troca';throw Error(falha)
    }
    etapa('resumo')
    passo='ler-documento'
    const unico=selecao.length===1?selecao[0]:undefined
    return lerDocumento(documento,p,hoje,ctx,{codigoPedido:os.codigo,solicitacao,
     material:unico?.material,codigoAmostra:unico?.codigoAmostra||'',procedimento:unico?.procedimento||''})
   }
   const r=await abrirSelecao(prontos)
   if(['nome','nascimento','cabecalho'].includes(r.estado)){ctx.falhas.add(r.estado);incompletos++;break}
   blocos.push(...r.blocos)
   pendentes+=r.pendentes||0
   if(busca&&prontos.length>1){
    // O botão global pode exibir só a primeira cultura. Voltar à mesma
    // ordem e selecionar individualmente apenas as linhas não lidas.
    for(const faltante of culturasFaltantes(prontos,lidas())){
     if(Date.now()>=limite){ctx.falhas.add('tempo');break}
     if(!culturasFaltantes(prontos,lidas()).includes(faltante))continue
     try{
      if(nova){await nova.close();nova=undefined}
      await voltar()
      if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
      if((await ordensShift(tela,!!busca,!!busca)).ativa!==os.codigo)break
      const cabecalho=(await tela.locator('body').innerText({timeout:1200})).split(/ordens\s+de\s+servi[cç]o/i)[0]
      const identidade=identidadeLaudo(cabecalho,p)
      if(identidade){ctx.falhas.add(identidade);incompletos++;break ordensDaFicha}
      const linhas=await pedidosDaFicha(tela,p,hoje,true,true)
      const alvo=linhas.find(l=>l.id===faltante.id&&!l.detalheStatus)
      if(!alvo||!await alvo.linha.locator('input[type=checkbox]:visible:enabled').count())continue
      for(const outra of linhas){
       if(outra===alvo)continue
       const caixa=outra.linha.locator('input[type=checkbox]:visible:enabled').first()
       if(await caixa.isVisible()&&await caixa.isChecked())await caixa.uncheck({timeout:1200})
      }
      const extra=await abrirSelecao([alvo])
      if(['nome','nascimento','cabecalho'].includes(extra.estado)){
       ctx.falhas.add(extra.estado);incompletos++;break ordensDaFicha
      }
      void ctx.publicar?.()
     }catch(e){
      if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
      ctx.falhas.add('abertura')
     }
    }
    if(culturasFaltantes(prontos,lidas()).length){
     ctx.falhas.add('leitura');incompletos++;continue
    }
   }
   const amostras=lidas()
   if(busca?!amostras.length:!r.blocos.length&&!r.pendentes){
    ctx.falhas.add('leitura');incompletos++;continue
   }
   incompletos+=r.incompletos||0
   if(!busca?.parcial&&!r.incompletos&&!r.pendentes&&(pendenciasLidas||prontos.length===lista.length)&&amostras.every(a=>a.estado==='Resultado disponível'||a.estado==='Pendente'))ctx.concluidos?.add(chave)
   void ctx.publicar?.()
  }catch(e){
   if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
   ctx.falhas.add(falha)
   ;(ctx.errosNavegacao??=[]).push({etapa:passo,erro:e instanceof Error?(e.name+': '+e.message.split('\n')[0]).replace(/\d{5,}/g,'#').slice(0,240):'erro',data:os.ordem.slice(0,10)})
   incompletos++
   andamento(ctx,p,hoje,os.ordem,true,'incompleto','',os.codigo)
   if(tela.isDetached())break
  }finally{if(nova)await nova.close().catch(()=>{})}
 }
 if(busca){
  if(painel.modal)await fecharModalProcedimentosShift(tela.locator('input[id=control_71]:visible').first(),!!busca).catch(()=>{})
  else if(await procedimentos.isVisible())await voltar().catch(()=>{})
  const anteriores=!!p.admissaoHospital&&ordensListadas>0&&painel.itens.every(o=>o.ordem.slice(0,10)<p.admissaoHospital!)
  if((!ordensNoPeriodo&&anteriores||ordensDeRotina>0&&ordensDeRotina===ordensNoPeriodo)&&!ctx.falhas.size&&!ctx.continuarCulturas&&!incompletos){
   busca.listaVisivel=true
   return {blocos:[],pendentes,incompletos,estado:'sem-exames',historicoParcial:false}
  }
  busca.listaVisivel=!!(busca.filtrados.size||busca.amostras.size||ctx.retomados||ordensDeRotina)
 }
 const lidos=busca?busca.amostras.size:blocos.length
 if(!busca&&historicoLaboratorioForaPeriodoP6({ordensListadas,ordensNoPeriodo,falhas:ctx.falhas.size,pendentes,resultados:lidos})){
  return {blocos:[],pendentes,incompletos,estado:'sem-exames',historicoParcial:false,foraPeriodo:true}
 }
 if(!lidos&&!ctx.retomados&&!pendentes)ctx.falhas.add('lista')
 return {blocos:recentes(blocos),pendentes,incompletos,estado:lidos||ctx.retomados?'liberado':pendentes&&!ctx.falhas.size?'pendente':'conferir',
  historicoParcial:!!(ctx.continuarCulturas||incompletos||ctx.falhas.size||busca?.parcial)}
}
async function lerPedidosDaFicha(tela:Frame,p:PacientePortal,hoje:string,etapa:EtapaPortal,limite:number,ctx:RevisaoPortal,ignorar=new Set<string>()){
 const blocos:ColetaPortal[]=[]
 const visitados=new Set<string>()
 let incompletos=0,pendentes=0,restantes=0
 const laudo=tela.locator('.scrollHzProcedimento:visible')
 const voltar=tela.getByRole('button',{name:/^\s*(?:voltar(?: à lista| para a lista)?|fechar(?: laudo)?|lista de (?:pedidos|atendimentos)|retornar)\s*$/i})
  .or(tela.getByRole('link',{name:/^(voltar|retornar)$/i})).or(tela.locator('[title="Voltar" i]:visible,input[value="Voltar" i]:visible'))
 // Na pesquisa por procedimento, ler todas as pendências antes de abrir qualquer laudo.
 const busca=ctx.culturas
 const chavePedido=(id:string)=>marcadorPedido(ctx,p,id)
 if(busca){
  const lista=await pedidosDaFicha(tela,p,hoje,true,false,busca.filtro)
  const cabecalho=(await tela.locator('body').innerText({timeout:1800})).slice(0,1800)
  const identidade=identidadeLaudo(cabecalho,p)
  for(const item of lista){
   if(!busca.filtrados.has(item.id)||ignorar.has(item.id))continue
   if(!item.pendencia&&ctx.anteriores?.has(chavePedido(item.id))){
    visitados.add(item.id)
    ctx.retomados=(ctx.retomados||0)+1
    continue
   }
   if(!item.pendencia)continue
   visitados.add(item.id)
   if(!item.confirmado&&identidade){ctx.falhas.add(identidade);continue}
   busca.ler([item.pendencia],p,hoje,'',{amostraPendente:item.amostraPendente,situacao:item.detalheStatus,solicitacao:item.solicitacao,pedido:item.codigoPedido,codigoAmostra:item.codigoAmostra,procedimento:item.procedimento})
  }
 }
 if(busca?.amostras.size)void ctx.publicar?.()
 const tentados=new Set<string>(),falharam=new Set<string>()
 const avisos=new Map<string,string>()
 const diasRetomados=new Set<string>()
 const pedidosIniciais=new Map<string,{momento:string;pedido:boolean;codigo:string;exame:string}>()
 if(!busca){
  const linhas=await pedidosDaFicha(tela,p,hoje)
  for(const item of linhas){
   const momento=item.momentoColeta||item.momentoPedido
   if(!momento||momento.slice(0,10)>hoje||p.admissaoHospital&&momento.slice(0,10)<p.admissaoHospital)continue
   if(ctx.anteriores?.has(chavePedido(item.id))){
    visitados.add(item.id)
    diasRetomados.add(momento.slice(0,10))
    ctx.retomados=(ctx.retomados||0)+1
    continue
   }
   pedidosIniciais.set(item.id,{momento,pedido:!item.momentoColeta,codigo:item.codigoPedido||item.id,exame:item.rotulo})
   if(!item.detalheStatus)continue
   const id=andamento(ctx,p,hoje,momento,!item.momentoColeta,'pendente',item.rotulo,item.codigoPedido||item.id)
   if(id)avisos.set(item.id,id)
  }
 }
 let errosLista=0
 const naLista=async()=>{
  const linhas=await pedidosDaFicha(tela,p,hoje,!!busca,false,busca?.filtro)
  return linhas.some(l=>(busca?busca.filtrados.has(l.id):pedidosIniciais.has(l.id))&&(!visitados.has(l.id)||falharam.has(l.id)))
 }
 const restaurar=async()=>{
  for(let i=0;i<2&&Date.now()<limite;i++){
   if(!tela.url().startsWith(origem+'/'))return false
   if(await naLista()&&!await tela.locator('[role=dialog][aria-modal=true]:visible').count())return true
   if(await voltar.count()===1)await voltar.click({timeout:1400}).catch(()=>{})
   await tela.waitForTimeout(500)
  }
  return naLista()
 }
 for(let i=0;i<55&&Date.now()<limite;i++){
  let alvo=''
  let nova:Page|undefined
  try{
   if(!tela.url().startsWith(origem+'/')){ctx.falhas.add('lista');break}
   if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
   const lista=await pedidosDaFicha(tela,p,hoje,!!busca,false,busca?.filtro)
   if(!lista.length&&restantes&&errosLista<2){
    errosLista++
    if(await restaurar())continue
   }
   const elegiveis=lista.filter(x=>!ignorar.has(x.id)&&(busca?!x.pendencia&&busca.filtrados.has(x.id):pedidosIniciais.has(x.id)&&consultarDataLaboratorioP6((x.momentoColeta||x.momentoPedido).slice(0,10),hoje,[...(ctx.conferidos||[]),...blocos])))
   const faltam=elegiveis.filter(x=>!visitados.has(x.id))
   const pedido=faltam[0]||elegiveis.find(x=>falharam.has(x.id)&&!tentados.has(x.id))
   if(!pedido){
    if(lista.length&&restantes&&errosLista++<2){await tela.waitForTimeout(450);continue}
    if(lista.length&&restantes)ctx.falhas.add('lista')
    if(restantes&&!lista.length)ctx.falhas.add('lista')
    break
   }
   if(continuarEmOutroLote(ctx,limite))break
   restantes=Math.max(0,faltam.length-1)
   const dias=[...new Set([...diasRetomados,...(ctx.conferidos||[]).map(b=>b.date),...blocos.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)])].sort().reverse()
   etapa('historico')
   alvo=pedido.id
   if(visitados.has(alvo))tentados.add(alvo)
   visitados.add(alvo)
   if(!busca&&pedido.detalheStatus&&!pedido.direto&&avisos.has(alvo)&&!await verResultado(tela).count()){pendentes++;continue}
   if(!await pedido.alvo.isEnabled({timeout:1400})){
    if(pedido.detalheStatus)pendentes++
    else{ctx.falhas.add('bloqueado');incompletos++;falharam.add(alvo);tentados.add(alvo)}
    continue
   }
   const anteriores=new Set(tela.page().context().pages())
   const antes=(await laudo.allInnerTexts()).join('\n')
   await pedido.alvo.click({timeout:2200})
   if(!pedido.direto){
    await tela.waitForTimeout(200)
    await tela.locator('[aria-busy=true]:visible,.loading:visible').first().waitFor({state:'hidden',timeout:2200})
    const ver=verResultado(tela)
    await ver.first().or(laudo.first()).first().waitFor({timeout:2200}).catch(()=>{})
    if((await laudo.allInnerTexts()).join('\n')===antes&&await ver.count()===1&&await ver.isEnabled()&&!tela.page().context().pages().some(pg=>!anteriores.has(pg)))await ver.click({timeout:2200})
   }
   let documento:Frame|undefined
   const ate=Math.min(limite,Date.now()+(busca?6200:9500))
   do{
    await tela.waitForTimeout(220)
    nova=tela.page().context().pages().find(pg=>!anteriores.has(pg)&&!pg.isClosed())
    for(const f of (nova||tela.page()).frames()){
     if(!f.url().startsWith(origem+'/'))continue
     const procedimentos=f.locator('.scrollHzProcedimento:visible')
     const atual=(await procedimentos.allInnerTexts()).join('\n')
     if(atual&&(nova||atual!==antes)&&(/coleta/i.test(atual)||naoPronto.test(atual))&&await procedimentos.locator('.estiloLinha').count()){documento=f;break}
     if(!atual&&await f.getByText(/coleta\s*:?\s*\d{2}\/\d{2}/i).first().isVisible()){documento=f;break}
    }
   }while(!documento&&Date.now()<ate)
   if(documento){
    // A data da lista serve apenas para navegação. Cada laudo confirma de
    // novo o nome e o nascimento e fornece sua própria data de coleta.
    await estabilizarLaudo(documento,limite)
    const antesCultura=busca&&new Map(busca.amostras)
    const r=await lerDocumento(documento,p,hoje,ctx,pedido)
    if(['nome','nascimento','cabecalho'].includes(r.estado)){ctx.falhas.add(r.estado);incompletos++}
    else{
     blocos.push(...r.blocos);falharam.delete(alvo)
     if(busca&&antesCultura&&!pedido.pendencia&&!busca.parcial){
      const lidas=[...busca.amostras.values()].filter(a=>antesCultura.get(a.id)!==a)
      if(lidas.length&&lidas.every(a=>a.estado==='Resultado disponível')){
       ctx.concluidos?.add(chavePedido(alvo))
       void ctx.publicar?.()
      }
     }
     if(!busca&&r.blocos.length&&!r.incompletos&&!r.pendentes)ctx.concluidos?.add(chavePedido(alvo))
     if(!busca&&!r.blocos.length&&!r.pendentes&&!pedido.detalheStatus)falharam.add(alvo)
     const aviso=avisos.get(alvo)
     if(aviso&&r.blocos.length)ctx.andamentos?.delete(aviso)
     else if(aviso&&r.pendentes){
      const item=ctx.andamentos?.get(aviso)
      if(item&&[...ctx.andamentos!.values()].some(x=>x.date===item.date&&x.exame&&x.situacaoPortal==='pendente'))ctx.andamentos?.delete(aviso)
      else if(item)item.situacaoPortal='pendente'
     }
    }
    pendentes+=r.pendentes||0
    incompletos+=r.incompletos||0
   }else if(pedido.detalheStatus)pendentes++
   else falharam.add(alvo)
   if(!nova&&busca&&!restantes&&!falharam.size&&await laudo.count()&&await voltar.count()===1){
    await voltar.click({timeout:1600}).catch(()=>{})
   }
   if(!nova&&(restantes>0||falharam.size>0)&&(!await pedido.alvo.isVisible()||await laudo.count())&&!await restaurar()){
    ctx.falhas.add('lista');break
   }
  }catch(e){
   if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
   if(alvo)falharam.add(alvo)
   else if(++errosLista>2){ctx.falhas.add('lista');break}
   if(!nova&&!await restaurar().catch(()=>false)){ctx.falhas.add('lista');break}
  }
  finally{if(nova)await nova.close().catch(()=>{})}
 }
 if(falharam.size){
  ctx.falhas.add('abertura');incompletos+=falharam.size
  for(const id of falharam){
   const item=pedidosIniciais.get(id)
   if(item&&!avisos.has(id))andamento(ctx,p,hoje,item.momento,item.pedido,'incompleto',item.exame,item.codigo)
  }
 }
 if(Date.now()>=limite)ctx.falhas.add('tempo')
 return {blocos:recentes(blocos),pendentes,incompletos,visitados:visitados.size,historicoParcial:!!incompletos||restantes>0||Date.now()>=limite}
}

// O Shift monta o cabeçalho e os procedimentos em etapas.
async function estabilizarLaudo(tela:Frame,limite:number,esperados=1){
 const ate=Math.min(limite,Date.now()+2500)
 let anterior=''
 do{
  const atual=(await tela.locator('.scrollHzProcedimento:visible .estiloLinha').allInnerTexts()).join('\n')
  const carregando=await tela.locator('[aria-busy=true]:visible,.loading:visible').count()
  if(!carregando&&(!atual||atual===anterior)){
   if(!atual||esperados<=1||await tela.locator('.scrollHzProcedimento:visible').count()>=esperados)return
  }
  anterior=atual
  await tela.waitForTimeout(280)
 }while(Date.now()<ate)
}
async function lerDocumento(tela:Frame,p:PacientePortal,hoje:string,ctx:RevisaoPortal,ref?:ReferenciaPedido){
 if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
 const r=await extrairDocumento(tela,p,hoje,ctx,ref)
 const primeira=!ctx.conferidos?.length
 if(r.blocos.length){
  ctx.conferidos=recentes([...(ctx.conferidos||[]),...r.blocos])
  if(primeira)void ctx.publicar?.()
 }
 return r
}
async function extrairDocumento(tela:Frame,p:PacientePortal,hoje:string,ctx:RevisaoPortal,ref?:ReferenciaPedido):Promise<{estado:string;blocos:ColetaPortal[];pendentes?:number;incompletos?:number;leitura?:string}>{
 if(!tela.url().startsWith(origem+'/'))throw Error('origem')
 const laudo=tela.locator('.scrollHzProcedimento:visible')
 const texto=await tela.locator('body').innerText({timeout:1800})
 const referencia=ref?{pedido:ref.codigoPedido,material:ref.material,codigoAmostra:ref.codigoAmostra,procedimento:ref.procedimento,solicitacao:ref.solicitacao}:undefined
 if(!await laudo.count()){
  const divergencia=identidadeLaudo(texto,p)
  if(divergencia)return {estado:divergencia,blocos:[]}
  if(ctx.culturas&&texto.length<=100000){
   const laudoTexto=texto.split(/imprimir laudo/i).at(-1)||texto
   const linhas=laudoTexto.split(/\r?\n/).map(l=>l.split('\t'))
   const total=ctx.culturas.amostras.size
   ctx.culturas.ler([linhas],p,hoje,laudoTexto.slice(0,1200),referencia)
   if(!total&&!ctx.culturas.amostras.size)ctx.culturas.parcial=true
   return {estado:'conferir',blocos:[]}
  }
  if(!ctx.culturas&&naoPronto.test(texto)&&!/(?:libera[cç][aã]o|liberado em)\s*:\s*\d\d\//i.test(texto)){
   const momento=texto.match(/\b(coleta|pedido|solicitação|entrada)[.:\s-]*\d\d[./-]\d\d[./-]\d{4}(?:\s*(?:às|[-–])?\s*\d\d:\d\d)?/i)
   if(momento)andamento(ctx,p,hoje,ordemPedido(momento[0]),!/^coleta$/i.test(momento[1]),'pendente')
   return {estado:'pendente',pendentes:1,blocos:[]}
  }
  const blocos=texto.length<=100000&&/(liberado|liberação|assinado|liberad[oa] em)/i.test(texto)?resumirDiagnogest(texto,p,hoje):[]
  return {blocos,estado:blocos.length?'liberado':'conferir',incompletos:blocos.length?0:1}
 }
 const inicio=texto.split(/imprimir laudo/i).at(-1)||''
 const cabecalho=/paciente\s*:/i.test(inicio)?inicio.slice(0,1800):texto.slice(0,1800)
 const grupos=await laudo.evaluateAll((gs,culturas)=>gs.map(g=>Array.from(g.querySelectorAll<HTMLElement>('.estiloLinha')).map(l=>{
  const campos=Array.from(l.querySelectorAll<HTMLElement>('.estiloCampo')).map(c=>c.innerText)
  return culturas&&!campos.some(c=>c.trim())?[l.innerText]:campos
 })),!!ctx.culturas)
 if(ctx.culturas){
  const erro=identidadeLaudo(cabecalho,p)
  if(erro)return {estado:erro,blocos:[]}
  ctx.culturas.ler(grupos,p,hoje,cabecalho,referencia)
  return {estado:'conferir',blocos:[]}
 }
 const resultado=lerLaudoShift(cabecalho,grupos,p,hoje,ctx)
 if(ctx.culturasRotina&&referencia?.pedido&&!identidadeLaudo(cabecalho,p)){
  const culturas=grupos.filter(g=>procedimentoCultura(g[0]?.join(' ')||''))
  if(culturas.length)ctx.culturasRotina.ler(culturas,p,hoje,cabecalho,referencia)
 }
 return resultado
}

const tituloHistorico=/^(?:resultados anteriores|histórico(?: de (?:resultados|pedidos|atendimentos))?|todos os resultados|pedidos|atendimentos|lista de (?:pedidos|atendimentos))$/i
function botaoHistorico(tela:Frame){
 return tela.locator('a:visible,button:visible,[role=tab]:visible,[role=button]:visible').filter({hasText:tituloHistorico})
}
async function lerHistorico(tela:Frame,p:PacientePortal,hoje:string,etapa:EtapaPortal,limite:number,ctx:RevisaoPortal,comFichaExterna=false){
 const resultados:ColetaPortal[]=[]
 const vistos=new Set<string>()
 const usados=new Set<string>()
 let pendentes=0,incompletos=0,historicoParcial=false
 let voltarFicha=false
 let inicial:Awaited<ReturnType<typeof lerDocumento>>|undefined
 const laudo=tela.locator('.scrollHzProcedimento:visible')
 const anterior=tela.locator('button:visible,a:visible,[role=button]:visible').filter({hasText:/^(?:(?:resultado|laudo|pedido|atendimento|exame)\s+)?anterior$/i})
  .or(tela.locator('[title="Anterior" i]:visible,[title="Resultado anterior" i]:visible,[aria-label="Resultado anterior" i]:visible,[title="Laudo anterior" i]:visible,[title="Atendimento anterior" i]:visible,input[value="Anterior" i]:visible'))
 const voltar=tela.getByRole('button',{name:/^(?:Voltar|Voltar para (?:a )?lista|Fechar(?: laudo)?|Retornar)$/i}).or(tela.getByRole('link',{name:/^Voltar$/i})).or(tela.locator('[title="Voltar" i]:visible,input[value="Voltar" i]:visible'))
 for(let i=0;i<55&&Date.now()<limite;i++){
  try{
   await laudo.first().locator('.estiloLinha').first().waitFor({timeout:4000})
   await estabilizarLaudo(tela,limite)
   etapa('resumo')
   const r=await lerDocumento(tela,p,hoje,ctx)
   inicial??=r
   if(['nome','nascimento','cabecalho'].includes(r.estado)){ctx.falhas.add(r.estado);historicoParcial=true;incompletos++}
   const antes=(await laudo.allInnerTexts()).join('\n')
   const repetido=vistos.has(antes)
   if(!repetido){
    vistos.add(antes)
    resultados.push(...r.blocos)
    pendentes+=r.pendentes||0
    incompletos+=r.incompletos||0
   }
   if(ctx.culturas)break
   etapa('historico')
   const ordensDisponiveis=await ordensShift(tela)
   if(ordensDisponiveis.itens.length){
    const ficha=await lerOrdensShift(tela,p,hoje,etapa,limite,ctx,ordensDisponiveis)
    return {...ficha,blocos:recentes([...resultados,...ficha.blocos])}
   }
   const seletores=tela.locator('select:visible').filter({has:tela.locator('option').filter({hasText:/\d\d[./-]\d\d[./-]\d{2}/})})
   const opcoes=await seletores.count()===1?await seletores.evaluate((el:HTMLSelectElement)=>Array.from(el.options).map(o=>({i:o.index,t:o.text,atual:o.selected,desativada:o.disabled}))):[]
   for(const o of opcoes)if(o.atual)usados.add(o.i+'|'+o.t)
   const proxima=opcoes.map(o=>({...o,ordem:ordemPedido(o.t)})).filter(o=>!o.desativada&&!usados.has(o.i+'|'+o.t)&&o.ordem&&consultarDataLaboratorioP6(o.ordem.slice(0,10),hoje,[...(ctx.conferidos||[]),...resultados])&&(!p.admissaoHospital||o.ordem.slice(0,10)>=p.admissaoHospital)&&o.ordem.slice(0,10)!==p.dataNascimento).sort((a,b)=>b.ordem.localeCompare(a.ordem))[0]
   const dias=[...new Set([...resultados.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)])].sort().reverse()
   if(opcoes.length>1&&!proxima)break
   if(proxima){
    usados.add(proxima.i+'|'+proxima.t)
    await seletores.selectOption({index:proxima.i},{timeout:2000})
   }else if(!repetido&&await anterior.count()===1&&await anterior.isEnabled()){
    await anterior.click({timeout:2200})
   }else{
    if(await anterior.count()===1&&!await anterior.isEnabled()||await nenhumProcedimento(tela).isVisible())break
    if(comFichaExterna&&!await botaoHistorico(tela).count()&&!(await pedidosDaFicha(tela,p,hoje)).length){voltarFicha=true;break}
    const historico=botaoHistorico(tela)
    const datas=tela.locator('tr:visible,[role=row]:visible').filter({hasText:/\d\d[./-]\d\d[./-]\d{2}/})
    let abriuLista=false
    for(let k=0;k<2&&Date.now()<limite;k++){
     if((await pedidosDaFicha(tela,p,hoje)).length)break
     const acao=await historico.count()===1?historico:k===0&&await voltar.count()===1?voltar:verResultado(tela)
     if(await acao.count()!==1||!await acao.isEnabled())break
     await acao.click({timeout:2200})
     abriuLista=true
     await datas.first().waitFor({timeout:2300}).catch(()=>{})
    }
    const ficha=await lerPedidosDaFicha(tela,p,hoje,etapa,limite,ctx)
    resultados.push(...ficha.blocos)
    incompletos+=ficha.incompletos
    pendentes+=ficha.pendentes
    const faltouLista=!ficha.visitados&&!await nenhumProcedimento(tela).isVisible()&&(abriuLista||repetido||await historico.count()>0||await anterior.count()>0||!resultados.length&&!pendentes)
    if(faltouLista)ctx.falhas.add('lista')
    historicoParcial||=ficha.historicoParcial||faltouLista
    break
   }
   const fim=Math.min(limite,Date.now()+4600)
   do{
    await tela.waitForTimeout(250)
    const atual=(await laudo.allInnerTexts()).join('\n')
    if(atual&&atual!==antes&&(/coleta/i.test(atual)||naoPronto.test(atual)))break
   }while(Date.now()<fim)
   if(Date.now()>=fim){ctx.falhas.add('troca');historicoParcial=true}
  }catch(e){
   if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
   ctx.falhas.add('abertura');historicoParcial=true
   if(tela.isDetached()||!await laudo.count().catch(()=>0)&&!await anterior.isVisible().catch(()=>false))break
   if(await anterior.count()===1&&await anterior.isEnabled())await anterior.click({timeout:1600}).catch(()=>{})
  }
 }
 const blocos=recentes(resultados)
 if(Date.now()>=limite)ctx.falhas.add('tempo')
 historicoParcial||=Date.now()>=limite
 if(!blocos.length)return {...(inicial||{blocos:[],estado:'conferir'}),historicoParcial,voltarFicha}
 return {blocos,estado:'liberado',pendentes,incompletos,historicoParcial,voltarFicha}
}
async function abrirFichaPaciente(page:Page,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal,ctx:RevisaoPortal,reabrirPesquisa?:()=>Promise<Frame>){
 const pesquisa=(f:Frame)=>f.locator('input[id=input_97]:visible,input[placeholder="Nome do paciente" i]:visible,input[aria-label="Nome do paciente" i]:visible')
 const aba=(f:Frame)=>f.locator('[id=a_41]:visible').or(
  f.locator('a:visible,button:visible,[role=tab]:visible').filter({hasText:/^\s*Pacientes?\s*$/i})
 ).first()
 // A área autenticada pode abrir direto na pesquisa, na aba Paciente
 // ou no menu de entrada do laboratório. O cabeçalho não é obrigatório.
 let tela=await aguardarPainel(page,origem,f=>pesquisa(f).or(aba(f)).or(f.locator('[id=nomeUsuario]:visible')))
 etapa('unidade')
 if(new URL(tela.url()).origin!==origem)throw Error('origem')
 await conferirUnidadeInformada(tela,cnes)
 etapa('filtro')
 if(!await pesquisa(tela).first().isVisible()){
  tela=await aguardarPainel(page,origem,f=>pesquisa(f).or(aba(f)),10000)
  if(!await pesquisa(tela).first().isVisible())await aba(tela).click()
  tela=await aguardarPainel(page,origem,pesquisa,10000)
 }
 let campo=pesquisa(tela).first()
 if(new URL(tela.url()).origin!==origem)throw Error('origem')
 await conferirUnidadeInformada(tela,cnes)
 let tabela=tela.locator('table:visible').filter({has:tela.locator('th').filter({hasText:/nasc|^\s*d\.?n\.?$/i})}).last()
 let vazio=tela.getByText('Nada encontrado',{exact:true}).first()
 let linhas=tabela.locator('tr:visible').filter({has:tela.locator('td')}).filter({hasNotText:/^\s*(?:Nada encontrado|Nenhum (?:registro|paciente|resultado)(?: encontrado)?)\s*[.!]?\s*$/i})
 let fichaDireta=false,tentativaNome=0
 const pesquisaNome=await pesquisarNomesPacienteP6(p.nomeCompleto,async nome=>{
  if(tentativaNome++&&reabrirPesquisa){
   // A lista vazia do Shift pode continuar por cima do campo de pesquisa.
   // Reabre a pesquisa na mesma conta, em vez de clicar sob o aviso.
   tela=await reabrirPesquisa()
   if(!await pesquisa(tela).first().isVisible()){
    await aba(tela).click()
    tela=await aguardarPainel(page,origem,pesquisa,10000)
   }
   campo=pesquisa(tela).first()
   tabela=tela.locator('table:visible').filter({has:tela.locator('th').filter({hasText:/nasc|^\s*d\.?n\.?$/i})}).last()
   vazio=tela.getByText('Nada encontrado',{exact:true}).first()
   linhas=tabela.locator('tr:visible').filter({has:tela.locator('td')}).filter({hasNotText:/^\s*(?:Nada encontrado|Nenhum (?:registro|paciente|resultado)(?: encontrado)?)\s*[.!]?\s*$/i})
  }
  if(new URL(tela.url()).origin!==origem)throw Error('origem')
  await conferirUnidadeInformada(tela,cnes)
  await preencherEntrada(campo,nome,'nome')
  const campoConfere=await campo.inputValue({timeout:1200})===nome
  if(!campoConfere){ctx.falhas.add('campo');return 'inconclusivo'}
  await campo.press('Enter')
  etapa('lista')
  // A pesquisa pode mostrar uma lista, uma linha vazia ou abrir a ficha.
  // Não esperar uma tabela antiga depois que o portal navegou para a ficha.
  const ate=Date.now()+8000
  let vazioDesde=0,ocupado=false,semCadastro=false,quantidade=0,corpo=''
  let resultado:'encontrado'|'vazio'|'inconclusivo'='inconclusivo'
  do{
   ocupado=!!await tela.locator('[aria-busy=true]:visible,.loading:visible').count()
   if(!ocupado){
    corpo=normalizar(await tela.locator('body').innerText({timeout:1200}).catch(()=>''))
    const cabecalho=corpo.split(/ORDENS\s+DE\s+SERVI[CÇ]O/)[0]
    if(!identidadeLaudo(cabecalho,p)){
     await conferirUnidadeInformada(tela,cnes)
     fichaDireta=true;resultado='encontrado';break
    }
    quantidade=await linhas.count()
    if(quantidade){resultado='encontrado';break}
    semCadastro=await vazio.isVisible()
    if(semCadastro){vazioDesde||=Date.now();if(Date.now()-vazioDesde>=2200){resultado='vazio';break}}
    else vazioDesde=0
   }
   await tela.waitForTimeout(200)
  }while(Date.now()<ate)
  const dadosBusca:DiagnosticoBuscaP6={normalizada:nome!==p.nomeCompleto.trim(),campoConfere,linhas:quantidade,vazio:semCadastro,ocupado,fichaNome:corpo.includes(normalizar(p.nomeCompleto)),fichaNascimento:corpo.includes(dataBR(p.dataNascimento)),maximo:0}
  ;(ctx.pesquisas??=[]).push(dadosBusca)
  return resultado
 })
 if(fichaDireta)return {tela}
 if(pesquisaNome==='vazio')return {blocos:[],estado:'cadastro-ausente'}
 if(pesquisaNome!=='encontrado'){ctx.falhas.add('lista');return {blocos:[],estado:'conferir',historicoParcial:true}}
 const colunas=(await tabela.locator('th').allTextContents()).map(normalizar)
 const colunaNasc=colunas.findIndex(t=>/NASC|^D\.?N\.?$/.test(t))
 const exatos:import('playwright-core').Locator[]=[]
 for(let tentativa=0;tentativa<3;tentativa++){
 let encontrouNome=false

 for(const linha of await linhas.all()){
  const campos=await linha.locator(':scope > td').evaluateAll(tds=>tds.map(td=>[(td as HTMLElement).innerText,td.textContent||'',td.getAttribute('title')||'']))
  const i=campos.findIndex(valores=>valores.some(t=>normalNome(t)===normalNome(p.nomeCompleto)))
  if(i<0)continue
  encontrouNome=true
  const datas=campos[colunaNasc>=0?colunaNasc:i+1]||[]
  if(datas.some(t=>t.trim().replace(/[.-]/g,'/').split(/\s/)[0]===dataBR(p.dataNascimento)))exatos.push(linha.locator(':scope > td').nth(i))
 }
 if(exatos.length||tentativa===2){
 if(exatos.length>1)return {blocos:[],estado:'duplicado'}
 if(!exatos.length)return {blocos:[],estado:encontrouNome?'nascimentoCadastro':await vazio.isVisible()?'cadastro-ausente':'nomeCadastro'}
 break
 }
 await tela.waitForTimeout(550)
 }
 etapa('cadastro')
 await exatos[0].click()
 return {tela}
}
export async function entrarDiagnogestP6(page:Page,acesso:AcessoPortal,etapa:EtapaPortal=()=>{},entrada=''){
 etapa('site')
 await page.goto(urlDiagnogest,{waitUntil:'domcontentloaded',timeout:25000})
 etapa('entrada')
 await page.waitForLoadState('networkidle',{timeout:2200}).catch(()=>{})
 const usuario=page.locator('input[id=control_42]:visible')
 await aguardarPainel(page,origem,f=>f.locator('input[id=control_42]:visible,input[id=input_97]:visible,[id=a_41]:visible,[id=nomeUsuario]:visible,input[placeholder="Nome do paciente" i]:visible'),20000)
 if(await usuario.isVisible()){
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 etapa('usuario')
 await preencherEntrada(usuario,acesso.usuario)
 etapa('preenchimento')
 await preencherEntrada(page.locator('input[id=control_45][type=password]:visible'),acesso.senha,'senha')
 etapa('entrar')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 etapa('autenticacao')
 }
 return aguardarPainel(page,origem,f=>f.locator('input[id=input_97]:visible,[id=a_41]:visible,[id=nomeUsuario]:visible,input[placeholder="Nome do paciente" i]:visible'))
}
export async function lerDiagnogest(page:Page,acesso:AcessoPortal,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal=()=>{},ctx:RevisaoPortal={falhas:new Set()}){
 ctx.cnes=cnes
 await entrarDiagnogestP6(page,acesso,etapa,ctx.entrada)
 const reabrirPesquisa=()=>entrarDiagnogestP6(page,acesso,etapa,ctx.entrada)
 const cadastro=await abrirFichaPaciente(page,p,cnes,etapa,ctx,reabrirPesquisa)
 if(!cadastro.tela)return cadastro
 let tela=cadastro.tela
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 const controles=(f:Frame)=>{
  const ultimo=f.locator('[id=control_54]:visible').filter({hasText:/^[ÚU]ltimo resultado$/i}).or(f.getByRole('button',{name:/^[ÚU]ltimo resultado$/i})).first()
  const ver=verResultado(f)
  const pendente=f.getByText(/^(não pront[oa]|aguardando resultado|resultado pendente|em processamento|pendente|aguardando liberação|sem resultado|resultado ainda não disponível|nenhum resultado liberado)$/i)
  const historico=botaoHistorico(f)
  const pronto=ultimo.or(ver).or(pendente).or(historico).or(exibirFiltros(f)).first()
  return {ultimo,ver,pendente,historico,pronto}
 }
 await controles(tela).pronto.waitFor({timeout:7000}).catch(()=>{})
 const limite=ctx.limite||Date.now()+180000
 const encontrados:ColetaPortal[]=[]
 let parcial=false
 if(ctx.culturas)return lerCulturasDaFicha(tela,p,etapa,limite,ctx,ctx.culturas)
 if(ctx.naFicha&&!await ctx.naFicha(tela)){
  // Se o portal recriar a tela ao fechar a cultura, reabrir a ficha
  // na sessão existente e conferir de novo unidade, nome e nascimento.
  const retorno=await abrirFichaPaciente(page,p,cnes,etapa,ctx,reabrirPesquisa)
  if(!retorno.tela){
   if(retorno.estado!=='sem-exames')return retorno
   ctx.falhas.add('lista')
   return {blocos:[],estado:'conferir',historicoParcial:true}
  }
  tela=retorno.tela
  await controles(tela).pronto.waitFor({timeout:5000}).catch(()=>{})
  const campo=await caixaProcedimento(tela)
  if(campo&&/^CULT(?:URA)?$/.test(normalizar(await campo.inputValue({timeout:1200})))&&!await limparFiltroCulturas({filtroAtivo:tela,falhas:new Set()})){
   ctx.falhas.add('lista')
   return {blocos:[],estado:'conferir',historicoParcial:true}
  }
 }
 const {ultimo,ver,pendente,historico}=controles(tela)
 const pedido=tela.getByText(/^(?:pedido|atendimento|amostra)\s*[:#-]?\s*\d{3,}/i)
 const datas=tela.locator('tr:visible,[role=row]:visible').filter({hasText:/\d\d[./-]\d\d[./-]\d{2}/})
 const painelOS=await aguardarOrdensShift(tela,limite)
 if(painelOS.itens.length)return lerOrdensShift(tela,p,hoje,etapa,limite,ctx,painelOS)
 let pedidosPendentes=0
 // O atalho já fornece a última coleta. Entregá-la antes de percorrer
 // a ficha, mesmo se a navegação dos pedidos anteriores ficar indisponível.
 if(!ctx.anteriores?.size&&await ultimo.isVisible()&&await ultimo.isEnabled()){
  etapa('resultado')
  const abertas=new Set(page.context().pages())
  let nova:Page|undefined
  try{
   await ultimo.click({timeout:3000})
   const ate=Math.min(limite,Date.now()+8500)
   let destino:Frame|undefined
   do{
    nova=page.context().pages().find(pg=>!abertas.has(pg)&&!pg.isClosed())
    for(const f of (nova||page).frames()){
     if(f.isDetached()||!f.url().startsWith(origem+'/'))continue
     if(await f.locator('.scrollHzProcedimento:visible .estiloLinha').count()){destino=f;break}
     if(await f.getByText(/coleta\s*:?\s*\d{2}\/\d{2}/i).first().isVisible()&&
        await f.getByText(/liberação\s*:|liberad[oa] em|assinado em/i).first().isVisible()){destino=f;break}
    }
    if(!destino)await page.waitForTimeout(180)
   }while(!destino&&Date.now()<ate)
   if(destino){
    const estruturado=await destino.locator('.scrollHzProcedimento:visible').count()
    const r=estruturado?await lerHistorico(destino,p,hoje,etapa,limite,ctx,destino!==tela):await lerDocumento(destino,p,hoje,ctx)
    if(['nome','nascimento','cabecalho'].includes(r.estado))ctx.falhas.add(r.estado)
    if('voltarFicha' in r&&!r.voltarFicha&&(r.blocos.length||r.pendentes||'historicoParcial' in r&&r.historicoParcial))return r
    encontrados.push(...r.blocos)
    pedidosPendentes+=r.pendentes||0
    parcial=!!r.incompletos||!!('historicoParcial' in r&&r.historicoParcial)
   }
  }catch(e){
   if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
   if(tela.isDetached())throw e
  }finally{if(nova)await nova.close().catch(()=>{})}
 }
 if(!(await pedidosDaFicha(tela,p,hoje)).length&&await historico.count()===1&&await historico.isEnabled()){
  await historico.click({timeout:2200}).catch(()=>{})
  await datas.first().waitFor({timeout:2400}).catch(()=>{})
 }
 const ordens=await ordensShift(tela)
 if(ordens.itens.length)return lerOrdensShift(tela,p,hoje,etapa,limite,ctx,ordens)
 const lista=await pedidosDaFicha(tela,p,hoje)
 if(lista.length){
  const ficha=await lerPedidosDaFicha(tela,p,hoje,etapa,limite,ctx)
  encontrados.push(...ficha.blocos)
  pedidosPendentes+=ficha.pendentes
  parcial||=ficha.historicoParcial
  if(ctx.retomados&&ficha.visitados>=lista.length&&!parcial&&!ctx.falhas.size)return {...ficha,estado:'liberado'}
  if(lista.length>1&&(ficha.visitados>=lista.length||new Set([...encontrados.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)]).size>=2)&&!parcial&&!ctx.falhas.size&&(ficha.blocos.length||pedidosPendentes))return {...ficha,estado:ficha.blocos.length?'liberado':'pendente'}
 }
 const total=lista.length>1&&(encontrados.length||ctx.retomados)||lista.length&&encontrados.length&&await ultimo.isVisible()?0:await ver.count()
 // Alguns portais só oferecem Visualizar resultados, sem tabela de pedidos.
 for(let i=0;i<Math.min(total,48)&&Date.now()<limite;i++){
  const acao=ver.nth(i)
  if(!await acao.isVisible()||!await acao.isEnabled()){
   if(!lista[i]?.detalheStatus){ctx.falhas.add('bloqueado');parcial=true}
   continue
  }
  const popup=tela.page().waitForEvent('popup',{timeout:2000}).catch(()=>null)
  await acao.click({timeout:2400}).catch(()=>{})
  const nova=await popup
  const destino=nova||tela.page()
  try{
   await destino.waitForLoadState('domcontentloaded',{timeout:4200})
   for(const frame of nova?destino.frames():[tela,...destino.frames().filter(f=>f!==tela)]){
    if(!frame.url().startsWith(origem+'/'))continue
    const corpo=frame.locator('body')
    await corpo.getByText(/coleta/i).first().waitFor({timeout:2300}).catch(()=>{})
    if(await frame.locator('.scrollHzProcedimento:visible').count()){
     const r=nova&&total>1?await lerDocumento(frame,p,hoje,ctx):await lerHistorico(frame,p,hoje,etapa,limite,ctx)
     if(['nome','nascimento','cabecalho'].includes(r.estado)){ctx.falhas.add(r.estado);parcial=true}
     if(r.incompletos){parcial=true;ctx.falhas.add('abertura')}
     pedidosPendentes+=r.pendentes||0
     encontrados.push(...r.blocos)
     parcial||=!!('historicoParcial' in r&&r.historicoParcial)
     break
    }
    if(total===1&&(await pedidosDaFicha(frame,p,hoje)).length){
     const ficha=await lerPedidosDaFicha(frame,p,hoje,etapa,limite,ctx)
     encontrados.push(...ficha.blocos)
     pedidosPendentes+=ficha.pendentes
     parcial||=ficha.historicoParcial
     break
    }
    const texto=await corpo.innerText({timeout:1500}).catch(()=>'')
    if(!texto||texto.length>100000||!/(?:liberado|liberação|assinado|liberad[oa] em)/i.test(texto))continue
    const erro=identidadeLaudo(texto,p)
    if(erro){ctx.falhas.add(erro);parcial=true;continue}
    const blocos=resumirDiagnogest(texto,p,hoje)
    if(blocos.length){encontrados.push(...blocos);ctx.conferidos=recentes(encontrados);break}
   }
  }catch(e){
   if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
   ctx.falhas.add('abertura');parcial=true
  }
  finally{if(nova)await nova.close().catch(()=>{})}
  if(!nova&&!await ver.first().isVisible()&&i+1<total){
   const voltar=tela.getByRole('button',{name:/^(?:voltar|fechar|retornar)$/i})
   if(await voltar.count()===1)await voltar.click({timeout:1500}).catch(()=>{})
   await ver.first().waitFor({timeout:2200}).catch(()=>{})
   if(!await ver.first().isVisible()){ctx.falhas.add('lista');parcial=true;break}
  }
 }
 if(Date.now()>=limite)ctx.falhas.add('tempo')
 const blocos=recentes(encontrados)
 const aguardando=pedidosPendentes>0||await pendente.first().isVisible()
 if(!blocos.length&&!aguardando&&!ctx.retomados&&!ctx.falhas.size){
  if(await nenhumProcedimento(tela).isVisible()&&!await pedido.first().isVisible()&&!parcial&&!total&&!lista.length&&Date.now()<limite)return {blocos,estado:'sem-exames'}
  ctx.falhas.add(lista.length||total?'abertura':'lista')
 }
 return {blocos,estado:blocos.length||ctx.retomados?'liberado':aguardando&&!ctx.falhas.size?'pendente':'conferir',pendentes:pedidosPendentes,historicoParcial:parcial||Date.now()>=limite}
}


// A ficha é a mesma que foi aberta após a validação de nome, nascimento e unidade.

// Na visualização em lista, o CULT mostra uma linha por OS. A grade, os
// status e o botão de resultados só existem depois de abrir essa linha.
async function lerLinhasCulturas(tela:Frame,p:PacientePortal,hoje:string,etapa:EtapaPortal,limite:number,ctx:RevisaoPortal,busca:BuscaCulturas,linhas:Awaited<ReturnType<typeof pedidosDaFicha>>){
 const page=tela.page(),contexto=page.context(),urlLista=tela.url()
 const titulo=/informa[cç][oõ]es\s+da\s+ordem\s+de\s+servi[cç]o/i
 const conferirLocal=(texto:string)=>{
  const unidade=identificarUnidade(texto)
  if(unidade==='ambiguo'||unidade&&ctx.cnes&&unidade!==ctx.cnes)throw Error('divergente')
 }
 const validar=(texto:string,item:typeof linhas[number])=>{
  const trecho=texto.split(titulo).at(-1)||''
  const erro=identidadeLaudo(trecho.slice(0,1300),p)
  if(erro)throw Error(erro)
  const numero=trecho.match(/\bO\.?\s*S\.?\s*[:#]\s*(\d+(?:[./-]\d+)*)/i)
  if(!numero)throw Error('troca')
  const codigo=numero[1]
  const esperado=item.codigoPedido.replace(/^O\.?\s*S\.?\s*[:#]?\s*/i,'').trim()
  if(esperado&&esperado!==codigo)throw Error('troca')
  const data=ordemPedido(trecho.slice((numero.index||0)+numero[0].length).split(/solicitante|unidade|fonte pagadora|procedimento/i)[0])
  if(!esperado&&!data||data&&(item.ordem.slice(0,10)!==data.slice(0,10)||item.ordem.trim().length>10&&data.trim().length>10&&item.ordem!==data))throw Error('troca')
  const unidade=trecho.match(/unidade(?: de coleta)?\s*:\s*([^\n\t]+)/i)?.[1]
  if(unidade)conferirLocal(unidade)
  return codigo
 }
 const fechar=tela.locator('[aria-label="Fechar" i]:visible,[title="Fechar" i]:visible,.ui-dialog-titlebar-close:visible,.modal .close:visible,[data-dismiss="modal"]:visible,[aria-label="Close" i]:visible')
  .or(tela.getByText(/^\s*(?:×|✕|x|fechar|voltar)\s*$/i).filter({visible:true})).last()
 busca.listaVisivel=true
 for(const original of linhas){
  const chave=marcadorPedido(ctx,p,'CULT-OS|'+(original.codigoPedido||original.id))
  if(ctx.anteriores?.has(chave)){ctx.retomados=(ctx.retomados||0)+1;continue}
  if(continuarEmOutroLote(ctx,limite))break
  if(Date.now()>=limite){ctx.falhas.add('tempo');break}
  const anteriores=new Set(contexto.pages())
  const quadros=()=>[...contexto.pages().filter(pg=>!anteriores.has(pg)),page].flatMap(pg=>pg.frames())
    .filter(f=>!f.isDetached()&&f.url().startsWith(origem+'/'))
  let janela:Frame|undefined
  try{
   etapa('historico')
   if(!tela.url().startsWith(origem+'/'))throw Error('origem')
   if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
   const atual=(await pedidosDaFicha(tela,p,hoje,true,false,true)).find(l=>l.linhaCultura&&l.id===original.id)
   if(!atual)throw Error('lista')
   const link=atual.linha.getByText(/\b(?:[a-z]*cult|hemo|hme\d|emo\s*\d|hmc\d)/i).filter({visible:true}).first()
   await (await link.isVisible()?link:atual.alvo).click({timeout:1900})
   const fimJanela=Math.min(limite,Date.now()+4200)
   let itens:typeof linhas=[]
   let codigo=''
   do{
    await tela.waitForTimeout(120)
    for(const f of quadros()){
     if(await f.locator('[aria-busy=true]:visible,.loading:visible').count())continue
     const corpo=await f.locator('body').innerText({timeout:900})
     if(!titulo.test(corpo))continue
     janela=f
     const grade=await pedidosDaFicha(f,p,hoje,true,true)
     if(!grade.length)continue
     codigo=validar(corpo,atual)
     itens=grade
     break
    }
   }while(!itens.length&&Date.now()<fimJanela)
   if(!janela||!itens.length||!codigo)throw Error('abertura')
   const antes=new Map(busca.amostras)
   const solicitacao=atual.ordem.slice(0,10)
   const prontos=itens.filter(i=>!i.detalheStatus&&!i.naoRealizado)
   for(const item of itens){
    busca.filtrados.add(codigo+'|'+item.id)
    if(item.pendencia)busca.ler([item.pendencia],p,hoje,'',{pedido:codigo,solicitacao,codigoAmostra:item.codigoAmostra,
     amostraPendente:item.amostraPendente,situacao:item.detalheStatus,procedimento:item.procedimento})
   }
   if(prontos.length!==itens.length)void ctx.publicar?.()
   if(prontos.length){
    etapa('resultado')
    for(const item of prontos){
     const caixa=item.linha.locator('input[type=checkbox]:visible:enabled').first()
     if(await caixa.isVisible()&&!await caixa.isChecked())await caixa.check({timeout:1200})
    }
    if(validar(await janela.locator('body').innerText({timeout:900}),atual)!==codigo)throw Error('troca')
    const botao=verResultado(janela).or(janela.getByText(rotuloVer).filter({visible:true})).last()
    await botao.click({timeout:2000})
    const fim=Math.min(limite,Date.now()+11000)
    const unica=prontos.length===1?prontos[0]:undefined
    const referencia={codigoPedido:codigo,solicitacao,material:unica?.material,codigoAmostra:unica?.codigoAmostra||'',procedimento:unica?.procedimento||''}
    let leu=false
    do{
     await tela.waitForTimeout(130)
     for(const f of quadros()){
      const paginas=await paginasCulturasDgs(f,fim).catch(e=>{
       if(f.isDetached()||/execution context was destroyed/i.test(String(e)))return null
       throw e
      })
      if(f.isDetached())continue
      if(paginas){
       const grupos=gruposPdfCulturas(paginas,p,codigo,conferirLocal)
       if(!grupos.length)throw Error('leitura')
       busca.ler(grupos,p,hoje,'',{pedido:codigo,solicitacao,material:unica?.material,procedimento:referencia.procedimento,codigoAmostra:referencia.codigoAmostra})
       leu=true
       break
      }
      if(await f.locator('#viewer.pdfViewer,.pdfViewer .textLayer').count())continue
      if(await f.locator('.scrollHzProcedimento:visible .estiloLinha').count()||
       await f.getByText(/coleta[.:\s]+\d\d\/\d\d\/\d{4}/i).first().isVisible()&&await f.getByText(/libera[cç][aã]o[.:\s]+\d\d\//i).first().isVisible()){
       await estabilizarLaudo(f,fim,1)
       const r=await lerDocumento(f,p,hoje,ctx,referencia)
       if(['nome','nascimento','cabecalho'].includes(r.estado))throw Error(r.estado)
       leu=true
       break
      }
     }
    }while(!leu&&Date.now()<fim)
    if(!leu)throw Error('abertura')
   }
   const lidas=[...busca.amostras.values()].filter(a=>antes.get(a.id)!==a)
   if(!lidas.length||culturasFaltantes(itens.filter(i=>!i.naoRealizado),lidas).length)throw Error('leitura')
   ctx.concluidos?.add(chave)
   void ctx.publicar?.()
  }catch(e){
   const erro=e instanceof Error?e.message:''
   if(['origem','ambiguo','divergente'].includes(erro))throw e
   if(['nome','nascimento','cabecalho'].includes(erro)){ctx.falhas.add(erro);break}
   ctx.falhas.add(['troca','lista','tempo','leitura'].includes(erro)?erro:'abertura')
  }finally{
   for(const pg of contexto.pages())if(!anteriores.has(pg))await pg.close().catch(()=>{})
   if(!tela.isDetached()&&tela.url().startsWith(origem+'/')){
    if(tela===page.mainFrame()&&tela.url().split('#')[0]!==urlLista.split('#')[0]&&
       await tela.locator('#viewer.pdfViewer,.pdfViewer .textLayer').count().catch(()=>0)){
     await page.goBack({waitUntil:'domcontentloaded',timeout:2600}).catch(()=>{})
    }
    const aberta=()=>tela.getByText(titulo).filter({visible:true}).first().isVisible().catch(()=>false)
    for(let i=0;i<2&&(await aberta()||janela?.parentFrame()&&!janela.isDetached());i++){
     if(await fechar.isVisible())await fechar.click({timeout:1100}).catch(()=>{})
     else await page.keyboard.press('Escape').catch(()=>{})
     await tela.waitForTimeout(100)
    }
   }
  }
 }
 return {blocos:[],estado:busca.amostras.size||ctx.retomados?'liberado':'conferir',
  historicoParcial:!!(ctx.continuarCulturas||ctx.falhas.size||busca.parcial)}
}

export async function lerCulturasDaFicha(tela:Frame,p:PacientePortal,etapa:EtapaPortal,limite:number,ctx:RevisaoPortal,buscaCulturas:BuscaCulturas){
  const page=tela.page()
  if(tela.isDetached()||!tela.url().startsWith(origem+'/'))throw Error('ficha')
  if(ctx.cnes)await conferirUnidadeInformada(tela,ctx.cnes)
  const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
  etapa('culturas')
  const busca=buscaCulturas
  const quadros=()=>[tela,...tela.childFrames()].filter(f=>!f.isDetached()&&f.url().startsWith(origem+'/'))
  let painel=tela
  for(const f of quadros()){
   if(await exibirFiltros(f).isVisible()||await caixaProcedimento(f)){painel=f;break}
  }
  const originais=(await ordensShift(painel)).itens
  if(ctx.metricasCulturas)ctx.metricasCulturas.originais=originais.length
  const antes=originais.map(c=>c.codigo).join('|')
  // O índice filtrado do e-Lis pode não destacar a OS ao clicar.
  // Voltar à lista que já funcionou no laboratório e só abrir os códigos
  // encontrados pelo filtro com a mesma data da ficha original.
  const naListaOriginal=async(alvos:PainelShift['itens'])=>{
   if(!alvos.length||!ctx.filtroAtivo||!await limparFiltroCulturas(ctx))return
   ctx.filtroAtivo=undefined
   const ate=Math.min(limite,Date.now()+3500)
   const anteriores=new Map(originais.map(o=>[o.codigo,o.ordem]))
   do{
    if(ctx.cnes)await conferirUnidadeInformada(painel,ctx.cnes)
    const lista=await ordensShift(painel)
    const itens=lista.itens.filter(o=>anteriores.get(o.codigo)===o.ordem&&alvos.some(a=>a.codigo===o.codigo&&a.ordem.slice(0,10)===o.ordem.slice(0,10)))
    if(itens.length===alvos.length){
     if(ctx.metricasCulturas)ctx.metricasCulturas.reencontradas=itens.length
     return lerOrdensShift(painel,p,hoje,etapa,limite,ctx,{...lista,itens},true)
    }
    await painel.waitForTimeout(160)
   }while(Date.now()<ate)
  }
  const linhasAntes=(await pedidosDaFicha(painel,p,hoje,true,false,true)).map(l=>l.id).join('\n')
  let erro=await filtrarCulturas(painel,ctx).catch(()=>'envioProcedimento')
  if(erro){
   await page.waitForTimeout(400)
   for(const f of quadros()){
    if(await caixaProcedimento(f)||await exibirFiltros(f).isVisible()){
     painel=f
     erro=await filtrarCulturas(f,ctx).catch(()=>'envioProcedimento')
     if(!erro)break
    }
   }
  }
  busca.filtro=!erro
  if(erro){
   ctx.falhas.add(erro)
   return {blocos:[],estado:'conferir',historicoParcial:true}
  }
  // A pesquisa de CULT devolve a mesma lista de ordens da busca por nome.
  // Esperar a atualização em vez de exigir uma grade de procedimentos.
  let lista=painel
  let filtrados:Awaited<ReturnType<typeof pedidosDaFicha>>=[]
  let semRegistros=false
  const inicioFiltro=Date.now(),fimLista=Math.min(limite,inicioFiltro+7000)
  let estavel=''
  do{
   await page.waitForTimeout(125)
   filtrados=[]
   const frames=[...new Set([painel,...quadros(),...painel.childFrames()])]
   let vazioAtual=false,marca=''
   for(const f of frames){
    if(f.isDetached()||!f.url().startsWith(origem+'/'))continue
    if(await f.locator('[aria-busy=true]:visible,.loading:visible').count())continue
    const resultado=await pedidosDaFicha(f,p,hoje,true,false,true).catch(()=>[])
    const linhas=resultado.filter(l=>l.linhaCultura)
    if(linhas.length){
     const ids=linhas.map(l=>l.id).join('\n')
     if(ids===linhasAntes&&Date.now()-inicioFiltro<1600)continue
     marca='linhas|'+ids
     if(marca===estavel)return lerLinhasCulturas(f,p,hoje,etapa,limite,ctx,busca,linhas)
     break
    }
    const painelOS=await ordensShift(f,true)
    if(painelOS.itens.length){
     const ids=painelOS.itens.map(c=>c.codigo).join('|')
     if(ids===antes&&Date.now()-inicioFiltro<1600)continue
     marca='OS|'+ids
     if(marca===estavel){
      if(ctx.metricasCulturas){
       ctx.metricasCulturas.ordens=painelOS.itens.length
       ctx.metricasCulturas.listaMudou=ids!==antes
       ctx.metricasCulturas.vazio=await nenhumProcedimento(f).isVisible()
      }
      if(f===painel&&painelOS.itens.every(o=>originais.some(a=>a.codigo===o.codigo&&a.ordem.slice(0,10)===o.ordem.slice(0,10)))){
       const confirmada=await naListaOriginal(painelOS.itens)
       if(confirmada)return confirmada
       ctx.falhas.add('lista')
       return {blocos:[],estado:'conferir',historicoParcial:true}
      }
      return lerOrdensShift(f,p,hoje,etapa,limite,ctx,painelOS)
     }
     break
    }
    if(f===painel&&await nenhumProcedimento(f).isVisible()){vazioAtual=true;continue}
    if(resultado.length){
     const ids=resultado.map(l=>l.id).join('\n')
     if(ids===linhasAntes&&Date.now()-inicioFiltro<1600)continue
     lista=f;filtrados=resultado;marca='lista|'+ids;break
    }
   }
   if(filtrados.length&&estavel===marca)break
   if(vazioAtual&&!marca&&estavel==='vazio'&&Date.now()-inicioFiltro>=3000&&Date.now()<limite-500){semRegistros=true;break}
   estavel=vazioAtual&&!marca?'vazio':marca
  }while(Date.now()<fimLista)
  if(!semRegistros&&!filtrados.length&&originais.length&&Date.now()+4000<limite){
   // Sem mensagem de lista vazia, confirmar nas grades. Não declarar ausência
   // se alguma OS ficou de fora ou não foi possível validar a ficha.
   const noPeriodo=originais.filter(o=>o.ordem.slice(0,10)<=hoje&&(!p.admissaoHospital||o.ordem.slice(0,10)>=p.admissaoHospital))
   if(noPeriodo.length&&noPeriodo.length<=15){
    const confirmada=await naListaOriginal(noPeriodo)
    if(confirmada)return confirmada
   }
  }
  for(const item of filtrados)busca.filtrados.add(item.id)
  let parcialCulturas=false
  if(busca.filtrados.size){
   if(ctx.cnes)await conferirUnidadeInformada(lista,ctx.cnes)
   const ficha=await lerPedidosDaFicha(lista,p,hoje,etapa,limite,ctx)
   parcialCulturas=!!ctx.continuarCulturas||ficha.historicoParcial
  }
  busca.listaVisivel=filtrados.length>0||busca.filtro&&semRegistros
  if(busca.filtro&&!busca.listaVisivel)ctx.falhas.add('retornoProcedimento')
  if(Date.now()>=limite)ctx.falhas.add('tempo')
  if(!busca.listaVisivel||filtrados.length&&!busca.amostras.size&&!ctx.retomados)parcialCulturas=true
  return {blocos:[],estado:busca.amostras.size||ctx.retomados?'liberado':busca.filtro&&semRegistros&&!ctx.falhas.size?'sem-exames':'conferir',historicoParcial:parcialCulturas}
 }

export async function limparFiltroCulturas(ctx:RevisaoPortal){
 const tela=ctx.filtroAtivo
 if(!tela)return true
 if(tela.isDetached()||!tela.url().startsWith(origem+'/'))return false
 let campo=await caixaProcedimento(tela)
 if(!campo&&await exibirFiltros(tela).isVisible()){
  await exibirFiltros(tela).click({timeout:1600})
  await tela.waitForTimeout(300)
  campo=await caixaProcedimento(tela)
 }
 if(!campo)return false
 await preencherEntrada(campo,'','nome')
 campo=await caixaProcedimento(tela)
 if(!campo||await campo.inputValue({timeout:1000}))return false
 await campo.press('Enter',{timeout:2000})
 await tela.waitForTimeout(450)
 await tela.locator('[aria-busy=true]:visible,.loading:visible').first().waitFor({state:'hidden',timeout:2500})
 const ocultar=tela.getByText(/^(?:ocultar|recolher|fechar|esconder) filtros?$/i).filter({visible:true}).first()
 if(await ocultar.isVisible())await ocultar.click({timeout:1500})
 return true
}


// A ficha foi aberta e conferida pelo laboratório. A leitura das culturas
// tem prazo e marcadores próprios e nunca conclui uma ordem de rotina.
export async function consultarCulturasGuamaP6(tela:Frame,p:PacientePortal,limite:number,anterior?:ConsultaCulturasP6,rotina?:BuscaCulturas){
 const inicio=Date.now(),busca=new BuscaCulturas('2694778')
 const lote=anterior?.continuacao&&inicio-anterior.continuacao.inicio<60*60*1000?anterior.continuacao:undefined
 const metricasCulturas={originais:0,reencontradas:0,ordens:0,listaMudou:false,selecionadas:0,grades:0,rotina:0,vazio:false}
 const ctx:RevisaoPortal={culturas:busca,cnes:'2694778',falhas:new Set(),limite,metricasCulturas,
  anteriores:new Set(lote?.concluidos),concluidos:new Set(lote?.concluidos)}
 let parcial=true,limpo=false,divergencia=false
 try{
  if(Date.now()+8500>limite)throw Error('tempo')
  if(rotina)await fecharModalProcedimentosShift(tela.locator('input[id=control_71]:visible').first(),true)
  const r=await lerCulturasDaFicha(tela,p,()=>{},limite,ctx,busca)
  divergencia=['nome','nascimento','cabecalho','unidade'].some(c=>ctx.falhas.has(c))
  parcial=!!(r.historicoParcial||ctx.falhas.size||busca.parcial||!busca.filtro||!busca.listaVisivel||
   !busca.amostras.size&&!ctx.retomados&&r.estado!=='sem-exames')
 }catch(e){
  if(e instanceof Error&&['origem','ambiguo','divergente'].includes(e.message))throw e
  ctx.falhas.add('consulta')
 }finally{
  limpo=await limparFiltroCulturas(ctx).catch(()=>false)
 }
 // As ordens da rotina só entram após as conferências habituais da OS,
 // da unidade e do paciente. A busca filtrada pode acrescentar dias antigos.
 if(rotina&&!divergencia){
  for(const [id,a] of rotina.amostras){
   if(!busca.amostras.has(id))busca.amostras.set(id,a)
  }
  parcial||=rotina.parcial
 }
 const consultadoEm=Date.now()
 // A leitura bruta, cabeçalho, códigos de pedidos e mensagens do portal
 // permanecem no navegador/servidor. Só o resumo conferido vai para o painel.
 const novos:CulturaDgsP6[]=divergencia?[]:busca.resultados().map(a=>({
  id:a.id,tipo:a.tipo,material:a.material,amostra:a.amostra,data:a.data,hora:a.hora,
  solicitacao:a.solicitacao,resultadoData:a.resultadoData,estado:a.estado,
  amostraPendente:a.amostraPendente,verificadaEm:consultadoEm,
  ...(a.estado==='Resultado disponível'?{detalhe:a.detalhe,sensibilidade:a.sensibilidade}:{})
 }))
 const itens=new Map<string,CulturaDgsP6>()
 for(const a of anterior?.itens||[]){
  if(parcial||ctx.retomados&&lote&&a.verificadaEm>=lote.inicio)itens.set(a.id,a)
 }
 for(const a of novos)itens.set(a.id,a)
 const culturas:ConsultaCulturasP6={consultadoEm,parcial,itens:[...itens.values()].sort((a,b)=>
  ((b.data||b.solicitacao||'')+b.hora).localeCompare((a.data||a.solicitacao||'')+a.hora))}
 if(parcial&&!divergencia&&ctx.concluidos?.size&&(ctx.continuarCulturas||ctx.falhas.has('tempo'))){
  culturas.continuacao={inicio:lote?.inicio||inicio,concluidos:[...ctx.concluidos]}
 }
 const falha=['abrirFiltros','campoProcedimento','valorProcedimento','envioProcedimento','retornoProcedimento','abertura','leitura','tempo','troca','consulta','lista'].find(c=>ctx.falhas.has(c))
 const etapas=['fechar-modal-anterior','selecionar-ordem','aguardar-grade-da-ordem','conferir-identificacao','marcar-procedimentos','clicar-visualizar-resultados','aguardar-laudo','conferir-ordem-do-laudo','ler-documento']
 const etapa=etapas.filter(e=>ctx.errosNavegacao?.some(a=>a.etapa===e)).join(',')
 console.info(JSON.stringify({evento:'p6-culturas',etapa,naRotina:rotina?.amostras.size||0,...metricasCulturas,filtro:busca.filtro,lista:busca.listaVisivel,limpo,parcial,
  falha:divergencia?'identificacao':falha||'',liberadas:novos.filter(a=>a.estado==='Resultado disponível').length,
  pendentes:novos.filter(a=>a.estado==='Pendente').length,conferir:novos.filter(a=>a.estado==='Conferir').length,duracaoMs:consultadoEm-inicio}))
 return {culturas,limpo:limpo&&!divergencia&&!tela.isDetached()}
}
