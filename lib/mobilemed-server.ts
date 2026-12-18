import {descreverImagem} from './modalidade-imagem'
import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync} from 'node:fs'
import {mkdtemp,cp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {createBrotliDecompress} from 'node:zlib'
import type {Page,Frame,Locator} from 'playwright-core'
import {laudoProvisorio,textoParaAdicionar,dataValida,extrairConclusao,normalizar,type PacientePortal,type Estudo,type UnidadeImagem} from './portal-imagem'

export const origem='https://laudos.mobilemed.com.br'
const unidades={'2694778':'HPSM GUAMA HUMBERTO MARADEI','2337339':'HPSM14 MARIO PINOTTI'}
export type AcessoPortal={usuario:string;senha:string}
type Linha={identificador?:string;nome:string;nascimento:string;unidade:string;data:string;tipo:string}
export function conferirLinha(l:Linha,p:PacientePortal,cnes:UnidadeImagem,hoje:string){
 const data=l.data.trim().match(/^(\d{2})\/(\d{2})\/(\d{2}|\d{4})\s+([01]\d|2[0-3]):([0-5]\d)$/)
 const nasc=l.nascimento.match(/^Nascimento:\s*(\d{2})\/(\d{2})\/(\d{4})$/i)
 if(!data||!nasc||normalizar(l.unidade)!==unidades[cnes]||normalizar(l.nome)!==normalizar(p.nomeCompleto)||
   p.dataNascimento!==nasc[3]+'-'+nasc[2]+'-'+nasc[1])return null
 const dia=(data[3].length===2?'20':'')+data[3]+'-'+data[2]+'-'+data[1]
 const tipo=l.tipo.trim().replace(/\s+/g,' '),hora=data[4]+':'+data[5]
 if(!tipo||tipo.length>220||!dataValida(dia)||dia>hoje||Date.parse(hoje)-Date.parse(dia)>=30*86400000||
   (p.admissaoHospital&&(!dataValida(p.admissaoHospital)||dia<p.admissaoHospital)))return null
 const portal=l.identificador?.trim()
 const id=(portal?'mm-p-':'mm-')+createHash('sha256').update((portal?[cnes,portal]:[cnes,dia,hora,normalizar(tipo)]).join('|')).digest('hex').slice(0,24)
 return {id,tipo,data:dia,hora}
}
async function prepararBinario(pasta:string){
 const dir=await mkdtemp(join(tmpdir(),'leitor-'))
 const arquivo=join(dir,'chromium')
 try{
  await cp(join(pasta,'swiftshader'),dir,{recursive:true})
  await cp(join(pasta,'fonts'),join(dir,'fonts'),{recursive:true})
  // As fontes estão na pasta isolada do processo, não em /tmp/fonts.
  await writeFile(join(dir,'fonts','fonts.conf'),'<fontconfig><dir prefix="relative">fonts</dir><cachedir>'+join(dir,'cache')+'</cachedir></fontconfig>')
  await pipeline(createReadStream(join(pasta,'chromium.br')),createBrotliDecompress({chunkSize:2**21}),createWriteStream(arquivo,{mode:0o700,flags:'wx'}))
  return arquivo
 }catch(e){await rm(dir,{recursive:true,force:true});throw e}
}
let binario:Promise<string>|undefined
export type EtapaPortal=(codigo:string)=>void
export function falhaPortal(erro:unknown,etapa:string){
 // Nunca transmitir mensagens do navegador, pois podem conter dados da ficha.
 const texto=erro instanceof Error?erro.message:''
 const classe=['loginaberto','painel','semretorno','semcampo','limite','ambiguo','divergente','rotulo','ausente','vazio','invalido','semacao','campo','tipo','conta','origem','unidade','recusado','verificacao'].includes(texto)?texto:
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
async function lerJanela(page:Frame,abrir:()=>Promise<void>,p:PacientePortal,item:Estudo){
 const popup=page.page().waitForEvent('popup',{timeout:2400}).catch(()=>null)
 const dialogo=page.locator('md-dialog.report-review:visible, .modal:visible:not(.ng-hide), [role=dialog]:visible:not(.ng-hide)').first()
 if(await dialogo.isVisible())throw Error('janela anterior')
 await abrir()
 const nova=await Promise.race([popup,dialogo.waitFor({state:'visible',timeout:2500}).then(()=>null).catch(()=>popup)])
 const tela=nova||page
 try{
  if(nova)await nova.waitForLoadState('domcontentloaded',{timeout:4500})
  else await dialogo.waitFor({state:'visible',timeout:2200})
  const corpo=nova?nova.locator('body'):dialogo
  const impresso=corpo.locator('.content-modal-print:visible').first()
  if(!nova&&await corpo.evaluate(el=>el.matches('md-dialog.report-review'))){
   await impresso.waitFor({timeout:4000}).catch(()=>{})
  }
  const fontes=[impresso,corpo.locator('textarea:visible').first(),corpo.frameLocator('iframe:visible').first().locator('body'),corpo]
  for(const fonte of fontes){
   if(!await fonte.isVisible().catch(()=>false))continue
   const caixa=await fonte.evaluate(e=>e.tagName==='TEXTAREA')
   if(!caixa)await fonte.getByText(/achados|descri[cç][aã]o|t[eé]cnica|conclus[aã]o|impress[aã]o|opini[aã]o|hip[oó]tese diagn/i).first().waitFor({timeout:900}).catch(()=>{})
   if(tela.url()!=='about:blank'&&new URL(tela.url()).origin!==origem)continue
   const documento=(caixa?await fonte.inputValue():await fonte.innerText({timeout:1500})).trim()
   if(!documento)continue
   const nome=documento.match(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/i)
   const nasc=documento.match(/(?:nascimento|d\.?n\.?)\s*:\s*(\d\d)\/(\d\d)\/(\d{4})/i)
   if(nome&&normalizar(nome[1]).split(/\s+(?:IDADE|SEXO|NASCIMENTO|DATA DE NASCIMENTO|REGISTRO)\s*:/)[0].trim()!==normalizar(p.nomeCompleto))return ''
   if(nasc&&nasc[3]+'-'+nasc[2]+'-'+nasc[1]!==p.dataNascimento)return ''
   if(documento.length>=3&&(fonte===impresso||caixa||/achados|técnica|laudo|conclusão|impressão|análise|descrição|relatório/i.test(documento)||fonte===corpo&&documento.length>=25)){
    item.leitura=documento
    if(laudoProvisorio(documento)){
     item.motivo='Documento preliminar do portal. Apenas para leitura.'
     return ''
    }
    return extrairConclusao(documento)
   }
   const conclusao=extrairConclusao(documento)
   if(conclusao){item.leitura=documento;return conclusao}
  }
  return ''
 }finally{
  if(nova)await nova.close().catch(()=>{})
  else if(await dialogo.isVisible()){
   const fechar=dialogo.locator('button:visible:has(.fa-close), button.close:visible, [aria-label="Fechar"]:visible').first()
   if(await fechar.isVisible())await fechar.click({timeout:1200})
   else await page.page().keyboard.press('Escape')
   await dialogo.waitFor({state:'hidden',timeout:1500})
  }
 }
}
// O valor fica no campo da página autorizada. Nenhum texto do formulário
// ou dado do paciente é enviado nos diagnósticos.
export async function preencherEntrada(campo:Locator,valor:string,tipo:'usuario'|'senha'|'nome'='usuario'){
 await campo.waitFor({state:'visible'})
 const esperado=campo.page().url()
 const host=new URL(esperado).origin
 if(host!==origem&&host!=='https://dgs.shiftcloud.com.br')throw Error('origem')
 if(tipo==='senha'&&(await campo.getAttribute('type'))?.toLowerCase()!=='password')throw Error('tipo')
 await campo.click()
 await campo.fill(valor)
 await campo.evaluate((el,d)=>{
  if(location.origin!==d.host||!(el instanceof HTMLInputElement)||el.disabled||el.readOnly)throw Error('campo')
  if(d.tipo==='senha'&&el.type!=='password')throw Error('tipo')
  // A atualização do formulário pode recriar o campo logo após o fill.
  if(!el.value){
   el.value=d.valor
   el.dispatchEvent(new Event('input',{bubbles:true}))
  }
  if(d.tipo!=='nome')el.dispatchEvent(new Event('change',{bubbles:true}))
 },{host,valor,tipo})
 if(tipo==='nome')await campo.page().waitForTimeout(300)
}

export function avisoDeLogin(texto:string){
 const t=normalizar(texto)
 if(/SENHA (?:INCORRETA|INVALIDA|EXPIRADA)|USUARIO (?:E|OU) SENHA (?:INCORRET|INVALID)|LOGIN INVALIDO|CREDENCIAIS INVALIDAS|USUARIO BLOQUEADO|ACESSO NEGADO|USUARIO NAO ENCONTRADO/.test(t))return 'recusado'
 if(/CONFIRME QUE (?:VOCE )?NAO E UM ROBO|CODIGO DE VERIFICACAO|VERIFICACAO EM DUAS ETAPAS|DIGITE O CODIGO DE SEGURANCA/.test(t))return 'verificacao'
 if(/EXCESSO DE TENTATIVAS|MUITAS TENTATIVAS/.test(t))return 'limite'
 return ''
}

// A próxima tela pode abrir na própria janela, em outra aba ou num quadro.
// Só aceitar conteúdo da origem do portal que iniciou a sessão.
export async function aguardarPainel(inicio:Page,host:string,localizar:(f:Frame)=>Locator,ms=24000):Promise<Frame>{
 const ctx=inicio.context()
 const fim=Date.now()+ms
 let estado='semretorno'
 while(Date.now()<fim){
  let formulario=false,painel=false,recusa=''
  for(const janela of ctx.pages().reverse()){
   if(janela.isClosed()||!janela.url().startsWith(host+'/'))continue
   for(const quadro of janela.frames()){
    if(!quadro.url().startsWith(host+'/')||quadro.isDetached())continue
    if(await localizar(quadro).first().isVisible().catch(()=>false))return quadro
    const login=await quadro.locator('input[type=password]:visible').first().isVisible().catch(()=>false)
    if(login){
     formulario=true
     recusa=recusa||avisoDeLogin(await quadro.locator('body').innerText({timeout:500}).catch(()=>''))
    }else if(await quadro.locator('[id=nomeUsuario]:visible,td.td-acoes:visible,[id=a_41]:visible').first().isVisible().catch(()=>false))painel=true
   }
  }
  if(recusa)throw Error(recusa)
  estado=painel?'painel':formulario?'loginaberto':'semretorno'
  await new Promise(resolve=>setTimeout(resolve,300))
 }
 throw Error(estado)
}
export async function lerMobilemed(page:Page,acesso:AcessoPortal,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal=()=>{},estudos:Estudo[]=[],concluidos=new Set<string>()){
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
 // Enviar o e-mail da unidade diretamente ao campo. A confirmação é o
 // aparecimento da senha, sem depender de reler o valor do formulário.
 const endereco=acesso.usuario.trim()
 await email.fill(endereco)
 etapa('proximo')
 try{
  if(!await senha.isVisible()){
   chamadas=0
   diagnostico=''
   await proximo.click()
   etapa('senha')
   const avancou=await senha.waitFor({timeout:3500}).then(()=>true,()=>false)
   if(!avancou&&!chamadas&&!diagnostico&&await email.isVisible()&&await proximo.isVisible()){
    const aviso=await page.locator('body').innerText({timeout:1000})
    if(/inválido|incorreto|não encontrad|não cadastrad|verificaç[aã]o|captcha|rob[oô]|bloquead/i.test(aviso))throw Error('recusado')
    if(new URL(page.url()).origin!==origem)throw Error('origem')
    // Se a tela foi reconstruída sem iniciar requisição, atualizar o controle
    // já montado e avisar o formulário pelos eventos nativos de edição.
    await email.evaluate((el,args)=>{
     if(location.origin!==args.origem||!(el instanceof HTMLInputElement)||el.type!=='email'||el.disabled||el.readOnly)throw Error('campo')
     el.focus()
     el.value=args.endereco
     el.dispatchEvent(new Event('input',{bubbles:true}))
     el.dispatchEvent(new Event('change',{bubbles:true}))
    },{origem,endereco})
    if(!chamadas&&!diagnostico&&!await senha.isVisible()&&await proximo.isVisible())await proximo.click()
   }
   if(!avancou)await senha.waitFor({timeout:11000})
  }
 }catch(e){
  if(e instanceof Error&&['recusado','origem'].includes(e.message))throw e
  if(diagnostico.startsWith('net::'))throw Error(diagnostico)
  const avisos=await page.locator('body').innerText({timeout:1000}).catch(()=>'')
  etapa(diagnostico||(/captcha|rob[oô]/i.test(avisos)?'verificacao':/inválido|incorreto|não encontrado|não cadastrad/i.test(avisos)?'conta':chamadas?'servico':script?'pagina':'formulario'))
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
 const buscaImagem=(f:Frame)=>f.locator('input[id=nomePaciente]:visible,input[name=nomePaciente]:visible,input[placeholder="Nome do paciente" i]:visible')
 const tela=await aguardarPainel(page,origem,buscaImagem)
 const campo=buscaImagem(tela).first()
 if(new URL(tela.url()).origin!==origem)throw Error('origem')
 etapa('unidade')
 const hospital=tela.locator('table tbody tr .td-acoes').first()
 await hospital.waitFor({timeout:3000}).catch(()=>{})
 const titulos=await tela.locator('table tbody tr img.img-circle[title]').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('title')||''))
 const contaConferida=titulos.some(t=>normalizar(t)===unidades[cnes])
 if(!contaConferida&&titulos.some(t=>Object.values(unidades).includes(normalizar(t))))throw Error('unidade')
 etapa('filtro')
 const periodo=tela.locator('input[id="30d"]')
 if(await tela.locator('label[for="30d"]').isVisible())await tela.locator('label[for="30d"]').click()
 else if(await periodo.isVisible())await periodo.check()
 const dias=await periodo.isChecked().catch(()=>false)?30:await tela.locator('input[id="7d"]').isChecked().catch(()=>false)?7:0
 await preencherEntrada(campo,p.nomeCompleto.trim(),'nome')
 const buscar=tela.locator('button:visible:has(i.fa-search)')
 if(await buscar.count()===1)await buscar.click()
 else await campo.press('Enter')
 etapa('lista')
 const linhas=tela.locator('table tbody tr:visible:has(td.td-acoes)')
 const vazia=tela.getByText(/listagem vazia|nenhum (?:exame|registro|resultado)|n[aã]o (?:foram )?encontrad[oa]s? (?:exames|registros)/i).first()
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 let listaConfirmada=false,retomar=false,retomados=0
 const lidos=new Set<string>()

 let parcial=false,validouUnidade=contaConferida,homonimo=false
 const limite=Date.now()+9500
 do{
 etapa('estudos')
  if(await tela.locator('[aria-busy=true]:visible, .loading:visible').count()){await tela.waitForTimeout(300);continue}
  const dados=await linhas.evaluateAll(trs=>trs.map(tr=>{
   const cells=Array.from((tr as HTMLTableRowElement).cells)
   const i=cells.findIndex(td=>/^Nascimento:/i.test(td.title.trim()))
   const colunas=Array.from(tr.closest('table')?.querySelectorAll('thead tr:last-child th')||[])
   const campoId=colunas.findIndex(c=>/^(?:id (?:do )?(?:estudo|exame)|c[oó]digo (?:do )?(?:estudo|exame)|study (?:instance )?uid|accession(?: number)?|n[º°.]? (?:do )?exame)$/i.test(c.textContent?.trim()||''))
   const identificador=['data-exame-id','data-id-exame','data-exam-id','data-study-id','data-id-estudo','data-study-uid','data-study-instance-uid','data-accession-number','data-id'].map(k=>(tr.getAttribute(k)||(k!=='data-id'&&tr.querySelector('['+k+']')?.getAttribute(k))||'').trim()).find(Boolean)||cells[campoId]?.innerText.trim()||''
   const indicadores=cells.flatMap((td,indice)=>{
    if(indice===i||indice===i+1||indice===i+3||td.classList.contains('td-acoes'))return []
    const valores=[td.title,td.innerText,...Array.from(td.querySelectorAll('[title],[aria-label],[alt],[data-original-title]')).flatMap(n=>['title','aria-label','alt','data-original-title'].map(k=>n.getAttribute(k)||''))]
    const rotulo=colunas[indice]?.textContent||''
    if(/contraste/i.test(rotulo))valores.push('Contraste: '+td.innerText.trim())
    return valores.filter(t=>t&&t.length<220)
   })
   return {indicadores,identificador,
    nascimento:cells[i]?.title.trim()||'',nome:cells[i+1]?.title||'',tipo:cells[i+2]?.title||cells[i+2]?.innerText||'',
    data:cells[i+3]?.title||'',unidade:tr.querySelector('img.img-circle[title]')?.getAttribute('title')||''
   }
  }))
  validouUnidade ||= dados.some(l=>normalizar(l.unidade)===unidades[cnes])
  const candidatos=dados.filter(l=>normalizar(l.nome)===normalizar(p.nomeCompleto))
  if(candidatos.length&&dados.every(l=>normalizar(l.nome).includes(normalizar(p.nomeCompleto)))){
   listaConfirmada=true
   const correspondencias=candidatos.map(l=>({l,exame:conferirLinha(l,p,cnes,hoje)}))
   homonimo=correspondencias.some(({l})=>l.nascimento.replace(/^Nascimento:\s*/i,'').split('/').reverse().join('-')!==p.dataNascimento)
   const datas=new Set([...new Set(correspondencias.flatMap(x=>x.exame?[x.exame.data]:[]))].sort().reverse().slice(0,5))
   correspondencias.sort((a,b)=>(b.exame?.data||'').localeCompare(a.exame?.data||''))
   for(const {l,exame} of correspondencias){
    if(exame&&!datas.has(exame.data))continue
    if(!exame)continue
    const tipo=descreverImagem(exame.tipo,l.indicadores)
    const mesmoId=correspondencias.filter(x=>x.exame?.id===exame.id)
    const iguais=mesmoId.filter(x=>x.exame?.hora===exame.hora&&x.exame?.data===exame.data&&normalizar(x.exame.tipo)===normalizar(exame.tipo))
    const mesmas=iguais.length,sequencia=iguais.findIndex(x=>x.l===l)
    const idLinha=mesmoId.length===1?exame.id:exame.id+'-'+createHash('sha256').update([exame.data,exame.hora,normalizar(exame.tipo),sequencia].join('|')).digest('hex').slice(0,12)
    if(mesmas===1&&l.identificador&&concluidos.has(idLinha)){retomados++;continue}
    const base:Estudo={...exame,id:idLinha,tipo,estado:'conferir',referencia:mesmas>1?'Exame '+(sequencia+1)+' de '+mesmas:undefined}
    if(mesmas>1){
     estudos.push({...base,motivo:'Há registros indistinguíveis no portal. Confira o exame antes de adicionar.'})
     parcial=true;continue
    }
    // A grade pode ser redesenhada ao fechar um laudo. Reencontrar o
    // procedimento e acionar seu W na mesma leitura do DOM, sem guardar posição.
    const obter=async(documento=-1,total=0)=>{
     for(let tentativa=0;tentativa<3;tentativa++){
      if(!tela.url().startsWith(origem+'/'))throw Error('origem')
      const atual=await linhas.evaluateAll((trs,ref)=>{
       const limpar=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase()
       const visivel=(e:HTMLElement)=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'
       const correspondentes=trs.filter(tr=>{
        const cells=Array.from((tr as HTMLTableRowElement).cells)
        const i=cells.findIndex(td=>/^Nascimento:/i.test(td.title.trim()))
        if(i<0||!cells[i+3])return false
        const colunas=Array.from(tr.closest('table')?.querySelectorAll('thead tr:last-child th')||[])
        const campoId=colunas.findIndex(c=>/^(?:id (?:do )?(?:estudo|exame)|c[oó]digo (?:do )?(?:estudo|exame)|study (?:instance )?uid|accession(?: number)?|n[º°.]? (?:do )?exame)$/i.test(c.textContent?.trim()||''))
        const identificador=['data-exame-id','data-id-exame','data-exam-id','data-study-id','data-id-estudo','data-study-uid','data-study-instance-uid','data-accession-number','data-id'].map(k=>(tr.getAttribute(k)||(k!=='data-id'&&tr.querySelector('['+k+']')?.getAttribute(k))||'').trim()).find(Boolean)||cells[campoId]?.innerText.trim()||''
        if(ref.identificador!==identificador)return false
        const unidade=tr.querySelector('img.img-circle[title]')?.getAttribute('title')||''
        return limpar(cells[i+1].title)===limpar(ref.nome)&&limpar(cells[i].title)===limpar(ref.nascimento)
         &&limpar(cells[i+3].title)===limpar(ref.data)&&limpar(unidade)===limpar(ref.unidade)
         &&limpar(cells[i+2].title||cells[i+2].innerText)===limpar(ref.tipo)
       })
       if(correspondentes.length!==1)return null
       const tr=correspondentes[0]
       if(!tr)return null
       const status=Array.from(tr.querySelectorAll<HTMLElement>('span.assinado,span.colors-prioridade,.status,[data-status],td')).filter(visivel).flatMap(e=>[e.innerText.trim(),e.title,e.getAttribute('data-status')||''])
       const icones=Array.from(tr.querySelectorAll<HTMLElement>('.td-acoes .fa-file-word-o,.td-acoes .fa-file-word'))
       const alvos=Array.from(new Set(icones.map(e=>e.closest<HTMLElement>('button,a,[role=button]')||e).filter(visivel)))
       const botoes=alvos.length?alvos:Array.from(tr.querySelectorAll<HTMLElement>('.td-acoes button,.td-acoes a,.td-acoes [role=button]')).filter(e=>visivel(e)&&/visualizar (?:impressao|laudo)/i.test(limpar([e.title,e.getAttribute('aria-label'),e.getAttribute('data-original-title')].join(' '))))
       if(ref.documento>=0){
        const w=botoes[ref.documento]
        if(!w||ref.total!==botoes.length||!w.isConnected||w.matches(':disabled,[aria-disabled=true]'))return null
        w.click()
       }
       return {status,quantidade:botoes.length}
      },{nome:l.nome,nascimento:l.nascimento,unidade:l.unidade,data:l.data,tipo:l.tipo,identificador:l.identificador,documento,total})
      if(atual)return atual
      await tela.waitForTimeout(300)
     }
     return null
    }
    const alvo=await obter().catch(e=>{if(e instanceof Error&&e.message==='origem')throw e;return null})
    if(!alvo){
     retomar=true
     estudos.push({...base,motivo:'O portal não manteve este exame na lista após a atualização.'})
     parcial=true;continue
    }
    const {status,quantidade}=alvo
    const assinado=status.some(t=>/^(?:(?:laudo|resultado) )?(?:assinado|liberado|finalizado|definitivo|final)$/i.test(t.trim()))
    const preliminar=status.some(laudoProvisorio)
    const pendente=status.some(t=>/^(aguardando(?: laudo| assinatura)?|pendente|sem laudo|em (?:laudo|digitação|análise)|não assinado)$/i.test(t.trim()))
    if(!quantidade){
     if(!assinado&&pendente)estudos.push({...base,estado:'pendente'})
     else{retomar=true;estudos.push({...base,motivo:'O portal não mostrou um laudo legível nem confirmou a pendência.'});parcial=true}
     continue
    }
    for(let d=0;d<quantidade;d++){
     const item:Estudo={...base,id:d?idLinha+'-d'+(d+1):idLinha,referencia:[base.referencia,quantidade>1?'Documento '+(d+1)+' de '+quantidade:''].filter(Boolean).join(' · ')}
     estudos.push(item)
     if(Date.now()>limite+26000){retomar=true;item.motivo='O tempo da consulta terminou antes de abrir este laudo.';parcial=true;break}
     item.motivo='O portal não retornou o texto da janela do laudo.'
     const conclusao=await lerJanela(tela,async()=>{
      if(!await obter(d,quantidade)){
       item.motivo='O botão do laudo não ficou disponível para este exame.'
       throw Error('semacao')
      }
     },p,item).catch(()=>'')
     if(item.leitura){
      item.tipo=descreverImagem(exame.tipo,l.indicadores,item.leitura)
      const final=assinado||/\b(?:LAUDO (?:FINAL|DEFINITIVO|LIBERADO|ASSINADO)|ASSINAD[OA] (?:DIGITALMENTE|ELETRONICAMENTE|POR|EM)|DATA DE (?:ASSINATURA|LIBERACAO)\s*:\s*\d{2}[/.-]\d{2}[/.-]\d{4})\b/.test(normalizar(item.leitura))
      if(preliminar||laudoProvisorio(item.leitura)||pendente){
       item.motivo='Documento preliminar do portal. Apenas para leitura.'
      }else if(final){
       item.motivo='';item.estado='liberado'
       if(conclusao)item.conclusao=conclusao
       const legivel=textoParaAdicionar(item)
       if(!legivel){item.estado='conferir';item.motivo='Não foi possível ler o texto do laudo final.';parcial=true}
       else if(l.identificador&&quantidade===1)lidos.add(idLinha)
       else if(!l.identificador||quantidade>1){
        const sufixo=createHash('sha256').update([idLinha,normalizar(legivel)].join('|')).digest('hex').slice(0,24)
        item.id=(l.identificador?'mm-p-':'mm-r-')+sufixo+(quantidade>1?'-'+(d+1):'')
       }
      }else{item.motivo='Confira a leitura. O portal não identificou o documento como final.';parcial=true}
     }else if(pendente)item.estado='pendente'
     else{parcial=true;retomar=true}
    }
   }
   break
  }
  if(!dados.length&&await vazia.isVisible()&&Date.now()>limite-7400){listaConfirmada=true;break}
  await tela.waitForTimeout(300)
 }while(Date.now()<limite)
 if(!listaConfirmada)parcial=true
 return {estudos,dias,parcial,validouUnidade,homonimo:homonimo&&!estudos.length&&!retomados,listaIncompleta:!listaConfirmada,concluidos:[...lidos],retomados,retomar:retomar||!listaConfirmada}
}


// Uma nova busca da mesma aba pode interromper a anterior mesmo quando o
// proxy não retransmite o cancelamento. Uma aba diferente aguarda sua vez.
export function controleDeConsultas(){
 const ativos=new Map<string,{aba:string;encerrar:()=>void}>()
 return (chave:string,id:unknown,signal:AbortSignal)=>{
  const aba=typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)?id:''
  const anterior=ativos.get(chave)
  if(anterior&&(!aba||anterior.aba!==aba))return
  anterior?.encerrar()
  let encerrada=false,fechar:(()=>void)|undefined
  const encerrar=()=>{
   if(encerrada)return
   encerrada=true
   if(ativos.get(chave)?.encerrar===encerrar)ativos.delete(chave)
   signal.removeEventListener('abort',encerrar)
   clearTimeout(timer)
   fechar?.()
  }
  const timer=setTimeout(encerrar,72000)
  ativos.set(chave,{aba,encerrar})
  signal.addEventListener('abort',encerrar,{once:true})
  if(signal.aborted)encerrar()
  return {encerrar,interrompida:()=>encerrada,vincular(fn:()=>void){if(encerrada)fn();else fechar=fn}}
 }
}
