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
 const aprazamento=deslocado?'':hora
 const quantidade=deslocado?hora:q
 return ['Nome: '+nome,'Apresentação: '+rotulo,'Posologia original: '+pos,'Via: '+viaNormal(via),'Aprazamento: '+aprazamento,'Dispensação (farmácia): '+[quantidade&&'Qtd '+quantidade,dia&&'Dia '+dia,noite&&'Noite '+noite].filter(Boolean).join(' · '),'Diluição: '+diluicao,'Modo de administração: '+obs].join('\n')
}
export function lerPrescricaoHospitalarColada(original:string):TrechoRapido[]|null{
 const linhas=linhasTabela(original)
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
  if(/^(?:MEDICAMENTOS|PACIENTE\s*:|DATA NASC|PRESCRICAO MEDICA)/.test(n)||/^\d[\d./-]*$/.test(n)){tabela='';continue}
  // Only rows matching the table schema; never attach document headers to a drug.
  if(tabela==='med'&&r.cells.length>=3&&r.cells[0]&&r.cells[1]&&r.cells[2]){
   const valor=camposMedicamento(r),key=norm(valor)
   if(ordens.has(key)){add('semDestino',valor,r);continue}ordens.add(key)
   const d=lerCamposOrdemHospitalar(valor)!
   const manutencao=/^(?:\(MAV\)\s*)?(?:GLICOSE|SORO GLICOSADO)\s*5\s*%/i.test(d.apresentacao)&&/\b(?:APORTE HIDRICO|MANUTENCAO)\b/.test(norm(d.diluicao))&&/\b\d+(?:[.,]\d+)?\s*ML\s*\/\s*H\b/.test(norm(d.modoAdministracao))&&!/\b(?:SOS|ACM)\b/.test(norm(d.posologia))
   add(manutencao?'hidratacaoPrescritaP6':'prescManualP6',valor,r)
  }else if(tabela==='cuidado'&&r.cells.length===2&&r.cells[0]){
   const valor=r.cells.filter(Boolean).join('\n')
   const encerrado=/\b(?:ATENDIMENTO ENCERRADO|SUSPENS[AO]|CANCELAD[OA]|ENCERRAD[OA])\b/.test(norm(r.cells[1]||''))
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
 return {nome:campo('Nome'),apresentacao:campo('Apresentação'),posologia:campo('Posologia original'),via:campo('Via'),aprazamento:campo('Aprazamento'),dispensacao:campo('Dispensação (farmácia)'),diluicao:campo('Diluição'),modoAdministracao:campo('Modo de administração')}
}
export function detalhesOrdemHospitalar(texto:string){
 const d=lerCamposOrdemHospitalar(texto);if(!d)return null
 const flags=norm(d.posologia+' '+d.modoAdministracao)
 return {nome:d.nome,detalhes:{via:d.via,aprazamento:d.aprazamento,apresentacao:d.apresentacao,dose:'',quantidade:'',unidade:'',diluicao:d.diluicao,modoAdministracao:[d.modoAdministracao,d.posologia&&'Posologia original: '+d.posologia,d.dispensacao&&'Dispensação (farmácia): '+d.dispensacao].filter(Boolean).join('\n'),textoOriginal:texto,camposAdministracaoSeparados:true,revisaoImportacao:'Conferir dose administrada. Apresentação e dispensação não são dose.'},marcadores:{sos:/\bSOS\b|\bS\/N\b/.test(flags),acm:/\bACM\b/.test(flags)}}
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
