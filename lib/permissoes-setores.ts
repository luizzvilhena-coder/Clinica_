import {clienteAutenticacao} from './autenticacao-profissional'
import {painelPrivado,painelDoAutor} from './painel-privado'
import type {ContextoProfissional} from './acesso-assinado'
import {setorAtual} from './setor-api'
import {setorP6} from './setores-p6'
export async function setoresNegados(req:Request,c:ContextoProfissional,sinal?:AbortSignal){
 const url=new URL(req.url)
 // O seletor autenticado lista destinos da própria conta e não carrega leitos.
 if(url.pathname==='/escolher-setor'&&(req.method==='GET'||req.method==='HEAD'))return false
 if(url.pathname==='/api/paineis'||url.pathname==='/api/preferencia-setores')return false
 if(url.pathname==='/api/resgatar-paciente'&&c.setoresPermitidos!=null&&!c.administrador)return true
 if((url.pathname==='/admin'||url.pathname.startsWith('/api/admin'))&&!c.administrador)return true
 if(['/api/premium','/api/cid-sigtap','/api/sigtap-exames','/api/dicionario-clinico-p6'].includes(url.pathname))return false
 const selecionados=new Set<string>([url.pathname.startsWith('/enfermaria')||url.pathname.startsWith('/api/enfermaria')?'Enfermaria':setorAtual(req)])
 if(!req.headers.get('content-type')?.includes('multipart/form-data')&&!['GET','HEAD'].includes(req.method)){
  const body=await req.clone().json().catch(()=>null)
  const visitar=(v:unknown)=>{if(!v||typeof v!=='object')return;for(const[k,x]of Object.entries(v)){if(/^(?:setor|origemSetor|destinoSetor|setorOrigem|setorDestino)$/.test(k)&&typeof x==='string')selecionados.add(setorP6(x)||x);else if(x&&typeof x==='object')visitar(x)}}
  visitar(body)
 }
 const privados=[...selecionados].filter(s=>painelPrivado(s))
 if(privados.some(s=>!painelDoAutor(s,c.autor?.id)))return true
 if(privados.length){const {data,error}=await clienteAutenticacao(sinal).from('p6_paineis_privados').select('setor').eq('dono_id',c.autor!.id).in('setor',privados);if(sinal?.aborted)throw Error('Tempo esgotado ao validar setor.');if(error||data?.length!==privados.length)return true}
 // A transferência de um painel privado permanece dentro do próprio painel.
 if(url.pathname==='/api/transferencia'&&privados.length&&selecionados.size>1)return true
 if(c.administrador||c.setoresPermitidos==null)return false
 return [...selecionados].some(s=>!painelDoAutor(s,c.autor?.id)&&!c.setoresPermitidos!.includes(s))
}
