import {createHash} from 'node:crypto'
import type {Page,Frame} from 'playwright-core'
import {normalizar,dataValida,type PacientePortal,type UnidadeImagem} from './portal-imagem'
import {aguardarPainel,preencherEntrada,type AcessoPortal,type EtapaPortal} from './mobilemed-server'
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
// O servidor seleciona a conta pelo CNES antes de abrir uma sessão nova.
// Um hospital explicitamente divergente continua impedindo a consulta.
async function conferirUnidadeInformada(page:Frame,cnes:UnidadeImagem){
 const unidades=page.locator('[id=nomeUnidade]:visible,[id=nomeHospital]:visible,[id=nomeInstituicao]:visible,[id=nomeUsuario]:visible')
 const hospital=identificarUnidade((await unidades.allInnerTexts()).join(' '))
 if(hospital==='ambiguo')throw Error('ambiguo')
 if(hospital&&hospital!==cnes)throw Error('divergente')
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
 const camposCab=normalizar(cabecalho).replace(/\s*:\s*/g,':')
 const nome=camposCab.match(/(?:^| )(?:PACIENTE|NOME(?: DO PACIENTE)?):(.+?)(?= (?:SEXO|IDADE|D\.? ?NASC(?:IMENTO)?\.?|NASCIMENTO|DATA (?:DE )?NASCIMENTO|DN|PRONTUARIO|REGISTRO|CONVENIO|ATENDIMENTO|MEDICO):|$)/)?.[1]||''
 const nasc=camposCab.match(/(?:NASCIMENTO|NASC\.?|D\.?N\.?):(\d\d[/-]\d\d[/-]\d{4})/)?.[1]?.replace(/-/g,'/')
 if(!nome||!nasc)return {blocos:[],estado:'cabecalho'}
 if(normalizar(nome)!==normalizar(p.nomeCompleto))return {blocos:[],estado:'nome'}
 if(nasc!==dataBR(p.dataNascimento))return {blocos:[],estado:'nascimento'}
 const exames:string[]=[],originais:string[]=[]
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
  const dia=data[1].split('/').reverse().join('-')
  if(!dataValida(dia)||dia>hoje||(p.admissaoHospital&&dia<p.admissaoHospital))continue
  originais.push(linhas.map(l=>l.join('  ')).join('\n'))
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
 return {blocos,leitura:originais.join('\n\n'),estado:blocos.length?'liberado':pendentes&&!incompletos?'pendente':'conferir',pendentes,incompletos}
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
 await tabela.or(vazio).first().waitFor()
 const linhas=tabela.locator('tr:visible').filter({has:tela.locator('td')})
 await linhas.first().or(vazio).first().waitFor({timeout:7000}).catch(()=>{})
 if(await vazio.isVisible()&&!await tabela.isVisible())return {blocos:[],estado:'sem-exames'}
 const colunas=(await tabela.locator('th').allTextContents()).map(normalizar)
 const colunaNasc=colunas.findIndex(t=>/NASC|^D\.?N\.?$/.test(t))
 const exatos=[]
 let encontrouNome=false
 const normalNome=(n:string)=>normalizar(n).replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/['’.-]/g,' ').replace(/\s+/g,' ').trim()
 for(const linha of await linhas.all()){
  const campos=await linha.locator(':scope > td').evaluateAll(tds=>tds.map(td=>[(td as HTMLElement).innerText,td.textContent||'',td.getAttribute('title')||'']))
  const i=campos.findIndex(valores=>valores.some(t=>normalNome(t)===normalNome(p.nomeCompleto)))
  if(i<0)continue
  encontrouNome=true
  const datas=campos[colunaNasc>=0?colunaNasc:i+1]||[]
  if(datas.some(t=>t.trim().replace(/[.-]/g,'/').split(/\s/)[0]===dataBR(p.dataNascimento)))exatos.push(linha.locator(':scope > td').nth(i))
 }
 if(exatos.length>1)return {blocos:[],estado:'duplicado'}
 if(!exatos.length)return {blocos:[],estado:encontrouNome?'nascimento':await vazio.isVisible()?'sem-exames':'nome'}
 etapa('cadastro')
 await exatos[0].click()
 const hoje=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 const ultimo=tela.locator('[id=control_54]:visible').filter({hasText:/^[ÚU]ltimo resultado$/i}).or(tela.getByRole('button',{name:/^[ÚU]ltimo resultado$/i})).first()
 const laudo=tela.locator('.scrollHzProcedimento:visible')
 const ver=tela.getByRole('button',{name:/^visualizar resultados?$/i}).or(tela.getByRole('link',{name:/^visualizar resultados?$/i}))
 const pendente=tela.getByText(/^(aguardando resultado|resultado pendente|em processamento|pendente|aguardando liberação|sem resultado|resultado ainda não disponível|nenhum resultado liberado)$/i)
 const pedido=tela.getByText(/^(?:pedido|atendimento|amostra)\s*[:#-]?\s*\d{3,}/i)
 await ultimo.or(ver).or(pendente).first().waitFor({timeout:7000}).catch(()=>{})
 if(await ultimo.isVisible()&&await ultimo.isEnabled()){
 etapa('resultado')
  await ultimo.click()
  await laudo.first().waitFor({state:'visible',timeout:8500}).catch(()=>{})
  if(await laudo.count()){
   await laudo.first().locator('.estiloLinha').first().waitFor()
   const texto=await tela.locator('body').innerText()
   const inicio=texto.split(/imprimir laudo/i).at(-1)||''
   const cabecalho=/paciente\s*:/i.test(inicio)?inicio.slice(0,1800):texto.slice(0,1800)
 etapa('resumo')
   const grupos=await laudo.evaluateAll(gs=>gs.map(g=>Array.from(g.querySelectorAll('.estiloLinha')).map(l=>Array.from(l.querySelectorAll<HTMLElement>('.estiloCampo')).map(c=>c.innerText))))
   return lerLaudoShift(cabecalho,grupos,p,hoje)
  }
 }
 if(await ver.count()!==1||!await ver.isEnabled()){
  const semVisualizacao=await ver.count()===0||await ver.count()===1&&!await ver.isEnabled()
  return {blocos:[],estado:semVisualizacao&&(await pendente.first().isVisible()||await pedido.first().isVisible())?'pendente':'conferir'}
 }
 const popup=tela.page().waitForEvent('popup',{timeout:3200}).catch(()=>null)
 await ver.click()
 const destino=await popup||tela.page()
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
