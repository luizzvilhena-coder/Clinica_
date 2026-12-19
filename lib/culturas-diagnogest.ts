import {createHash} from 'node:crypto'
import {normalizar,dataValida,type PacientePortal} from './portal-imagem'

export type AmostraPortal={
 id:string;pedidoPortal?:string;amostraPortal?:string;tipo:string;material:string;amostra:string;data:string;hora:string;resultadoData:string
 situacao?:string;amostraPendente?:boolean;solicitacao?:string;detalhe:string;sensibilidade:string;leitura:string;estado:'Pendente'|'Resultado disponível'|'Conferir'
}
const chave=(s:string)=>createHash('sha256').update(s).digest('hex').slice(0,24)
const dia=(s?:string)=>s?.replace(/[.-]/g,'/').split('/').reverse().join('-')||''
const pendente=/\b(?:PENDENTE|AGUARDANDO|EM (?:ANDAMENTO|PROCESSAMENTO|ANALISE|INCUBACAO)|A LIBERAR|NAO LIBERAD[AO]|AINDA NAO DISPONIVEL)\b/
const codigoHemo=/\b(?:HME|HEMO|EMO)[ ._-]*0?([12])\b/
const marcador=/\b(?:CULT|ATB|EMO|(?:HME|HEMO|EMO)[ ._-]*0?[12]|HEMO[ -]?CULTURAS?|URO[ -]?CULTURAS?|COPROCULTURAS?|CULTURAS?|BACTERIOSCOPIA|BACILOSCOPIA|ANTIBIOGRAMA|TSA|HEMO)\b/
export function procedimentoCultura(texto:string){return marcador.test(normalizar(texto))}
function classificar(titulo:string,material:string,corpo:string){
 const t=normalizar(titulo),m=normalizar(material)
 if(!marcador.test(t))return ''
 if(codigoHemo.test(t)||/\bEMO\b/.test(t))return 'Hemocultura'
 if(/\bBACILOSCOPIA\b/.test(t))return 'Baciloscopia'
 if(/\bHEMO[ -]?CULTURAS?\b/.test(t))return 'Hemocultura'
 if(/\bURO[ -]?CULTURAS?\b/.test(t))return 'Urocultura'
 if(/\bHEMO\b/.test(t)&&!/\bCULTURAS?\b/.test(t)){
  if(/\b(?:ANTIBIOGRAMA|HEMOCULTURA|FRASCO (?:AEROBIO|ANAEROBIO)|MICRO(?:[ -]?O)?RGANISMO|CRESCIMENTO MICROBIANO)\b/.test(corpo)||/\bAMOSTRA\b/.test(t))return 'Hemocultura'
  return /^HEMO(?:\s+\d+)?$/.test(t)?'HEMO · conferir exame':''
 }
 if(!/\b(?:CULT|CULTURAS?|COPROCULTURAS?)\b/.test(t))return /ANTIBIOGRAMA|\b(?:TSA|ATB)\b/.test(t)?'Antibiograma separado':''
 const s=t+' '+m
 if(/\bSANGUE\b/.test(s))return 'Hemocultura'
 if(/\bURINA\b/.test(s))return 'Urocultura'
 if(/\b(?:TRAQUEAL|ENDOTRAQUEAL|TRAQUEOBRONQUICA)\b/.test(s))return 'Secreção traqueal'
 if(/\b(?:LCR|LIQUOR|CEFALORRAQUIDIANO)\b/.test(s))return 'LCR'
 return 'Culturas diversas'
}
function codigoAmostra(s:string){
 const valor=normalizar(s).replace(/^(?:AMOSTRA|FRASCO|IDENTIFICACAO DA AMOSTRA)\s*[:.#-]?\s*/,'')
 const hemo=valor.match(codigoHemo)?.[1]
 if(hemo)return hemo
 if(/^\d+\s*[ªºA°]?\s*AMOSTRA$/.test(valor))return String(parseInt(valor,10))
 const codigo=valor.replace(/^0+(?=\d+$)/,'')
 return /^[A-Z\d][A-Z\d./_-]{0,63}$/.test(codigo)&&/\d/.test(codigo)&&codigo!=='0'&&!/^\d\d[/.-]\d\d[/.-]\d{4}$/.test(codigo)?codigo:''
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
 ler(grupos:string[][][],p:PacientePortal,hoje:string,cabecalho:string,lista?:{situacao?:string;amostraPendente?:boolean;solicitacao:string;pedido:string;codigoAmostra?:string;procedimento?:string}){
  const laudo=normalPedido(normalizar(cabecalho).match(/\b(?:PEDIDO|ATENDIMENTO|REQUISICAO|PROTOCOLO|ORDEM DE SERVICO|OS)\s*[:#-]\s*([A-Z\d./_-]+)/)?.[1]||'')
  const pedidoLista=normalPedido(lista?.pedido||'')
  if(laudo&&pedidoLista&&laudo!==pedidoLista){this.parcial=true;return}
  const pedido=laudo||pedidoLista
  const pedidoPortal=pedido?chave([this.unidade,pedido].join('|')):undefined
  const doc=chave(pedido+'|'+(lista?.codigoAmostra||'')+'|'+(lista?.solicitacao||'')+'|'+JSON.stringify(grupos))
  if(this.pedidos.has(doc))return
  this.pedidos.add(doc)
  const ocorrencias=new Map<string,number>()
  for(const g of grupos){
   const linhas=g.map(l=>l.map(c=>c.replace(/\s+/g,' ').trim()).join(' | ').replace(/^(?:\s*\|\s*)+|(?:\s*\|\s*)+$/g,'').trim()).filter(Boolean)
   if(!linhas.length||linhas.length<2)continue
   const titulo=linhas[0].split(' | ').filter(procedimentoCultura).join(' ')||linhas[0].split(' | ')[0]
   if(!marcador.test(normalizar(titulo)))continue
   const leitura=linhas.join('\n')
   const texto=leitura.replace(/[|]/g,' ').replace(/\s+/g,' ')
   const campo=(re:RegExp)=>linhas.map(l=>l.match(re)?.[1]?.trim()).find(Boolean)||''
   const material=campo(/^(?:material(?: biol[oó]gico)?|s[ií]tio|local(?: da coleta)?|esp[eé]cime)[.:\s|–-]+(.+)/i)
   const tipo=classificar(titulo,material,normalizar(texto))
   if(!tipo)continue
   const coleta=texto.match(/\bcoleta[.:\s-]*(\d\d[./-]\d\d[./-]\d{4})(?:\s*(?:às|[-–])?\s*([01]\d|2[0-3])[:h]([0-5]\d))?/i)
   const data=dia(coleta?.[1])
   if(data&&(!dataValida(data)||data>hoje||p.admissaoHospital&&data<p.admissaoHospital))continue
   const hora=coleta?.[2]?coleta[2]+':'+coleta[3]:''
   const lib=dia(texto.match(/\b(?:libera[cç][aã]o|liberad[oa] em)[.:\s-]*(\d\d[./-]\d\d[./-]\d{4})/i)?.[1])
   const resultadoData=dataValida(lib)&&lib<=hoje&&lib>=data?lib:''
   const numeroAmostra=normalizar(titulo).match(codigoHemo)?.[1]
   const associado=grupos.filter(g=>procedimentoCultura(g[0]?.join(' ')||'')).length===1
   const daLista=associado?codigoAmostra(lista?.codigoAmostra||'')||normalizar(lista?.procedimento||'').match(codigoHemo)?.[1]||'':''
   const rotuloAmostra=campo(/^(?:amostra|frasco|identifica[cç][aã]o da amostra)[.:\s|–-]+(.+)/i)||titulo.match(/(?:\d+\s*[ªºa°]?\s*amostra|(?:amostra|frasco)\s*[:#-]?\s*\d+)/i)?.[0]||(numeroAmostra?'Amostra '+numeroAmostra:'')
   const amostra=rotuloAmostra&&!pendente.test(normalizar(rotuloAmostra))?rotuloAmostra:daLista?'Amostra '+daLista:''
   const direta=codigoAmostra(rotuloAmostra)||numeroAmostra||''
   const codigo=direta&&daLista&&direta!==daLista?'':direta||daLista
   const amostraPortal=pedidoPortal&&codigo?chave(pedidoPortal+'|'+codigo):undefined
   const resultado:string[]=[],sens:string[]=[]
   let tabela=tipo==='Antibiograma separado'
   for(const l of linhas.slice(1)){
    const n=normalizar(l)
    if(/^(?:LIBERACAO|COLETA|MATERIAL|METODO|ASSINATURA|RESPONSAVEL|NOTA\b|OBSERVA|REFERENCIA|VALORES DE REFERENCIA)/.test(n)){tabela=false;continue}
    if(/^(?:RESULTADO|MICRO(?:[ -]?O)?RGANISMO|GERME|AGENTE|PATOGENO|BACTERIA|ISOLADO|IDENTIFICACAO DO MICRO(?:[ -]?O)?RGANISMO|CONTAGEM|CRESCIMENTO|NAO HOUVE CRESCIMENTO|SEM CRESCIMENTO|NEGATIV[AO]|POSITIV[AO])\b/.test(n)){
     tabela=false
     resultado.push(l.replace(/^resultado[.:\s|–-]+/i,''))
     continue
    }
    if(/^(?:ATB|ANTIBIOGRAMA|ANTIMICROBIANO|ANTIBIOTICO|SENSIBILIDADE|SENSIVEL|RESISTENTE|INTERMEDIARIO|TSA|CIM|MIC)\b/.test(n)||/\|\s*(?:S|R|I|SENSIVEL|RESISTENTE|INTERMEDIARIO)(?:\s*\||$)/.test(n))tabela=true
    if(tabela)sens.push(l)
   }
   const detalhe=resultado.filter(Boolean).join(' · ')
   const sensibilidade=sens.join('\n')
   const incerto=/PRELIMINAR|PARCIAL|PROVISORIO|CANCELAD[AO]|RECOLETA|AMOSTRA REJEITADA/.test(normalizar(texto))||tipo.includes('conferir')||tipo==='Antibiograma separado'
   const amostraPendente=!!lista?.amostraPendente||/\b(?:AMOSTRA PENDENTE|AGUARDANDO COLETA|NAO COLETAD[AO]|A COLETAR)\b/.test(normalizar(texto))
   const espera=amostraPendente||!!lista?.situacao||pendente.test(normalizar(texto))
   const liberado=!!resultadoData||/\b(?:RESULTADO LIBERADO|LIBERADO EM|LAUDO FINAL)\b/.test(normalizar(texto))
   const estado:AmostraPortal['estado']=incerto?'Conferir':espera?'Pendente':liberado&&(detalhe||sensibilidade)?'Resultado disponível':'Conferir'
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
