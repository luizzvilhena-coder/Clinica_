import {open} from 'node:fs/promises'
// Prova de acesso sem paciente ou credenciais dos portais.
// Arquivo exclusivo evita repetições entre processos do build do Next.js.
export async function verificarAgentesOpenai(){
 const commit=process.env.VERCEL_GIT_COMMIT_SHA||'local'
 try{await (await open('/tmp/eclinic-openai-prova-'+commit,'wx')).close()}catch{return 'ja_executada'}
 const key=process.env.OPENAI_API_KEY
 const base='https://api.openai.com/v1/agents/sessions'
 const headers={Authorization:'Bearer '+key,'OpenAI-Beta':'agents=v1','Content-Type':'application/json'}
 let sessao
 async function api(path,method='GET',body){
  const res=await fetch(base+path,{method,headers,redirect:'error',signal:AbortSignal.timeout(20000),...(body?{body:JSON.stringify(body)}:{})})
  if(!res.ok){await res.body?.cancel();throw Error('HTTP_'+res.status)}
  return res.status===202||res.status===204?{}:res.json()
 }
 const pausa=()=>new Promise(resolve=>setTimeout(resolve,1000))
 async function limpar(id){
  try{await api('/'+id+'/events','POST',{events:[{type:'agent.session.input.cancel'}]})}catch(e){if(e.message!=='HTTP_409'&&e.message!=='HTTP_404')throw e}
  for(let i=0;i<20;i++)try{await api('/'+id,'DELETE');return true}catch(e){if(e.message==='HTTP_404')return true;if(e.message!=='HTTP_409')throw e;await pausa()}
  return false
 }
 let resultado='sem_chave'
 if(key)try{
  const antigas=await api('?limit=100')
  let limpas=0
  for(const s of antigas.data||[]){
   // As primeiras provas deste mesmo trabalho não tinham metadata. Nenhuma
   // recebeu input. Confirmar janela, configuração e histórico vazio antes de limpar.
   const primeira=s.created_at>=1797689895&&s.created_at<=1797689901&&s.agent?.model==='gpt-6-astra'&&s.agent?.tools?.length===1&&s.agent.tools[0].type==='computer_use'&&s.spend_control?.limit===5&&Object.keys(s.metadata||{}).length===0
   if(primeira){const items=await api('/'+s.id+'/items?limit=1');if(!items.data?.length&&await limpar(s.id))limpas++}
  }
  console.info('ECLINIC_OPENAI_PROVAS_LIMPAS='+limpas)
  const campo={type:'string'}
  const schema={type:'object',additionalProperties:false,required:['unidadeObservada','completa','motivo','documentos'],properties:{unidadeObservada:campo,completa:{type:'boolean'},motivo:campo,documentos:{type:'array',maxItems:30,items:{type:'object',additionalProperties:false,required:['titulo','data','hora','pedido','cabecalho','texto','situacao'],properties:{titulo:campo,data:campo,hora:campo,pedido:campo,cabecalho:campo,texto:campo,situacao:{type:'string',enum:['liberado','pendente','conferir']}}}}}}
  const s=await api('','POST',{agent:{model:process.env.OPENAI_PORTAIS_MODEL||'gpt-6-astra',multi_agent:{enabled:false},reasoning:{effort:'low'},text:{format:{type:'json_schema',schema}},tools:[{type:'computer_use',include_screenshots:false}]},environment:{type:'openai_hosted',desktop:{enabled:true},network:{access:'restricted',allowed_domains:['dgs.shiftcloud.com.br']}},expires_after:{anchor:'last_active_at',minutes:10},spend_control:{limit:50},metadata:{aplicativo:'eclinic-portais-prova',commit},input:'Use a ferramenta computer_use para abrir https://dgs.shiftcloud.com.br/shift/lis/diagnogest/elis/s01.iu.web.Login.cls no navegador hospedado. Não preencha dados nem entre em contas. Ao ver a tela de entrada, responda com documentos=[], completa=false, unidadeObservada="" e motivo="TELA_DE_ENTRADA". Se precisar de autorização para visitar o endereço, solicite-a.'})
  if(!/^[a-zA-Z0-9_-]{1,200}$/.test(s.id))throw Error('FORMATO')
  sessao=s.id
  resultado='navegador_criado'
  for(let i=0;i<40;i++){
   await pausa()
   const atual=await api('/'+sessao)
   if(atual.status==='requires_action'){resultado+=';navegador_aguarda_autorizacao';break}
   if(atual.status==='failed'||atual.status==='budget_reached'){resultado+=';'+atual.status;break}
   if(atual.status==='idle'){
    const itens=await api('/'+sessao+'/items?limit=100')
    if(itens.data?.some(i=>i.type==='computer_use_call'&&i.status==='completed')){resultado+=';navegador_operado';break}
   }
  }
 }catch(e){resultado=/^HTTP_\d{3}$/.test(e.message)?e.message:'resposta_nao_confirmada'}
 finally{
  if(sessao)try{resultado+=await limpar(sessao)?';limpeza_confirmada':';limpeza_pendente'}catch{resultado+=';limpeza_pendente'}
 }
 console.info('ECLINIC_OPENAI_AGENTES_CHECK='+resultado)
 return resultado
}
