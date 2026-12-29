import {createHash} from 'node:crypto'
import type {Page} from 'playwright-core'
import type {AcessoPortal,EtapaPortal} from './mobilemed-server'
import type {RevisaoPortal} from './diagnogest-server'
import {dataValida,normalizar,pacienteValido,type PacientePortal} from './portal-imagem'
import {nomesPesquisaPacienteP6} from './pesquisa-paciente-portal-p6'
import {lerLaboratorioLocalP6,reunirColetas} from './importacao-laboratorio-local-p6'
import {temResultadosLabGasoP6,textoResumoLabGasoP6,type BlocoLabGasoP6} from './laboratorio-gasometria-p6'
import {consultarDataLaboratorioP6} from './datas-disponiveis-laboratorio-p6'

const origem='https://medmaispara.uniexames.com.br'
const posto=(s:string)=>/\b(?:H?PSRM|ROBERTO MACEDO)\b/.test(normalizar(s))
const hash=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,24)
const iso=(s:string)=>s.trim().split('/').reverse().join('-')
const confere=(p:PacientePortal,nome:string,nascimento:string)=>normalizar(nome)===normalizar(p.nomeCompleto)&&iso(nascimento)===p.dataNascimento
const coleta=/Data e hora de coleta[ .:]+(\d\d\/\d\d\/\d{4})\s+([01]\d|2[0-3]):([0-5]\d)/i
const liberacao=/^Liberado eletr[oô]nicamente dia:\s*\d\d\/\d\d\/\d{4}/im

// Um laudo pode terminar na página seguinte. Validar todo o documento antes
// de aproveitar qualquer valor e nunca usar o quadro de resultados anteriores.
export function lerPdfMedmaisP6(paginas:string[],p:PacientePortal,pedido:string,hoje:string){
 const partes:BlocoLabGasoP6[]=[]
 let pendente='',revisar=false
 for(const pagina of paginas){
  const linhas=pagina.replace(/\r/g,'').split('\n').map(s=>s.trim())
  const fim=linhas.findIndex(l=>/^Nome da M[aã]e\s*[:.]/i.test(l))
  const cab=linhas.slice(0,fim).join('\n')
  const nome=cab.match(/^Paciente[ .:]+([^\n]+)/im)?.[1]||''
  const nasc=cab.match(/\bD\.\s*Nasc[ .:]+(\d\d\/\d\d\/\d{4})/i)?.[1]||''
  if(fim<1||!confere(p,nome,nasc)||!posto(cab.match(/^Data da Entrada[^\n]+/im)?.[0]||'')||
   cab.match(/\bPedido[ .:]+(\d+)/i)?.[1]!==pedido||linhas.filter(l=>/^Paciente[ .:]+/i.test(l)).length!==1)return null
  const corpo=linhas.slice(fim+1).join('\n')
  if(coleta.test(corpo)){
   if(pendente)revisar=true
   pendente=corpo
  }else if(pendente)pendente+='\n'+corpo
  if(!pendente||!liberacao.test(pendente))continue
  const exame=pendente.split(liberacao)[0].split(/^(?:Data\s+)?Resultados? Anterior(?:es)?\b/im)[0]
  pendente=''
  const m=exame.match(coleta)
  if(!m||/\b(?:preliminar|rascunho|n[aã]o liberado)\b/i.test(exame)){revisar=true;continue}
  const date=iso(m[1]),horaColeta=m[2]+':'+m[3]
  if(!dataValida(date)||date>hoje||p.admissaoHospital&&date<p.admissaoHospital)continue
  // O portal informa a contagem de plaquetas em milhares por microlitro.
  const texto=exame.replace(/^(.*plaquetas[ .:]+)(\d+(?:[,.]\d+)?)\s*x10³\s*\/\s*[uµμ]L.*$/im,
   (_,titulo:string,n:string)=>titulo+Math.round(Number(n.replace(',','.'))*1000)+' /mm³')
  try{
   const {blocos}=lerLaboratorioLocalP6(texto)
   const aceitos=blocos.filter(b=>b.date===date&&(!b.horaColeta||b.horaColeta===horaColeta)&&temResultadosLabGasoP6(b))
   if(!aceitos.length)revisar=true
   for(const b of aceitos)partes.push({...b,date,horaColeta})
  }catch{revisar=true}
 }
 const blocos=reunirColetas(partes).map(b=>{
  const text=textoResumoLabGasoP6(b,true)
  const id='mp-'+hash([pedido,b.date,b.horaColeta,text].join('|'))
  return {id,text,date:b.date,horaColeta:b.horaColeta,values:b.values,rotulos:b.rotulos,pendencias:b.pendencias,
   gasometrias:b.gasometrias?.map((g,i)=>({...g,id:id+'-g'+i}))}
 })
 return {blocos,revisar:revisar||!!pendente}
}

