import type {ContextoProfissional} from './acesso-assinado'
import {setorAtual} from './setor-api'
import {setorP6} from './setores-p6'
export async function setoresNegados(req:Request,c:ContextoProfissional){
 if(c.administrador||c.setoresPermitidos==null)return false
 const url=new URL(req.url)
 if(url.pathname==='/api/resgatar-paciente')return true
 if(url.pathname==='/admin'||url.pathname.startsWith('/api/admin'))return true
 if(['/api/premium','/api/cid-sigtap','/api/sigtap-exames'].includes(url.pathname))return false
 const selecionados=new Set<string>([url.pathname.startsWith('/enfermaria')||url.pathname.startsWith('/api/enfermaria')?'Enfermaria':setorAtual(req)])
 if(req.headers.get('content-type')?.includes('application/json')&&!['GET','HEAD'].includes(req.method)){
  const body=await req.clone().json().catch(()=>null)
  const visitar=(v:unknown)=>{if(!v||typeof v!=='object')return;for(const[k,x]of Object.entries(v)){if(/^(?:setor|origemSetor|destinoSetor|setorOrigem|setorDestino)$/.test(k)&&typeof x==='string')selecionados.add(setorP6(x)||x);else if(x&&typeof x==='object')visitar(x)}}
  visitar(body)
 }
 return [...selecionados].some(s=>!c.setoresPermitidos!.includes(s))
}
