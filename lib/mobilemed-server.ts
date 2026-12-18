import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync} from 'node:fs'
import {mkdtemp,cp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {createBrotliDecompress} from 'node:zlib'
import type {Page} from 'playwright-core'
import {dataValida,extrairConclusao,normalizar,type PacientePortal,type Estudo,type UnidadeImagem} from './portal-imagem'

export const origem='https://laudos.mobilemed.com.br'
const unidades={'2694778':'HPSM GUAMA HUMBERTO MARADEI','2337339':'HPSM14 MARIO PINOTTI'}
export type AcessoPortal={usuario:string;senha:string}
type Linha={nome:string;nascimento:string;unidade:string;data:string;tipo:string}
export function conferirLinha(l:Linha,p:PacientePortal,cnes:UnidadeImagem,hoje:string){
 const data=l.data.trim().match(/^(\d{2})\/(\d{2})\/(\d{2}|\d{4})\s+([01]\d|2[0-3]):([0-5]\d)$/)
 const nasc=l.nascimento.match(/^Nascimento:\s*(\d{2})\/(\d{2})\/(\d{4})$/i)
 if(!data||!nasc||normalizar(l.unidade)!==unidades[cnes]||normalizar(l.nome)!==normalizar(p.nomeCompleto)||
   p.dataNascimento!==nasc[3]+'-'+nasc[2]+'-'+nasc[1])return null
 const dia=(data[3].length===2?'20':'')+data[3]+'-'+data[2]+'-'+data[1]
 const tipo=l.tipo.trim().replace(/\s+/g,' '),hora=data[4]+':'+data[5]
 if(!tipo||tipo.length>220||!dataValida(dia)||dia>hoje||Date.parse(hoje)-Date.parse(dia)>=30*86400000||
   (p.admissaoHospital&&(!dataValida(p.admissaoHospital)||dia<p.admissaoHospital)))return null
 const id='mm-'+createHash('sha256').update([cnes,dia,hora,normalizar(tipo)].join('|')).digest('hex').slice(0,24)
 return {id,tipo,data:dia,hora}
}
async function prepararBinario(pasta:string){
 const dir=await mkdtemp(join(tmpdir(),'leitor-'))
 const arquivo=join(dir,'chromium')
 try{
  await cp(join(pasta,'swiftshader'),dir,{recursive:true})
  await cp(join(pasta,'fonts'),join(dir,'fonts'),{recursive:true})
  await pipeline(createReadStream(join(pasta,'chromium.br')),createBrotliDecompress({chunkSize:2**21}),createWriteStream(arquivo,{mode:0o700,flags:'wx'}))
  return arquivo
 }catch(e){await rm(dir,{recursive:true,force:true});throw e}
}
let binario:Promise<string>|undefined
export type EtapaPortal=(codigo:string)=>void
export function falhaPortal(erro:unknown,etapa:string){
 // Nunca transmitir mensagens do navegador, pois podem conter dados da ficha.
 const texto=erro instanceof Error?erro.message:''
 const classe=['ambiguo','divergente','rotulo','ausente','vazio','invalido','semacao','campo','tipo','conta','origem','unidade','recusado','verificacao'].includes(texto)?texto:
  /strict mode violation/i.test(texto)?'multiplo':
  /execution context was destroyed|navigation interrupted|frame was detached/i.test(texto)?'navegacao':
  /invalid url/i.test(texto)?'endereco':
  /ERR_CONNECTION_TIMED_OUT|ETIMEDOUT/.test(texto)?'expirou':
  /ERR_CONNECTION_RESET|ECONNRESET/.test(texto)?'interrompida':
  /ERR_CONNECTION_REFUSED|ECONNREFUSED/.test(texto)?'recusada':
  /ERR_CONNECTION_CLOSED/.test(texto)?'encerrada':
  /ERR_BLOCKED_BY_CLIENT/.test(texto)?'externa':
  /cannot find module|cannot find package|module not found/i.test(texto)?'modulo':
  /error while loading shared libraries|libnss|libnspr|libatk|libX11/i.test(texto)?'biblioteca':
  /not a function|undefined is not|cannot read properties/i.test(texto)?'versao':
  /EACCES|EPERM|permission denied/i.test(texto)?'permissao':
  /ENOENT|input directory|does not exist/i.test(texto)?'arquivo':
  /ECONN|ERR_CONNECTION|net::ERR_FAILED/.test(texto)?'rede':
  /ERR_CERT|SSL_ERROR/i.test(texto)?'certificado':
  /ERR_NAME_NOT_RESOLVED/i.test(texto)?'dns':
  /timeout/i.test(texto)?'tempo':/closed|crash|SIGTRAP|SIGSEGV|exited/i.test(texto)?'fechado':
  /is not defined/i.test(texto)?'script':
  /unidade/i.test(texto)?'unidade':'erro'
 const local=process.env.VERCEL_REGION==='gru1'?'sp':process.env.VERCEL_REGION==='iad1'?'va':''
 return {erro:'portal',codigo:etapa+(local?'-'+local:'')+'-'+classe}
}
export async function abrirPortal(host:string,etapa:EtapaPortal=()=>{}){
 etapa('modulos')
 const carregar=process.getBuiltinModule('node:module').createRequire(process.cwd()+'/portal-runtime/index.cjs')
 etapa('playwright')
 const {chromium}=carregar('playwright-core') as typeof import('playwright-core')
 etapa('arquivos')
 const pasta=join(process.cwd(),'portal-runtime/node_modules/navegador')
 // Permite a execução dos testes diretamente após instalar as dependências.
 const preparar=()=>!process.env.VERCEL&&!existsSync(pasta)
  ? (carregar('@sparticuz/chromium') as typeof import('@sparticuz/chromium')).default.executablePath()
  : prepararBinario(pasta)
 const executablePath=await (binario??=preparar().catch(e=>{binario=undefined;throw e}))
 etapa('navegador')
 const env:Record<string,string>=Object.fromEntries(Object.entries(process.env).filter(([k,v])=>v&&['PATH','LD_LIBRARY_PATH','HOME','TMPDIR','FONTCONFIG_PATH','LANG','TZ','SSL_CERT_FILE','SSL_CERT_DIR'].includes(k))) as Record<string,string>
 if(process.env.VERCEL){
  env.LD_LIBRARY_PATH=[join(pasta,'al2023/lib'),env.LD_LIBRARY_PATH].filter(Boolean).join(':')
  env.FONTCONFIG_PATH=join(executablePath,'../fonts')
  env.HOME=join(executablePath,'..')
 }
 const browser=await chromium.launch({executablePath,env,headless:true,args:['--disable-webgl','--disable-gpu','--no-zygote','--disable-dev-shm-usage','--no-default-browser-check'],timeout:15000})
 try{
  etapa('sessao')
  const context=await browser.newContext({locale:'pt-BR',timezoneId:'America/Belem',viewport:{width:1920,height:1080},acceptDownloads:false,serviceWorkers:'block'})
  context.setDefaultTimeout(9000)
  await context.route('**/*',route=>{
   const u=new URL(route.request().url())
   const permitido=u.protocol==='https:'&&(u.hostname===host||(host==='laudos.mobilemed.com.br'&&u.hostname.endsWith('.mobilemed.com.br')))&&!u.port
   return permitido?route.continue():route.abort('blockedbyclient')
  })
  return {browser,page:await context.newPage()}
 }catch(e){await browser.close().catch(()=>{});throw e}
}
async function lerJanela(page:Page,alvo:ReturnType<Page['locator']>,p:PacientePortal){
 const popup=page.waitForEvent('popup',{timeout:2400}).catch(()=>null)
 const dialogo=page.locator('md-dialog.report-review:visible, .modal:visible:not(.ng-hide), [role=dialog]:visible:not(.ng-hide)').first()
 if(await dialogo.isVisible())throw Error('janela anterior')
 await alvo.click({timeout:2200})
 const nova=await Promise.race([popup,dialogo.waitFor({state:'visible',timeout:2500}).then(()=>null).catch(()=>popup)])
 const tela=nova||page
 try{
  if(nova)await nova.waitForLoadState('domcontentloaded',{timeout:4500})
  else await dialogo.waitFor({state:'visible',timeout:2200})
  const corpo=nova?nova.locator('body'):dialogo
  const impresso=corpo.locator('.content-modal-print .ng-binding:visible')
  if(!nova&&await corpo.evaluate(el=>el.matches('md-dialog.report-review'))){
   await impresso.first().waitFor({timeout:4000})
   if(await impresso.count()!==1)return ''
   const imp=impresso.first()
   await imp.getByText(/conclus[aã]o|impress[aã]o|opini[aã]o|hip[oó]tese diagn/i).first().waitFor({timeout:2000}).catch(()=>{})
   if(new URL(page.url()).origin!==origem)return ''
   return extrairConclusao(await imp.innerText())
  }
  const fontes=[corpo,corpo.frameLocator('iframe:visible').first().locator('body'),corpo.locator('textarea:visible').first()]
  for(const fonte of fontes){
   if(!await fonte.isVisible().catch(()=>false))continue
   const caixa=await fonte.evaluate(e=>e.tagName==='TEXTAREA')
   if(!caixa)await fonte.getByText(/conclus[aã]o|impress[aã]o|opini[aã]o|hip[oó]tese diagn/i).first().waitFor({timeout:2500}).catch(()=>{})
   if(tela.url()!=='about:blank'&&new URL(tela.url()).origin!==origem)continue
   const documento=caixa?await fonte.inputValue():await fonte.innerText({timeout:1500})
   const nome=documento.match(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/i)
   const nasc=documento.match(/(?:nascimento|d\.?n\.?)\s*:\s*(\d\d)\/(\d\d)\/(\d{4})/i)
   if(nome&&normalizar(nome[1]).split(/\s+(?:IDADE|SEXO|NASCIMENTO|DATA DE NASCIMENTO|REGISTRO)\s*:/)[0].trim()!==normalizar(p.nomeCompleto))return ''
   if(nasc&&nasc[3]+'-'+nasc[2]+'-'+nasc[1]!==p.dataNascimento)return ''
   const conclusao=extrairConclusao(documento)
   if(conclusao)return conclusao
  }
  return ''
 }finally{
  if(nova)await nova.close().catch(()=>{})
  else if(await dialogo.isVisible()){
   const fechar=dialogo.locator('button:visible:has(.fa-close), button.close:visible, [aria-label="Fechar"]:visible').first()
   if(await fechar.isVisible())await fechar.click({timeout:1200})
   else await page.keyboard.press('Escape')
   await dialogo.waitFor({state:'hidden',timeout:1500})
  }
 }
}
// Identificadores e senhas podem ser formatados ou mascarados pelo portal.
// O avanço da tela e a unidade autenticada validam o login. Não reler credenciais.
export async function preencherEntrada(campo:import('playwright-core').Locator,valor:string,tipo:'usuario'|'senha'|'nome'='usuario'){
 await campo.waitFor({state:'visible'})
 if(tipo!=='nome'){
  if(tipo==='senha'&&(await campo.getAttribute('type'))?.toLowerCase()!=='password')throw Error('tipo')
  await campo.click()
  await campo.fill(valor)
  await campo.dispatchEvent('change')
  await campo.press('Tab')
  return
 }
 // A pesquisa continua exigindo nome e nascimento na linha do resultado.
 await campo.fill(valor)
 await campo.page().waitForTimeout(350)
 if(normalizar(await campo.inputValue())!==normalizar(valor)){
  await campo.fill('')
  await campo.pressSequentially(valor,{delay:30})
 }
}
// Classificar avisos visíveis sem transmitir texto, credenciais ou dados clínicos.
export async function identificarErroLogin(page:Page,erro:unknown):Promise<never>{
 const aviso=await page.locator('body').innerText({timeout:900}).catch(()=>'')
 if(/senha incorreta|senha inválida|usuário ou senha inválid|login inválido|credenciais inválidas|usuário bloqueado|senha expirada/i.test(aviso))throw Error('recusado')
 if(/confirme que (?:você )?não é um robô|código de verificação|verificação em duas etapas/i.test(aviso))throw Error('verificacao')
 throw erro
}
export async function lerMobilemed(page:Page,acesso:AcessoPortal,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal=()=>{}){
 etapa('site')
 // A página de entrada mostra o formulário antes de ligar os eventos.
 // Observar apenas o tipo de falha, nunca a URL, os campos ou o corpo.
 let diagnostico='',chamadas=0,script=false
 page.once('pageerror',()=>{script=true})
 const observar=(req:import('playwright-core').Request)=>{
  if(['xhr','fetch'].includes(req.resourceType()))chamadas++
 }
 const falhou=(req:import('playwright-core').Request)=>{
  if(['xhr','fetch'].includes(req.resourceType()))diagnostico=req.failure()?.errorText||'net::ERR_FAILED'
 }
 const resposta=(r:import('playwright-core').Response)=>{
  if(!['xhr','fetch'].includes(r.request().resourceType()))return
  diagnostico=r.status()>=400?'http'+r.status():'retorno'
 }
 page.on('request',observar).on('requestfailed',falhou).on('response',resposta)
 await page.goto(origem+'/login?t='+Date.now(),{waitUntil:'load',timeout:18000})
 etapa('entrada')
 await page.waitForLoadState('networkidle',{timeout:2200}).catch(()=>{})
 const email=page.locator('input[type=email]:visible')
 await email.waitFor({timeout:15000})
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(acesso.usuario)){etapa('email');throw Error('conta')}
 etapa('email')
 const proximo=page.getByRole('button',{name:/^pr[oó]ximo$/i})
 const senha=page.locator('input[type=password]:visible')
 // O formulário só aciona a validação ao digitar. Não disparar change ou
 // forçar a saída do campo antes de a página reconhecer o endereço.
 const endereco=acesso.usuario.trim()
 const digitar=async()=>{
  if(new URL(page.url()).origin!==origem)throw Error('origem')
  await email.click()
  await email.press('ControlOrMeta+a')
  await email.press('Backspace')
  await email.pressSequentially(endereco,{delay:45})
  await page.waitForTimeout(450)
 }
 const validade=()=>email.evaluate(e=>{
  const input=e as HTMLInputElement
  return !input.value.trim()?'vazio':input.validity.typeMismatch||!input.validity.valid||input.classList.contains('ng-invalid')?'invalido':'ok'
 })
 await digitar()
 if(!await senha.isVisible()&&await validade()!=='ok'){
  await email.fill(endereco)
  await page.waitForTimeout(500)
 }
 etapa('proximo')
 try{
  if(!await senha.isVisible()){
   const situacao=await validade()
   if(situacao!=='ok')throw Error(situacao)
   chamadas=0
   diagnostico=''
   await proximo.click()
   etapa('senha')
   const avancou=await senha.waitFor({timeout:3000}).then(()=>true,()=>false)
   if(!avancou&&!chamadas&&!diagnostico&&await email.isVisible()&&await proximo.isVisible()){
    const aviso=await page.locator('body').innerText({timeout:1000})
    if(/inválido|incorreto|não encontrad|não cadastrad|verificaç[aã]o|captcha|rob[oô]|bloquead/i.test(aviso))throw Error('recusado')
    // Só recuperar um clique sem efeito. Nunca repetir requisição nem senha.
    if(await validade()!=='ok')await digitar()
    if(!chamadas&&!diagnostico&&!await senha.isVisible()&&await validade()==='ok'){
     await proximo.press('Enter')
    }
   }
   if(!avancou)await senha.waitFor({timeout:11000})
  }
 }catch(e){
  if(e instanceof Error&&['vazio','invalido','recusado','origem'].includes(e.message))throw e
  if(diagnostico.startsWith('net::'))throw Error(diagnostico)
  const avisos=await page.locator('body').innerText({timeout:1000}).catch(()=>'')
  etapa(diagnostico||(/captcha|rob[oô]/i.test(avisos)?'verificacao':/inválido|incorreto|não encontrado|não cadastrad/i.test(avisos)?'conta':chamadas?'servico':script?'pagina':'formulario'))
  if(!chamadas&&!diagnostico&&!script&&await email.isVisible()){
   const estado=await validade()
   throw Error(estado==='ok'?'semacao':estado)
  }
  throw e
 }finally{
  page.off('request',observar).off('requestfailed',falhou).off('response',resposta)
 }
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 etapa('preenchimento')
 await preencherEntrada(senha,acesso.senha,'senha')
 etapa('entrar')
 const entrar=page.getByRole('button',{name:/^(?:entrar|acessar|login)$/i})
 if(await entrar.count()===1)await entrar.click()
 else await senha.press('Enter')
 etapa('autenticacao')
 const campo=page.locator('input[id=nomePaciente]:visible')
 await campo.waitFor({timeout:15000}).catch(e=>identificarErroLogin(page,e))
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 etapa('unidade')
 const hospital=page.locator('table tbody tr .td-acoes').first()
 await hospital.waitFor({timeout:3000}).catch(()=>{})
 const titulos=await page.locator('table tbody tr img.img-circle[title]').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('title')||''))
 const contaConferida=titulos.some(t=>normalizar(t)===unidades[cnes])
 if(!contaConferida&&titulos.some(t=>Object.values(unidades).includes(normalizar(t))))throw Error('unidade')
 etapa('filtro')
 const periodo=page.locator('input[id="30d"]')
 if(await page.locator('label[for="30d"]').isVisible())await page.locator('label[for="30d"]').click()
 else if(await periodo.isVisible())await periodo.check()
 const dias=await periodo.isChecked().catch(()=>false)?30:await page.locator('input[id="7d"]').isChecked().catch(()=>false)?7:0
 await preencherEntrada(campo,p.nomeCompleto.trim(),'nome')
 const buscar=page.locator('button:visible:has(i.fa-search)')
 if(await buscar.count()===1)await buscar.click()
 else await campo.press('Enter')
 etapa('lista')
 const linhas=page.locator('table tbody tr:visible:has(td.td-acoes)')
 const vazia=page.getByText(/listagem vazia|nenhum (?:exame|registro|resultado)|n[aã]o (?:foram )?encontrad[oa]s? (?:exames|registros)/i).first()
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 const estudos:Estudo[]=[]
 const vistos=new Set<string>()
 let parcial=false,validouUnidade=contaConferida,homonimo=false
 const limite=Date.now()+9500
 do{
 etapa('estudos')
  const dados=await linhas.evaluateAll(trs=>trs.map(tr=>{
   const cells=Array.from((tr as HTMLTableRowElement).cells)
   const i=cells.findIndex(td=>/^Nascimento:/i.test(td.title.trim()))
   return {
    nascimento:cells[i]?.title.trim()||'',nome:cells[i+1]?.title||'',tipo:cells[i+2]?.title||cells[i+2]?.innerText||'',
    data:cells[i+3]?.title||'',unidade:tr.querySelector('img.img-circle[title]')?.getAttribute('title')||''
   }
  }))
  validouUnidade ||= dados.some(l=>normalizar(l.unidade)===unidades[cnes])
  const candidatos=dados.filter(l=>normalizar(l.nome)===normalizar(p.nomeCompleto))
  if(candidatos.length&&dados.every(l=>normalizar(l.nome).includes(normalizar(p.nomeCompleto)))){
   const correspondencias=candidatos.map(l=>({l,exame:conferirLinha(l,p,cnes,hoje)}))
   homonimo=correspondencias.some(({l})=>l.nascimento.replace(/^Nascimento:\s*/i,'').split('/').reverse().join('-')!==p.dataNascimento)
   for(const {l,exame} of correspondencias){
    if(!exame||vistos.has(exame.id))continue
    vistos.add(exame.id)
    if(correspondencias.filter(x=>x.exame?.id===exame.id).length!==1){parcial=true;continue}
    const item:Estudo={...exame,estado:'conferir'}
    estudos.push(item)
    const celula=(titulo:string)=>page.locator('td[title='+JSON.stringify(titulo)+']')
    const linha=linhas.filter({has:celula(l.nome)}).filter({has:celula(l.nascimento)}).filter({has:celula(l.data)})
     .filter({has:page.locator('img.img-circle[title='+JSON.stringify(l.unidade)+']')})
    if(await linha.count()!==1){parcial=true;continue}
    const assinado=linha.locator('span.assinado:visible').filter({hasText:/^\s*Assinado\s*$/i})
    const w=linha.locator('.td-acoes button:visible:has(i.fa-file-word-o:visible), .td-acoes a:visible:has(i.fa-file-word-o:visible)')
    if(!await assinado.count()){
     const status=await linha.locator('span.colors-prioridade:visible').allInnerTexts()
     if(status.some(t=>/^(aguardando(?: laudo| assinatura)?|pendente|sem laudo|em (?:laudo|digitação|análise)|não assinado)$/i.test(t.trim())))item.estado='pendente'
     else if(!await w.count()&&await linha.locator('.td-acoes:visible').count()===1&&status.some(t=>/^(realizado|recebido|disponível|aguardando médico|em fila|distribuído|aberto)$/i.test(t.trim())))item.estado='pendente'
     else parcial=true
     continue
    }
    if(Date.now()>limite+14000){parcial=true;continue}
    if(await w.count()!==1){parcial=true;continue}
    const conclusao=await lerJanela(page,w,p).catch(()=>'')
    if(conclusao){item.estado='liberado';item.conclusao=conclusao}
    else parcial=true
   }
   break
  }
  if(!dados.length&&await vazia.isVisible()&&Date.now()>limite-7400)break
  await page.waitForTimeout(300)
 }while(Date.now()<limite)
 if(!estudos.length&&Date.now()>=limite)parcial=true
 return {estudos,dias,parcial,validouUnidade,homonimo}
}
