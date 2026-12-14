export type HdaRegistroP6={id:string;data:string;texto:string}
export type AdmissaoRegistroP6=HdaRegistroP6&{local:string;tipo?:'admissao'|'readmissao'}
type RegistroPacienteP6={hdaP6?:string;hda?:string;hdaDataP6?:string;hdaHistoricoP6?:HdaRegistroP6[];admissoesP6?:AdmissaoRegistroP6[]}
export function listarHdasP6(s:RegistroPacienteP6):HdaRegistroP6[]{
 const registros=[...(s.hdaHistoricoP6||[])],texto=s.hdaP6??s.hda??''
 if(texto.trim()&&!registros.some(r=>r.texto===texto))registros.push({id:'hda-atual-legada',data:s.hdaDataP6||'',texto})
 return registros
}
export function salvarHdaRegistroP6<T extends RegistroPacienteP6>(s:T,registro:HdaRegistroP6):T{
 const lista=listarHdasP6(s),existe=lista.some(r=>r.id===registro.id),registros=existe?lista.map(r=>r.id===registro.id?registro:r):[...lista,registro],atual=registros.at(-1)
 return {...s,hdaHistoricoP6:registros,hdaP6:atual?.texto||'',hdaDataP6:atual?.data||'',hdaRascunhoP6:''}
}
export function excluirHdaRegistroP6<T extends RegistroPacienteP6>(s:T,id:string):T{
 const registros=listarHdasP6(s).filter(r=>r.id!==id),atual=registros.at(-1)
 return {...s,hdaHistoricoP6:registros,hdaP6:atual?.texto||'',hda:'',hdaDataP6:atual?.data||'',hdaRascunhoP6:''}
}
export function salvarAdmissaoRegistroP6<T extends RegistroPacienteP6>(s:T,registro:AdmissaoRegistroP6):T{
 const existentes=s.admissoesP6||[],local=registro.local.replace(/^readmiss[aã]o\s*[—:-]?\s*/i,'').trim(),item={...registro,local:registro.tipo==='readmissao'?'Readmissão — '+local:local}
 return {...s,admissoesP6:existentes.some(r=>r.id===item.id)?existentes.map(r=>r.id===item.id?item:r):[...existentes,item],admissaoRascunhoP6:'',admissaoDataRascunhoP6:'',admissaoSetorRascunhoP6:''}
}
