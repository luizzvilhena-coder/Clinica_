import {NextResponse} from 'next/server'
import {comAutorRota} from '@/lib/contexto-profissional-server'
import {INSTRUCOES_LABORATORIO_IA_P6,CATALOGO_LABORATORIO_IA_P6,validarExtracaoLaboratorioIAP6} from '@/lib/importacao-laboratorio-ia-p6'
export const runtime='nodejs'
export const maxDuration=120
async function POSTAutenticado(request:Request){
 try{
  const body=await request.json(),texto=typeof body.texto==='string'?body.texto.trim():''
  if(!texto)return NextResponse.json({error:'Cole o laudo antes de ler os exames.'},{status:400})
  if(texto.length>100000)return NextResponse.json({error:'O laudo excede 100.000 caracteres. Divida-o em partes.'},{status:413})
  const key=process.env.OPENAI_API_KEY
  if(!key)return NextResponse.json({error:'Leitura por IA indisponível: a chave do serviço não está configurada no servidor. O texto foi preservado; o preenchimento manual continua disponível.'},{status:503})
  const response=await fetch('https://api.openai.com/v1/chat/completions',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},signal:AbortSignal.timeout(90000),
   body:JSON.stringify({model:process.env.OPENAI_TEXT_MODEL||process.env.OPENAI_VISION_MODEL||'gpt-4o-mini',temperature:0,response_format:{type:'json_object'},max_tokens:16000,
    messages:[{role:'system',content:INSTRUCOES_LABORATORIO_IA_P6+'\nCatálogo: '+CATALOGO_LABORATORIO_IA_P6},{role:'user',content:'Extraia todos os resultados atuais e suas coletas para revisão.\nINÍCIO DO LAUDO\n'+texto+'\nFIM DO LAUDO'}]})
  })
  if(!response.ok)return NextResponse.json({error:response.status===429?'O serviço de IA atingiu o limite de uso. Tente novamente; o texto foi preservado.':'O serviço de IA não concluiu a leitura. O texto original foi preservado.'},{status:response.status===429?429:502})
  const payload=await response.json()
  if(payload.choices?.[0]?.finish_reason==='length')return NextResponse.json({error:'A leitura excedeu o tamanho da resposta. Divida o laudo em partes; nenhum resultado foi salvo.'},{status:502})
  const raw=JSON.parse(payload.choices?.[0]?.message?.content||'{}')
  return NextResponse.json(validarExtracaoLaboratorioIAP6(raw,texto),{headers:{'Cache-Control':'no-store'}})
 }catch{
  return NextResponse.json({error:'Não foi possível concluir a leitura por IA. O texto original foi preservado para tentar novamente.'},{status:502})
 }
}
export const POST=comAutorRota(POSTAutenticado)
