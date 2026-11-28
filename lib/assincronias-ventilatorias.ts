/** Consulta profissional para VM invasiva adulta. Fontes primárias, revisadas em 28/11/2026. */
export const FONTES_ASSINCRONIA_VM={
 amib:{nome:'AMIB/SBPT · Orientações práticas 2024, tema 6',url:'https://d1xe7tfg0uwul9.cloudfront.net/amib-portal/wp-content/uploads/2024/09/18120131/Orientacoes-Praticas-de-Ventilacao-Mecanica-Interativo-SET-17.pdf'},
 brasileiras:{nome:'AMIB/SBPT · Recomendações 2013, parte I',url:'https://new.scielo.br/j/jbpneu/a/tZj697fySFDwyX5KnzTMtQf/?lang=pt'},
 aarc:{nome:'AARC · Patient–Ventilator Assessment 2024',url:'https://www.aarc.org/wp-content/uploads/2024/10/patient-ventilator-assessment-aarc-cpg.pdf'},
 thille:{nome:'Thille et al. · Ajustes de PSV, 2008',url:'https://pubmed.ncbi.nlm.nih.gov/18437356/'},
 chanques:{nome:'Chanques et al. · Ajustes e empilhamento, 2013',url:'https://pubmed.ncbi.nlm.nih.gov/23782972/'},
 tassaux:{nome:'Tassaux et al. · Ciclagem em PSV, 2005',url:'https://pubmed.ncbi.nlm.nih.gov/16109983/'},
 atraso:{nome:'Estudo de assincronias · trigger delay, 2021',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8196026/'},
} as const
export type TipoAssincroniaVm=typeof ASSINCRONIAS_VM[number]['id']
export const ASSINCRONIAS_VM=[
 {id:'ineficaz',nome:'Disparo ineficaz / esforço perdido',fase:'Disparo',identificar:'Há esforço sem ciclo assistido.',geral:['Aumentar sensibilidade sem autodisparo; considerar disparo a fluxo. Tratar obstrução/auto-PEEP e rever sobreassistência. PEEP externa individualizada à mecânica e à resposta.'],modos:{PSV:'Se houver sobreassistência, reduzir PS e/ou antecipar ciclagem, acompanhando esforço e tolerância.',PCV:'Se insuflação prolongada, encurtar Ti.',VCV:'Se insuflação prolongada, aumentar fluxo ou encurtar pausa.'},fontes:['amib','thille']},
 {id:'atrasado',nome:'Disparo atrasado',fase:'Disparo',identificar:'A assistência começa depois do esforço.',geral:['Rever sensibilidade, resistência, circuito e auto-PEEP. Evitar autodisparo.'],modos:{},fontes:['atraso','amib']},
 {id:'autodisparo',nome:'Autodisparo',fase:'Disparo',identificar:'Insuflação sem esforço precedente.',geral:['Corrigir fugas e condensado; depois tornar o disparo menos sensível, preservando esforços verdadeiros.'],modos:{},fontes:['amib']},
 {id:'duplo',nome:'Duplo disparo / empilhamento',fase:'Disparo',identificar:'Dois ciclos com exalação incompleta.',geral:['Distinguir esforço prolongado de disparo reverso. Tratar demanda elevada; não aumentar sedação como primeira resposta.'],modos:{VCV:'Se Ti curto sem fome de fluxo: reduzir fluxo ou considerar pausa breve; rever VC apenas dentro da proteção. Avaliar PCV/PSV.',PCV:'Se Ti curto: prolongar Ti; rever pressão quando a assistência for insuficiente.',PSV:'Reduzir percentual de ciclagem para prolongar inspiração; rever PS se insuficiente.'},fontes:['chanques','amib']},
 {id:'reverso',nome:'Disparo reverso',fase:'Disparo',identificar:'A insuflação precede o esforço.',geral:['Distinguir do duplo disparo. Reduzir sedação quando clinicamente viável e reavaliar frequência programada; não há ajuste universal. Bloqueio neuromuscular é resgate excepcional em assincronia lesiva refratária.'],modos:{},fontes:['amib']},
 {id:'fluxo-insuficiente',nome:'Fluxo insuficiente / fome de fluxo',fase:'Fluxo',identificar:'Demanda inspiratória supera a entrega.',geral:['Corrigir dor, febre, ansiedade e acidose.'],modos:{VCV:'Aumentar fluxo; considerar modo a pressão se apropriado.',PCV:'Acelerar pressurização e rever pressão se insuficiente.',PSV:'Acelerar pressurização e rever PS se insuficiente.'},fontes:['brasileiras','amib']},
 {id:'fluxo-excessivo',nome:'Fluxo excessivo / overshoot de entrada',fase:'Fluxo',identificar:'Pico precoce de pressão/fluxo.',geral:[],modos:{VCV:'Reduzir fluxo.',PCV:'Desacelerar pressurização; rever pressão excessiva.',PSV:'Desacelerar pressurização; rever PS excessiva.'},fontes:['brasileiras','amib']},
 {id:'ciclagem-precoce',nome:'Ciclagem precoce',fase:'Ciclagem',identificar:'Inspiração mecânica termina antes do esforço.',geral:[],modos:{VCV:'Prolongar Ti reduzindo fluxo se adequado; rever VC dentro da proteção. Considerar PCV/PSV.',PCV:'Prolongar Ti; rever pressão quando insuficiente.',PSV:'Reduzir percentual de ciclagem; considerar aumentar PS se insuficiente, respeitando VC e pressões.'},fontes:['brasileiras','chanques','amib']},
 {id:'ciclagem-tardia',nome:'Ciclagem tardia / overshoot de saída',fase:'Ciclagem',identificar:'Insuflação persiste após cessar o esforço.',geral:['Procurar obstrução, auto-PEEP, fugas e sobreassistência.'],modos:{VCV:'Encurtar Ti aumentando fluxo, reduzindo pausa ou revendo VC excessivo.',PCV:'Encurtar Ti.',PSV:'Aumentar percentual de ciclagem; reduzir PS excessiva quando presente.'},fontes:['tassaux','thille','amib']},
] as const
export const tipoAssincroniaValido=(v:string):v is TipoAssincroniaVm=>ASSINCRONIAS_VM.some(x=>x.id===v)
export const nomeAssincronia=(v:string)=>ASSINCRONIAS_VM.find(x=>x.id===v)?.nome||'Tipo não informado'
export const CUIDADOS_AJUSTES_VM=[
 'Conferir curvas e exame à beira-leito. Verificar via aérea, circuito, conforto e causas reversíveis antes de mudar ajustes.',
 'Reavaliar volume corrente por peso predito, pressão de platô, driving pressure, PEEP/auto-PEEP, oxigenação e hemodinâmica após cada intervenção.',
 'Manter ventilação protetora; evitar corrigir a curva à custa de hiperinsuflação, volume ou pressão excessivos. Rever troca de modo e sedoanalgesia com a equipe.',
 'No rise time, confirme a convenção do aparelho: tempo em segundos e escalas de rampa/percentual podem ter sentidos diferentes.',
]
