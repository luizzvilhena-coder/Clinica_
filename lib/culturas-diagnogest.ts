import {createHash} from 'node:crypto'
import {normalizar,dataValida,type PacientePortal} from './portal-imagem'

export type AmostraPortal={
 id:string;pedidoPortal?:string;amostraPortal?:string;tipo:string;material:string;amostra:string;data:string;hora:string;resultadoData:string
 situacao?:string;amostraPendente?:boolean;solicitacao?:string;detalhe:string;sensibilidade:string;leitura:string;estado:'Pendente'|'Resultado disponível'|'Conferir'
}
const chave=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,24)
const dia=(s?:string)=>s?.replace(/[.-]/g,'/').split('/').reverse().join('-')||''
const pendente=/\b(?:PENDENTE|AGUARDANDO|EM (?:ANDAMENTO|PROCESSAMENTO|ANALISE|INCUBACAO)|A LIBERAR|NAO LIBERAD[AO]|AINDA NAO DISPONIVEL)\b/
const codigoHemo=/\b(?:HME|HMC|HEMOC?|EMO|HEMO[ ._-]*CULT(?:URA)?)[ ._#-]*0?([1-9])(?:[ªº°]|\b)/
const sangue=/\bHEMO[ ._-]*CULT(?:URA)?S?/
const urina=/\b(?:URO[ ._-]*CULT(?:URA)?S?|UCULT)\b/
const cultura=/CULTURA|\b(?:[A-Z]*CULT\b|CULT[A-Z0-9_]*|HEMOCULT\d+|UROCULT\d+)/
const traqueal=/\b(?:ENDO[ -]?)?TRAQUE(?:AL|AIS|IA|OBRONQUIC[AO]S?)\b/
const secrecao=/^(?:(?:EXAME|PROCEDIMENTO)\s*[:|-]\s*)?(?:SECR(?:ECAO|ECOES)?\.?|ASPIRAD[OA]|ASPIRACAO)\s+(?:(?:DE|DA)\s+)?(?:ENDO[ -]?)?TRAQUE(?:AL|AIS|IA|OBRONQUIC[AO]S?)\b/
const atb=/\b(?:ANTIBIOGRAMA|TSA|ATB(?:UCULT|HEM\d*|CULT)?)\b/
export function procedimentoCultura(texto:string){
 const t=normalizar(texto)
 if(/\bHEMOGRAMA\b/.test(t)&&!cultura.test(t))return false
 return cultura.test(t)||codigoHemo.test(t)||secrecao.test(t)||atb.test(t)||/\b(?:HEMO|EMO|BACTERIOSCOPIA|BACILOSCOPIA)\b/.test(t)
}
export function tipoCultura(titulo:string,material='',corpo=''){
 const t=normalizar(titulo),m=normalizar(material)
 if(!procedimentoCultura(t))return ''
 if(/^(?:ATB(?:UCULT|HEM\d*|CULT)?|ANTIBIOGRAMA)\b/.test(t))return 'Antibiograma separado'
 if(codigoHemo.test(t)||sangue.test(t)||/\bEMO\b/.test(t))return 'Hemocultura'
 if(urina.test(t))return 'Urocultura'
 if(/\bBACILOSCOPIA\b/.test(t))return 'Baciloscopia'
 if(secrecao.test(t))return 'Secreção traqueal'
 if(/\bHEMO\b/.test(t)&&!cultura.test(t)){
  if(/\b(?:ANTIBIOGRAMA|HEMOCULTURA|FRASCO (?:AEROBIO|ANAEROBIO)|MICRO(?:[ -]?O)?RGANISMO|CRESCIMENTO MICROBIANO)\b/.test(corpo)||/\bAMOSTRA\b/.test(t))return 'Hemocultura'
  return /^HEMO(?:\s+\d+)?$/.test(t)?'HEMO · conferir exame':''
 }
 if(!cultura.test(t))return atb.test(t)?'Antibiograma separado':''
 const s=t+' '+m
 if(traqueal.test(s))return 'Secreção traqueal'
 if(/\bSANGUE\b/.test(s))return 'Hemocultura'
 if(/\bURINA\b/.test(s))return 'Urocultura'
 if(/\b(?:LCR|LIQUOR|CEFALORRAQUIDIANO)\b/.test(s))return 'LCR'
 return 'Culturas diversas'
}

// O Shift pode montar várias culturas em um bloco de texto, inclusive
// depois de um cabeçalho de microbiologia. Manter o ATB junto da amostra.
function separarCulturas(grupos:string[][][]){
 const saida:string[][][]=[]
 for(const grupo of grupos){
  let atual:string[][]=[]
  let temDados=false
  for(const linha of grupo){
   const campos=linha.map(c=>c.trim()).filter(Boolean)
   if(!campos.length)continue
   const texto=normalizar(campos.join(' '))
   const campo=/^(?:MATERIAL|AMOSTRA|COLETA|METODO|DATA|LIBERACAO|SITIO|ESPECIME|ORIGEM|LOCAL|SITUACAO|RESULTADO|OBS(?:ERVACAO)?|NOTA|REFERENCIA|PACIENTE|NOME|SOLICITANTE|MICRORGANISMO|MICROORGANISMO|GERME|ISOLADO|INTERPRETACAO|NAO HOUVE|SEM CRESCIMENTO)\b/.test(texto)
   const titulo=!campo&&procedimentoCultura(texto)&&(!atb.test(texto)||cultura.test(texto)||!atual.length)
   if(titulo){
    if(!atual.length||temDados){
     atual=[campos]
     saida.push(atual)
     temDados=false
    }else atual[0].push(...campos)
   }else if(atual.length){
    atual.push(campos)
    temDados=true
   }
  }
 }
 return saida
}
function codigoAmostra(s:string){
 const valor=normalizar(s).replace(/^(?:AMOSTRA|FRASCO|IDENTIFICACAO DA AMOSTRA)\s*[:.#-]?\s*/,'')
 const hemo=valor.match(codigoHemo)?.[1]
 if(hemo)return hemo
 if(/^\d+\s*[ªºA°]?\s*AMOSTRA$/.test(valor))return String(parseInt(valor,10))
 const codigo=valor.replace(/^0+(?=\d+$)/,'')
 return /^[A-Z\d][A-Z\d./_-]{0,63}$/.test(codigo)&&/\d/.test(codigo)&&codigo!=='0'&&!/^\d\d[/.-]\d\d[/.-]\d{4}$/.test(codigo)?codigo:''
}
// Uma linha liberada da lista só é atendida por uma amostra do tipo
// correspondente. Cada amostra pode satisfazer no máximo uma linha.
export function culturasFaltantes<T extends {procedimento:string;codigoAmostra:string;material:string}>(itens:T[],lidas:AmostraPortal[]){
 const livres=[...lidas]
 return itens.filter(item=>{
  const tipo=tipoCultura(item.procedimento,item.material)
  if(!tipo||tipo==='Antibiograma separado'||tipo.includes('conferir'))return false
  const numero=codigoAmostra(item.codigoAmostra)||normalizar(item.procedimento).match(codigoHemo)?.[1]||''
  const i=livres.findIndex(a=>{
   if(numero&&codigoAmostra(a.amostra)!==numero)return false
   if(tipo==='Culturas diversas'&&item.material&&a.material&&normalizar(item.material)!==normalizar(a.material))return false
   return tipo===a.tipo||tipo==='Culturas diversas'&&!item.material&&a.tipo==='Secreção traqueal'
  })
  if(i<0)return true
  livres.splice(i,1)
  return false
 })
}
function normalPedido(valor:string){
 const id=normalizar(valor).replace(/^(?:PEDIDO|ATENDIMENTO|REQUISICAO|PROTOCOLO|ORDEM DE SERVICO|OS)\s*[:#-]?\s*/,'')
 return /^[A-Z\d./_-]{1,64}$/.test(id)&&/\d/.test(id)&&!/^\d\d[./-]\d\d[./-]\d{4}$/.test(id)?id:''
}
const combinar=(a:string,b:string)=>[...new Set([a,b].filter(Boolean))].join('\n')
export class BuscaCulturas {
 constructor(private readonly unidade=''){}

 amostras=new Map<string,AmostraPortal>()
 pedidos=new Set<string>()
 parcial=false
 filtrados=new Set<string>()
 filtro=false
 listaVisivel=false
 ler(grupos:string[][][],p:PacientePortal,hoje:string,cabecalho:string,lista?:{situacao?:string;amostraPendente?:boolean;solicitacao:string;pedido:string;codigoAmostra?:string;procedimento?:string;material?:string}){
  const laudo=normalPedido(normalizar(cabecalho).match(/\b(?:PEDIDO|ATENDIMENTO|REQUISICAO|PROTOCOLO|ORDEM DE SERVICO|OS)\s*[:#-]\s*([A-Z\d./_-]+)/)?.[1]||'')
  const pedidoLista=normalPedido(lista?.pedido||'')
  if(laudo&&pedidoLista&&laudo!==pedidoLista){this.parcial=true;return}
  const pedido=laudo||pedidoLista
  const pedidoPortal=pedido?chave([this.unidade,pedido].join('|')):undefined
  const blocos=separarCulturas(grupos)
  const associado=blocos.length===1
  const doc=chave(pedido+'|'+(lista?.codigoAmostra||'')+'|'+(lista?.solicitacao||'')+'|'+JSON.stringify(blocos))
  if(this.pedidos.has(doc))return
  this.pedidos.add(doc)
  const ocorrencias=new Map<string,number>()
  for(const g of blocos){
   const linhas=g.map(l=>l.map(c=>c.replace(/\s+/g,' ').trim()).join(' | ').replace(/^(?:\s*\|\s*)+|(?:\s*\|\s*)+$/g,'').trim()).filter(Boolean)
   if(!linhas.length||linhas.length<2)continue
   const titulo=linhas[0].replace(/\s*\|\s*/g,' ')
   const leitura=linhas.join('\n')
   const texto=leitura.replace(/[|]/g,' ').replace(/\s+/g,' ')
   const campo=(re:RegExp)=>linhas.map(l=>l.match(re)?.[1]?.split(/\s*\|\s*(?=(?:coleta|libera[cç][aã]o|material|amostra|m[eé]todo|frasco)\b)/i)[0].trim()).find(Boolean)||''
   const amostraInformada=campo(/^(?:amostra|frasco|identifica[cç][aã]o da amostra)[.:\s|–-]+(.+)/i)
   const informado=campo(/^(?:material(?: biol[oó]gico| coletado| da amostra)?|s[ií]tio|origem|local(?: da coleta)?|esp[eé]cime)[.:\s|–-]+(.+)/i)||
    (traqueal.test(normalizar(amostraInformada))?amostraInformada:'')
   // Se o portal repetir outro laudo, não transferir material ou número
   // da amostra que foi selecionada para ele.
   const esperado=associado?tipoCultura(lista?.procedimento||'',lista?.material):''
   const encontrado=tipoCultura(titulo,informado,normalizar(texto))
   if(esperado&&encontrado&&esperado!==encontrado&&
      ![esperado,encontrado].some(v=>v==='Culturas diversas'||v.includes('conferir')||v==='Antibiograma separado')){
    this.parcial=true
    continue
   }
   const material=informado||(associado?lista?.material||'':'')
   const tipo=tipoCultura(titulo,material,normalizar(texto))
   if(!tipo)continue
   const coleta=texto.match(/\bcoleta[.:\s-]*(\d\d[./-]\d\d[./-]\d{4})(?:\s*(?:às|[-–])?\s*([01]\d|2[0-3])[:h]([0-5]\d))?/i)
   const data=dia(coleta?.[1])
   if(data&&(!dataValida(data)||data>hoje||p.admissaoHospital&&data<p.admissaoHospital))continue
   const hora=coleta?.[2]?coleta[2]+':'+coleta[3]:''
   const lib=dia(texto.match(/\b(?:libera[cç][aã]o|liberad[oa] em)[.:\s-]*(\d\d[./-]\d\d[./-]\d{4})/i)?.[1])
   const resultadoData=dataValida(lib)&&lib<=hoje&&lib>=data?lib:''
   const numeroAmostra=normalizar(titulo).match(codigoHemo)?.[1]
   const daLista=associado&&(!esperado||tipo===esperado||esperado==='Culturas diversas')?codigoAmostra(lista?.codigoAmostra||'')||normalizar(lista?.procedimento||'').match(codigoHemo)?.[1]||'':''
   const rotuloAmostra=amostraInformada||titulo.match(/(?:\d+\s*[ªºa°]?\s*amostra|(?:amostra|frasco)\s*[:#-]?\s*\d+)/i)?.[0]||(numeroAmostra?'Amostra '+numeroAmostra:'')
   const amostra=rotuloAmostra&&!pendente.test(normalizar(rotuloAmostra))?rotuloAmostra:daLista?'Amostra '+daLista:''
   const direta=codigoAmostra(rotuloAmostra)||numeroAmostra||''
   const codigo=direta&&daLista&&direta!==daLista?'':direta||daLista
   const amostraPortal=pedidoPortal&&codigo?chave(pedidoPortal+'|'+codigo):undefined
   const resultado:string[]=[],sens:string[]=[]
   let tabela=tipo==='Antibiograma separado'
   for(const l of linhas.slice(1)){
    const n=normalizar(l)
    if(/^(?:LIBERACAO|COLETA|MATERIAL|METODO|ASSINATURA|RESPONSAVEL|NOTA\b|OBSERVA|REFERENCIA|VALORES DE REFERENCIA)/.test(n)){tabela=false;continue}
    if(/^(?:RESULTADO|MICRO(?:[ -]?O)?RGANISMO|GERME|AGENTE|PATOGENO|BACTERIA|ISOLADO|ISOLAMENTO|IDENTIFICACAO DO MICRO(?:[ -]?O)?RGANISMO|CONTAGEM|CRESCIMENTO|NAO HOUVE CRESCIMENTO|SEM CRESCIMENTO|NEGATIV[AO]|POSITIV[AO])\b/.test(n)){
     tabela=false
     resultado.push(l.replace(/^resultado[.:\s|–-]+/i,''))
     continue
    }
    if(/^(?:ATB|ANTIBIOGRAMA|ANTIMICROBIANO|ANTIBIOTICO|SENSIBILIDADE|SENSIVEL|RESISTENTE|INTERMEDIARIO|TSA|CIM|MIC)\b/.test(n)||/\|\s*(?:S|R|I|SENSIVEL|RESISTENTE|INTERMEDIARIO)(?:\s*\||$)/.test(n))tabela=true
    if(tabela)sens.push(l)
   }
   const detalhe=resultado.filter(Boolean).join(' · ')
   const sensibilidade=sens.join('\n')
   const incerto=/PRELIMINAR|PARCIAL|PROVISORIO|CANCELAD[AO]|RECOLETA|AMOSTRA REJEITADA/.test(normalizar(texto))||tipo.includes('conferir')
   const amostraPendente=!!lista?.amostraPendente||/\b(?:AMOSTRA PENDENTE|AGUARDANDO COLETA|NAO COLETAD[AO]|A COLETAR)\b/.test(normalizar(texto))
   const espera=amostraPendente||!!lista?.situacao||pendente.test(normalizar(texto))
   const liberado=!!resultadoData||/\b(?:RESULTADO LIBERADO|LIBERADO EM|LAUDO FINAL)\b/.test(normalizar(texto))
   const estado:AmostraPortal['estado']=incerto?'Conferir':espera?'Pendente':tipo==='Antibiograma separado'?'Conferir':liberado&&(detalhe||sensibilidade)?'Resultado disponível':'Conferir'
   const situacao=amostraPendente?'Amostra pendente':estado==='Pendente'?'Resultado pendente':estado==='Resultado disponível'?'Resultado liberado':'Conferir leitura'
   const base=[pedidoPortal,amostraPortal,tipo].join('|')
   const ordem=(ocorrencias.get(base)||0)+1
   ocorrencias.set(base,ordem)
   const vinculado=!!amostraPortal&&!tipo.includes('conferir')&&tipo!=='Antibiograma separado'
   const id=vinculado?'dgc-p-'+chave(base):'dgc-r-'+chave([base,doc,leitura,ordem].join('|'))
   const proxima:AmostraPortal={id,tipo,pedidoPortal,amostraPortal,situacao,amostraPendente,solicitacao:lista?.solicitacao,material:material||(tipo==='Culturas diversas'?titulo:''),amostra,data,hora,resultadoData,detalhe,sensibilidade,leitura,estado}
   const anterior=this.amostras.get(id)
   if(anterior){
    if(anterior.leitura===leitura)continue
    if(anterior.estado==='Resultado disponível'&&estado==='Pendente'||anterior.estado==='Pendente'&&!anterior.amostraPendente&&amostraPendente)continue
    if(anterior.material&&material&&normalizar(anterior.material)!==normalizar(material)||
       anterior.estado==='Resultado disponível'&&estado==='Resultado disponível'&&anterior.detalhe&&detalhe&&anterior.detalhe!==detalhe||
       anterior.estado==='Resultado disponível'&&estado==='Conferir'){
     this.parcial=true
     const separado='dgc-r-'+chave([base,leitura,ordem].join('|'))
     this.amostras.set(separado,{...proxima,id:separado,amostraPortal:undefined,situacao:situacao+' · Conferir amostra'})
     continue
    }
    proxima.solicitacao||=anterior.solicitacao
    proxima.material||=anterior.material
    proxima.data||=anterior.data
    proxima.hora||=anterior.hora
    if(!anterior.amostraPendente&&!pendente.test(normalizar(anterior.detalhe)))proxima.detalhe||=anterior.detalhe
    proxima.sensibilidade=combinar(anterior.sensibilidade,sensibilidade)
   }
   this.amostras.set(id,proxima)
  }
 }
 resultados(){
  const itens=[...this.amostras.values()].map(x=>({...x}))
  const separados=new Set<string>()
  for(const atb of itens){
   if(atb.tipo!=='Antibiograma separado'||!atb.amostraPortal||!atb.sensibilidade||!atb.resultadoData||/PRELIMINAR|PARCIAL|PROVISORIO|CANCELAD[AO]|PENDENTE/.test(normalizar(atb.leitura)))continue
   const destino=itens.filter(a=>a.tipo!=='Antibiograma separado'&&a.amostraPortal===atb.amostraPortal&&a.pedidoPortal===atb.pedidoPortal)
   if(destino.length!==1||destino[0].estado!=='Resultado disponível')continue
   const a=destino[0]
   if(atb.material&&a.material&&normalizar(atb.material)!==normalizar(a.material))continue
   a.sensibilidade=combinar(a.sensibilidade,atb.sensibilidade)
   a.leitura=combinar(a.leitura,atb.leitura)
   separados.add(atb.id)
  }
  return itens.filter(a=>!separados.has(a.id))
 }
}

