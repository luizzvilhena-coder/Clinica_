import type {LeitoState} from './uti'
import {juntarLinhaUnicaP6} from './itens-linha-unica-p6'

type Secao={heading:string;lines:string[]}
export type RevisaoTextoEvolucaoP6={texto:string;fonte:string}
export type AlteracoesTextoEvolucaoP6=Record<string,string>
const chave=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase()
const aliases:Record<string,string>={'GASOMETRIAS':'GASOMETRIA','LABORATORIOS':'LABORATORIO','SEDACAO E ANALGESIA':'SEDACAO','CONDUTAS':'CONDUTA','PLANO DE CONDUTA':'CONDUTA','PARECERES':'AVALIACAO','AVALIACOES DE ESPECIALISTAS':'AVALIACAO','AVALIACAO DE ESPECIALISTAS':'AVALIACAO','ATB ATUAL':'ANTIBIOTICOS ATUAIS','ATBS ATUAIS':'ANTIBIOTICOS ATUAIS','ATB PREVIO':'ANTIBIOTICOS PREVIOS','ATBS PREVIOS':'ANTIBIOTICOS PREVIOS','LAB':'LABORATORIO','EXAMES LABORATORIAIS':'LABORATORIO'}
const nome=(titulo:string)=>{const n=chave(titulo.split(':')[0]);return n.startsWith('RECEBE (')?'RECEBE':aliases[n]||n}
const topicos=new Set(['EVOLUCAO MEDICA','DIH','DIU','PROCEDENCIA','SUPORTES INTENSIVOS','CONTROLES E SINAIS VITAIS','NOME COMPLETO','IDADE','ID','HIPOTESE DIAGNOSTICA','HD','DIAGNOSTICO SECUNDARIO','ANTECEDENTES PESSOAIS','AMP','AMF','ALERGIAS','ANTIBIOTICOS ATUAIS','ANTIBIOTICOS PREVIOS','CULTURAS','DISPOSITIVOS','DISPOSITIVOS PREVIOS','SEDACAO','DROGAS VASOATIVAS','PROFILAXIAS','PARAMETROS VENTILATORIOS','HDA','ADMISSOES','EVOLUCAO','EXAME FISICO','LABORATORIO','EXAMES DE IMAGEM','EXAMES COMPLEMENTARES','AVALIACAO','PROBLEMAS ATIVOS','PENDENCIAS','CONDUTA','DIETA','RECEBE','SINAIS VITAIS','HIDRATACAO','GASOMETRIA','AVALIACAO NEUROLOGICA','PRESCRICAO','METAS','ANTECEDENTES FAMILIARES','RECONCILIACAO MEDICAMENTOSA','HEMODIALISE','DIURESE E BALANCO HIDRICO','EVACUACAO'])
const limpar=(v:string)=>v.replace(/\r\n?/g,'\n').split('\n').map(l=>l.trim().replace(/^[-•*][ \t]*/, '')).filter(Boolean).join('\n')
const igual=(a:string,b:string)=>chave(limpar(a))===chave(limpar(b))
function blocos(texto:string){
 const mapa:Record<string,string>={}
 let atual='',linhas:string[]=[]
 const fechar=()=>{if(atual)mapa[atual]=linhas.join('\n').trim()}
 for(const linha of texto.replace(/\r\n?/g,'\n').split('\n')){
  const m=/^[ \t]*#[ \t]*([^:\n]+)(?::[ \t]*(.*))?$/.exec(linha),k=m?nome(m[1]):''
  if(m&&topicos.has(k)){fechar();atual=k;linhas=m[2]?[m[2]]:[]}
  else if(atual)linhas.push(linha)
 }
 fechar();return mapa
}
// Compare against exactly what was displayed when editing began, not the
// newest chart: untouched stale blocks must never overwrite a later card edit.
export function alteracoesTextoEvolucaoP6(base:string,texto:string):AlteracoesTextoEvolucaoP6{
 const antes=blocos(base),depois=blocos(texto),delta:AlteracoesTextoEvolucaoP6={}
 for(const [k,v] of Object.entries(depois)){
  if(k==='EVOLUCAO MEDICA'||k==='DIH'||k==='DIU'||k==='ID'||k==='NOME COMPLETO'||k==='IDADE')continue
  if(!igual(antes[k]||'',v))delta[k]=v
 }
 return delta
}
function fonte(sec:Secao|undefined){return sec?JSON.stringify([sec.heading,sec.lines]):''}
function fonteTopico(s:LeitoState,k:string,secoes:Secao[]){
 // The full laboratory history is part of the source even when the report
 // displays only two samples. No manual text may mask a changed sample.
 const extra=k==='LABORATORIO'||k==='EXAMES COMPLEMENTARES'?JSON.stringify(s.labHistory||[]):''
 return fonte(secoes.find(sec=>nome(sec.heading)===k))+extra
}
export function aplicarEdicaoTextoEvolucaoP6(s:LeitoState,delta:AlteracoesTextoEvolucaoP6,secoes:Secao[],data:string,setor:string):LeitoState{
 const next={...s},revisoes={...s.revisoesTextoEvolucaoP6}
 for(const [k,v] of Object.entries(delta)){
  const texto=limpar(v)
  if(k==='EVOLUCAO'){Object.assign(next,{evolucaoRascunhoP6:v});continue}
  if(k==='CONDUTA'){next.condutas=texto?texto.split('\n'):[];next.condutasAtualizadasEmP6=new Date().toISOString();delete revisoes[k];continue}
  if(k==='HIPOTESE DIAGNOSTICA'){next.diag=setor==='Pediatria'?juntarLinhaUnicaP6(texto):v.trim().replace(/\r?\n/g,' ');delete revisoes[k];continue}
  if(k==='DIAGNOSTICO SECUNDARIO'){next.diagSecundaria=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='PROCEDENCIA'){next.procedencia=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='RECONCILIACAO MEDICAMENTOSA'){next.reconciliacaoMedicamentosa=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='ANTECEDENTES PESSOAIS'){next.antecedentes=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='ALERGIAS'){next.alergias=juntarLinhaUnicaP6(texto);delete revisoes[k];continue}
  if(k==='HDA'){Object.assign(next,{hdaP6:texto,hdaDataP6:data,hdaRascunhoP6:''});delete revisoes[k];continue}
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
 return Object.entries(s.revisoesTextoEvolucaoP6||{}).filter(([k,v])=>v.fonte===fonteTopico(s,k,secoes))
}
export function aplicarRevisoesTextoEvolucaoP6(s:LeitoState,secoes:Secao[],fonteAtual:Secao[],opcoes:{incluirAtbs?:boolean;todosLabs?:boolean}={}){
 const revisoes=new Map(revisoesAtivasEvolucaoP6(s,fonteAtual))
 return secoes.map(sec=>{
  const k=nome(sec.heading),v=revisoes.get(k)
  if(!v||(opcoes.incluirAtbs===false&&k.startsWith('ANTIBIOTICOS')))return sec
  return {...sec,lines:v.texto?v.texto.split('\n'):[]}
 })
}
