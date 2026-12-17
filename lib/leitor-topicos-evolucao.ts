import {ausenciaSuporteTextoP6} from './ausencia-suportes-p6'
import {type LeitoState,nomeProfilaxiaAtual} from './uti'
import {acrescentarItemLinhaUnicaP6} from './itens-linha-unica-p6'
import {antibioticoNoInicioP6,encontrarAntibioticosP6} from './antibioticos-alias-p6'
import {mesclarLaboratorioDatado} from './admissao-rapida'
import {aplicarComplementoClinico,lerInfusaoImportada} from './importacao-clinica'
import {lerCulturaImportada,aplicarCulturaImportada} from './culturas-importacao'
import {reconhecerOrdemBundle,aplicarOrdemBundle} from './importacao-bundle-prescricao'
import {lerGasometria,atualizarGasometrias,separarGasometrias} from './gasometria'
import {problemasAtivosP6,chaveProblemaP6} from './problemas-ativos-p6'
import {nomeCadastradoP6,nomesCadastradosP6,aplicarAliasesLaboratorioP6,type AliasClinicoP6} from './dicionario-clinico-p6'
import {normalizarNomeDispositivoP6} from './nomes-dispositivos-p6'

export const TOPICOS_EVOLUCAO_P6=[
 ['HIPÓTESE DIAGNÓSTICA','HD diagnóstico'],['DIAGNÓSTICO SECUNDÁRIO','diagnóstico'],['ANTECEDENTES PESSOAIS','AMP antecedentes'],['ANTECEDENTES FAMILIARES','AMF'],['PROCEDÊNCIA','procedencia'],['ALERGIAS','alergia'],['RECONCILIAÇÃO MEDICAMENTOSA','reconciliacao medicamentos de uso habitual'],
 ['ANTIMICROBIANOS ATUAIS','ATB ATBS antibióticos antimicrobianos atuais'],['ANTIMICROBIANOS PRÉVIOS','ATB ATBS antibióticos antimicrobianos prévios anteriores'],
 ['CULTURAS','hemocultura urocultura'],['DISPOSITIVOS','cateteres acessos'],['DISPOSITIVOS PRÉVIOS','cateteres retirados'],['SEDAÇÃO','sedativos analgesia'],['DROGAS VASOATIVAS','DVA vasopressores'],
 ['PROFILAXIAS','TEV LAMG'],['PARÂMETROS VENTILATÓRIOS','VM O2 ventilação oxigênio'],['SINAIS VITAIS','SV controles'],['DIETA','nutrição'],['HIDRATAÇÃO','água fluidos'],['HDA','história'],['ADMISSÕES','admissão'],['EVOLUÇÃO','narrativa'],
 ['EXAME FÍSICO','EF exame'],['LABORATÓRIO','LAB exames laboratoriais'],['EXAMES DE IMAGEM','imagem TC RX USG RM'],['AVALIAÇÃO DE ESPECIALISTAS','parecer interconsulta avaliação especialistas'],['PROBLEMAS ATIVOS','problemas'],['PENDÊNCIAS','pendência'],['CONDUTA','condutas plano'],['METAS','plano de cuidado'],['GASOMETRIA','gaso gasometria arterial venosa capilar'],['AVALIAÇÃO NEUROLÓGICA','RASS BPS Glasgow'],
] as const
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
const topicoPermitido=(titulo:string,setor:string)=>(setor==='Pediatria'||norm(titulo)!=='ANTECEDENTES FAMILIARES')&&(setor!=='Enfermaria'||norm(titulo)!=='ADMISSOES')
export function sugestoesTopicosP6(linha:string,setor:string){
 const m=/^[ \t]*#[ \t]*([^:\n]*)$/.exec(linha)
 if(!m)return []
 const q=norm(m[1]).replace(/^(?:A|O|OS|AS)\s+(?=\S)/,'')
 return TOPICOS_EVOLUCAO_P6.filter(([t])=>topicoPermitido(t,setor)).filter(([t,a])=>(!q||norm(t).startsWith(q)||norm(a).split(' ').some(x=>x.startsWith(q))||q.length>1&&norm(a).includes(q))).map(([t])=>t)
}
export function contextoLinhaP6(texto:string,pos:number){
 const cursor=Math.max(0,Math.min(pos,texto.length))
 const inicio=cursor===0?0:texto.lastIndexOf('\n',cursor-1)+1,fim=texto.indexOf('\n',cursor),final=fim<0?texto.length:fim
 const linha=texto.slice(inicio,final)
 // A full blank line closes a structured guide. The first line after
 // a heading (or after a confirmed bullet) remains inside that guide.
 const anteriores=texto.slice(0,inicio)
 const titulos=[...anteriores.matchAll(/^[ \t]*#[ \t]*([^:\n]+)(?::[^\n]*)?$/gm)]
 const ultimo=titulos.at(-1)
 let topico=norm(ultimo?.[1]||'')
 if(ultimo&&!TOPICOS_DIRETOS_P6.has(topico)){
  const depois=anteriores.slice((ultimo.index??0)+ultimo[0].length)
  if(/\n[ \t\r]*\n/.test(depois)||(!linha.trim()&&fim>=0))topico=''
 }
 return {inicio,fim:final,linha,topico:normalizarTopicoLeitorP6(topico)}
}
export const TOPICOS_DIRETOS_P6=new Set(['HIPOTESE DIAGNOSTICA','DIAGNOSTICO SECUNDARIO','PROCEDENCIA','RECONCILIACAO MEDICAMENTOSA','ANTECEDENTES PESSOAIS','ALERGIAS','HDA','EVOLUCAO','CONDUTA','EXAME FISICO'])

const aliasTopicosP6:Record<string,string>={'ANTIMICROBIANOS ATUAIS':'ANTIBIOTICOS ATUAIS','ANTIMICROBIANOS PREVIOS':'ANTIBIOTICOS PREVIOS','ADMISSAO':'ADMISSOES','ADMISSAO HOSPITALAR':'ADMISSOES','DISPOSITIVO':'DISPOSITIVOS','LABORATORIOS':'LABORATORIO','GASOMETRIAS':'GASOMETRIA','GASOMETRIA ARTERIAL':'GASOMETRIA','GASOMETRIA VENOSA':'GASOMETRIA','GASOMETRIA CAPILAR':'GASOMETRIA','SEDACAO E ANALGESIA':'SEDACAO','AVALIACAO':'AVALIACAO DE ESPECIALISTAS','AVALIACOES DE ESPECIALISTAS':'AVALIACAO DE ESPECIALISTAS','PARECERES':'AVALIACAO DE ESPECIALISTAS','ATBS ATUAIS':'ANTIBIOTICOS ATUAIS','ATBS PREVIOS':'ANTIBIOTICOS PREVIOS','ATB ATUAL':'ANTIBIOTICOS ATUAIS','ATB PREVIO':'ANTIBIOTICOS PREVIOS','CONDUTAS':'CONDUTA','HD':'HIPOTESE DIAGNOSTICA','AMP':'ANTECEDENTES PESSOAIS','AMF':'ANTECEDENTES FAMILIARES','LAB':'LABORATORIO'}
export function normalizarTopicoLeitorP6(titulo:string){const t=norm(titulo);return aliasTopicosP6[t]||t}
export function tituloVinculavelP6(linha:string,setor:string){
 const m=/^[ \t]*#[ \t]*([^:\n]+?)[ \t]*(?::[ \t]*)?$/.exec(linha)
 if(!m)return ''
 const t=normalizarTopicoLeitorP6(m[1])
 return TOPICOS_EVOLUCAO_P6.some(([nome])=>normalizarTopicoLeitorP6(nome)===t&&topicoPermitido(t,setor))?t:''
}
export function pontoVinculoEvolucaoP6(texto:string,pos:number,setor:string){
 const c=contextoLinhaP6(texto,pos)
 if(pos!==c.inicio+c.linha.trimEnd().length||!c.linha.trim())return null
 const titulo=tituloVinculavelP6(c.linha,setor)
 if(c.linha.trimStart().startsWith('#')&&!titulo)return null
 let topico=titulo||c.topico
 if(!titulo){
  const anterior=texto.slice(0,c.inicio),cab=[...anterior.matchAll(/^[ \t]*#[ \t]*[^\n]+$/gm)].at(-1)
  if(!cab)return null
  const reconhecido=tituloVinculavelP6(cab[0],setor)
  if(!reconhecido)return null
  // Existing bullets remain editable after an empty line inside a section.
  // Free prose beyond a blank boundary remains free.
  if(/\n[ \t\r]*\n/.test(anterior.slice((cab.index??0)+cab[0].length))&&!/^[ \t]*[-•*][ \t]+\S/.test(c.linha))return null
  topico=reconhecido
 }
 if(!TOPICOS_EVOLUCAO_P6.some(([nome])=>normalizarTopicoLeitorP6(nome)===topico&&topicoPermitido(topico,setor)))return null
 return {...c,topico}
}

export function tituloVazioNoCursorP6(texto:string,pos:number,setor:string){
 const c=pontoVinculoEvolucaoP6(texto,pos,setor)
 if(!c||!tituloVinculavelP6(c.linha,setor))return false
 const proxima=texto.slice(c.fim).split('\n').slice(1).find(l=>l.trim())
 return !proxima||proxima.trimStart().startsWith('#')
}

function dataISO(v:string,hoje:string){
 const m=/^(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{4}|\d{2}))?$/.exec(v.trim())
 if(!m)return ''
 const ano=m[3]?(m[3].length===2?2000+Number(m[3]):Number(m[3])):Number(hoje.slice(0,4)),mes=Number(m[2]),dia=Number(m[1]),d=new Date(Date.UTC(ano,mes-1,dia))
 return d.getUTCFullYear()===ano&&d.getUTCMonth()===mes-1&&d.getUTCDate()===dia?d.toISOString().slice(0,10):''
}
function datado(v:string,hoje:string){
 const m=/^(.+?)\s*(?:[;|—–]\s*)?\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)\s*\)?\s*(?:[:;|—–-]\s*)?([\s\S]*)$/.exec(v)
 const data=m?dataISO(m[2],hoje):''
 return m&&data&&m[3].trim()?{nome:m[1].trim().replace(/[|—–]+$/,'').trim(),data,texto:m[3].trim()}:null
}
/** Only the admission heading supplies a date; dates in the narrative are not collection dates. */
export function lerAdmissaoLinhaP6(v:string,hoje:string){
 const partes=v.split(/\s+[—–|]\s+/);if(partes.length>=3&&/^\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*\d{2,4})?$/.test(partes[1])){const data=dataISO(partes[1],hoje);return data?{nome:partes[0].trim(),data,texto:partes.slice(2).join(' — ').trim()}:null}
 const separado=/^(.+?)(?:\s*:\s*|\s+[—–|]\s+|\s+-\s+)([\s\S]+)$/.exec(v)
 if(separado){
  const cab=separado[1].trim(),texto=separado[2].trim()
  if(!cab||!texto)return null
  const d=/(?:\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?|\d{4}-\d{2}-\d{2})/.test(cab)
  if(!d){const nome=cab.replace(/\s*[\[(]?(?:SEM DATA|DATA NAO INFORMADA|DATA NÃO INFORMADA)[\])]?\s*$/i,'').trim();return nome?{nome,data:'',texto}:null}
  // Parse only the heading, never scan the narrative for another date.
  return datado(cab+': '+texto,hoje)
 }
 const semSeparador=/^(TIH|UTI|CTI|SV|SA|SALA VERMELHA|SALA AMARELA|ENFERMARIA)\s+(.+)$/i.exec(v)
 if(semSeparador&&!/\d{1,2}\s*[/.-]\s*\d{1,2}/.test(semSeparador[2]))return {nome:semSeparador[1],data:'',texto:semSeparador[2].trim()}
 return datado(v,hoje)
}
const ok=(estado:LeitoState,descricao:string)=>({estado,descricao})
const no=(motivo:string)=>({estado:null,descricao:motivo})
const id=()=>crypto.randomUUID()
const mesma=(a:string,b:string)=>norm(a)===norm(b)
export function reconhecerLinhaEvolucaoP6(s:LeitoState,topico:string,linha:string,hoje:string,setor:string,aliases:readonly AliasClinicoP6[]=[]):{estado:LeitoState|null;descricao:string}{
 const t=normalizarTopicoLeitorP6(topico),original=linha.trim().replace(/^[-•*]\s*/,'').replace(/^\d+[.)]\s*/,'').trim()
 const v=['LABORATORIO','GASOMETRIA','CULTURAS','AVALIACAO DE ESPECIALISTAS','EXAMES DE IMAGEM','ADMISSOES','ANTIBIOTICOS ATUAIS','ANTIBIOTICOS PREVIOS','DISPOSITIVOS','DISPOSITIVOS PREVIOS'].includes(t)?original.replace(/\b(\d{1,2})\s+(?:de|do)\s+(\d{1,2})(?:\s+(?:de|do)\s+(\d{4}|\d{2}))?\b/gi,(_,dia,mes,ano)=>dia+'/'+mes+(ano?'/'+ano:'')):original
 const n=norm(v)
 const ausencia=ausenciaSuporteTextoP6(s,t,v);if(ausencia)return ok(ausencia,t==='SEDACAO'?'Sem sedação e analgesia → Card':'Sem drogas vasoativas → Card')
 if(!v||v.startsWith('#'))return no('Escreva uma linha de conteúdo.')
 try{
 const camposLista={DIAGNOSTICO_SECUNDARIO:'diagSecundaria',PROCEDENCIA:'procedencia',RECONCILIACAO_MEDICAMENTOSA:'reconciliacaoMedicamentosa',ANTECEDENTES_PESSOAIS:'antecedentes',ALERGIAS:'alergias'} as const
 const campo=camposLista[t.replace(/ /g,'_') as keyof typeof camposLista]
 if(campo)return ok({...s,[campo]:acrescentarItemLinhaUnicaP6(s[campo]||'',v)},topico+' → Card')
 if(t==='HIPOTESE DIAGNOSTICA')return ok({...s,diag:setor==='Pediatria'?acrescentarItemLinhaUnicaP6(s.diag||'',v):[s.diag,v].filter(Boolean).join(' ')},topico+' → Card')
 if(t==='CONDUTA')return ok({...s,condutas:[...(s.condutas||[]).filter(a=>!mesma(a,v)),v],condutasAtualizadasEmP6:new Date().toISOString()},'Conduta → Card')
 if(t==='HDA'){const atual=s as LeitoState&{hdaP6?:string};return ok({...s,hdaP6:[atual.hdaP6,v].filter(Boolean).join('\n'),hdaDataP6:hoje,hdaRascunhoP6:''} as LeitoState,'HDA → Card')}
 if(t==='EXAME FISICO'){
  const campos:Record<string,string>={GERAL:'geral',NEUROLOGICO:'neurologico',NEURO:'neurologico',AC:'cardiovascular',CARDIOVASCULAR:'cardiovascular',AP:'respiratorio',RESPIRATORIO:'respiratorio',ABD:'abdominal',ABDOMINAL:'abdominal',GU:'geniturinario',GENITOURINARIO:'geniturinario',EXT:'extremidades',EXTREMIDADES:'extremidades'}
  const m=/^([^:]+):\s*(.+)$/.exec(v),campo=m?campos[norm(m[1])]:''
  if(!m||!campo)return no('Informe o sistema: GERAL, NEURO, AC, AP, ABD, GU ou EXT, seguido da descrição.')
  const antigos=(s as LeitoState&{examesFisicosP6?:Array<Record<string,string>>}).examesFisicosP6||[],anterior=antigos.at(-1)||{}
  const exame={geral:'',neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:'',...anterior,id:id(),data:hoje,[campo]:[anterior[campo],m[2]].filter(Boolean).join('\n')}
  return ok({...s,examesFisicosP6:[...antigos,exame]} as LeitoState,'Exame físico → Card')
 }
 if(t==='AVALIACAO DE ESPECIALISTAS'||t==='EXAMES DE IMAGEM'){
  const x=datado(v,hoje);if(!x)return no('Use nome do especialista/exame DD/MM: descrição.')
  if(t==='EXAMES DE IMAGEM'){
   if(!nomeCadastradoP6(t,x.nome,aliases)&&!/^(?:TC|TOMOGRAFIA|RX|RADIOGRAFIA|USG|ULTRASSOM|ULTRASSONOGRAFIA|RM|RESSONANCIA|ECOCARDIOGRAMA|ECO|ANGIOTC|ANGIOTOMOGRAFIA|DOPPLER|ENDOSCOPIA|COLONOSCOPIA)\b/.test(norm(x.nome)))return no('Tipo de exame não reconhecido.')
   const antigos=s.examesImagem||[],hits=antigos.filter(a=>a.data===x.data&&mesma(a.tipo,x.nome))
   if(hits.length>1)return no('Mais de um exame desse tipo na data. Edite no card.')
   const atual=hits[0],registro={...atual,id:atual?.id||id(),tipo:x.nome,data:x.data,laudo:x.texto,solicitado:atual?.solicitado||false}
   return ok({...s,examesImagem:atual?antigos.map(a=>a.id===atual.id?registro:a):[...antigos,registro]},x.nome+' · '+x.data+' → Exames de imagem')
  }
  if(!nomeCadastradoP6(t,x.nome,aliases)&&!/^(?:NEURO(?:LOGIA|CIRURGIA)?|CARDIO(?:LOGIA)?|NEFRO(?:LOGIA)?|CIRURGIA(?: .+)?|INFECTO(?:LOGIA)?|PNEUMO(?:LOGIA)?|URO(?:LOGIA)?|HEMATO(?:LOGIA)?|ONCO(?:LOGIA)?|GASTRO(?:ENTEROLOGIA)?|NUTRI(?:CAO|CIONISTA)?|FISIO(?:TERAPIA)?|ORTOPEDIA|OTORRINO(?:LARINGOLOGIA)?|PSIQUIATRIA|PSICOLOGIA|ENDOCRINO(?:LOGIA)?|DERMATO(?:LOGIA)?|REUMATO(?:LOGIA)?|OFTALMO(?:LOGIA)?|GERIATRIA|PEDIATRIA|VASCULAR|FONOAUDIOLOGIA|CUIDADOS PALIATIVOS|SERVICO SOCIAL)$/.test(norm(x.nome)))return no('Especialidade não reconhecida.')
  const antigos=s.avaliacoesEspecialistasP6||[],hits=antigos.filter(a=>a.data===x.data&&mesma(a.especialidade,x.nome))
  const legado=Object.entries(s.avaliacaoPreviaDetalhes||{}).filter(([nome,a])=>mesma(nome,x.nome)&&a.data===x.data&&s.avaliacaoPreviaEspecialistas?.[nome])
  if(hits.length+legado.length>1)return no('Mais de um parecer na data. Edite no card.')
  if(legado.length===1){const [nome,a]=legado[0];return ok({...s,avaliacaoPreviaDetalhes:{...s.avaliacaoPreviaDetalhes,[nome]:{...a,conduta:x.texto}}},x.nome+' · '+x.data+' → Especialistas')}
  const atual=hits[0],registro={...atual,id:atual?.id||id(),especialidade:x.nome,data:x.data,conduta:x.texto}
  return ok({...s,avaliacoesEspecialistasP6:atual?antigos.map(a=>a.id===atual.id?registro:a):[...antigos,registro]},x.nome+' · '+x.data+' → Especialistas')
 }
 if(t==='ANTIBIOTICOS ATUAIS'||t==='ANTIBIOTICOS PREVIOS'){
  if(/^CEFMET\b/i.test(v))return no('CEFMET: informe o nome completo ou separe os dois antimicrobianos com +. Não é possível confirmar a abreviação com segurança.')
  const atual=t.endsWith('ATUAIS')
  if(/^(SEM|NAO|NENHUM)(?: (?:ANTIBIOTICOS?|ANTIMICROBIANOS?))?$/.test(n))return ok(atual?{...s,atbSim:false}:{...s,atbPrevSim:false},'Sem antimicrobianos '+(atual?'atuais':'prévios'))
  const hits=encontrarAntibioticosP6(v)
  if(hits.some(h=>h.abreviaturaAmbigua))return no('Confirme o nome completo: '+hits.filter(h=>h.abreviaturaAmbigua).map(h=>h.termo+' (possível '+h.nome+')').join('; '))
  if(hits.length>1){
   // Only split explicit combinations. Dates and doses are not copied between drugs.
   const partes=v.split(/\s*(?:\+|;|\s+mais\s+|\s+e\s+)\s*/i)
   if(partes.length!==hits.length||partes.some(p=>!antibioticoNoInicioP6(p)))return no('Separe os antimicrobianos e confirme as datas de cada um.')
   let estado=s
   for(const parte of partes){const x=reconhecerLinhaEvolucaoP6(estado,t,parte,hoje,setor);if(!x.estado)return x;estado=x.estado}
   return ok(estado,hits.map(h=>h.nome).join(' + ')+' → '+(atual?'Antimicrobianos atuais':'Antimicrobianos prévios'))
  }
  const novoNome=nomesCadastradosP6(t,aliases).sort((a,b)=>b.length-a.length).find(a=>norm(v).startsWith(norm(a))&&!/[A-Z0-9]/.test(norm(v)[a.length]||''))
  const hit=antibioticoNoInicioP6(v)||(novoNome&&!hits.length?{nome:novoNome,fim:novoNome.length,abreviaturaAmbigua:false}:null);if(!hit||hit.abreviaturaAmbigua)return no('Antimicrobiano não reconhecido. Informe o nome completo.')
  const dataAvulsa=/^\s*(?:[·—–;:]\s*)?\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)(?![\d/.-])\s*\)?(?=\s|$|[;·—–])/.exec(v.slice(hit.fim))
  const ini=/\b(?:D[01]|IN[IÍ]CIO)\s*:?\s*\(?\s*(?:de\s+)?(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)/i.exec(v),fim=/\b(?:FIM|FINALIZA[ÇC][AÃ]O|T[ÉE]RMINO|FINALIZADO(?:\s+EM)?)\s*:?\s*\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)/i.exec(v)
  const d=ini?dataISO(ini[1],hoje):dataAvulsa?dataISO(dataAvulsa[1],hoje):'',ate=fim?dataISO(fim[1],hoje):''
  if((/\b(?:D[01]|IN[IÍ]CIO)\b/i.test(v)&&!ini)||(/\b(?:FIM|FINALIZA[ÇC][AÃ]O|T[ÉE]RMINO)\b/i.test(v)&&!fim)||((ini||dataAvulsa)&&!d)||(fim&&!ate)||(d&&ate&&ate<d))return no('Confira as datas de início e término.')
  const resto=v.slice(hit.fim+(dataAvulsa&&!ini?dataAvulsa[0].length:0)).replace(/\s*[|—–;(,-]?\s*(?:D[01]|IN[IÍ]CIO|FIM|FINALIZA[ÇC][AÃ]O|T[ÉE]RMINO|FINALIZADO(?:\s+EM)?)\s*:?\s*\(?\s*(?:de\s+)?\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?\s*\)?/gi,'').replace(/^[\s|—–:;(),-]+|[\s|;(),]+$/g,'').trim()
  if(resto&&!/\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|ui)\b/i.test(resto))return no('Use nome (D1 18/11) ou início e fim, com dose explícita se necessário.')
  const lista=((atual?s.atbs:s.atbsPrev)||[]).filter(a=>a.nome.trim()),matches=lista.filter(a=>mesma(a.nome.split(' — ')[0],hit.nome)&&(atual||!d||a.data===d))
  if(matches.length>1)return no('Mais de um esquema correspondente. Edite no card.')
  const antigo=matches[0],registro={nome:hit.nome+(resto?' — '+resto:antigo?.nome.includes(' — ')?' — '+antigo.nome.split(' — ').slice(1).join(' — '):''),data:d||antigo?.data||'',conc:antigo?.conc||'',vazao:antigo?.vazao||'',aprazamento:antigo?.aprazamento||'',fim:ate||antigo?.fim||''}
  const novos=antigo?lista.map(a=>a===antigo?registro:a):[...lista,registro]
  return ok(atual?{...s,atbSim:true,atbs:novos}:{...s,atbPrevSim:true,atbsPrev:novos},hit.nome+(d?' (D1 '+d+')':'')+(ate?' (fim '+ate+')':'')+' → '+(atual?'Antimicrobianos atuais':'Antimicrobianos prévios'))
 }
 if(t==='LABORATORIO'){
  const m=/^\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)\s*\)?\s*[:;|—–-]?\s*(.+)$/.exec(v),d=m?dataISO(m[1],hoje):''
  if(!m||!d||/^\s*[/.-]\s*\d/.test(m[2])){const gases=separarGasometrias(v,Number(hoje.slice(0,4))).gasometrias;if(gases.length&&gases.every(g=>g.data))return ok(atualizarGasometrias(s,gases),'Gasometria → Card');if(gases.length)return no('Gasometria reconhecida. Informe a data da coleta antes de confirmar.');return no('Use uma data válida: (23/11/26) HB 10; CR 1,2.')}
  const separado=separarGasometrias(aplicarAliasesLaboratorioP6(m[2],aliases),Number(d.slice(0,4)))
  if(separado.gasometrias.some(g=>g.data&&g.data!==d))return no('Datas diferentes na mesma linha. Separe as coletas.')
  const novos=separado.restante.trim()?mesclarLaboratorioDatado(s.labHistory||[],d,separado.restante):s.labHistory||[]
  if(!separado.gasometrias.length&&(novos===s.labHistory||!novos.some(a=>a.date===d&&Object.keys(a.values).length)))return no('Nenhum valor de laboratório reconhecido.')
  const base={...s,labHistory:novos}
  return ok(atualizarGasometrias(base,separado.gasometrias.map(g=>({...g,data:d}))),d+' → '+(separado.gasometrias.length?'Gasometria'+(separado.restante.trim()?' / Laboratório':''):'Laboratório'))
 }
 if(t==='CULTURAS'){
  const tipo=lerCulturaImportada(v).tipo
  if(!tipo)return no('Informe o tipo de cultura: urocultura, hemocultura, secreção traqueal, LCR ou baciloscopia.')
  const m=/^(.+?)\s*(?:[·;|—–]\s*)?\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)\s*\)?\s*(?:[:;|—–-]\s*)?([\s\S]*)$/.exec(v)
  const data=m?dataISO(m[2],hoje):''
  if(m&&!data)return no('Confira a data da cultura.')
  if(!m&&/\d/.test(v))return no('Use uma data válida após o tipo de cultura.')
  const lido=m?m[3].trim().replace(/^resultado\s*:\s*/i,''):lerCulturaImportada(v).detalhe
  const grupo=s.culturas?.[tipo]
  const ativos=grupo?[grupo,...(grupo.coletas||[])].filter(c=>c.on||c.data||c.detalhe||c.solicitacao):[]
  const candidatos=ativos.filter(c=>data?c.data===data:true)
  if(candidatos.length>1)return no('Mais de uma coleta correspondente. Informe a data ou edite no card.')
  const a=candidatos[0]
  if(grupo&&a){
   const registro={...a,on:true,...(lido?{detalhe:lido}:{})}
   const atualizado=a===grupo?{...grupo,...registro}:{...grupo,coletas:grupo.coletas?.map(c=>c===a?{...c,...registro}:c)}
   return ok({...s,culturas:{...s.culturas,[tipo]:atualizado}},tipo+(data?' · '+data:'')+(lido?': '+lido:'')+' → Culturas')
  }
  return ok(aplicarCulturaImportada(s,tipo+(lido?': '+lido:''),data),tipo+(data?' · '+data:'')+(lido?': '+lido:'')+' → Culturas')
 }
 if(t==='PROFILAXIAS'){
  const m=/^(TEV|LAMG)\b\s*[:=-]?\s*(.+)$/i.exec(v);if(!m)return no('Use TEV: ... ou LAMG: ...')
  const tipo=norm(m[1])==='TEV'?'tev':'lamg',neg=/^(NAO|SEM|CONTRAINDICAD[AO])\b/.test(norm(m[2]))
  if(!neg&&!['Enoxaparina','Heparina não fracionada','Omeprazol','Pantoprazol','Famotidina'].includes(nomeProfilaxiaAtual(m[2],tipo)))return no('Medicamento não reconhecido. Confira a profilaxia.')
  return ok(tipo==='tev'?{...s,tevSim:!neg,tevTxt:m[2]}:{...s,lamgSim:!neg,lamgTxt:m[2]},norm(m[1])+' → Profilaxias')
 }
 if(t==='SEDACAO'||t==='DROGAS VASOATIVAS'){
  const destino=t==='SEDACAO'?'sedativoP6':'vasoativoP6',inf=lerInfusaoImportada(destino,v)
  if(!inf.key||inf.multiplas||inf.unidadeDiferente)return no('Informe um medicamento reconhecido por vez, com unidades válidas.')
  const anterior=(t==='SEDACAO'?s.sedo:s.dva)?.[inf.key]
  if(inf.situacao==='emuso'&&inf.vazao&&!inf.concentracao&&anterior?.on===true&&anterior.conc){const novo=aplicarComplementoClinico(s,destino,v,{concentracao:anterior.conc,vazao:inf.vazao,situacao:'emuso'});return novo?ok(novo,inf.key+' · '+inf.vazao+' mL/h (concentração já registrada) → Card'):no('Confira a infusão.')}
  if(inf.situacao!=='emuso'||!inf.concentracao||!inf.vazao)return no(inf.key+' reconhecido. Informe concentração e vazão com unidades; STOP deve ser confirmado no card.')
  const novo=aplicarComplementoClinico(s,destino,v);return novo?ok(novo,inf.key+' · '+inf.concentracao+' '+inf.unidade+' · '+inf.vazao+' mL/h → '+topico):no('Infusão não reconhecida.')
 }
 if(t==='PARAMETROS VENTILATORIOS'){
  const texto=v.replace(/^EM\s+/i,'').replace(/^(?:AA|A\.A\.)$/i,'AR AMBIENTE')
  const nn=norm(texto)
  if(!/^(AR AMBIENTE|CATETER NASAL|CN|MNR|IOT|TOT|TQT|VM|PCV|PSV|VCV|CPAP|BIPAP)\b/.test(nn))return no('Informe interface ou modo ventilatório reconhecido.')
  const vm=/\b(?:VM|PCV|PSV|VCV|SIMV|CPAP|BIPAP)\b/.test(nn),interfaceInformada=/\b(?:IOT|TOT|TQT)\b/.test(nn)
  const interfaceAnterior=/^(iot|tqt)$/i.test(s.o2Interface||'')?s.o2Interface.toUpperCase():''
  if(vm&&!interfaceInformada&&(!s.o2Sim||!interfaceAnterior))return no('VM reconhecida. Informe IOT ou TQT para confirmar a interface.')
  const novo=aplicarComplementoClinico(s,'suporteRespiratorioP6',vm&&!interfaceInformada?interfaceAnterior+' '+texto:texto)
  if(!novo)return no('Confira os parâmetros.')
  if(/^AR AMBIENTE\b/.test(nn)){novo.o2Sim=false;novo.vmAcoplado=false;novo.o2Litros=''}
  else if(vm){novo.vmAcoplado=true;novo.o2Sim=true}
  else if(/^TQT\b/.test(nn)&&!/\b(?:O2|L\/MIN)\b/.test(nn)){return no('TQT reconhecida. Informe ar ambiente, O2 ou VM para confirmar o suporte.')}
  return ok(novo,(/^AR AMBIENTE\b/.test(nn)?'Ar ambiente':vm?'Ventilação mecânica · '+novo.o2Interface:texto)+' → Suporte ventilatório')
 }
 if(t==='SINAIS VITAIS'||t==='AVALIACAO NEUROLOGICA'){
  const m=/^(FC|PA|FR|SPO2|TEMP|GLICEMIA|GC|RASS|BPS)\s*[:=]?\s*(.+)$/i.exec(v);if(!m)return no('Use FC: 80, PA: 120/80, FR: 18, SpO2: 98%, RASS: -1 etc.')
  const k=({FC:'fc',PA:'pa',FR:'fr',SPO2:'spo2',TEMP:'temp',GLICEMIA:'glicemiaValor',GC:'glicemiaValor',RASS:'rass',BPS:'bps'} as Record<string,string>)[norm(m[1])]
  const novo=aplicarComplementoClinico(s,k,m[2]);return novo?ok(novo,norm(m[1])+' → '+topico):no('Confira o valor.')
 }
 if(t==='DIETA'||t==='HIDRATACAO'){
  const texto=t==='DIETA'?(/^DIETA\b/i.test(v)?v:'DIETA '+v).replace(/\bVO\b/gi,'VIA ORAL'):v
  if(t==='DIETA'&&!/\b(ZERO|JEJUM|NPO|ORAL|ENTERAL|SNE|SNG|PARENTERAL|NPT|VO)\b/.test(norm(texto)))return no('Informe a via da dieta.')
  const ordem=reconhecerOrdemBundle(texto)
  if(!ordem||(t==='DIETA'?ordem.tipo!=='dieta':ordem.tipo!=='hidratacao'))return no('Via ou solução não reconhecida.')
  if(ordem.tipo==='hidratacao'&&!ordem.vazao&&!ordem.volume24h&&!(ordem.volumeDose&&ordem.intervalo))return no('Informe volume e intervalo ou vazão.')
  let aplicado=aplicarOrdemBundle(s,texto).estado
  if(t==='DIETA'&&ordem.tipo==='dieta'){const nome=nomesCadastradosP6(t,aliases).sort((a,b)=>b.length-a.length).find(a=>norm(v).startsWith(norm(a))&&(norm(v).length===norm(a).length||!/[A-Z0-9]/.test(norm(v)[norm(a).length])));if(nome){const tipo=nome.replace(/^(?:VIA ORAL|ENTERAL|PARENTERAL|MISTA)\s*/i,'').trim();if(tipo){const horario=/\b(\d+(?:[.,]\d+)?)\s*\/\s*\1\s*h\b/i.exec(v);aplicado={...aplicado,dietaTipo:tipo,...(/oral/i.test(aplicado.dietaVia)&&horario?{dietaHorario:horario[1]+'/'+horario[1]+'h'}:{})}}}}
  return ok(aplicado,(ordem.tipo==='dieta'?'Dieta '+ordem.via:topico)+' → Card')
 }
 if(t==='DISPOSITIVOS'||t==='DISPOSITIVOS PREVIOS'){
  const retirada=t==='DISPOSITIVOS PREVIOS'||/\b(?:RETIRAD[OA](?:\s+EM)?|EXTUBAD[OA](?:\s+EM)?|DATA DA RETIRADA)\b/i.test(v)
  const valor=v.replace(/\b(?:RETIRAD[OA](?:\s+EM)?|EXTUBAD[OA](?:\s+EM)?|DATA DA RETIRADA)\s*:?\s*/i,'')
  const m=/^([A-Za-zÀ-ÿ0-9 ]+?)(?:\s+[—|]\s+([^|—]+?))?\s+(?:[—|]\s*)?(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)$/.exec(valor)
  const simples=!m&&(!!nomeCadastradoP6(t,valor.trim(),aliases)||/^(?:CVC|CDL|SVD|SNG|SNE|TOT|IOT|TQT|PICC|AVP|PAI|DRENO|GTT|JEJUNOSTOMIA|GASTROSTOMIA)$/i.test(valor.trim()))
  const d=m?dataISO(m[3],hoje):'',nome=normalizarNomeDispositivoP6(m?.[1].trim()||(simples?valor.trim():''))
  if((!m&&!simples)||(m&&!d)||retirada&&!d||!nomeCadastradoP6(t,nome,aliases)&&!/^(CVC|CDL|SVD|SNG|SNE|TOT|IOT|TQT|PICC|AVP|PAI|DRENO|CATETER|SONDA|GTT|JEJUNOSTOMIA|GASTROSTOMIA)\b/.test(norm(nome)))return no('Use CVC — localização — DD/MM ou CVC — localização — RETIRADO EM DD/MM.')
  const lista=s.p6Integracoes?.dispositivos||[],hits=lista.filter(a=>mesma(normalizarNomeDispositivoP6(a.nome),nome)&&(!m?.[2]||mesma(a.local,m[2].trim()))&&!a.retirado)
  if(hits.length>1)return no('Mais de um dispositivo ativo correspondente.')
  const antigo=hits[0]
  if(retirada&&!antigo)return no('Selecione o dispositivo ativo no card antes de registrar retirada.')
  const item=antigo?{...antigo,...(retirada?{retirado:d}:{data:d||antigo.data,local:m?.[2]?.trim()||antigo.local})}:{id:id(),nome,data:d,local:m?.[2]?.trim()||'',debito:'',aspecto:'',revisao:'',justificativa:''}
  return ok({...s,p6Integracoes:{...s.p6Integracoes,dispositivos:antigo?lista.map(a=>a.id===antigo.id?item:a):[...lista,item]}},nome+' → Dispositivos')
 }
 if(t==='PROBLEMAS ATIVOS'||t==='PENDENCIAS'){
  const [nome,...partes]=v.split(/\s+[—–]\s+|:\s+/),detalhe=partes.join(' — ')
  if(!nome.trim())return no('Informe a descrição.')
  if(t==='PROBLEMAS ATIVOS'){const lista=s.p6Problemas||[],antigo=lista.find(a=>mesma(a.nome,nome));if(!antigo&&problemasAtivosP6(s,setor).some(p=>chaveProblemaP6(p.nome)===chaveProblemaP6(nome)))return ok(s,nome+' → Problemas ativos (já registrado)');return ok({...s,p6Problemas:antigo?lista.map(a=>a.id===antigo.id?{...a,detalhe,status:'Ativo'}:a):[...lista,{id:id(),nome,detalhe,status:'Ativo'}]},nome+' → Problemas ativos')}
  const lista=s.p6Pendencias||[],antigo=lista.find(a=>mesma(a.nome,nome));return ok({...s,p6Pendencias:antigo?lista.map(a=>a.id===antigo.id?{...a,detalhe}:a):[...lista,{id:id(),nome,detalhe,prazo:'',status:'Pendente'}]},nome+' → Pendências')
 }
 if(t==='ADMISSOES'){
  if(setor==='Enfermaria')return no('Admissões não fazem parte da evolução da Enfermaria.')
  const x=lerAdmissaoLinhaP6(v,hoje);if(!x)return no('Use setor: texto da admissão. Data opcional; confira se informada.')
  const lista=(s as LeitoState&{admissoesP6?:{id:string;local:string;data:string;texto:string}[]}).admissoesP6||[],hits=lista.filter(a=>mesma(a.local,x.nome)&&a.data===x.data&&(!!x.data||mesma(a.texto,x.texto)))
  if(hits.length>1)return no('Mais de uma admissão na data. Edite no card.')
  const antigo=hits[0],item={id:antigo?.id||id(),local:x.nome,data:x.data,texto:x.texto}
  return ok({...s,admissoesP6:antigo?lista.map(a=>a.id===antigo.id?item:a):[...lista,item]} as LeitoState,x.nome+' → Admissões')
 }
 if(t==='METAS'){const lista=s.metas||[];return ok({...s,metas:lista.some(a=>mesma(a,v))?lista:[...lista,v]},'Meta → Card')}
 if(t==='ANTECEDENTES FAMILIARES'&&setor==='Pediatria'&&s.pediatricHistory)return ok({...s,pediatricHistory:{...s.pediatricHistory,familiares:acrescentarItemLinhaUnicaP6(s.pediatricHistory.familiares||'',v)}},'Antecedentes familiares → Card')
 if(t==='GASOMETRIA'){
  const m=/^\(?\s*(\d{1,2}\s*[/.-]\s*\d{1,2}(?:\s*[/.-]\s*(?:\d{4}|\d{2}))?)\s*\)?\s*[:;|—–-]?\s*(.+)$/.exec(v),d=m?dataISO(m[1],hoje):''
  if(!m||!d){const gases=separarGasometrias(v,Number(hoje.slice(0,4))).gasometrias;if(gases.length&&gases.every(g=>g.data))return ok(atualizarGasometrias(s,gases),'Gasometria → Card');return no(gases.length?'Gasometria reconhecida. Informe a data da coleta antes de confirmar.':'Use DD/MM: pH ...; pCO2 ...; HCO3 ...')}
  const g=lerGasometria(m[2]);if(!Object.values(g.valores).some(Boolean))return no('Nenhum valor reconhecido.')
  return ok(atualizarGasometrias(s,[{...g,data:d}]),d+' → Gasometria')
 }
 return no('Formato não reconhecido. Confira o texto ou use o card correspondente.')
 }catch(e){return no(e instanceof Error?e.message:'Confira o formato antes de aplicar.')}
}

