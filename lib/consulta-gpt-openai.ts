// Chamadas de servidor. Nunca enviar a chave da OpenAI ou senhas como input do modelo.
export class ErroConsultaGpt extends Error{
 constructor(readonly codigo:string,readonly status=502){super(codigo)}
}
export const modeloConsultaGpt=()=>process.env.OPENAI_PORTAIS_MODEL?.trim()||'gpt-6-astra'
export function limiteConsultaGpt(){const n=Number(process.env.OPENAI_PORTAIS_LIMITE_CENTAVOS||50);return Number.isInteger(n)&&n>0&&n<=200?n:50}
export async function apiAgentes<T=Record<string,any>>(path:string,method='GET',body?:unknown,idempotencia?:string,timeout=18000):Promise<T>{
 const key=process.env.OPENAI_API_KEY
 if(!key)throw new ErroConsultaGpt('chave',503)
 let res:Response
 try{
  res=await fetch('https://api.openai.com/v1/agents/sessions'+path,{
   method,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(timeout),
   headers:{Authorization:'Bearer '+key,'OpenAI-Beta':'agents=v1',...(body?{'Content-Type':'application/json'}:{}),...(idempotencia?{'Idempotency-Key':idempotencia}:{})},
   ...(body?{body:JSON.stringify(body)}:{})
  })
 }catch{throw new ErroConsultaGpt('conexao',503)}
 if(!res.ok){
  // O corpo do fornecedor pode conter dados da tarefa. Não registrar nem retransmitir.
  await res.body?.cancel().catch(()=>{})
  const codigo=res.status===401?'chave':res.status===403?'permissao':res.status===404?'indisponivel':res.status===429?'limite':res.status===409?'conflito':res.status===400?'configuracao':'servico'
  throw new ErroConsultaGpt(codigo,[401,403,404].includes(res.status)?503:res.status===429?429:502)
 }
 if(res.status===202||res.status===204)return {} as T
 return await res.json().catch(()=>{throw new ErroConsultaGpt('formato')})
}
export const avisosConsultaGpt:Record<string,string>={
 chave:'A chave OpenAI configurada não está disponível ou não foi aceita.',
 permissao:'A chave OpenAI atual não tem permissão para a API de agentes com navegador. A discussão de casos usa outra operação.',
 indisponivel:'A API de agentes com navegador não está disponível para esta chave ou esta consulta já expirou.',
 limite:'A OpenAI informou limite de uso ou créditos. Nenhuma nova busca foi iniciada automaticamente.',
 configuracao:'A OpenAI não aceitou a configuração do navegador ou do modelo. A consulta não foi validada.',
 conexao:'Não foi possível confirmar a resposta da OpenAI. Confira o andamento antes de iniciar outra busca.',
 conflito:'A consulta mudou no servidor. Confira o andamento para continuar.',
 formato:'A OpenAI não retornou o formato esperado. Nenhum exame foi adicionado.',
 servico:'O serviço de agentes não respondeu. Confira o andamento antes de iniciar outra busca.'
}
