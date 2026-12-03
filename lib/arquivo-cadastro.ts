import type {LeitoState} from './uti'
export function guardarTextoCadastro(s:LeitoState,texto:string,id=crypto.randomUUID()):LeitoState{
 if(!texto.trim()||(s.importacoesOriginaisP6||[]).some(item=>item.texto===texto))return s
 return {...s,importacoesOriginaisP6:[...(s.importacoesOriginaisP6||[]),{id,texto,origem:'cadastro',importadoEm:new Date().toISOString()}]}
}

