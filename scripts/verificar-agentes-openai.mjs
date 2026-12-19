import {open} from 'node:fs/promises'
export async function verificarAgentesOpenai(){
 const sha=process.env.VERCEL_GIT_COMMIT_SHA||'limpeza'
 try{await(await open('/tmp/eclinic-encerrar-portais-'+sha,'wx')).close()}catch{return}
 const key=process.env.OPENAI_API_KEY
 if(!key){console.info('ECLINIC_PORTAIS_ENCERRAMENTO=sem_chave');return}
 const base='https://api.openai.com/v1/agents/sessions'
 async function api(path,method='GET',body){
  const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+key,'OpenAI-Beta':'agents=v1',...(body?{'Content-Type':'application/json'}:{})},redirect:'error',signal:AbortSignal.timeout(12000),...(body?{body:JSON.stringify(body)}:{})})
  if(!r.ok){await r.body?.cancel();throw Error('HTTP_'+r.status)}
  return r.status===202||r.status===204?{}:r.json()
 }
 const registros=[]
 for(const tag of ['eclinic-portais','eclinic-portais-prova']){
  let after=''
  for(let n=0;n<10;n++){
   const q=new URLSearchParams({limit:'100','metadata[aplicativo]':tag,...(after?{after}:{})})
   const page=await api('?'+q)
   registros.push(...(page.data||[]).filter(s=>s.metadata?.aplicativo===tag))
   if(!page.has_more||!page.last_id)break
   after=page.last_id
  }
 }
 let encerradas=0,pendentes=0
 for(const s of registros){
  if(!/^[a-zA-Z0-9_-]{1,200}$/.test(s.id))continue
  try{
   try{await api('/'+s.id+'/events','POST',{events:[{type:'agent.session.input.cancel'}]})}catch(e){if(!['HTTP_404','HTTP_409'].includes(e.message))throw e}
   let apagada=false
   for(let n=0;n<8;n++)try{await api('/'+s.id,'DELETE');apagada=true;break}catch(e){if(e.message==='HTTP_404'){apagada=true;break}if(e.message!=='HTTP_409')throw e;await new Promise(r=>setTimeout(r,700))}
   if(apagada)encerradas++;else pendentes++
  }catch{pendentes++}
 }
 console.info('ECLINIC_PORTAIS_ENCERRAMENTO='+JSON.stringify({localizadas:registros.length,encerradas,pendentes}))
}
