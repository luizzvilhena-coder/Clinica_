import type {LeitoState} from './uti'
export type CampoExecucaoBundle={key:string;label:string;tipo?:'text'|'number'|'date'|'time'|'datetime-local'|'area';opcoes?:readonly string[];quando?:string[]}
export const STATUS_EXECUCAO=['Realizada','Não realizada','Impossibilitada'] as const
const campo=(key:string,label:string,tipo:CampoExecucaoBundle['tipo']='text',opcoes?:readonly string[]):CampoExecucaoBundle=>({key,label,tipo,opcoes})
export const CAMPOS_EXECUCAO_BUNDLE:Record<string,CampoExecucaoBundle[]>={
 '6':[campo('ofertaAdministrada','Oferta efetivamente administrada (volume / energia / proteína)','area'),campo('interrupcao','Houve interrupção?','text',['Não','Sim']),campo('interrupcaoInicio','Início da interrupção','datetime-local'),campo('interrupcaoFim','Fim da interrupção','datetime-local'),campo('interrupcaoMotivo','Motivo da interrupção','area'),campo('retomar','Quando / como retomar ou reavaliar','area')],
 'bundle-hidratacao':[campo('intervencao','Intervenção proposta','area'),campo('antesHorario','Data e hora antes da intervenção','datetime-local'),campo('diureseAntes','Diurese antes (mL / intervalo)'),campo('perfusaoAntes','Perfusão antes'),campo('aposHorario','Data e hora após intervenção','datetime-local'),campo('diureseApos','Diurese após (mL / intervalo)'),campo('perfusaoApos','Perfusão após'),campo('metaReavaliada','Meta de balanço após reavaliação (mL)','number')],
 'bundle-tre':[campo('inicio','Início do TRE','datetime-local'),campo('fim','Fim do TRE','datetime-local'),campo('modalidade','Modalidade / suporte utilizado'),campo('condicoes','Condições do teste (FiO₂, PEEP/PS, FR, SpO₂ e sinais clínicos)','area'),campo('interrupcaoMotivo','Motivo de interrupção, se ocorreu','area'),campo('novaAvaliacao','Próxima avaliação','datetime-local')],
 'bundle-delirium':[campo('plano','Plano após CAM-ICU / medidas preventivas','area')],
 'bundle-mobilizacao':[campo('atividade','Atividade efetivamente realizada','area'),campo('imsApos','IMS após atividade','text',Array.from({length:11},(_,i)=>String(i))),campo('tolerancia','Resposta / tolerância','area'),campo('interrupcaoMotivo','Motivo de interrupção, se ocorreu','area')],
 'bundle-cabeceira':[campo('anguloAtingido','Ângulo efetivamente atingido (graus)','number'),campo('naoAtingiu','Motivo de não atingir a meta','area')],
 'bundle-familia':[campo('responsavel','Responsável pelo retorno'),campo('retorno','Data e hora previstas para retorno','datetime-local'),campo('entendimento','Entendimento da família / esclarecimentos','area'),campo('respostaPendencias','Resposta às pendências','area')],
 'atb':[campo('foco','Foco / indicação do antimicrobiano'),campo('proximaRevisao','Próxima revisão','datetime-local'),campo('aposCultura','Decisão após nova cultura','area'),campo('trs','Modalidade de TRS / sem TRS'),campo('funcaoRenalData','Data da função renal usada','date'),campo('doseRealizada','Dose efetivamente utilizada'),campo('intervaloRealizado','Intervalo efetivamente utilizado'),campo('conferenciaDose','Dose / intervalo conferidos na prescrição','text',['Sim','Não'])]
}
export const prefixoExecucao=(id:string,contexto='')=>'execucao:'+id+(contexto?':'+encodeURIComponent(contexto):'')+':'
export function linhasExecucaoBundle(id:string,dados:Record<string,string>,contexto=''){
 const p=prefixoExecucao(id,contexto),status=dados[p+'status'],campos=CAMPOS_EXECUCAO_BUNDLE[id]||[]
 const itens=[status?'Ação: '+status:'',...campos.filter(c=>!c.key.startsWith('interrupcao')||c.key==='interrupcao'||!campos.some(x=>x.key==='interrupcao')||dados[p+'interrupcao']==='Sim').map(c=>dados[p+c.key]?.trim()?c.label+': '+dados[p+c.key]:'')]
 if(status&&status!=='Realizada'&&dados[p+'motivo'])itens.push('Motivo / impedimento: '+dados[p+'motivo'])
 for(const [k,t] of [['resposta','Resposta observada'],['reavaliar','Reavaliar em']] as const)if(dados[p+k])itens.push(t+': '+dados[p+k])
 return itens.filter(Boolean)
}
export function resumoComplementosBundle(s:LeitoState,chave:string,id:string){
 const p=s.bundleUtiP6?.plantoes?.[chave],d=p?.dados||{},item=id==='dieta'?'6':id==='hidratacao'?'bundle-hidratacao':id
 const resumir=(tipo:string,contexto='')=>{
  const linhas=linhasExecucaoBundle(tipo,d,contexto);if(!linhas.length)return linhas
  const prefixo=prefixoExecucao(tipo,contexto),campos=Object.fromEntries(Object.entries(d).filter(([k])=>k.startsWith(prefixo))),iguais=(a:Record<string,string>,b:Record<string,string>)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort())
  const confirmado=p?.execucoes?.slice().reverse().find(r=>r.item===tipo&&r.contexto===contexto&&!r.desfeitoEm&&iguais(r.dados,campos))
  return [confirmado?'Execução confirmada em '+confirmado.em+'.':'Em edição — execução não confirmada.',...linhas]
 }
 if(item==='21')return (s.atbSim?s.atbs.filter(a=>a.nome.trim()):[]).flatMap((a,i)=>resumir('atb',a.nome+'|'+a.data+'|'+i).map(t=>a.nome+': '+t))
 if(item==='bundle-familia')return resumir(item,p?.contatoId||'')
 return resumir(item)
}
export type RegistroExecucaoBundle={id:string;item:string;contexto:string;em:string;profissional:string;dados:Record<string,string>;posicaoAntes?:{graus:string;elevada:boolean;confirmada:boolean};posicaoDepois?:string;desfeitoEm?:string}
export function confirmarExecucaoBundle(s:LeitoState,chave:string,item:string,contexto:string,profissional:string,id=crypto.randomUUID(),em=new Date().toISOString()):LeitoState{
 const b=s.bundleUtiP6||{},p=b.plantoes?.[chave]||{},dados=p.dados||{},prefixo=prefixoExecucao(item,contexto),status=dados[prefixo+'status']
 if(p.execucoes?.some(r=>r.id===id))return s
 if(!STATUS_EXECUCAO.includes(status as typeof STATUS_EXECUCAO[number]))throw Error('Selecione a situação da ação antes de confirmar.')
 if(status!=='Realizada'&&!dados[prefixo+'motivo']?.trim())throw Error('Registre o motivo ou impedimento.')
 const campos=Object.fromEntries(Object.entries(dados).filter(([k])=>k.startsWith(prefixo)))
 for(const [inicio,fim] of [['interrupcaoInicio','interrupcaoFim'],['antesHorario','aposHorario'],['inicio','fim']])if(dados[prefixo+inicio]&&dados[prefixo+fim]&&dados[prefixo+fim]<dados[prefixo+inicio])throw Error('O horário final não pode anteceder o inicial.')
 const r:RegistroExecucaoBundle={id,item,contexto,em,profissional,dados:structuredClone(campos)}
 let posicao={}
 if(item==='bundle-cabeceira'&&status==='Realizada'&&dados[prefixo+'anguloAtingido']?.trim()){
  const valor=dados[prefixo+'anguloAtingido'],n=Number(valor.replace(',','.'));if(!Number.isFinite(n)||n<0||n>90)throw Error('Confira o ângulo realizado: 0 a 90 graus.')
  r.posicaoAntes={graus:s.cabeceiraGraus,elevada:!!s.cabeceiraElevada,confirmada:!!s.confirmacoes?.cabeceira};r.posicaoDepois=valor
  posicao={cabeceiraGraus:valor,cabeceiraElevada:n>0,confirmacoes:{...s.confirmacoes,cabeceira:true}}
 }
 return {...s,...posicao,bundleUtiP6:{...b,plantoes:{...b.plantoes,[chave]:{...p,execucoes:[...(p.execucoes||[]),r].slice(-100)}}}}
}
export function desfazerExecucaoBundle(s:LeitoState,chave:string,id:string,em=new Date().toISOString()):LeitoState{
 const b=s.bundleUtiP6||{},p=b.plantoes?.[chave]||{},r=p.execucoes?.find(r=>r.id===id);if(!r||r.desfeitoEm)return s
 let posicao={}
 if(r.posicaoAntes){if(s.cabeceiraGraus!==r.posicaoDepois||p.execucoes?.some(x=>x.item===r.item&&!x.desfeitoEm&&x.id!==r.id&&p.execucoes!.indexOf(x)>p.execucoes!.indexOf(r)))throw Error('O posicionamento mudou após este registro. Confira o valor atual antes de corrigir.');posicao={cabeceiraGraus:r.posicaoAntes.graus,cabeceiraElevada:r.posicaoAntes.elevada,confirmacoes:{...s.confirmacoes,cabeceira:r.posicaoAntes.confirmada}}}
 return {...s,...posicao,bundleUtiP6:{...b,plantoes:{...b.plantoes,[chave]:{...p,execucoes:p.execucoes?.map(x=>x.id===id?{...x,desfeitoEm:em}:x)}}}}
}
