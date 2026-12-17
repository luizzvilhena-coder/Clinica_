// The editable narrative is independent of the generated chart sections.
const topicos=new Set(['ANTIMICROBIANOS ATUAIS','ANTIMICROBIANOS PREVIOS','EVOLUCAO MEDICA','DIH','DIU','PROCEDENCIA','SUPORTES INTENSIVOS','SEDACAO E ANALGESIA','NOME COMPLETO','NOME','IDADE','ID','IDENTIFICACAO','HIPOTESE DIAGNOSTICA','HD','DIAGNOSTICO SECUNDARIO','ANTECEDENTES PESSOAIS','ANTECEDENTES','ANTECEDENTES FAMILIARES','AMP','AMF','ALERGIAS','RECONCILIACAO MEDICAMENTOSA','MEDICACOES EM USO','ANTIBIOTICOS ATUAIS','ANTIBIOTICO ATUAL','ATB ATUAL','ATBS ATUAIS','ANTIBIOTICOS PREVIOS','ANTIBIOTICO PREVIO','ATB PREVIO','ATBS PREVIOS','CULTURAS','DISPOSITIVOS','DISPOSITIVOS PREVIOS','SEDACAO','DROGAS VASOATIVAS','PROFILAXIAS','PARAMETROS VENTILATORIOS','HDA','ADMISSOES','ADMISSAO','EXAME FISICO','LABORATORIO','LABORATORIOS','LAB','EXAMES LABORATORIAIS','EXAMES DE IMAGEM','EXAMES COMPLEMENTARES','AVALIACAO','AVALIACOES DE ESPECIALISTAS','AVALIACAO DE ESPECIALISTAS','PARECERES','PROBLEMAS ATIVOS','PENDENCIAS','CONDUTA','CONDUTAS','PLANO DE CONDUTA','DIETA','PRESCRICAO','SINAIS VITAIS','CONTROLES E SINAIS VITAIS','METAS','HIDRATACAO','GASOMETRIA','GASOMETRIAS','AVALIACAO NEUROLOGICA','HEMODIALISE','DIURESE E BALANCO HIDRICO','EVACUACAO','BUNDLE','BUNDLE DE UTI','BUNDLE UTI','SUPORTE VENTILATORIO','CATETERES E DISPOSITIVOS','SEDACAO E AVALIACAO NEUROLOGICA','AVALIACAO A BEIRA-LEITO','FUNCOES DE ELIMINACAO','PLANO DE PLANTAO'])
const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim()
export function separarNarrativaEvolucaoP6(texto:string){
 const original=String(texto||'').replace(/\r\n?/g,'\n')
 const linhas=original.split('\n'),blocos:string[][]=[]
 let documento=false,emEvolucao=false
 for(const linha of linhas){
  const cab=/^[ \t]*#[ \t]*([^:\n]+?)(?:[ \t]*:[ \t]*(.*))?[ \t]*$/.exec(linha)
  const nome=norm(cab?.[1]||'')
  if(nome==='EVOLUCAO'){
   documento=true;emEvolucao=true;blocos.push(cab?.[2]?[cab[2]]:[]);continue
  }
  if(cab&&topicos.has(nome)){documento=true;emEvolucao=false;continue}
  if(emEvolucao)blocos[blocos.length-1].push(linha)
 }
 // A narrative-only legacy draft needs no header. Unknown # subheadings
 // within the narrative remain part of the physician's text.
 return {documento,temEvolucao:blocos.length>0,narrativa:blocos.length?Array.from(new Set(blocos.map(b=>b.join('\n').trim()))).join('\n\n').trim():documento?'':original.trim()}
}
export function narrativaEvolucaoP6(texto:string){return separarNarrativaEvolucaoP6(texto).narrativa}

