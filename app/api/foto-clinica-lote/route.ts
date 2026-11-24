import {comAutorRota} from '@/lib/contexto-profissional-server'
import {cookies} from 'next/headers'
import {validPremiumCookie} from '@/lib/premium-auth'
import {NextResponse} from 'next/server'
export const runtime='nodejs'
type RecordData={nomeCompleto:string;prontuario?:string;dataNascimento?:string;idade?:string;diag?:string;antecedentes?:string;alergias?:string;admissaoHospital?:string;admissaoSetor?:string;observacoes?:string}
async function POSTAutenticado(req:Request){
 const preview=process.env.VERCEL_ENV==='preview'||process.env.NODE_ENV!=='production'
 if(!preview&&!validPremiumCookie((await cookies()).get('p6_premium')?.value))return NextResponse.json({error:'Recurso exclusivo Premium'},{status:403});
 try{
  const key=process.env.OPENAI_API_KEY
  if(!key)return NextResponse.json({error:'OPENAI_API_KEY não configurada'},{status:503})
  const body=await req.json()
  const imagens=body.imagens
  if(!Array.isArray(imagens)||imagens.length<1||imagens.length>6||imagens.some((x:unknown)=>typeof x!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(x)||x.length>11_000_000))return NextResponse.json({error:'Envie de 1 a 6 imagens JPEG, PNG ou WebP (até 8 MB cada).'},{status:400})
  const content:any[]=[{type:'text',text:'Extraia TODOS os pacientes distintos presentes nestas imagens, inclusive vários na mesma imagem. Combine informações do mesmo paciente entre imagens somente se houver identificador inequívoco (nome completo ou prontuário). Não misture colunas nem invente valores. Para cada paciente, retorne nomeCompleto, prontuario, dataNascimento (AAAA-MM-DD se explícito), idade, diag, antecedentes, alergias, admissaoHospital e admissaoSetor (AAAA-MM-DD apenas se explícito), observacoes. Registre ambiguidades em observacoes. Não extraia identificadores de profissionais. Se houver prescrição ou sinais vitais sem paciente inequivocamente identificado, coloque na observação e não associe a outro paciente. Para cada paciente, extraia também leitoDocumento (número do leito EXPLÍCITO), controles {temp,glicemiaValor,svdDebito,balanco,ingestaHidrica24h,fcAfericoes (números),paAfericoes (objetos {pas,pad})}, ventilador {vmModo,vmParams}, prescricaoItens (lista de linhas completas da prescrição). Mantenha cada documento ligado ao paciente somente se os identificadores forem explícitos e inequívocos. Se não houver identificador do paciente, não associe dados clínicos. Nunca infira leito, data de nascimento ou prontuário. Retorne JSON {pacientes:[{...}]}.'},...imagens.map((url:string)=>({type:'image_url',image_url:{url,detail:'high'}}))]
  const response=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_VISION_MODEL||'gpt-4o',temperature:0,response_format:{type:'json_object'},messages:[{role:'user',content}]})})
  const json=await response.json()
  if(!response.ok)throw Error(json.error?.message||'Falha na leitura IA')
  const parsed=JSON.parse(json.choices?.[0]?.message?.content||'{}')
  const fields=['nomeCompleto','prontuario','dataNascimento','idade','diag','antecedentes','alergias','admissaoHospital','admissaoSetor','observacoes']
  const pacientes=(Array.isArray(parsed.pacientes)?parsed.pacientes:[]).slice(0,30).map((x:any)=>({...Object.fromEntries(fields.map(k=>[k,typeof x?.[k]==='string'?x[k]:''])),leitoDocumento:typeof x.leitoDocumento==='string'?x.leitoDocumento:'',controles:x.controles&&typeof x.controles==='object'?x.controles:{},ventilador:x.ventilador&&typeof x.ventilador==='object'?x.ventilador:{},prescricaoItens:Array.isArray(x.prescricaoItens)?x.prescricaoItens.filter((i:unknown)=>typeof i==='string').slice(0,80):[]}))
  return NextResponse.json({pacientes},{headers:{'Cache-Control':'no-store'}})
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha na extração'},{status:500})}
}


export const POST=comAutorRota(POSTAutenticado)
