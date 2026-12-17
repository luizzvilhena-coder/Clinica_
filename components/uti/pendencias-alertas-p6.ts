import type { LeitoState } from '@/lib/uti'
import {textoCulturaCompactoP6} from '@/lib/culturas-importacao'

export type PendenciaVisivelP6 = { id:string; nome:string; detalhe:string; prazo:string; dataCriacao?:string; resumoCultura?:{nome:string;data:string}; status:string; origem:'registro'|'cultura'|'especialista'|'imagem'|'legado' }
export function pendenciasVisiveisP6(s:LeitoState|null|undefined):PendenciaVisivelP6[] {
 if(!s)return []
 const itens:PendenciaVisivelP6[]=[]
 const adicionar=(p:PendenciaVisivelP6)=>{
  const ajuste=s.pendenciasAjustesP6?.[p.id]
  if(ajuste?.excluida)return
  if(ajuste)p={...p,nome:ajuste.texto,detalhe:'',resumoCultura:p.resumoCultura&&{...p.resumoCultura,nome:ajuste.texto}}
  if(!itens.some(x=>x.id===p.id||x.nome.toLocaleUpperCase('pt-BR')===p.nome.toLocaleUpperCase('pt-BR')))itens.push(p)
 }
 for(const p of s.p6Pendencias||[]){if(p.status==='Concluída'||p.id.startsWith('cultura:')||p.id.startsWith('especialista:')||p.id.startsWith('imagem:'))continue;adicionar({...p,origem:'registro'})}
 for(const [nome,c] of Object.entries(s.culturas||{})){
  const registros=[{...c,id:'principal'},...(c.coletas||[]),...(c.resultados||[])]
  for(const registro of registros)if(registro.pendente){
   const cultura=textoCulturaCompactoP6(nome,registro)
   adicionar({id:'cultura:'+nome+(registro.id==='principal'?'':':'+registro.id),nome:cultura.linha.toLocaleUpperCase('pt-BR'),
    resumoCultura:{nome,data:cultura.dataExibicao},detalhe:'',prazo:'solicitacao' in registro?registro.solicitacao||'':'',status:'Pendente',origem:'cultura'})
  }
  if(c?.on&&c.pendente===undefined&&!c.detalhe?.trim())adicionar({id:'cultura:'+nome,nome:(((c.coletaConfirmada===true||(c.coletaConfirmada===undefined&&Boolean(c.data)))?'AGUARDA RESULTADO DE ':'AGUARDA COLETA DE ')+nome).toLocaleUpperCase('pt-BR'),detalhe:'',dataCriacao:c.data,prazo:(s.p6Pendencias||[]).find(p=>p.id==='cultura:'+nome)?.prazo||c.solicitacao||'',status:'Pendente',origem:'cultura'})
 }
 for(const [nome,ativo] of Object.entries(s.avaliacaoPreviaEspecialistas||{}))if(ativo&&!s.avaliacaoPreviaDetalhes?.[nome]?.conduta?.trim())adicionar({id:'especialista:'+nome,nome:('AGUARDA AVALIAÇÃO DA '+nome).toLocaleUpperCase('pt-BR'),detalhe:'',prazo:s.avaliacaoPreviaDetalhes?.[nome]?.solicitacao||'',status:'Pendente',origem:'especialista'})
 for(const exame of s.examesImagem||[])if(exame.solicitado&&!exame.laudo?.trim())adicionar({id:'imagem:'+exame.id,nome:('AGUARDA '+exame.tipo).toLocaleUpperCase('pt-BR'),detalhe:'',prazo:exame.data||'',status:'Pendente',origem:'imagem'})
 // Pendências legadas não entram no relatório quando o cadastro P6 já está em uso.\n if(!(s.p6Pendencias||[]).length)for(const [nome,ativo] of Object.entries(s.pendencias||{}))if(ativo)adicionar({id:'legado:'+nome,nome:nome.toLocaleUpperCase('pt-BR'),detalhe:'',prazo:'',status:'Pendente',origem:'legado'})
 return itens
}
export function alertasTopicosP6(s:LeitoState|null|undefined):Record<string,string[]>{
 if(!s)return {}
 const pendencias=pendenciasVisiveisP6(s)
 const resultado:Record<string,string[]>={}
 const aviso=(id:string,mensagem:string)=>{(resultado[id]??=[]).push(mensagem)}
 if(pendencias.length)aviso('13',pendencias.length+' pendência(s) ativa(s)')
 if(pendencias.some(p=>p.origem==='cultura'||/CULTURA/i.test(p.nome)))aviso('8','Cultura aguardando coleta ou resultado')
 if(pendencias.some(p=>p.origem==='especialista'||/ESPECIALISTA|PARECER|AVALIAÇÃO DA /i.test(p.nome)))aviso('11','Parecer de especialista pendente')
 if(pendencias.some(p=>p.origem==='imagem'||/\bTC\b|TOMOGRAFIA|LAUDO/i.test(p.nome)))aviso('17','Exame de imagem pendente')
 if(s.atbSim&&!(s.atbs||[]).some(a=>a.nome?.trim()))aviso('9','Antimicrobiano marcado sem medicamento')
 return resultado
}



