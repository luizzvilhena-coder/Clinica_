import {ausenciaSuporteTextoP6} from './ausencia-suportes-p6'
import type {LeitoState} from './uti'
import {juntarLinhaUnicaP6} from './itens-linha-unica-p6'
import {lerAdmissaoLinhaP6} from './leitor-topicos-evolucao'

type Secao={heading:string;lines:string[]}
export type RevisaoTextoEvolucaoP6={texto:string;fonte:string}
export type AlteracoesTextoEvolucaoP6=Record<string,string>
const chave=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()
const aliases:Record<string,string>={'ANTIMICROBIANOS ATUAIS':'ANTIBIOTICOS ATUAIS','ANTIMICROBIANOS PREVIOS':'ANTIBIOTICOS PREVIOS','ADMISSAO':'ADMISSOES','ADMISSAO HOSPITALAR':'ADMISSOES','HD':'HIPOTESE DIAGNOSTICA','AMP':'ANTECEDENTES PESSOAIS','AMF':'ANTECEDENTES FAMILIARES','GASOMETRIAS':'GASOMETRIA','LABORATORIOS':'LABORATORIO','SEDACAO E ANALGESIA':'SEDACAO','CONDUTAS':'CONDUTA','PLANO DE CONDUTA':'CONDUTA','PARECERES':'AVALIACAO','AVALIACOES DE ESPECIALISTAS':'AVALIACAO','AVALIACAO DE ESPECIALISTAS':'AVALIACAO','ATB ATUAL':'ANTIBIOTICOS ATUAIS','ATBS ATUAIS':'ANTIBIOTICOS ATUAIS','ATB PREVIO':'ANTIBIOTICOS PREVIOS','ATBS PREVIOS':'ANTIBIOTICOS PREVIOS','LAB':'LABORATORIO','EXAMES LABORATORIAIS':'LABORATORIO'}
export const nomeTopicoTextoEvolucaoP6=(titulo:string)=>{const n=chave(titulo.split(':')[0]);return n.startsWith('RECEBE (')?'RECEBE':aliases[n]||n}
const topicos=new Set(['EVOLUCAO MEDICA','DIH','DIU','PROCEDENCIA','SUPORTES INTENSIVOS','CONTROLES E SINAIS VITAIS','NOME COMPLETO','IDADE','ID','HIPOTESE DIAGNOSTICA','HD','DIAGNOSTICO SECUNDARIO','ANTECEDENTES PESSOAIS','AMP','AMF','ALERGIAS','ANTIBIOTICOS ATUAIS','ANTIBIOTICOS PREVIOS','CULTURAS','DISPOSITIVOS','DISPOSITIVOS PREVIOS','SEDACAO','DROGAS VASOATIVAS','PROFILAXIAS','PARAMETROS VENTILATORIOS','HDA','ADMISSOES','EVOLUCAO','EXAME FISICO','LABORATORIO','EXAMES DE IMAGEM','EXAMES COMPLEMENTARES','AVALIACAO','PROBLEMAS ATIVOS','PENDENCIAS','CONDUTA','DIETA','RECEBE','SINAIS VITAIS','HIDRATACAO','GASOMETRIA','AVALIACAO NEUROLOGICA','PRESCRICAO','METAS','ANTECEDENTES FAMILIARES','RECONCILIACAO MEDICAMENTOSA','HEMODIALISE','DIURESE E BALANCO HIDRICO','EVACUACAO','BUNDLE DE UTI'])
const limpar=(v:string)=>v.replace(/\r\n?/g,'\n').split('\n').map(l=>l.trim().replace(/^[-•*][ \t]*/, '')).filter(Boolean).join('\n')
const igual=(a:string,b:string)=>chave(limpar(a))===chave(limpar(b))
export function blocosTextoEvolucaoP6(texto:string){
 const mapa:Record<string,string>={}
 let atual='',linhas:string[]=[]
 const fechar=()=>{if(atual)mapa[atual]=linhas.join('\n').trim()}
 for(const linha of texto.replace(/\r\n?/g,'\n').split('\n')){
  const m=/^[ \t]*#[ \t]*([^:\n]+)(?::[ \t]*(.*))?$/.exec(linha),k=m?nomeTopicoTextoEvolucaoP6(m[1]):''
  if(m&&topicos.has(k)){fechar();atual=k;linhas=m[2]?[m[2]]:[]}
  else if(m){fechar();atual='TEXTO LIVRE/'+chave(m[1]);linhas=m[2]?[m[2]]:[]}
  else if(atual)linhas.push(linha)
 }
 fechar();return mapa
}
// Compare against exactly what was displayed when editing began, not the
// newest chart: untouched stale blocks must never overwrite a later card edit.
export function alteracoesTextoEvolucaoP6(base:string,texto:string):AlteracoesTextoEvolucaoP6{
 const antes=blocosTextoEvolucaoP6(base),depois=blocosTextoEvolucaoP6(texto),delta:AlteracoesTextoEvolucaoP6={}
 for(const k of new Set([...Object.keys(antes),...Object.keys(depois)])){
  const v=depois[k]??''
  if(k==='BUNDLE DE UTI'||k==='EVOLUCAO MEDICA'||k==='DIH'||k==='DIU'||k==='ID'||k==='NOME COMPLETO'||k==='IDADE'||k==='SUPORTES INTENSIVOS'||k==='CONTROLES E SINAIS VITAIS'||k==='EXAMES COMPLEMENTARES')continue
  if(!igual(antes[k]||'',v))delta[k]=v
 }
 return delta
}
function fonte(sec:Secao|undefined){return sec?JSON.stringify([sec.heading,sec.lines]):''}
function fonteTopico(s:LeitoState,k:string,secoes:Secao[]){
 // The full laboratory history is part of the source even when the report
 // displays only two samples. No manual text may mask a changed sample.
 const extra=k==='LABORATORIO'||k==='EXAMES COMPLEMENTARES'?JSON.stringify(s.labHistory||[]):''
 return fonte(secoes.find(sec=>nomeTopicoTextoEvolucaoP6(sec.heading)===k))+extra
}
export function aplicarEdicaoTextoEvolucaoP6(s:LeitoState,delta:AlteracoesTextoEvolucaoP6,secoes:Secao[],data:string,setor:string):LeitoState{
 const next={...s},revisoes={...s.revisoesTextoEvolucaoP6}
 for(const [k,v] of Object.entries(delta)){
  if(k==='BUNDLE DE UTI'||k==='TEXTO LIVRE/BUNDLE DE UTI')continue
  const texto=limpar(v)
  const ausencia=ausenciaSuporteTextoP6(next,k,texto);if(ausencia){Object.assign(next,ausencia);delete revisoes[k];continue}
  if(k==='EVOLUCAO'){Object.assign(next,{evolucaoRascunhoP6:v});continue}
  if(k==='CONDUTA'){next.condutas=texto?texto.split('\n'):[];next.condutasAtualizadasEmP6=new Date().toISOString();delete revisoes[k];continue}
  if(k==='HIPOTESE DIAGNOSTICA'){next.diag=setor==='Pediatria'?juntarLinhaUnicaP6(texto):v.trim().replace(/\r?\n/g,' ');delete revisoes[k];continue}
  if(k==='DIAGNOSTICO SECUNDARIO'){next.diagSecundaria=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='PROCEDENCIA'){next.procedencia=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='RECONCILIACAO MEDICAMENTOSA'){next.reconciliacaoMedicamentosa=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='ANTECEDENTES PESSOAIS'){next.antecedentes=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='ALERGIAS'){next.alergias=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='HDA'){Object.assign(next,{hdaP6:texto,hdaDataP6:data,hdaRascunhoP6:''});delete revisoes[k];continue}
  if(k==='METAS'){next.metas=texto?texto.split('\n'):[];next.metasHistoricoP6=(s.metasHistoricoP6||[]).filter(m=>next.metas.includes(m.descricao));delete revisoes[k];continue}
  if(k==='ANTECEDENTES FAMILIARES'&&setor==='Pediatria'&&next.pediatricHistory){next.pediatricHistory={...next.pediatricHistory,familiares:juntarLinhaUnicaP6(texto)};delete revisoes[k];continue}
  if(k==='ADMISSOES'&&setor!=='Enfermaria'){
   const antigas=(s as LeitoState&{admissoesP6?:AdmissaoEditavelP6[]}).admissoesP6||[]
   const registros=editarAdmissoesTextoP6(antigas,v,data)
   Object.assign(next,{admissoesP6:registros});delete revisoes[k];continue
  }
  if(k==='EXAME FISICO'){
   const campos:Record<string,string>={GERAL:'geral',NEUROLOGICO:'neurologico',NEURO:'neurologico',AC:'cardiovascular',CARDIOVASCULAR:'cardiovascular',AP:'respiratorio',RESPIRATORIO:'respiratorio',ABD:'abdominal',ABDOMINAL:'abdominal',GU:'geniturinario',GENITURINARIO:'geniturinario',EXT:'extremidades',EXTREMIDADES:'extremidades'}
   const exame:Record<string,string>={geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''}
   let campo='',valido=true
   for(const linha of texto.split('\n').filter(Boolean)){
    const m=/^([^:]+):\s*(.*)$/.exec(linha),destino=m?campos[chave(m[1])]:''
    if(destino){campo=destino;exame[campo]=m![2]}
    else if(campo)exame[campo]+='\n'+linha
    else valido=false
   }
   if(valido){const antigos=(s as LeitoState&{examesFisicosP6?:Array<Record<string,string>>}).examesFisicosP6||[];Object.assign(next,{examesFisicosP6:[...antigos,{...exame,id:crypto.randomUUID(),data}]});delete revisoes[k];continue}
  }
  // Never infer or silently change structured clinical values or medication
  // orders from free text. Retain the physician's exact revised document block.
  // The next structured edit supersedes it.
  revisoes[k]={texto:v,fonte:fonteTopico(s,k,secoes)}
 }
 next.revisoesTextoEvolucaoP6=Object.keys(revisoes).length?revisoes:undefined
 return next
}
export function revisoesAtivasEvolucaoP6(s:LeitoState,secoes:Secao[]){
 return Object.entries(s.revisoesTextoEvolucaoP6||{}).filter(([k,v])=>k!=='BUNDLE DE UTI'&&k!=='TEXTO LIVRE/BUNDLE DE UTI'&&v.fonte===fonteTopico(s,k,secoes))
}
export function aplicarRevisoesTextoEvolucaoP6(s:LeitoState,secoes:Secao[],fonteAtual:Secao[],opcoes:{incluirAtbs?:boolean;todosLabs?:boolean}={}){
 const revisoes=new Map(revisoesAtivasEvolucaoP6(s,fonteAtual))
 const presentes=new Set(secoes.map(sec=>nomeTopicoTextoEvolucaoP6(sec.heading)))
 const resultado=secoes.map(sec=>{
  const k=nomeTopicoTextoEvolucaoP6(sec.heading),v=revisoes.get(k)
  if(!v||(opcoes.incluirAtbs===false&&k.startsWith('ANTIBIOTICOS')))return sec
  return {...sec,lines:v.texto?v.texto.split('\n'):[]}
 })
 for(const [k,v] of revisoes)if(!presentes.has(k)&&v.texto&&(topicos.has(k)||k.startsWith('TEXTO LIVRE/'))&&!(opcoes.incluirAtbs===false&&k.startsWith('ANTIBIOTICOS')))resultado.push({heading:(k.startsWith('TEXTO LIVRE/')?k.slice(12):k)+':',lines:v.texto.split('\n')})
 return resultado
}


