export type SecaoEvolucaoP6={heading:string;lines:string[]}
type Item={id:string;label:string;filhos?:Item[]}
export const chaveTopicoEvolucaoP6=(v:string)=>{const n=v.split(':')[0].normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();return n.startsWith('RECEBE (')?'PRESCRICAO':n==='AVALIACAO'||n==='AVALIACOES DE ESPECIALISTAS'?'AVALIACAO DE ESPECIALISTAS':n}
const item=(label:string,filhos?:Item[]):Item=>({id:chaveTopicoEvolucaoP6(label),label,filhos})
const sub=(pai:string,label:string):Item=>({id:chaveTopicoEvolucaoP6(pai)+'/'+chaveTopicoEvolucaoP6(label),label})
export const gruposEvolucaoP6:Item[]=[
 {id:'grupo:identificacao',label:'Identificação e história',filhos:[item('Hipótese diagnóstica'),item('Diagnóstico secundário'),item('Antecedentes pessoais'),item('Antecedentes familiares'),item('Alergias'),item('Reconciliação medicamentosa'),item('HDA'),item('Admissões')]},
 {id:'grupo:suportes',label:'Suportes intensivos',filhos:[item('Dispositivos'),item('Dispositivos prévios'),item('Sedação'),item('Drogas vasoativas'),item('Parâmetros ventilatórios'),item('Avaliação neurológica',[sub('Avaliação neurológica','RASS'),sub('Avaliação neurológica','BPS'),sub('Avaliação neurológica','Glasgow'),sub('Avaliação neurológica','Pupilas'),sub('Avaliação neurológica','Descrição')]),item('Hemodiálise')]},
 {id:'grupo:bundle',label:'Bundle e cuidados',filhos:[item('Antibióticos atuais'),item('Antibióticos prévios'),item('Culturas'),item('Profilaxias',[sub('Profilaxias','TEV'),sub('Profilaxias','LAMG')]),item('Dieta'),item('Hidratação'),item('Prescrição')]},
 {id:'grupo:controles',label:'Controles e sinais vitais',filhos:[item('Sinais vitais',[sub('Sinais vitais','FC'),sub('Sinais vitais','PA'),sub('Sinais vitais','FR'),sub('Sinais vitais','SpO2'),sub('Sinais vitais','Temperatura'),sub('Sinais vitais','Glicemia')]),item('Diurese e balanço hídrico',[sub('Diurese e balanço hídrico','Diurese'),sub('Diurese e balanço hídrico','Balanço hídrico')]),item('Evacuação')]},
 {id:'grupo:prontuario',label:'Prontuário',filhos:[item('Evolução'),item('Exame físico',['Geral','Neurológico','AP','AC','ABD','GU','Extremidades'].map(x=>sub('Exame físico',x)))]},
 {id:'grupo:exames',label:'Exames complementares',filhos:[item('Laboratório'),item('Gasometria'),item('Exames de imagem'),item('Avaliação de especialistas')]},
 {id:'grupo:plano',label:'Plano terapêutico',filhos:[item('Problemas ativos'),item('Pendências'),item('Metas'),item('Conduta')]}
]
export const idsFolhasEvolucaoP6=(x:Item):string[]=>x.filhos?.length?x.filhos.flatMap(idsFolhasEvolucaoP6):[x.id]
const itens=gruposEvolucaoP6.flatMap(g=>g.filhos||[])
const aliases:Record<string,string>={HD:'HIPOTESE DIAGNOSTICA',AMP:'ANTECEDENTES PESSOAIS',AMF:'ANTECEDENTES FAMILIARES'}
export function filtrarSecoesEvolucaoP6(secoes:SecaoEvolucaoP6[],excluidos:string[]=[]):SecaoEvolucaoP6[]{
 const omitidos=new Set(excluidos)
 return secoes.flatMap(sec=>{
  const k0=chaveTopicoEvolucaoP6(sec.heading),k=aliases[k0]||k0,topico=itens.find(x=>x.id===k)
  if(k0==='HD')return omitidos.has('HIPOTESE DIAGNOSTICA')&&omitidos.has('DIAGNOSTICO SECUNDARIO')?[]:[sec]
  if(k0==='EXAMES COMPLEMENTARES')return ['LABORATORIO','EXAMES DE IMAGEM','CULTURAS'].every(id=>omitidos.has(id))?[]:[sec]
  if(omitidos.has(k)||topico&&idsFolhasEvolucaoP6(topico).every(id=>omitidos.has(id)))return []
  if(!topico?.filhos?.length)return [sec]
  const lines=sec.lines.filter(l=>{const nome=chaveTopicoEvolucaoP6(l.replace(/^[-•*]\s*/,'')),sub=topico.filhos?.find(x=>x.id===k+'/'+nome);return !sub||!omitidos.has(sub.id)})
  return [{...sec,lines}]
 })
}
export const chaveConfiguracaoEvolucaoP6=(setor:string)=>'p6:config-evolucao:v1:'+setor.trim().toLocaleLowerCase('pt-BR')
export function lerConfiguracaoEvolucaoP6(setor:string):string[]{
 if(typeof window==='undefined')return []
 try{const value=JSON.parse(window.localStorage.getItem(chaveConfiguracaoEvolucaoP6(setor))||'[]');return Array.isArray(value)?value.filter((v:unknown):v is string=>typeof v==='string'):[]}catch{return []}
}
export function salvarConfiguracaoEvolucaoP6(setor:string,excluidos:string[]){
 window.localStorage.setItem(chaveConfiguracaoEvolucaoP6(setor),JSON.stringify(excluidos))
 window.dispatchEvent(new CustomEvent('uti:configuracao-evolucao',{detail:{setor,excluidos}}))
}
