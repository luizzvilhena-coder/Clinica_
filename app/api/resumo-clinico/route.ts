import {comAutorRota} from '@/lib/contexto-profissional-server'
import {NextResponse} from 'next/server'
export const runtime='nodejs'
async function POSTAutenticado(request:Request){
 try{
  const key=process.env.OPENAI_API_KEY
  if(!key)return NextResponse.json({error:'Resumo por IA indisponível: configure OPENAI_API_KEY no ambiente deste deployment.'},{status:503})
  const body=await request.json()
  const hda=typeof body.hda==='string'?body.hda.slice(0,16000):''
  const admissao=typeof body.admissaoEvolucao==='string'?body.admissaoEvolucao.slice(0,16000):''
  const historico=Array.isArray(body.historico)?body.historico.slice(-3).map((x:{data?:unknown;texto?:unknown})=>({data:String(x.data||''),texto:String(x.texto||'').slice(0,7000)})):[]
  if(!hda.trim()&&!admissao.trim()&&!historico.length)return NextResponse.json({error:'Informe a história clínica para resumir.'},{status:400})
  const contexto={idade:String(body.idade||'').slice(0,100),antecedentes:String(body.antecedentes||'').slice(0,3000),diagnosticos:String(body.diagnosticos||'').slice(0,3000),hda,admissaoEvolucao:admissao,historico,...(body.modo==='discussao'?{condutas:Array.isArray(body.condutas)?body.condutas.filter((x:unknown)=>typeof x==='string').slice(0,100).map((x:string)=>x.slice(0,2000)):[],evolucaoParaDiscussao:typeof body.evolucaoParaDiscussao==='string'?body.evolucaoParaDiscussao.slice(0,16000):''}:{})}
  const pergunta=typeof body.pergunta==='string'?body.pergunta.slice(0,5000):''
  const instrucao=body.modo==='discussao'
    ? 'Você é um assistente clínico para médicos. Responda em português brasileiro, de forma objetiva e estruturada, à pergunta do médico sobre o caso fornecido. Organize por problemas prioritários, hipóteses diferenciais com evidências, dados faltantes, riscos e pontos de conduta a discutir. Não invente dados, não dê diagnóstico definitivo e preserve incertezas. Não substitui avaliação presencial.\n\nPERGUNTA DO MÉDICO: '+(pergunta||'Analise o caso.')
    : 'Você é assistente de redação clínica para médicos. Gere SOMENTE um parágrafo em português brasileiro, MAIÚSCULO, de resumo da HISTÓRIA CLÍNICA (não evolução diária), com aproximadamente 90 a 150 palavras, podendo ampliar se necessário para não omitir eventos fundamentais. Sintetize criticamente: início e duração dos sintomas, evolução causal/temporal DOCUMENTADA, motivo da internação, achados relevantes, intervenções, hipóteses diagnósticas e investigação/terapêutica que expliquem o curso. Integre idade e antecedentes relevantes quando fornecidos. Não transcreva nem apenas reorganize frases; elimine repetições e detalhes rotineiros como Glasgow, sinais vitais, dieta, estabilidade e exame atual, salvo se essenciais para explicar uma mudança. Não invente dados, causalidade, diagnóstico definitivo, idade, datas ou tratamentos. Preserve incertezas como SUSPEITA DE. Não confunda resultados negativos com exclusão diagnóstica. Priorize a HDA e a trajetória da doença. Não inclua título, comentário ou recomendações.'
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_RESUMO_MODEL||'gpt-4o-mini',temperature:0.2,messages:[{role:'system',content:instrucao},{role:'user',content:JSON.stringify(contexto)}],max_tokens:body.modo==='discussao'?1600:800})})
  if(!response.ok)return NextResponse.json({error:'Serviço de resumo indisponível ('+response.status+').'},{status:502})
  const data=await response.json()
     const resumo=data.choices?.[0]?.message?.content
  if(typeof resumo!=='string'||!resumo.trim())return NextResponse.json({error:'Serviço não retornou um resumo.'},{status:502})
     return NextResponse.json({resumo:resumo.trim(),uso:data.usage||null},{headers:{'Cache-Control':'no-store'}})
 }catch{return NextResponse.json({error:'Falha ao gerar resumo clínico.'},{status:500})}
}


export const POST=comAutorRota(POSTAutenticado)
