import {procedimentoCultura,type BuscaCulturas} from './culturas-diagnogest'
import {createHash} from 'node:crypto'
import type {Page,Frame} from 'playwright-core'
import {normalizar,dataValida,type PacientePortal,type UnidadeImagem} from './portal-imagem'
import {aguardarPainel,preencherEntrada,type AcessoPortal,type EtapaPortal} from './mobilemed-server'
import {lerLaboratorioLocalP6,reunirColetas} from './importacao-laboratorio-local-p6'
import {textoResumoLabGasoP6,temResultadosLabGasoP6} from './laboratorio-gasometria-p6'

export const urlDiagnogest='https://dgs.shiftcloud.com.br/shift/lis/diagnogest/elis/s01.iu.web.Login.cls'
const origem=new URL(urlDiagnogest).origin
const dataBR=(s:string)=>s.split('-').reverse().join('/')
const normalNome=(n:string)=>normalizar(n).replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/['’.-]/g,' ').replace(/\s+/g,' ').trim()
type Andamento={id:string;date:string;horaColeta:string;pedido:boolean;situacaoPortal:'pendente'|'incompleto';exame:string}
const naoPronto=/\b(?:n[aã]o pront[oa]s?|ainda n[aã]o (?:dispon[ií]vel|liberad[oa])|n[aã]o liberad[oa]|pendentes?|aguardando|em (?:processamento|andamento|an[aá]lise|incuba[cç][aã]o)|a liberar|a coletar|n[aã]o coletad[ao])\b/i
export type RevisaoPortal={naFicha?:(tela:Frame)=>Promise<boolean>;filtroAtivo?:Frame;publicar?:()=>Promise<void>;anteriores?:Set<string>;concluidos?:Set<string>;retomados?:number;andamentos?:Map<string,Andamento>;culturas?:BuscaCulturas;falhas:Set<string>;conferidos?:ColetaPortal[];cnes?:UnidadeImagem}
type ReferenciaPedido={codigoPedido:string;codigoAmostra:string;procedimento:string;solicitacao:string}

function identidadeLaudo(cabecalho:string,p:PacientePortal){
 const cab=normalizar(cabecalho.replace(/\r?\n+/g,' | ')).replace(/\s*:\s*/g,':')
 const nomes=Array.from(cab.matchAll(/(?:^|[ |])(?:PACIENTE|NOME(?: DO PACIENTE)?):(?:\| )?(.+?)(?=\s*(?:\||$)|\s+(?:SEXO|IDADE|D\.? ?NASC(?:IMENTO)?\.?|DT\.? NASC\.?|NASCIMENTO|DATA (?:DE )?NASC(?:IMENTO)?\.?|D\.?N\.?|PRONTUARIO|REGISTRO|CONVENIO|ATENDIMENTO|MEDICO|DATA|CPF|PEDIDO|UNIDADE|SOLICITANTE|MATRICULA|CODIGO):)/g),m=>normalNome(m[1]))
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
 const datas=new Set([...new Set(unicos.map(b=>b.date))].slice(0,5))
 return unicos.filter(b=>datas.has(b.date))
}

// Na ficha do paciente, "Último resultado" pode mostrar só um pedido.
// Capturar primeiro as datas e voltar à lista após cada laudo.
const rotuloVer=/^\s*(?:visualizar|ver|abrir|consultar)\s+(?:os?\s+)?(?:resultados?|laudos?)\s*$/i
const seletorVer='[title^="Visualizar resultado" i]:visible,[aria-label^="Visualizar resultado" i]:visible,[title^="Visualizar laudo" i]:visible,input[value^="Visualizar resultado" i]:visible'
function verResultado(raiz:Frame|import('playwright-core').Locator){
 return raiz.locator('button:visible,a:visible,[role=button]:visible').filter({hasText:rotuloVer}).or(raiz.locator(seletorVer))
}
function ordemPedido(texto:string){
 const m=texto.match(/\b(\d{2})[/. -](\d{2})[/. -](\d{4}|\d{2})\b(?:\s*(?:às|-)?\s*(\d\d:\d\d))?/i)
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
 await preencherEntrada(campo,'CULT','nome')
 const atual=await caixaProcedimento(tela)
 if(!atual||normalizar(await atual.inputValue({timeout:1000}))!=='CULT')return 'valorProcedimento'
 campo=atual
 await campo.press('Enter',{timeout:2000})
 return ''
}
function nenhumProcedimento(tela:Frame){
 return tela.getByText(/^\s*(?:nada encontrado|nenhum(?:a)? (?:procedimento|exame|resultado|registro|solicitação|pedido|dado)(?:s)? (?:foi )?(?:encontrad[oa]s?|localizad[oa]s?|dispon[ií]ve(?:l|is))|sem resultados?)[.!]?\s*$/i).filter({visible:true}).first()
}
async function pedidosDaFicha(tela:Frame,p:PacientePortal,hoje:string,culturas=false){
 const linhas=tela.locator('tr:visible,[role=row]:visible,.x-grid-row:visible,.ui-grid-row:visible,.ag-row:visible')
 const metadados=await linhas.evaluateAll(els=>els.map((el,i)=>{
  const tabela=el.closest('table,[role=grid],[role=table]')
  const campos=Array.from(el.querySelectorAll<HTMLElement>(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell')).map(c=>(c.innerText||c.querySelector<HTMLInputElement>('input[readonly],input[disabled]')?.value||c.title||c.querySelector<HTMLElement>('[title]')?.title||'').trim())
  const dicas=Array.from(el.querySelectorAll<HTMLElement>(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell')).flatMap(c=>[c.title,...Array.from(c.querySelectorAll<HTMLElement>('[title],[aria-label]')).map(x=>x.title||x.getAttribute('aria-label')||'')]).filter(Boolean)
  const titulos=Array.from(tabela?.querySelectorAll<HTMLElement>('thead th,[role=columnheader]')||[]).map(c=>c.innerText.trim())
  if(!titulos.length)titulos.push(...Array.from(tabela?.querySelectorAll<HTMLElement>('tr:first-child th')||[]).map(c=>c.innerText.trim()))
  const coluna=titulos.findIndex(t=>/data|coleta|entrada|cadastro|atendimento/i.test(t)&&!/nasc|libera|emiss/i.test(t))
  const direto=Array.from(el.querySelectorAll<HTMLElement>('button,a,[role=button],input,[title],[aria-label]')).some(b=>b.getClientRects().length&&(
   /^(?:visualizar|ver|abrir|consultar)\s+(?:os?\s+)?(?:resultados?|laudos?)\s*$/i.test(b.innerText?.trim()||'')||
   [b.title,b.getAttribute('aria-label'),b.getAttribute('value')].some(t=>/^visualizar (?:resultado|laudo)/i.test(t||''))))
  // Sem :scope o próprio tr satisfaz "tr td", descartando toda linha comum.
  return {i,titulos,campos,dicas,coluna,direto,laudo:!!el.closest('.scrollHzProcedimento'),aninhada:!!el.querySelector(':scope tr td,:scope [role=row] [role=gridcell]'),texto:(el as HTMLElement).innerText.trim()}
 }))
 const opcoes=[]
 const ocorrencias=new Map<string,number>()
 for(const m of metadados){
  if(m.aninhada||!m.campos.length||m.laudo)continue
  const nasc=m.titulos.findIndex(t=>/nasc/i.test(t))
  if(nasc>=0&&(!m.titulos.some(t=>/procedimento|exame|pedido|coleta|atendimento|protocolo|requisiç/i.test(t))||ordemPedido(m.campos[nasc]||'').slice(0,10)!==p.dataNascimento))continue
  const datas=m.campos.map((c,i)=>i===nasc||/libera|emiss|nasc/i.test(m.titulos[i]||'')?'':ordemPedido(c))
  const indice=datas[m.coluna]?m.coluna:datas.findIndex(Boolean)
  const ordem=datas[indice]||''
  if(!ordem&&!culturas||ordem.slice(0,10)>hoje||ordem.slice(0,10)===p.dataNascimento)continue
  if(culturas&&ordem&&p.admissaoHospital&&ordem.slice(0,10)<p.admissaoHospital)continue
  if(culturas&&![...m.campos,...m.dicas].some(procedimentoCultura))continue
  const nome=m.titulos.findIndex(t=>/^(?:nome(?: do paciente)?|paciente)$/i.test(t))
  if(nasc>=0&&nome<0)continue
  if(nome>=0&&normalNome(m.campos[nome]||'')!==normalNome(p.nomeCompleto))continue
  const linha=linhas.nth(m.i)
  const botao=verResultado(linha).first()
  const direto=m.direto
  if(!direto&&!culturas&&!m.titulos.some(t=>/pedido|atendimento|protocolo|solicitaç|amostra|coleta|requisiç|ordem de servi|registro|procedimentos?|exames?|resultados?/i.test(t)))continue
  if(!direto&&indice<0&&!culturas)continue
  const id=m.campos.join('|')
  const n=ocorrencias.get(id)||0
  ocorrencias.set(id,n+1)
  const exame=m.titulos.findIndex(t=>/\b(?:exame|procedimento|análise|teste)s?\b/i.test(t)&&!/data|hora|status|situaç/i.test(t))
  const codigos=m.titulos.flatMap((t,i)=>/c[oó]digo|sigla|mnem[oô]nico|procedimento|exame/i.test(t)?[m.campos[i]||'']:[])
  const termos=[...new Set(codigos.filter(procedimentoCultura))]
  const procedimento=termos.join(' ')||m.campos.find(procedimentoCultura)||m.dicas.find(procedimentoCultura)||''
  const identificado=exame>=0&&!!m.campos[exame]?.trim()
  const coleta=m.titulos.findIndex(t=>/coleta/i.test(t))
  const material=m.titulos.findIndex(t=>/material/i.test(t))
  const amostra=m.titulos.findIndex(t=>/amostra/i.test(t))
  const referencia=m.titulos.findIndex(t=>/^(?:(?:n[º°o.]?|c[oó]digo)\s*(?:do\s+)?)?(?:pedido|atendimento|protocolo|o\.?s\.?|requisição)$/i.test(t.trim()))
  const solicitada=m.titulos.findIndex(t=>/solicitaç|data (?:do )?pedido|data (?:de )?entrada/i.test(t))
  const status=[...m.campos,...m.dicas].flatMap(c=>c.split(/\r?\n/)).filter(c=>(naoPronto.test(c)||/aguarda coleta/i.test(c))&&!/\b(?:sem pendências?|não pendente|nenhuma pendência)\b/i.test(c))
  const amostraPendente=status.some(t=>/amostra\s*(?:[:–-]\s*)?pendente|coleta\s*pendente|aguard(?:a|ando)\s+(?:a\s+)?(?:coleta|amostra)|a coletar|não coletad[ao]/i.test(t))||/^(?:pendente|aguardando)$/i.test(m.campos[amostra]||'')
  const detalheStatus=[...new Set(status)].join(' · ')
  const pendencia=procedimento&&status.length?
   [[procedimento],['Coleta',amostraPendente?'':m.campos[coleta]||''],['Material',m.campos[material]||''],['Amostra',/pendente|aguardando/i.test(m.campos[amostra]||'')?'':m.campos[amostra]||''],['Situação',detalheStatus]]:undefined
  const solicitacao=ordemPedido(m.campos[solicitada]||'').slice(0,10)
  const codigoPedido=m.campos[referencia]||''
  const codigoAmostra=/pendente|aguardando|não coletad/i.test(m.campos[amostra]||'')?'':m.campos[amostra]||''
  const momentoColeta=ordemPedido(m.campos[coleta]||'')
  const momentoPedido=ordemPedido(m.campos[solicitada]||'')||ordem
  opcoes.push({momentoColeta,momentoPedido,ordem:momentoColeta||momentoPedido||ordem,id:id+'#'+n,direto,pendencia,amostraPendente,detalheStatus,solicitacao,codigoPedido,codigoAmostra,procedimento,identificado,confirmado:nasc>=0&&nome>=0,alvo:direto?botao:indice<0?linha:linha.locator(':scope > td,:scope > [role=gridcell],:scope > [role=cell],:scope > .ui-grid-cell,:scope > .ag-cell').nth(indice)})
 }
 return opcoes.sort((a,b)=>b.ordem.localeCompare(a.ordem))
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
 const chavePedido=(id:string)=>createHash('sha256').update(JSON.stringify([ctx.cnes,p.nomeCompleto,p.dataNascimento,p.admissaoHospital,busca?'CULT':'LAB',id])).digest('hex').slice(0,24)
 if(busca){
  const lista=await pedidosDaFicha(tela,p,hoje,true)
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
   if(!item.direto||item.amostraPendente)visitados.add(item.id)
   if(!item.confirmado&&identidade){ctx.falhas.add(identidade);continue}
   busca.ler([item.pendencia],p,hoje,'',{amostraPendente:item.amostraPendente,situacao:item.detalheStatus,solicitacao:item.solicitacao,pedido:item.codigoPedido,codigoAmostra:item.codigoAmostra,procedimento:item.procedimento})
  }
 }
 if(busca?.amostras.size)void ctx.publicar?.()
 const tentados=new Set<string>(),falharam=new Set<string>()
 const avisos=new Map<string,string>()
 const diasRetomados=new Set<string>()
 const pedidosIniciais=new Map<string,{momento:string;pedido:boolean;codigo:string}>()
 if(!busca){
  const linhas=await pedidosDaFicha(tela,p,hoje)
  for(const item of linhas){
   const momento=item.momentoColeta||item.momentoPedido
   if(!momento)continue
   if(ctx.anteriores?.has(chavePedido(item.id))){
    visitados.add(item.id)
    diasRetomados.add(momento.slice(0,10))
    ctx.retomados=(ctx.retomados||0)+1
    continue
   }
   pedidosIniciais.set(item.id,{momento,pedido:!item.momentoColeta,codigo:item.codigoPedido||item.id})
   if(!item.detalheStatus)continue
   const id=andamento(ctx,p,hoje,momento,!item.momentoColeta,'pendente','',item.codigoPedido||item.id)
   if(id)avisos.set(item.id,id)
  }
 }
 let errosLista=0
 const naLista=async()=>{
  const linhas=await pedidosDaFicha(tela,p,hoje,!!busca)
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
   const lista=await pedidosDaFicha(tela,p,hoje,!!busca)
   if(!lista.length&&restantes&&errosLista<2){
    errosLista++
    if(await restaurar())continue
   }
   const elegiveis=lista.filter(x=>!ignorar.has(x.id)&&(busca?(!x.pendencia||x.direto&&!x.amostraPendente)&&busca.filtrados.has(x.id):pedidosIniciais.has(x.id)))
   const faltam=elegiveis.filter(x=>!visitados.has(x.id))
   const pedido=faltam[0]||elegiveis.find(x=>falharam.has(x.id)&&!tentados.has(x.id))
   if(!pedido){
    if(lista.length&&restantes&&errosLista++<2){await tela.waitForTimeout(450);continue}
    if(lista.length&&restantes)ctx.falhas.add('lista')
    if(restantes&&!lista.length)ctx.falhas.add('lista')
    break
   }
   restantes=Math.max(0,faltam.length-1)
   const dias=[...new Set([...diasRetomados,...(ctx.conferidos||[]).map(b=>b.date),...blocos.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)])].sort().reverse()
   if(!busca&&dias.length>=5&&pedido.ordem.slice(0,10)<dias[4]&&!falharam.has(pedido.id)){
    if(!falharam.size){restantes=0;break}
    // Só restam pedidos mais antigos e a segunda tentativa dos que falharam.
    for(const outro of faltam)visitados.add(outro.id)
    restantes=0
    continue
   }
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
   const ate=Math.min(limite,Date.now()+(busca?14000:9500))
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
   if(item&&!avisos.has(id))andamento(ctx,p,hoje,item.momento,item.pedido,'incompleto','',item.codigo)
  }
 }
 if(Date.now()>=limite)ctx.falhas.add('tempo')
 return {blocos:recentes(blocos),pendentes,incompletos,visitados:visitados.size,historicoParcial:!!incompletos||restantes>0||Date.now()>=limite}
}

// O Shift monta o cabeçalho e os procedimentos em etapas.
async function estabilizarLaudo(tela:Frame,limite:number){
 const ate=Math.min(limite,Date.now()+2500)
 let anterior=''
 do{
  const atual=(await tela.locator('.scrollHzProcedimento:visible .estiloLinha').allInnerTexts()).join('\n')
  const carregando=await tela.locator('[aria-busy=true]:visible,.loading:visible').count()
  if(!carregando&&(!atual||atual===anterior))return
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
 const referencia=ref?{pedido:ref.codigoPedido,codigoAmostra:ref.codigoAmostra,procedimento:ref.procedimento,solicitacao:ref.solicitacao}:undefined
 if(!await laudo.count()){
  const divergencia=identidadeLaudo(texto,p)
  if(divergencia)return {estado:divergencia,blocos:[]}
  if(ctx.culturas&&texto.length<=100000){
   const grupos=texto.split(/\n(?=\s*(?:(?:HME|H?EMO)[ ._-]*0?[12]\b|EMO\b|CULT\b|ATB\b|HEMO(?:CULTURA)?\b|UROCULTURA|CULTURA\b|COPROCULTURA|ANTIBIOGRAMA|BACILOSCOPIA|[A-ZÀ-Ú ]+\s*\n(?:Material|Coleta)\s*:))/i)
    .filter(g=>/^\s*(?:(?:HME|H?EMO)[ ._-]*0?[12]\b|EMO\b|CULT\b|ATB\b|HEMO\b|HEMOCULTURA|UROCULTURA|CULTURA\b|COPROCULTURA|ANTIBIOGRAMA|BACILOSCOPIA)/i.test(g))
    .map(g=>g.trim().split('\n').map(l=>l.split('\t')))
   if(grupos.length)ctx.culturas.ler(grupos,p,hoje,texto.slice(0,1200),referencia)
   else ctx.culturas.parcial=true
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
 const grupos=await laudo.evaluateAll(gs=>gs.map(g=>Array.from(g.querySelectorAll('.estiloLinha')).map(l=>Array.from(l.querySelectorAll<HTMLElement>('.estiloCampo')).map(c=>c.innerText))))
 if(ctx.culturas){
  const erro=identidadeLaudo(cabecalho,p)
  if(erro)return {estado:erro,blocos:[]}
  ctx.culturas.ler(grupos,p,hoje,cabecalho,referencia)
  return {estado:'conferir',blocos:[]}
 }
 return lerLaudoShift(cabecalho,grupos,p,hoje,ctx)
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
   const seletores=tela.locator('select:visible').filter({has:tela.locator('option').filter({hasText:/\d\d[./-]\d\d[./-]\d{2}/})})
   const opcoes=await seletores.count()===1?await seletores.evaluate((el:HTMLSelectElement)=>Array.from(el.options).map(o=>({i:o.index,t:o.text,atual:o.selected,desativada:o.disabled}))):[]
   for(const o of opcoes)if(o.atual)usados.add(o.i+'|'+o.t)
   const proxima=opcoes.map(o=>({...o,ordem:ordemPedido(o.t)})).filter(o=>!o.desativada&&!usados.has(o.i+'|'+o.t)&&o.ordem&&o.ordem.slice(0,10)<=hoje&&o.ordem.slice(0,10)!==p.dataNascimento).sort((a,b)=>b.ordem.localeCompare(a.ordem))[0]
   const dias=[...new Set([...resultados.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)])].sort().reverse()
   if(dias.length>5||dias.length===5&&proxima&&proxima.ordem.slice(0,10)<dias[4])break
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
async function abrirFichaPaciente(page:Page,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal,ctx:RevisaoPortal){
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
 const campo=pesquisa(tela).first()
 if(new URL(tela.url()).origin!==origem)throw Error('origem')
 await conferirUnidadeInformada(tela,cnes)
 await preencherEntrada(campo,p.nomeCompleto.trim(),'nome')
 await campo.press('Enter')
 etapa('lista')
 const tabela=tela.locator('table:visible').filter({has:tela.locator('th').filter({hasText:/nasc|^\s*d\.?n\.?$/i})}).last()
 const vazio=tela.getByText('Nada encontrado',{exact:true}).first()
 await tabela.or(vazio).first().waitFor({timeout:8000}).catch(()=>{})
 const linhas=tabela.locator('tr:visible').filter({has:tela.locator('td')})
 await linhas.first().or(vazio).first().waitFor({timeout:7000}).catch(()=>{})
 if(!await linhas.count()){
  if(await vazio.isVisible()&&!await tela.locator('[aria-busy=true]:visible,.loading:visible').count())return {blocos:[],estado:'sem-exames'}
  ctx.falhas.add('lista');return {blocos:[],estado:'conferir',historicoParcial:true}
 }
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
 if(!exatos.length)return {blocos:[],estado:encontrouNome?'nascimentoCadastro':await vazio.isVisible()?'sem-exames':'nomeCadastro'}
 break
 }
 await tela.waitForTimeout(550)
 }
 etapa('cadastro')
 await exatos[0].click()
 return {tela}
}
export async function lerDiagnogest(page:Page,acesso:AcessoPortal,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal=()=>{},ctx:RevisaoPortal={falhas:new Set()}){
 ctx.cnes=cnes
 etapa('site')
 await page.goto(urlDiagnogest,{waitUntil:'domcontentloaded',timeout:18000})
 etapa('entrada')
 await page.waitForLoadState('networkidle',{timeout:2200}).catch(()=>{})
 const usuario=page.locator('input[id=control_42]:visible')
 await usuario.waitFor({timeout:15000})
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 etapa('usuario')
 await preencherEntrada(usuario,acesso.usuario)
 etapa('preenchimento')
 await preencherEntrada(page.locator('input[id=control_45][type=password]:visible'),acesso.senha,'senha')
 etapa('entrar')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 etapa('autenticacao')
 const cadastro=await abrirFichaPaciente(page,p,cnes,etapa,ctx)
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
 const limite=Date.now()+(ctx.culturas?43000:ctx.naFicha?51000:38000)
 const encontrados:ColetaPortal[]=[]
 let parcial=false
 if(ctx.culturas)return lerCulturasDaFicha(tela,p,etapa,limite,ctx,ctx.culturas)
 if(ctx.naFicha&&!await ctx.naFicha(tela)){
  // Se o portal recriar a tela ao fechar a cultura, reabrir a ficha
  // na sessão existente e conferir de novo unidade, nome e nascimento.
  const retorno=await abrirFichaPaciente(page,p,cnes,etapa,ctx)
  if(!retorno.tela){
   if(retorno.estado!=='sem-exames')return retorno
   ctx.falhas.add('lista')
   return {blocos:[],estado:'conferir',historicoParcial:true}
  }
  tela=retorno.tela
  await controles(tela).pronto.waitFor({timeout:5000}).catch(()=>{})
  const campo=await caixaProcedimento(tela)
  if(campo&&normalizar(await campo.inputValue({timeout:1200}))==='CULT'&&!await limparFiltroCulturas({filtroAtivo:tela,falhas:new Set()})){
   ctx.falhas.add('lista')
   return {blocos:[],estado:'conferir',historicoParcial:true}
  }
 }
 const {ultimo,ver,pendente,historico}=controles(tela)
 const pedido=tela.getByText(/^(?:pedido|atendimento|amostra)\s*[:#-]?\s*\d{3,}/i)
 const datas=tela.locator('tr:visible,[role=row]:visible').filter({hasText:/\d\d[./-]\d\d[./-]\d{2}/})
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
 const lista=await pedidosDaFicha(tela,p,hoje)
 if(lista.length){
  const ficha=await lerPedidosDaFicha(tela,p,hoje,etapa,limite,ctx)
  encontrados.push(...ficha.blocos)
  pedidosPendentes+=ficha.pendentes
  parcial||=ficha.historicoParcial
  if(ctx.retomados&&ficha.visitados>=lista.length&&!parcial&&!ctx.falhas.size)return {...ficha,estado:'liberado'}
  if(lista.length>1&&(ficha.visitados>=lista.length||new Set([...encontrados.map(b=>b.date),...Array.from(ctx.andamentos?.values()||[]).filter(a=>a.situacaoPortal==='pendente').map(a=>a.date)]).size>=5)&&!parcial&&!ctx.falhas.size&&(ficha.blocos.length||pedidosPendentes))return {...ficha,estado:ficha.blocos.length?'liberado':'pendente'}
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
  // Uma data da ficha pode já estar na tela antes do Enter. Aguardar as
  // linhas do procedimento ou uma resposta explícita de pesquisa vazia.
  let lista=painel
  let filtrados:Awaited<ReturnType<typeof pedidosDaFicha>>=[]
  let semRegistros=false
  const inicioFiltro=Date.now()
  const ate=limite
  let estavel=''
  do{
   await page.waitForTimeout(300)
   filtrados=[]
   const frames=[...new Set([painel,...quadros(),...painel.childFrames()])]
   let vazioAtual=false
   for(const f of frames){
    if(f.isDetached()||!f.url().startsWith(origem+'/'))continue
    if(await f.locator('[aria-busy=true]:visible,.loading:visible').count())continue
    const resultado=await pedidosDaFicha(f,p,hoje,true).catch(()=>[])
    if(resultado.length){lista=f;filtrados=resultado;break}
    if(f===painel&&await nenhumProcedimento(f).isVisible())vazioAtual=true
   }
   const marca=filtrados.map(x=>x.id).join('\n')
   if(marca&&estavel===marca)break
   if(vazioAtual&&!marca&&busca.filtro&&estavel==='vazio'&&Date.now()-inicioFiltro>=3000&&Date.now()<limite-500){semRegistros=true;break}
   estavel=vazioAtual&&!marca?'vazio':marca
  }while(Date.now()<ate)
  for(const item of filtrados)if(item.procedimento)busca.filtrados.add(item.id)
  let parcialCulturas=false
  if(busca.filtrados.size){
   if(ctx.cnes)await conferirUnidadeInformada(lista,ctx.cnes)
   const ficha=await lerPedidosDaFicha(lista,p,hoje,etapa,limite,ctx)
   parcialCulturas=ficha.historicoParcial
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
 return true
}
