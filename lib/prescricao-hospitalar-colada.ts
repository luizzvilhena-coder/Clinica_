import {lerCelulasPlanilha} from './celulas-planilha'
import type {TrechoRapido} from './admissao-rapida'
import type {LeitoState} from './uti'
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const limpar=(v:string)=>v.replace(/&#x20;|&#32;|&nbsp;/gi,' ').replace(/\\_/g,'_').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
type Linha={cells:string[];inicio:number;fim:number}
function linhasTabela(texto:string):Linha[]{
 const md=Array.from(texto.matchAll(/^[ \t]*\|([^\r\n]*)\|[ \t]*$/gm),m=>({cells:m[1].split('|').map(limpar),inicio:m.index!,fim:m.index!+m[0].length}))
 if(md.length)return md
 return (lerCelulasPlanilha(texto)||[]).map(r=>({cells:r.map(c=>limpar(c.valor)),inicio:r[0].inicio,fim:r.at(-1)!.fim}))
}
const cabMedic=(r:Linha)=>norm(r.cells[0]||'')==='NOME'&&norm(r.cells[1]||'')==='POSOLOGIA'&&norm(r.cells[2]||'')==='VIA'&&norm(r.cells[3]||'')==='APRAZAMENTO'
const cabCuidado=(r:Linha)=>r.cells.length===2&&norm(r.cells[0])==='NOME'&&norm(r.cells[1])==='POSOLOGIA'
const separador=(r:Linha)=>r.cells.every(c=>/^[:\- ]*$/.test(c))
const dataISO=(v:string)=>{const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);if(!m)return '';const d=m[3]+'-'+m[2]+'-'+m[1],x=new Date(d+'T12:00:00Z');return Number.isFinite(x.getTime())&&x.toISOString().slice(0,10)===d?d:''}
const viaNormal=(v:string)=>{const n=norm(v);return /\b(?:EV|ENDOVENOSA|INTRAVENOSA)\b/.test(n)?'EV':/\b(?:VO|ORAL)\b/.test(n)?'VO':/\b(?:IM|INTRAMUSCULAR)\b/.test(n)?'IM':/\b(?:SC|SUBCUTANEA)\b/.test(n)?'SC':v}
function lerQuantidadeUnidade(pos:string){
 const m=/^(\d+(?:[.,]\d+)?)\s*(frasco[ -]?ampola|ampolas?|frascos?|unidades?|comprimidos?|c[aá]psulas?|bolsas?|gotas?|seringas?|sach[eê]s?|ml)(?:\s*\(s\))?\s*[-–—]?\s*(.*)$/i.exec(pos.trim())
 if(!m)return {quantidade:'',unidade:'',horario:pos.trim()}
 const u=norm(m[2])
 const unidade=/^FRASCO[ -]?AMPOLA/.test(u)?'Frasco-ampola':/^AMPOLA/.test(u)?'Ampola':/^FRASCO/.test(u)?'Frasco':/^UNIDADE/.test(u)?'Unidade':/^COMPRIMIDO/.test(u)?'Comprimido':/^CAPSULA/.test(u)?'Cápsula':/^BOLSA/.test(u)?'Bolsa':/^GOTA/.test(u)?'Gotas':/^SERINGA/.test(u)?'Seringa':/^SACHE/.test(u)?'Sachê':u==='ML'?'mL':''
 return {quantidade:m[1].replace(/^0+(?=\d)/,''),unidade,horario:m[3].trim()}
}
function camposMedicamento(r:Linha){
 const [col,pos='',via='',hora='',q='',dia='',noite='']=r.cells
 const marcador=/-?\s*(?:DILUI[CÇ][AÃ]O|OBS\.?|OBSERVA[CÇ][AÃ]O)\s*:/gi
 const partes=Array.from(col.matchAll(marcador))
 const rotulo=col.slice(0,partes[0]?.index??col.length).trim()
 const extrair=(re:RegExp)=>partes.map((m,i)=>re.test(norm(m[0]))?col.slice(m.index!+m[0].length,partes[i+1]?.index??col.length).trim():'').filter(Boolean).join(' / ')
 const diluicao=extrair(/DILUICAO/),obs=extrair(/OBS/)
 const corte=rotulo.search(/\b\d+(?:[.,]\d+)?\s*(?:MG|MCG|G|UI|%|ML)\b|\b\d+(?:[.,]\d+)?\s*%/i)
 const nome=(corte>0?rotulo.slice(0,corte):rotulo).replace(/^\(MAV\)\s*/i,'').trim().replace(/[,;]+$/,'')
 // A blank aprazamento is lost by some clipboard exporters. A solitary
 // integer immediately after the route is dispensing, never a schedule.
 const deslocado=/^\d+$/.test(hora)&&!q&&!dia&&!noite
 const info=lerQuantidadeUnidade(pos)
 const horario=(!deslocado&&hora?hora:info.horario).trim()
 // Qtd do documento é dispensação. A quantidade com unidade da posologia
 // tem precedência, sem converter frascos/ampolas em dose administrada.
 const quantidade=info.quantidade
 const apresentar=rotulo.replace(/^\(MAV\)\s*/i,'')
 return ['Nome: '+nome,'Apresentação: '+apresentar,'Quantidade: '+quantidade,'Unidade: '+info.unidade,'Via: '+viaNormal(via),'Horário: '+horario,'Diluição: '+diluicao,'Administração: '+obs].filter(l=>!l.endsWith(': ')).join('\n')
}

