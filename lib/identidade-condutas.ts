type PacienteCondutas={nomeCompleto?:string;iniciais?:string;dataNascimento?:string;prontuario?:string;admissaoHospital?:string;condutas?:string[];_historicoCondutasP6?:unknown}
export function identidadeCondutas(numero:number,setor:string,dados:PacienteCondutas|null|undefined){
 const normalizar=(v?:string)=>String(v||'').trim().toLocaleUpperCase('pt-BR')
 return JSON.stringify({numero,setor,paciente:[dados?.nomeCompleto||dados?.iniciais,dados?.dataNascimento,dados?.prontuario,dados?.admissaoHospital].map(normalizar)})
}
export const chaveRascunhoCondutas=(identidade:string)=>'p6-condutas-rascunho:'+identidade
export function rascunhosCondutas(identidade:string,atual:string,dadosAtuais?:PacienteCondutas){
 const encontrados:{texto:string;em:number}[]=[]
 try{
  const contexto=JSON.parse(identidade),n=contexto.numero,setor=contexto.setor
  const prefixo=setor==='UTI'?'uti-painel:':'uti-painel:'+setor+':'
  const incluirHistorico=(dados:PacienteCondutas|undefined)=>{
   if(!Array.isArray(dados?._historicoCondutasP6))return
   for(const item of dados._historicoCondutasP6){
    if(item&&item.numero===n&&item.setor===setor&&identidadeCondutas(n,setor,item.paciente)===identidade&&Array.isArray(item.condutas))encontrados.push({texto:item.condutas.filter((v:unknown)=>typeof v==='string').join('\n'),em:Number(item.em)||0})
   }
  }
  incluirHistorico(dadosAtuais)
  const direto=JSON.parse(localStorage.getItem(chaveRascunhoCondutas(identidade))||'null')
  if(direto?.identidade===identidade&&typeof direto.texto==='string')encontrados.push({texto:direto.texto,em:Number(direto.em)||0})
  for(const chave of [prefixo+'resgate-'+n,prefixo+'server-base-'+n,prefixo+'leito-'+n]){
   try{
    const salvo=JSON.parse(localStorage.getItem(chave)||'null'),dados=salvo?.dados||salvo?.data||salvo
    if(identidadeCondutas(n,setor,dados)!==identidade||!Array.isArray(dados?.condutas))continue
    incluirHistorico(dados)
    encontrados.push({texto:dados.condutas.filter((v:unknown)=>typeof v==='string').join('\n'),em:Number(salvo?.em||salvo?.savedAt)||0})
   }catch{}
  }
 }catch{}
 return encontrados.filter((item,i)=>item.texto.trim()&&item.texto!==atual&&encontrados.findIndex(x=>x.texto===item.texto)===i).sort((a,b)=>b.em-a.em)
}