function urlPortal(link:string,caminho:string){
 const url=new URL(link,origem)
 if(url.origin!==origem||url.username||url.password||url.pathname!==caminho)throw Error('origem')
 return url
}
// O formulário pesquisa em /pedidos/index, mas as páginas seguintes usam /pedidos.
export function paginaMedmaisP6(link:string,nome:string){
 const url=new URL(link,origem)
 urlPortal(link,url.pathname==='/pedidos'?'/pedidos':'/pedidos/index')
 const pagina=url.searchParams.get('page')
 if(url.searchParams.get('OrderSearch[CNOMEPACI]')!==nome||!pagina||!/^\d+$/.test(pagina)||Number(pagina)<2)throw Error('origem')
 return url
}
async function abrir(page:Page,url:string){
 const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000})
 if(!r?.ok()||new URL(page.url()).origin!==origem)throw Error('painel')
}
async function validarPosto(page:Page){
 if(new URL(page.url()).origin!==origem||!posto(await page.locator('.userbox').first().innerText()))throw Error('unidade')
}
async function entrar(page:Page,acesso:AcessoPortal,salva:boolean,etapa:EtapaPortal){
 if(salva){
  await abrir(page,origem+'/pedidos')
  if(await page.locator('#filtrar').count()){await validarPosto(page);return}
  if(!await page.locator('#login-form').count())throw Error('painel')
 }else await abrir(page,origem+'/logins/login')
 etapa('autenticacao')
 const form=page.locator('#login-form')
 if(!await form.evaluate((el:HTMLFormElement,o)=>new URL(el.action).origin===o&&el.method.toLowerCase()==='post',origem))throw Error('origem')
 await form.locator('#login-tipologin').selectOption({label:'Posto'})
 await form.locator('#login-login').fill(acesso.usuario)
 const senha=form.locator('#login-senha[type=password]')
 await senha.fill(acesso.senha)
 await senha.press('Enter')
 await form.waitFor({state:'hidden',timeout:25000})
 await abrir(page,origem+'/pedidos')
 if(await page.locator('#login-form').count())throw Error('recusado')
 await validarPosto(page)
}
async function baixar(page:Page,href:string){
 const r=await page.request.get(href,{maxRedirects:0,timeout:22000})
 try{
  if(r.status()!==302||!r.headers().location)throw Error('ausente')
  const arquivo=new URL(r.headers().location)
  if(arquivo.origin!=='https://uniexames-prod.s3.amazonaws.com'||arquivo.username||arquivo.password)throw Error('origem')
  const pdf=await page.request.get(arquivo.href,{maxRedirects:0,timeout:26000})
  try{
   const max=12*1024*1024
   if(!pdf.ok()||Number(pdf.headers()['content-length'])>max)throw Error('invalido')
   const bytes=await pdf.body()
   if(bytes.length>max||bytes.subarray(0,5).toString()!=='%PDF-')throw Error('invalido')
   const {extractText}=await import('unpdf')
   return (await extractText(new Uint8Array(bytes))).text
  }finally{await pdf.dispose()}
 }finally{await r.dispose()}
}
async function pesquisar(page:Page,nome:string){
 const campo='OrderSearch[CNOMEPACI]'
 const fechar=page.locator('.fancybox-close-small:visible').first()
 if(await fechar.isVisible())await fechar.click()
 await page.locator('#filtrar').selectOption({value:campo})
 await page.locator('#busca').fill(nome)
 await Promise.all([
  page.waitForURL(u=>u.origin===origem&&u.pathname==='/pedidos/index'&&u.searchParams.get(campo)===nome,{waitUntil:'domcontentloaded',timeout:35000}),
  page.locator('#btnFiltrar').click()
 ])
 await validarPosto(page)
}
async function listar(page:Page){
 return page.evaluate(()=>{
  const linhas=Array.from(document.querySelectorAll('li[data-url]'),row=>{
   const ler=(s:string)=>row.querySelector<HTMLElement>(s)?.innerText.trim()||''
   return {nome:ler('.paciente'),nascimento:ler('.data-nasc'),data:ler('.data:not(.data-nasc)'),
    href:row.getAttribute('data-url')||'',pronto:!!row.querySelector('.mnemonicos span.pronto'),
    pendente:!!row.querySelector('.mnemonicos span:not(.pronto)')}
  })
  const proxima=document.querySelector<HTMLAnchorElement>('.pagination .next:not(.disabled) a, .pagination a[rel=next]')?.href
  return {linhas,proxima}
 })
}
export async function lerMedmaisP6(page:Page,acesso:AcessoPortal,p:PacientePortal,etapa:EtapaPortal,ctx:RevisaoPortal){
 const blocos=ctx.conferidos??=[],concluidos=ctx.concluidos??=new Set<string>()
 let pendentes=0,revisar=false
 const resultado=(estado:string)=>({estado,blocos,pendentes,revisar})
 if(!pacienteValido(p))return resultado('cabecalho')
 etapa('medmais')
 await entrar(page,acesso,!!ctx.entrada,etapa)
 etapa('pesquisa')
 const hoje=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Belem'}).format(new Date())
 const vistos=new Set<string>()
 let achou=false,divergente=false
 for(const nome of nomesPesquisaPacienteP6(p.nomeCompleto)){
  await pesquisar(page,nome)
  const paginas=new Set<string>()
  while(!paginas.has(page.url())){
   paginas.add(page.url())
   const {linhas,proxima}=await listar(page)
   let anteriores=true
   for(const linha of linhas){
    if(!confere(p,linha.nome,linha.nascimento)){divergente=true;continue}
    achou=true
    const date=iso(linha.data)
    if(!dataValida(date))throw Error('invalido')
    if(p.admissaoHospital&&date<p.admissaoHospital||!consultarDataLaboratorioP6(date,hoje,blocos))continue
    anteriores=false
    if(linha.pendente||!linha.pronto)pendentes++
    if(!linha.pronto)continue
    const url=urlPortal(linha.href,'/pedidos/view')
    const post=url.searchParams.get('CCODIPOST')||'',id=url.searchParams.get('CCODIPEDI')||''
    if(!/^\d+$/.test(post)||!/^\d+$/.test(id))throw Error('invalido')
    const chave='mp-p-'+hash(post+'|'+id)
    if(concluidos.has(chave)||vistos.has(chave))continue
    if(ctx.limite&&Date.now()>ctx.limite-30000){ctx.falhas.add('tempo');return resultado('parcial')}
    vistos.add(chave)
    etapa('pedido')
    const detalhe=await page.context().newPage()
    try{
     await abrir(detalhe,url.href)
     await validarPosto(detalhe)
     const campo=(s:string)=>detalhe.locator('.pedido-mobile-'+s+' .descricao').first().innerText()
     if(!confere(p,await campo('patient'),await campo('birth')))return resultado('cabecalho')
     const link=await detalhe.locator('a').filter({hasText:'Laudo Principal'}).first().getAttribute('href')
     if(!link)throw Error('ausente')
     const laudo=urlPortal(link,'/pedidos/download-laudo-s3')
     if(laudo.searchParams.get('CCODIPOST')!==post||laudo.searchParams.get('CCODIPEDI')!==id)return resultado('cabecalho')
     etapa('laudo')
     const leitura=lerPdfMedmaisP6(await baixar(detalhe,laudo.href),p,post+id,hoje)
     if(!leitura)return resultado('cabecalho')
     revisar||=leitura.revisar
     blocos.push(...leitura.blocos)
     concluidos.add(chave)
     await ctx.publicar?.()
    }catch{ctx.falhas.add(chave)}
    finally{await detalhe.close().catch(()=>{})}
   }
   if(!proxima||anteriores&&achou)break
   const url=paginaMedmaisP6(proxima,nome)
   if(ctx.limite&&Date.now()>ctx.limite-30000){ctx.falhas.add('tempo');break}
   await abrir(page,url.href)
   await validarPosto(page)
  }
  if(achou)break
 }
 etapa('medmais-concluido')
 return resultado(achou?'liberado':divergente?'cabecalho':'sem-exames')
}
