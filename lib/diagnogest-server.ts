import {createHash} from 'node:crypto'
import type {Page} from 'playwright-core'
import {normalizar,dataValida,type PacientePortal,type UnidadeImagem} from './portal-imagem'
import {identificarErroLogin,preencherEntrada,type AcessoPortal,type EtapaPortal} from './mobilemed-server'
import {lerLaboratorioLocalP6} from './importacao-laboratorio-local-p6'
import {textoResumoLabGasoP6,temResultadosLabGasoP6} from './laboratorio-gasometria-p6'

export const urlDiagnogest='https://dgs.shiftcloud.com.br/shift/lis/diagnogest/elis/s01.iu.web.Login.cls'
const origem=new URL(urlDiagnogest).origin
const dataBR=(s:string)=>s.split('-').reverse().join('/')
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
async function conferirContaLab(page:Page,cnes:UnidadeImagem,usuario:string){
 const cabecalho=page.locator('[id=nomeUsuario]:visible,[id=nomeUnidade]:visible,[id=nomeConvenio]:visible,[id=nomeInstituicao]:visible,[id=nomeEmpresa]:visible,[id=nomeHospital]:visible')
 const login=rotuloLab(usuario)
 const limite=Date.now()+6000
 let estado='ausente'
 do{
  if(new URL(page.url()).origin!==origem)throw Error('origem')
  const campos=await cabecalho.evaluateAll(els=>els.map(el=>{
   const e=el as HTMLElement
   const dados=[e.innerText,e.textContent,e.title,e.getAttribute('aria-label'),e.getAttribute('data-original-title')]
   if(e instanceof HTMLInputElement&&e.type!=='password')dados.push(e.value)
   for(const filho of e.querySelectorAll<HTMLElement>('[title],[aria-label]'))dados.push(filho.title,filho.getAttribute('aria-label'))
   return {conta:e.id==='nomeUsuario',dados:dados.filter((v):v is string=>!!v?.trim())}
  }))
  const hospital=identificarUnidade(campos.flatMap(c=>c.dados).join(' '))
  if(hospital==='ambiguo')throw Error('ambiguo')
  if(hospital&&hospital!==cnes)throw Error('divergente')
  if(hospital===cnes)return
  // Quando o cabeçalho mostra só o login, exigir correspondência exata com a
  // conta exclusiva desta unidade, sem aceitar coincidências parciais.
  const usuarioVisivel=campos.some(c=>c.conta&&c.dados.some(v=>rotuloLab(v).replace(/^(?:USUARIO|LOGIN|ACESSO) /,'')===login))
  const outra=process.env[cnes==='2694778'?'ECLINIC_LAB_PINOTTI_USUARIO':'ECLINIC_LAB_GUAMA_USUARIO']
  if(login&&usuarioVisivel&&outra&&rotuloLab(outra)!==login&&await page.locator('[id=a_41]:visible,input[id=input_97]:visible').count())return
  estado=campos.some(c=>c.dados.length)?'rotulo':'ausente'
  await page.waitForTimeout(250)
 }while(Date.now()<limite)
 throw Error(estado)
}
export function resumirDiagnogest(texto:string,p:PacientePortal,hoje:string){
 const nome=texto.match(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/i)
 const nasc=texto.match(/(?:nascimento|data nasc\.?|d\.?n\.?)\s*:\s*(\d\d\/\d\d\/\d{4})/i)
 if(!nome||normalizar(nome[1])!==normalizar(p.nomeCompleto)||!nasc||nasc[1]!==dataBR(p.dataNascimento))return []
 if(!/(?:data (?:da |de )?)?coleta\s*:?\s*\d{2}\/\d{2}\/\d{4}/i.test(texto)||/\b(?:rascunho|preliminar|não liberado)\b/i.test(texto))return []
 const conteudo=texto.slice(nome.index).trim()
 if(Array.from(conteudo.matchAll(/(?:^|\n)\s*(?:paciente|nome(?: do paciente)?)\s*:[ \t]*([^\n]+)/gi)).some(m=>normalizar(m[1])!==normalizar(p.nomeCompleto)))return []
 if(Array.from(conteudo.matchAll(/(?:nascimento|data nasc\.?|d\.?n\.?)\s*:\s*(\d\d\/\d\d\/\d{4})/gi)).some(m=>m[1]!==dataBR(p.dataNascimento)))return []
 const limpo=conteudo.split(/\r?\n/).filter(l=>!/(?:paciente|nome|nasc(?:imento)?\.?|prontu[aá]rio|endere[cç]o|solicitante|documento|respons[aá]vel|cpf|rg|assinatura|pedido|telefone|conv[eê]nio)\s*:/i.test(l)).join('\n')
 const {blocos}=lerLaboratorioLocalP6(limpo)
 return blocos.filter(b=>dataValida(b.date)&&b.date<=hoje&&(!p.admissaoHospital||b.date>=p.admissaoHospital)&&temResultadosLabGasoP6(b)&&texto.includes(dataBR(b.date))).map(b=>{
  const text=textoResumoLabGasoP6(b,true)
  const id='dg-'+createHash('sha256').update(text).digest('hex').slice(0,24)
  return {id,text,date:b.date,horaColeta:b.horaColeta,values:b.values,rotulos:b.rotulos,pendencias:b.pendencias,
   gasometrias:b.gasometrias?.map((g,i)=>({...g,id:id+'-g'+i}))}
 })
}
export function lerLaudoShift(cabecalho:string,grupos:string[][][],p:PacientePortal,hoje:string){
 const nome=cabecalho.match(/(?:^|\n)\s*Paciente\s*:\s*([^\n]+)/i)?.[1]||''
 const nasc=cabecalho.match(/(?:^|\n)\s*(?:D\.\s*|Data de )?Nascimento\s*:\s*(\d\d\/\d\d\/\d{4})/i)?.[1]
 if(normalizar(nome)!==normalizar(p.nomeCompleto)||!nasc||nasc!==dataBR(p.dataNascimento))return {blocos:[],estado:'identidade'}
 const exames:string[]=[]
 let pendentes=0,incompletos=0
 for(const grupo of grupos){
  const linhas=grupo.map(l=>l.map(c=>c.replace(/\s+/g,' ').trim()).filter(Boolean)).filter(l=>l.length)
  const titulo=linhas[0]?.[0]
  const coleta=linhas.flat().findIndex(t=>/^coleta[.:\s]*$/i.test(t))
  const campos=linhas.flat()
  const data=coleta>=0&&campos[coleta+1]?.match(/^(\d\d\/\d\d\/\d{4})(?:\s*-?\s*(\d\d:\d\d))?/)
  const liberacao=campos.findIndex(t=>/^libera[cç][aã]o[.:\s]*$/i.test(t))
  if(campos.some(t=>/^(?:pendente|a liberar|em processamento|aguardando liberação)$/i.test(t))){pendentes++;continue}
  if(!titulo||!data||liberacao<0||!/^\d\d\/\d\d\/\d{4}/.test(campos[liberacao+1]||'')){incompletos++;continue}
  const partes=[titulo,'Coleta: '+data[1]+(data[2]?' '+data[2]:'')]
  for(const [rotulo,...valores] of linhas.slice(1)){
   if(/^(?:material|m[eé]todo|coleta|liberação|assinatura|responsável|liberad[oa]|valores? de refer[eê]ncia|resultados? anteriores|histórico|observação|nota)\b/i.test(rotulo))continue
   if(!valores.length&&/^(?:eritrograma|leucograma|plaquetograma)$/i.test(rotulo))continue
   if(!valores.length||!valores[0]||/^(?:valores? de refer[eê]ncia|refer[eê]ncia|resultado anterior)/i.test(valores[0]))continue
   const unidade=valores[1]&&/^(?:%|[µμa-zA-Z]+\/[a-zA-Z0-9³²]+|mm³|s|segundos|fL|pg|UI|milhões\/mm³)$/i.test(valores[1])?valores[1]:''
   partes.push(rotulo.replace(/[.:\s]+$/,'')+': '+valores[0]+(unidade?' '+unidade:''))
  }
  if(partes.length>2)exames.push(partes.join('\n'))
  else incompletos++
 }
 const blocos=exames.length?resumirDiagnogest('Paciente: '+nome+'\nNascimento: '+nasc+'\n'+exames.join('\n'),p,hoje):[]
 return {blocos,estado:blocos.length?'liberado':pendentes&&!incompletos?'pendente':'conferir',pendentes,incompletos}
}
export async function lerDiagnogest(page:Page,acesso:AcessoPortal,p:PacientePortal,cnes:UnidadeImagem,etapa:EtapaPortal=()=>{}){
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
 const conta=page.locator('[id=nomeUsuario]:visible')
 await conta.first().waitFor({timeout:16000}).catch(e=>identificarErroLogin(page,e))
 etapa('unidade')
 if(new URL(page.url()).origin!==origem)throw Error('origem')
 await conferirContaLab(page,cnes,acesso.usuario)
 etapa('filtro')
 const campo=page.locator('input[id=input_97]:visible')
 if(!await campo.isVisible())await page.locator('[id=a_41]:visible').filter({hasText:/^Paciente$/i}).click()
 await preencherEntrada(campo,p.nomeCompleto.trim(),'nome')
 await campo.press('Enter')
 etapa('lista')
 const tabela=page.locator('table:visible').filter({has:page.locator('th').filter({hasText:/data nasc/i})}).last()
 const vazio=page.getByText('Nada encontrado',{exact:true}).first()
 await tabela.or(vazio).first().waitFor()
 const linhas=page.locator('tr:visible').filter({has:page.getByText(dataBR(p.dataNascimento),{exact:true})})
 await linhas.first().or(vazio).first().waitFor({timeout:6500}).catch(()=>{})
 if(await vazio.isVisible()&&!await linhas.count())return {blocos:[],estado:'sem-exames'}
 const exatos=[]
 for(const linha of await linhas.all()){
  const campos=await linha.locator(':scope > td').allInnerTexts()
  const i=campos.findIndex(t=>normalizar(t)===normalizar(p.nomeCompleto))
  if(i>=0&&campos[i+1]?.trim()===dataBR(p.dataNascimento))exatos.push(linha.locator(':scope > td').nth(i))
 }
 if(exatos.length!==1)return {blocos:[],estado:'identidade'}
 etapa('cadastro')
 await exatos[0].click()
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 const ultimo=page.locator('[id=control_54]:visible').filter({hasText:/^[ÚU]ltimo resultado$/i}).or(page.getByRole('button',{name:/^[ÚU]ltimo resultado$/i})).first()
 const laudo=page.locator('.scrollHzProcedimento:visible')
 const ver=page.getByRole('button',{name:/^visualizar resultados?$/i}).or(page.getByRole('link',{name:/^visualizar resultados?$/i}))
 const pendente=page.getByText(/^(aguardando resultado|resultado pendente|em processamento|pendente|aguardando liberação|sem resultado|resultado ainda não disponível|nenhum resultado liberado)$/i)
 const pedido=page.getByText(/^(?:pedido|atendimento|amostra)\s*[:#-]?\s*\d{3,}/i)
 await ultimo.or(ver).or(pendente).first().waitFor({timeout:7000}).catch(()=>{})
 if(await ultimo.isVisible()&&await ultimo.isEnabled()){
  const ficha=await page.locator('body').innerText()
  if(!normalizar(ficha).includes(normalizar(p.nomeCompleto))||!ficha.includes(dataBR(p.dataNascimento)))return {blocos:[],estado:'identidade'}
 etapa('resultado')
  await ultimo.click()
  await laudo.first().waitFor({state:'visible',timeout:8500}).catch(()=>{})
  if(await laudo.count()){
   await laudo.first().locator('.estiloLinha').first().waitFor()
   const texto=await page.locator('body').innerText()
   const cabecalho=texto.split(/imprimir laudo/i).at(-1)?.slice(0,900)||''
 etapa('resumo')
   const grupos=await laudo.evaluateAll(gs=>gs.map(g=>Array.from(g.querySelectorAll('.estiloLinha')).map(l=>Array.from(l.querySelectorAll<HTMLElement>('.estiloCampo')).map(c=>c.innerText))))
   return lerLaudoShift(cabecalho,grupos,p,hoje)
  }
 }
 if(await ver.count()!==1||!await ver.isEnabled()){
  const semVisualizacao=await ver.count()===0||await ver.count()===1&&!await ver.isEnabled()
  return {blocos:[],estado:semVisualizacao&&(await pendente.first().isVisible()||await pedido.first().isVisible())?'pendente':'conferir'}
 }
 const popup=page.waitForEvent('popup',{timeout:3200}).catch(()=>null)
 await ver.click()
 const destino=await popup||page
 await destino.waitForLoadState('domcontentloaded')
 for(const frame of destino.frames()){
  if(!frame.url().startsWith(origem+'/'))continue
  const corpo=frame.locator('body')
  await corpo.getByText(/coleta/i).first().waitFor({timeout:2400}).catch(()=>{})
  const texto=await corpo.innerText({timeout:1500}).catch(()=>'')
  if(!texto||texto.length>100000||!/(?:liberado|liberação|assinado|liberad[oa] em)/i.test(texto))continue
  const blocos=resumirDiagnogest(texto,p,hoje)
  if(blocos.length)return {blocos,estado:'liberado'}
 }
 return {blocos:[],estado:'conferir'}
}