// PDF clipboard sometimes serializes cells one beneath another, including
// the first page's drug rows BEFORE the repeated document header.
function linhasTextoHospitalar(original:string):Linha[]{
 const n=norm(original)
 if(!/\bNOME POSOLOGIA VIA APRAZAMENTO QTD DIA NOITE\b/.test(n)||!/\bPRESCRICAO MEDICA\b/.test(n))return []
 const linhas=Array.from(original.matchAll(/[^\r\n]+/g),m=>({v:limpar(m[0]),inicio:m.index!,fim:m.index!+m[0].length})).filter(x=>x.v)
 const out:Linha[]=[]
 const cab=(med:boolean,i:number)=>out.push({cells:med?['Nome','Posologia','Via','Aprazamento','Qtd','DIA','NOITE']:['Nome','Posologia'],inicio:i,fim:i})
 const add=(cells:string[],i:number,j:number)=>out.push({cells,inicio:linhas[i].inicio,fim:linhas[j].fim})
 const texto=(i:number,j:number)=>linhas.slice(i,j+1).map(x=>x.v).join(' ')
 const cuidado=(v:string)=>/^(?:DIETA\b|OXIGENOTERAPIA\b|CHECAGEM\b|CONTROLE DE\b|CUIDADOS?\b|MONITORIZACAO\b)/.test(norm(v))
 const meta=(v:string)=>/^(?:PAGINA\s*:|OBSERVACAO DA PRESCRICAO\s*:|PREFEITURA\b|SECRETARIA\b|HPSM\b|CLASSIFICACAO\s*:|AMARELO$|VERMELHO$|VERDE$|AZUL$|PACIENTE\s*:|PRONTUARIO\s*\/|DATA NASC\s*:|HIPOTESE\/DIAGNOSTICO\s*:|COMORBIDADES\s*:|CARTAO SUS\s*:|PRESCRICAO MEDICA\b|CPF\s*:|MEDICAMENTOS\b|TURNO\s*\(FARMACIA\)|.* - MEDICO\b)/.test(norm(v))
 const pos=/^\d+(?:[.,]\d+)?\s*(?:AMPOLAS?|FRASCOS?(?:[- ]AMPOLA)?|UNIDADES?|COMPRIMIDOS?|CAPSULAS?|BOLSAS?|GOTAS?|SERINGAS?|SACHES?)(?:\s*\(S\))?(?:\s*[-–—].*|\s*)$/i
 const viaCurta=/^[-–—]?\s*(EV|IV|VO|IM|SC|SL|SNG|SNE|INAL)\b(?:\s+(\d+))?$/i
 const viaLonga=/^(?:ENDOVENOSA|INTRAVENOSA|ORAL|INTRAMUSCULAR|SUBCUTANEA|SUBLINGUAL|INALATORIA)(?:\s+.*)?$/
 let modo='med',inicio=-1,ultima=-1
 cab(true,linhas[0]?.inicio||0)
 for(let i=0;i<linhas.length;i++){
  const v=linhas[i].v,k=norm(v)
  if(/^NOME POSOLOGIA VIA APRAZAMENTO QTD DIA NOITE$/.test(k)){modo='med';inicio=-1;cab(true,linhas[i].inicio);continue}
  if(/^NOME POSOLOGIA$/.test(k)){modo='cuidado';inicio=-1;cab(false,linhas[i].inicio);continue}
  if(meta(v)){
   inicio=-1;modo='fora'
   const paciente=v.match(/^Paciente\s*:\s*(.+)$/i)
   if(paciente)add(['Paciente:',paciente[1]],i,i)
   else if(/^(?:PRONTUARIO\s*\/|DATA NASC\s*:)/.test(k))add([v],i,i)
   continue
  }
  if(modo==='cuidado'){
   if(!cuidado(v)&&!/^FREQUENCIA\s*:/.test(norm(linhas[i+1]?.v||'')))continue
   let j=i+1
   while(j<linhas.length&&!meta(linhas[j].v)&&!/^NOME POSOLOGIA/.test(norm(linhas[j].v))&&!cuidado(linhas[j].v)&&!/^FREQUENCIA\s*:/.test(norm(linhas[j+1]?.v||'')))j++
   const bloco=texto(i,j-1)
   add([bloco,''],i,j-1);i=j-1;continue
  }
  if(modo!=='med')continue
  if(inicio<0)inicio=i
  if(!pos.test(k)||i<=inicio)continue
  let j=i+1,via='',q='',aprazamento='',fim=-1
  const partesPos=[v]
  // Only the short route and pharmacy count can end the source row.
  for(;j<linhas.length&&j<=i+5;j++){
   const vj=linhas[j].v,kj=norm(vj),m=viaCurta.exec(kj)
   if(m){via=m[1];q=m[2]||'';fim=j;break}
   if(viaLonga.test(kj)){via=vj;continue}
   if(/^(?:[-–—]\s*)?(?:MANTER VEIA|ACM|SOS|S\/N|CONTINU[OA]|DOSE UNICA|\d+\s*\/\s*\d+\s*H)\.?\s*$/.test(kj)){partesPos.push(vj);continue}
   break
  }
  if(fim<0)continue
  if(!q&&/^\d+$/.test(linhas[fim+1]?.v||'')){q=linhas[fim+1].v;fim++}
  const col=texto(inicio,i-1)
  if(!/\b(?:DILUICAO|OBS)\.?\s*:/.test(norm(col))&&!/\b(?:MG|ML|MCG|UI)\b|%/.test(norm(col))){inicio=fim+1;i=fim;continue}
  add([col,partesPos.join(' '),via,aprazamento,q,'',''],inicio,fim);ultima=fim;inicio=-1;i=fim
 }
 return ultima>=0?out:[]
}