type AdmissaoEditavelP6={id:string;local:string;data:string;texto:string}
const dataExibidaP6=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d
const linhaAdmissaoP6=(a:AdmissaoEditavelP6)=>[a.local,dataExibidaP6(a.data),a.texto].filter(Boolean).join(' — ')
/** Group pasted admission paragraphs and preserve matching records/IDs.
 * Unrecognized prose stays under an undated admission instead of being discarded. */
export function editarAdmissoesTextoP6(antigas:AdmissaoEditavelP6[],valor:string,hoje:string):AdmissaoEditavelP6[]{
 const blocos:{nome:string;data:string;texto:string}[]=[]
 const locais=antigas.map(a=>chave(a.local))
 const linhas=valor.replace(/\r\n?/g,'\n').split('\n').map(l=>l.trim().replace(/^[-•*]\s*/,'')).filter(Boolean)
 for(const linha of linhas){
  const partes=linha.split(/\s+[—–|]\s+/),cab=partes[0].split(':')[0].trim()
  const setorExplicito=locais.includes(chave(cab))||/^(?:UTI|CTI|TIH|SV|SA|SALA VERMELHA|SALA AMARELA|ENFERMARIA|PRONTO[ -]SOCORRO|HOSPITAL|ADMISSAO)(?:\b|$)/.test(chave(cab))
  const dataSeparada=partes.length>=3&&/^\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*\d{2,4})?$/.test(partes[1])
  const candidato=setorExplicito||dataSeparada?lerAdmissaoLinhaP6(dataSeparada?partes[0]+' '+partes[1]+': '+partes.slice(2).join(' — '):linha,hoje):null
  if(/^(?:TIH|UTI(?:\s+[A-Z0-9]+){0,2}|CTI(?:\s+[A-Z0-9]+){0,2}|SV|SA|SALA VERMELHA|SALA AMARELA|ENFERMARIA|ADMISSAO)\s*:?$/.test(chave(linha))){blocos.push({nome:linha.replace(/:\s*$/,''),data:'',texto:''});continue}
  if(candidato){blocos.push(candidato);continue}
  if(blocos.length){const b=blocos[blocos.length-1];b.texto=[b.texto,linha].filter(Boolean).join('\n');continue}
  blocos.push({nome:'Admissão',data:'',texto:linha})
 }
 const usados=new Set<string>()
 return blocos.map(b=>{
  const atual={local:b.nome,data:b.data,texto:b.texto}
  const exato=antigas.find(a=>!usados.has(a.id)&&chave(limpar(linhaAdmissaoP6(a)))===chave(limpar(linhaAdmissaoP6({...atual,id:''}))))
  const mesmoLocal=antigas.filter(a=>!usados.has(a.id)&&chave(a.local)===chave(b.nome)&&a.data===b.data)
  const anterior=exato||(mesmoLocal.length===1&&blocos.filter(x=>chave(x.nome)===chave(b.nome)&&x.data===b.data).length===1?mesmoLocal[0]:undefined)
  if(anterior)usados.add(anterior.id)
  return exato||{...anterior,...atual,id:anterior?.id||crypto.randomUUID()}
 })
}


