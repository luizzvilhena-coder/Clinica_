// Prova de acesso sem paciente, credenciais dos portais ou chamadas ao modelo.
// Executada apenas no commit de verificação, com a chave já configurada na Vercel.
export async function verificarAgentesOpenai(){
 const key=process.env.OPENAI_API_KEY
 const base='https://api.openai.com/v1/agents/sessions'
 const headers={Authorization:'Bearer '+key,'OpenAI-Beta':'agents=v1','Content-Type':'application/json'}
 let sessao
 async function api(path,method='GET',body){
  const res=await fetch(base+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(20000),...(body?{body:JSON.stringify(body)}:{})})
  if(!res.ok){await res.body?.cancel();throw Error('HTTP_'+res.status)}
  return res.status===202||res.status===204?{}:res.json()
 }
 let resultado='sem_chave'
 if(key)try{
  await api('?limit=1')
  const s=await api('','POST',{agent:{model:process.env.OPENAI_PORTAIS_MODEL||'gpt-6-astra',multi_agent:{enabled:false},tools:[{type:'computer_use'}]},environment:{type:'openai_hosted',desktop:{enabled:true},network:{access:'disabled'}},spend_control:{limit:5}})
  if(!/^[a-zA-Z0-9_-]{1,200}$/.test(s.id))throw Error('FORMATO')
  sessao=s.id
  resultado='navegador_criado'
 }catch(e){resultado=/^HTTP_\d{3}$/.test(e.message)?e.message:'resposta_nao_confirmada'}
 finally{
  if(sessao)try{await api('/'+sessao,'DELETE');resultado+=';limpeza_confirmada'}catch{resultado+=';limpeza_pendente'}
 }
 console.info('ECLINIC_OPENAI_AGENTES_CHECK='+resultado)
 return resultado
}
