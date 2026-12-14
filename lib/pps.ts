// Decision support for PPSv2 horizontal matching, not an additive score.
export const PPS_NOME='PPS — faixa funcional'
const escolha=(label:string,niveis:number[])=>({label,niveis})
export const PPS_CAMPOS=[
 {key:'deambulacao',label:'Deambulação',opcoes:[escolha('Sem limitação',[100,90,80]),escolha('Mobilidade reduzida',[70,60]),escolha('Passa mais tempo sentado ou deitado',[50]),escolha('Permanece sobretudo no leito',[40]),escolha('Incapaz de sair do leito, dependência completa',[30,20,10]),escolha('Óbito',[0])]},
 {key:'atividade',label:'Atividade e extensão da doença',opcoes:[escolha('Atividade habitual; sem doença evidenciada',[100]),escolha('Atividade habitual; doença presente',[90]),escolha('Atividade exige esforço; doença presente',[80]),escolha('Não consegue trabalho habitual; doença significativa',[70]),escolha('Não consegue tarefas domésticas ou lazer; doença significativa',[60]),escolha('Não consegue trabalhar; doença extensa',[50]),escolha('Poucas atividades possíveis; doença extensa',[40]),escolha('Nenhuma atividade possível; doença extensa',[30,20,10]),escolha('Não se aplica: óbito',[0])]},
 {key:'autocuidado',label:'Autocuidado',opcoes:[escolha('Independente',[100,90,80,70]),escolha('Ajuda ocasional',[60]),escolha('Ajuda considerável, ainda participa dos cuidados',[50]),escolha('Ajuda predominante, pouca participação',[40]),escolha('Dependência total',[30,20,10]),escolha('Não se aplica: óbito',[0])]},
 {key:'ingestao',label:'Ingestão de alimentos e líquidos',opcoes:[escolha('Habitual',[100,90,80,70,60,50,40,30]),escolha('Reduzida',[80,70,60,50,40,30]),escolha('Mínima, pequenos goles',[20]),escolha('Somente cuidados da boca',[10]),escolha('Não se aplica: óbito',[0])]},
 {key:'consciencia',label:'Nível de consciência',opcoes:[escolha('Lúcido',[100,90,80,70,60,50,40,30,20]),escolha('Confusão, sem sonolência',[60,50,40,30,20]),escolha('Sonolência, com ou sem confusão',[40,30,20,10]),escolha('Coma',[10]),escolha('Não se aplica: óbito',[0])]},
]
export function avaliarPps(respostas:Record<string,string>){
 const escolhas=PPS_CAMPOS.map(c=>c.opcoes[Number(respostas[c.key])-1])
 if(escolhas.some(e=>!e))return {completo:false,niveis:[] as number[],sugestao:null as number|null,revisar:false}
 const obito=escolhas.map(e=>e.niveis.includes(0))
 if(obito.some(Boolean)&&!obito.every(Boolean))return {completo:true,niveis:[],sugestao:null,revisar:true}
 let niveis=escolhas[0].niveis.filter(n=>escolhas[1].niveis.includes(n)&&escolhas[2].niveis.includes(n))
 if(!niveis.length)return {completo:true,niveis,sugestao:null,revisar:true}
 let revisar=false
 // Rightward fields refine a compatible functional profile; they cannot override it alone.
 for(const e of escolhas.slice(3)){
  const compativeis=niveis.filter(n=>e.niveis.includes(n))
  if(compativeis.length)niveis=compativeis
  else revisar=true
 }
 return {completo:true,niveis,sugestao:niveis.length===1?niveis[0]:null,revisar}
}

export function ppsSalvoCompleto(registro:{nome:string;resultado:string;entradas:Record<string,string>|string[]}){
 if(registro.nome!==PPS_NOME||Array.isArray(registro.entradas))return false
 const avaliacao=avaliarPps(registro.entradas)
 const percentual=registro.resultado.match(/^PPS (100|[1-9]0|0)%/)
 return avaliacao.completo&&Boolean(percentual)&&avaliacao.niveis.includes(Number(percentual?.[1]))
}