export function lerPrescricaoHospitalarColada(original:string):TrechoRapido[]|null{
 const grade=linhasTabela(original)
 const linhas=grade.some(cabMedic)?grade:linhasTextoHospitalar(original)
 if(!linhas.some(cabMedic))return null
 const saida:TrechoRapido[]=[],identidades=new Set<string>(),ordens=new Set<string>()
 const add=(destino:string,valor:string,r:{inicio:number;fim:number},extra:Partial<TrechoRapido>={})=>{
  if(!valor.trim())return
  saida.push({destino,valor:valor.trim(),inicio:r.inicio,fim:r.fim,evidencia:original.slice(r.inicio,r.fim).trim(),origem:'prescricao-hospitalar',...extra})
 }
 const id=(destino:string,valor:string,r:Linha)=>{const k=destino+':'+norm(valor);if(!valor||identidades.has(k))return;identidades.add(k);add(destino,valor,r)}
 // Repeated identification headers occur after the table and may be reversed.
 for(let i=0;i<linhas.length;i++){
  const r=linhas[i],v=r.cells.join(' '),n=norm(v)
  if(/^\s*PACIENTE\s*:/.test(n)){
   const nome=(r.cells[1]||'').match(/^(.+?)\s*[-–—]\s*Idade\s*:\s*(\d+)\s*anos?/i)
   if(nome){id('nomeCompleto',nome[1].trim(),r);id('idade',nome[2],r)}
   else if(r.cells[1])id('nomeCompleto',r.cells[1],r)
   const prox=linhas[i+1]
   if(prox&&/^[\d.\/-]+$/.test(prox.cells[0]||'')&&/\bENTRADA\s*:/i.test(prox.cells.join(' ')))id('prontuario',prox.cells[0],prox)
  }
  const pront=v.match(/Prontu[aá]rio\s*\/\s*B\.?\s*E\.?\s*:\s*([\d./-]+)/i)
  if(pront)id('prontuario',pront[1],r)
  const nasc=v.match(/Data\s+nasc(?:imento)?\.?\s*:\s*(\d{2}\/\d{2}\/\d{4})/i)
  if(nasc)id('dataNascimento',dataISO(nasc[1]),r)
  const entrada=v.match(/Entrada\s*:\s*(\d{2}\/\d{2}\/\d{4})/i)
  if(entrada)id('admissaoHospital',dataISO(entrada[1]),r)
  const peso=v.match(/Peso\s*:\s*(\d+(?:[.,]\d+)?)(?:\s*kg)?\b/i)
  if(peso)id('peso',peso[1],r)
 }
 let tabela=''
 for(const r of linhas){
  const n=norm(r.cells[0]||'')
  if(cabMedic(r)){tabela='med';continue}
  if(cabCuidado(r)){tabela='cuidado';continue}
  if(separador(r))continue
  if(/^(?:MEDICAMENTOS|PACIENTE\s*:|PRONTUARIO\s*\/|DATA NASC|PRESCRICAO MEDICA)/.test(n)||/^\d[\d./-]*$/.test(n)){tabela='';continue}
  // Only rows matching the table schema; never attach document headers to a drug.
  if(tabela==='med'&&r.cells.length>=3&&r.cells[0]&&r.cells[1]&&r.cells[2]){
   const valor=camposMedicamento(r),key=norm(valor)
   if(ordens.has(key)){add('semDestino',valor,r);continue}ordens.add(key)
   const d=lerCamposOrdemHospitalar(valor)!
   const manutencao=/^(?:\(MAV\)\s*)?(?:GLICOSE|SORO GLICOSADO)\s*5\s*%/i.test(d.apresentacao)&&/\b(?:APORTE HIDRICO|MANUTENCAO)\b/.test(norm(d.diluicao))&&/\b\d+(?:[.,]\d+)?\s*ML\s*\/\s*H\b/.test(norm(d.modoAdministracao))&&!/\b(?:SOS|ACM)\b/.test(norm(d.posologia))
   add(manutencao?'hidratacaoPrescritaP6':'prescManualP6',valor,r)
  }else if(tabela==='cuidado'&&r.cells.length===2&&r.cells[0]){
   const valor=r.cells.filter(Boolean).join('\n')
   const encerrado=/\b(?:ATENDIMENTO ENCERRADO|SUSPENS[AO]|CANCELAD[OA]|ENCERRAD[OA])\b/.test(norm(valor))
   // Frequency of a check and PRN oxygen are orders, not observed vital signs.
   add(encerrado?'semDestino':/^DIETA\b/.test(n)?'dietaVia':'prescManualP6',encerrado?valor:/^DIETA\s+ZERO\b/.test(n)?'Zero':valor,r)
  }
 }
 const obs=Array.from(original.matchAll(/^[ \t]*Observa[cç][aã]o da prescri[cç][aã]o\s*:\s*([^\r\n]+)/gim))
 for(const m of obs){const valor=limpar(m[1]),key=norm(valor);if(ordens.has(key))continue;ordens.add(key);add('condutasP6',valor,{inicio:m.index!,fim:m.index!+m[0].length})}
 return saida
}
export function lerCamposOrdemHospitalar(texto:string){
 if(!/^Nome:\s*[^\n]+\nApresentação:/i.test(texto))return null
 const campo=(rotulo:string)=>texto.split('\n').find(l=>l.startsWith(rotulo+':'))?.slice(rotulo.length+1).trim()||''
 const antiga=lerQuantidadeUnidade(campo('Posologia original'))
 const horario=campo('Horário')||campo('Aprazamento')||antiga.horario
 return {nome:campo('Nome'),apresentacao:campo('Apresentação'),posologia:horario,via:campo('Via'),aprazamento:horario,quantidade:campo('Quantidade')||antiga.quantidade,unidade:campo('Unidade')||antiga.unidade,diluicao:campo('Diluição'),modoAdministracao:campo('Administração')||campo('Modo de administração')}
}
export function detalhesOrdemHospitalar(texto:string){
 const d=lerCamposOrdemHospitalar(texto);if(!d)return null
 const flags=norm(d.posologia+' '+d.modoAdministracao)
 return {nome:d.nome,detalhes:{via:d.via,aprazamento:d.aprazamento,apresentacao:d.apresentacao,dose:'',quantidade:d.quantidade,unidade:d.unidade,diluicao:d.diluicao,modoAdministracao:d.modoAdministracao,textoOriginal:texto,camposAdministracaoSeparados:true,revisaoImportacao:''},marcadores:{sos:/\bSOS\b|\bS\/N\b/.test(flags),acm:/\bACM\b/.test(flags)}}
}
export function adicionarOrdemHospitalar(s:LeitoState,texto:string):LeitoState{
 const ordem=detalhesOrdemHospitalar(texto)
 if(!ordem)return s
 const lista=[...(s.prescManual||[])],detalhes={...(s.prescManualDetalhes||{})},marcadores={...(s.prescManualMarcadores||{})}
 if(lista.some((_,i)=>norm(detalhes[String(i)]?.textoOriginal||'')===norm(texto)))return s
 const i=lista.findIndex((v,j)=>!v.trim()&&!detalhes[String(j)]?.textoOriginal),index=i<0?lista.length:i
 lista[index]=ordem.nome;detalhes[String(index)]=ordem.detalhes;marcadores[String(index)]=ordem.marcadores
 if(lista.at(-1)?.trim())lista.push('')
 return {...s,prescManual:lista,prescManualDetalhes:detalhes,prescManualMarcadores:marcadores}
}
export function manutencaoHospitalar(texto:string){
 const d=lerCamposOrdemHospitalar(texto)
 if(!d||!/^GLICOSE\s*5\s*%|^SORO GLICOSADO\s*5\s*%/i.test(d.apresentacao)||!/\b(?:APORTE HIDRICO|MANUTENCAO)\b/.test(norm(d.diluicao))||/\b(?:SOS|ACM)\b/.test(norm(d.posologia+' '+d.modoAdministracao)))return null
 const vazao=norm(d.modoAdministracao).match(/\b(\d+(?:[.,]\d+)?)\s*ML\s*\/\s*H\b/)?.[1]?.replace(',','.')
 if(!vazao||!Number.isFinite(Number(vazao))||Number(vazao)<=0)return null
 return {solucao:'SG 5%',vazao}
}
