export type CriterioTev={id:string;label:string;pontos:number;grupo?:string}
export const PADUA:CriterioTev[]=[
 {id:'cancer',label:'Câncer ativo / tratamento nos últimos 6 meses',pontos:3},
 {id:'tev',label:'TEV prévio, excluindo trombose superficial',pontos:3},
 {id:'imobilidade',label:'Mobilidade reduzida / repouso por ≥3 dias',pontos:3},
 {id:'trombofilia',label:'Trombofilia conhecida',pontos:3},
 {id:'trauma',label:'Trauma ou cirurgia no último mês',pontos:2},
 {id:'idade70',label:'Idade ≥70 anos',pontos:1},
 {id:'falencia',label:'Insuficiência cardíaca ou respiratória',pontos:1},
 {id:'iamavc',label:'IAM ou AVC isquêmico agudo',pontos:1},
 {id:'infeccao',label:'Infecção aguda ou doença reumatológica ativa',pontos:1},
 {id:'obesidade',label:'IMC ≥30 kg/m²',pontos:1},
 {id:'hormonio',label:'Tratamento hormonal em uso',pontos:1},
]
// Caprini 2005, tabela 7 CHEST/ACCP 2012; não mistura fatores adicionais de 2013.
export const CAPRINI:CriterioTev[]=[
 {id:'idade41',label:'Idade 41–60 anos',pontos:1,grupo:'idade'},
 {id:'idade61',label:'Idade 61–74 anos',pontos:2,grupo:'idade'},
 {id:'idade75',label:'Idade ≥75 anos',pontos:3,grupo:'idade'},
 {id:'menor',label:'Cirurgia de pequeno porte',pontos:1,grupo:'cirurgia'},
 {id:'artroscopia',label:'Artroscopia',pontos:2,grupo:'cirurgia'},
 {id:'aberta',label:'Cirurgia aberta >45 min',pontos:2,grupo:'cirurgia'},
 {id:'laparoscopia',label:'Laparoscopia >45 min',pontos:2,grupo:'cirurgia'},
 {id:'artroplastia',label:'Artroplastia eletiva',pontos:5,grupo:'cirurgia'},
 {id:'imc25',label:'IMC >25 kg/m²',pontos:1},
 {id:'edema',label:'Pernas edemaciadas',pontos:1},
 {id:'varizes',label:'Varizes visíveis',pontos:1},
 {id:'gestacao',label:'Gestação ou puerpério',pontos:1},
 {id:'perdasgestacionais',label:'Abortamento espontâneo recorrente ou inexplicado',pontos:1},
 {id:'hormonio',label:'Anticoncepcional / reposição hormonal',pontos:1},
 {id:'sepse',label:'Sepse no último mês',pontos:1},
 {id:'pulmao',label:'Doença pulmonar grave / pneumonia no último mês',pontos:1},
 {id:'funcaopulmonar',label:'Função pulmonar anormal / DPOC',pontos:1},
 {id:'iam',label:'Infarto agudo do miocárdio',pontos:1},
 {id:'ic',label:'Insuficiência cardíaca no último mês',pontos:1},
 {id:'dii',label:'Doença inflamatória intestinal',pontos:1},
 {id:'repouso',label:'Paciente clínico em repouso no leito',pontos:1,grupo:'mobilidade'},
 {id:'leito72',label:'Restrição ao leito >72 h',pontos:2,grupo:'mobilidade'},
 {id:'cancer',label:'Malignidade',pontos:2},
 {id:'gesso',label:'Imobilização por gesso',pontos:2},
 {id:'cvc',label:'Acesso venoso central',pontos:2},
 {id:'tev',label:'História pessoal de TEV',pontos:3},
 {id:'familia',label:'História familiar de TEV',pontos:3},
 {id:'leiden',label:'Fator V Leiden',pontos:3},
 {id:'protrombina',label:'Mutação da protrombina 20210A',pontos:3},
 {id:'lupico',label:'Anticoagulante lúpico',pontos:3},
 {id:'anticardiolipina',label:'Anticorpos anticardiolipina',pontos:3},
 {id:'homocisteina',label:'Hiper-homocisteinemia',pontos:3},
 {id:'hit',label:'Trombocitopenia induzida por heparina',pontos:3},
 {id:'trombofilia',label:'Outra trombofilia congênita ou adquirida',pontos:3},
 {id:'avc',label:'AVC no último mês',pontos:5},
 {id:'fratura',label:'Fratura de quadril, pelve ou perna',pontos:5},
 {id:'medula',label:'Lesão medular aguda no último mês',pontos:5},
]
export const criteriosLamg=[
 ['lamgChoque','Choque'],
 ['lamgCoagulopatia','Coagulopatia clinicamente relevante'],
 ['lamgHepatopatia','Doença hepática crônica'],
 ['lamgNeurocritico','Paciente neurocrítico'],
] as const
export const criteriosLamgMaiores=[
 ['lamgCoagulopatia','Coagulopatia — plaquetas <50.000/mm³, INR >1,5 ou TTPa >2× controle'],
 ['lamgVm48','Ventilação mecânica por ≥48 h'],
 ['lamgTraumaGrave','TCE grave (Glasgow ≤8), trauma medular ou queimadura >35% SCQ'],
 ['lamgSepse','Sepse (aumento agudo de SOFA ≥2 por infecção)'],
] as const
export const criteriosLamgMenores=[
 ['lamgRenal','IRA ou DRC com necessidade de terapia renal substitutiva'],
 ['lamgChoque','Choque — vasopressor/inotrópico contínuo, PAM <70 ou lactato ≥4'],
 ['lamgHepatopatia','Insuficiência hepática crônica (cirrose, sangramento varicoso ou encefalopatia hepática)'],
 ['lamgCorticoide','Corticoterapia ≥250 mg/dia de hidrocortisona ou equivalente'],
 ['lamgPolitrauma','Politrauma com ISS ≥16'],
] as const
export function avaliarRiscoLamg(d:Record<string,string>){
 const maiores=criteriosLamgMaiores.filter(([k])=>d[k]==='sim')
 const menores=criteriosLamgMenores.filter(([k])=>d[k]==='sim')
 const atuais=criteriosLamg.filter(([k])=>d[k]==='sim')
 const protocolo=d.lamgModelo==='spci2019'
 return {maiores:maiores.length,menores:menores.length,atuais:atuais.length,indicado:protocolo?maiores.length>=1||menores.length>=2:atuais.length>0,riscos:(protocolo?[...maiores,...menores]:atuais).map(([,label])=>label)}
}
export function pontuarTev(modelo:string,ids:string[]){
 const lista=modelo==='caprini'?CAPRINI:PADUA,selecionados=new Set(ids)
 let pontos=0
 const grupos=new Map<string,number>()
 for(const c of lista)if(selecionados.has(c.id)){
  if(c.grupo)grupos.set(c.grupo,Math.max(grupos.get(c.grupo)||0,c.pontos))
  else pontos+=c.pontos
 }
 return pontos+[...grupos.values()].reduce((a,b)=>a+b,0)
}
export function selecionarCriterioTev(modelo:string,ids:string[],id:string,on:boolean){
 const lista=modelo==='caprini'?CAPRINI:PADUA,c=lista.find(c=>c.id===id)
 if(!c)return ids
 const proximo=ids.filter(x=>x!==id&&(!on||!c.grupo||lista.find(i=>i.id===x)?.grupo!==c.grupo))
 return on?[...proximo,id]:proximo
}
export function revisarTev(d:Record<string,string>){
 const modelo=d.tevModelo||'padua',ids=(d[modelo==='caprini'?'tevCaprini':'tevPadua']||'').split('|').filter(Boolean)
 const pontos=pontuarTev(modelo,ids),base={modelo,pontos}
 const risco=modelo==='padua'?(pontos>=4?'Alto risco':'Baixo risco'):pontos>=5?'Alto risco':pontos>=3?'Risco moderado':pontos>=1?'Baixo risco':'Muito baixo risco'
 if(d.tevSangramento==='Sim')return {...base,risco,titulo:'Avaliar contraindicação à profilaxia farmacológica',texto:'Sangramento ativo / alto risco hemorrágico: tratar a causa e considerar compressão pneumática intermitente se não houver contraindicação. Reavaliar diariamente para iniciar farmacológica quando seguro.'}
 if(d.tevTerapeutica==='Sim')return {...base,risco,titulo:'Anticoagulação terapêutica em curso',texto:'Não duplicar com dose profilática. Confirmar a indicação, adequação e continuidade do tratamento.'}
 if(d.tevRevisado!=='sim'||!['Sim','Não'].includes(d.tevSangramento)||!['Sim','Não'].includes(d.tevTerapeutica)||!['Sim','Não'].includes(d.tevContraHeparina)||!['clinico','uti','cirurgico','especial'].includes(d.tevContexto))
  return {...base,risco,titulo:'Concluir revisão de TEV e sangramento',texto:'Marque os fatores, informe o contexto e confirme contraindicações e anticoagulação antes de utilizar a sugestão.'}
 if(d.tevContexto==='especial'||modelo==='caprini'&&ids.some(id=>['artroplastia','fratura','medula','avc'].includes(id)))
  return {...base,risco,titulo:'Aplicar protocolo específico da especialidade',texto:'O escore é exibido, mas ortopedia, neurocirurgia, lesão medular, trauma e AVC exigem escolha e momento da profilaxia próprios; não extrapolar os cortes de cirurgia geral.'}
 if(modelo==='caprini'&&d.tevContexto!=='cirurgico'||modelo==='padua'&&d.tevContexto==='cirurgico')
  return {...base,risco,titulo:'Ajustar modelo ao contexto',texto:'Pádua: pacientes clínicos. Caprini 2005 com estes cortes: cirurgia geral/abdominopélvica. Selecione o modelo correspondente.'}
 const indicada=modelo==='padua'?(pontos>=4||d.tevContexto==='uti'):pontos>=3
 if(indicada&&(d.tevContraHeparina==='Sim'||modelo==='caprini'&&ids.includes('hit')))
  return {...base,risco,titulo:'Evitar heparinas e discutir alternativa',texto:'Contraindicação a heparinas / HIT: discutir opção não heparínica com especialista e considerar profilaxia mecânica quando apropriada. Não iniciar HBPM/HNF automaticamente.'}
 const renal=d.tevDisfuncaoRenal==='Sim'?' Conferir função renal para escolha e ajuste do agente/dose conforme protocolo local.':''
 if(modelo==='padua'&&indicada)return {...base,risco,titulo:'Profilaxia farmacológica indicada se não houver contraindicação',texto:(d.tevContexto==='uti'?'Paciente clínico crítico: risco da UTI/sepse orienta a indicação mesmo com Pádua <4. ':'Pádua ≥4: benefício esperado de profilaxia farmacológica. ')+'Preferir HBPM quando adequada ao contexto; revisar diariamente.'+renal}
 if(modelo==='padua')return {...base,risco,titulo:'Pádua <4: sem indicação pelo escore isolado',texto:'Em paciente clínico fora da UTI, favorecer mobilização e reavaliar se novos riscos surgirem. Não extrapolar esta conclusão para doença crítica.'}
 if(pontos>=5)return {...base,risco,titulo:'Indicar farmacológica e considerar associar mecânica',texto:'Cirurgia geral/abdominopélvica, alto risco e sangramento aceitável: HBPM ou HNF; considerar CPI associada conforme procedimento.'+renal}
 if(pontos>=3)return {...base,risco,titulo:'Considerar farmacológica ou CPI',texto:'Risco moderado na cirurgia geral/abdominopélvica: HBPM, HNF ou CPI, conforme risco hemorrágico e procedimento.'+renal}
 return {...base,risco,titulo:pontos?'Preferir mobilização e profilaxia mecânica':'Mobilização precoce',texto:pontos?'Caprini 1–2: considerar CPI; sem farmacológica de rotina pelo escore isolado.':'Caprini 0: mobilização, sem profilaxia específica de rotina pelo escore.'}
}
export function revisarLamg(d:Record<string,string>){
 const avaliacao=avaliarRiscoLamg(d),riscos=avaliacao.riscos
 if(d.lamgSangramento==='Sim')return {titulo:'Sangramento digestivo ativo: avaliar e tratar',texto:'Necessita abordagem diagnóstica/terapêutica; não tratar como simples profilaxia de LAMG.'}
 if(d.lamgRevisada!=='sim'||!['Sim','Não'].includes(d.lamgSangramento)||!['Sim','Não'].includes(d.lamgOutraIndicacao))
  return {titulo:'Concluir revisão de LAMG',texto:'Confira os fatores, sangramento atual e outra indicação para supressão ácida antes de utilizar a conclusão.'}
 if(avaliacao.indicado)return {titulo:'Considerar / manter profilaxia de LAMG',texto:'Fator(es): '+riscos.join(', ')+'. Considerar IBP ou antagonista H2 em dose baixa; nutrição enteral não elimina a indicação quando há risco. Reavaliar a necessidade diariamente.'}
 if(d.lamgModelo==='spci2019'&&avaliacao.atuais>0)return {titulo:'Reavaliar conforme SCCM/ASHP 2024',texto:'O protocolo SPCI 2019 não atingiu o limiar de 1 maior ou 2 menores, mas há fator de risco reconhecido pela diretriz de 2024. Não sugerir retirada automática; discutir manutenção conforme protocolo institucional.'}
 if(d.lamgOutraIndicacao==='Sim')return {titulo:'Rever supressão ácida pela indicação específica',texto:'Não há fator de LAMG marcado, mas há outra indicação: definir manutenção e duração conforme essa condição.'}
 return {titulo:'Sem indicação rotineira de LAMG pelos fatores revisados',texto:'Considerar não iniciar / suspender se não houver outra indicação. Nutrição enteral reduz risco; VM isolada não estabelece indicação na diretriz SCCM/ASHP 2024. Reavaliar antes da saída da UTI.'}
}

