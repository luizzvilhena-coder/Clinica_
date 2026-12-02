import type {LeitoState} from './uti'
export const criteriosAdiarDieta=[
 ['dietaChoque','Choque não controlado / perfusão inadequada'],
 ['dietaTrocas','Hipoxemia, hipercapnia ou acidose ameaçadora não controladas'],
 ['dietaSangramento','Sangramento digestivo alto ativo / não controlado'],
 ['dietaIsquemia','Suspeita ou confirmação de isquemia intestinal'],
 ['dietaObstrucao','Obstrução intestinal mecânica'],
 ['dietaCompartimental','Síndrome compartimental abdominal'],
 ['dietaFistula','Fístula intestinal de alto débito sem acesso distal viável'],
 ['dietaResiduo','Aspirado gástrico >500 mL em 6 h, após avaliação'],
 ['dietaProcedimento','Jejum necessário para procedimento, com horário e plano de retorno'],
] as const
export function revisarDieta(s:LeitoState,d:Record<string,string>,data:string){
 const dataEvac=d.dietaEvacData??s.p6Integracoes?.evacData??s.evacUltima??''
 const tipo=d.dietaEvacTipo??(s.evac==='sim'?s.evacAspecto:'')
 const diarreia=/diarr[eé]i|diarreia|l[ií]quid[ao]/i.test(tipo)&&dataEvac===data
 const zero=/\bzero\b|jejum/i.test(s.dietaVia)||d.dietaTolerancia==='Em jejum / dieta zero'
 const motivos=criteriosAdiarDieta.filter(([k])=>d[k]==='sim').map(([,label])=>label)
 const observacoes:string[]=[]
 if(/diarr[eé]i|diarreia|l[ií]quid[ao]/i.test(tipo)&&!dataEvac)observacoes.push('Diarreia registrada sem data: confirme a data para relacioná-la a esta revisão.')
 else if(tipo&&dataEvac&&dataEvac!==data)observacoes.push('Evacuação de '+dataEvac+' é histórica e não foi usada como diarreia da data selecionada.')
 if(diarreia)observacoes.push('Diarreia isolada não é indicação de dieta zero. Quantificar perdas e revisar laxantes, medicamentos com sorbitol, fórmula/vazão e causas infecciosas, inclusive C. difficile conforme o contexto.')
 if(motivos.length)return {zero,diarreia,dataEvac,titulo:'Reavaliar / adiar a via enteral enquanto houver contraindicação',orientacoes:[...motivos.map(m=>'Critério presente: '+m+'.'),'Tratar a causa e reavaliar o retorno assim que o impedimento resolver. Jejum de procedimento deve ter prazo próprio.',...observacoes]}
 if(d.dietaRevisada!=='sim')return {zero,diarreia,dataEvac,titulo:'Completar revisão dos critérios da dieta',orientacoes:['Confira os critérios abaixo e confirme a avaliação para orientar manutenção ou retorno da dieta.',...observacoes]}
 return {zero,diarreia,dataEvac,titulo:zero?'Considerar retorno progressivo da alimentação':'Manter / progredir alimentação conforme tolerância',orientacoes:[
 'Sem critério de adiamento assinalado nesta avaliação. Se não houver ingestão oral suficiente, considerar nutrição enteral precoce em até 48 h e progressão conforme tolerância.',
 'Via oral exige segurança da deglutição; caso contrário, avaliar a via enteral. DVA estável/decrescente com perfusão controlada não é contraindicação isolada à nutrição enteral em baixa oferta.',
 'Ausência isolada de ruídos hidroaéreos ou evacuação não determina jejum. Reavaliar dor, distensão, vômitos, perfusão e risco de realimentação.',
 ...observacoes]}
}



export const CRITERIOS_RETORNO=[
 ['retornoPerfusao','Perfusão restabelecida e choque controlado'],
 ['retornoRespiratorio','Sem hipoxemia, hipercapnia ou acidose ameaçadoras não controladas'],
 ['retornoSangramento','Sem sangramento digestivo ativo não controlado'],
 ['retornoIntestinal','Sem isquemia, obstrução ou síndrome compartimental abdominal'],
 ['retornoAcesso','Via planejada viável; deglutição segura para VO ou acesso enteral adequado'],
 ['retornoProcedimento','Jejum de procedimento encerrado ou com liberação definida'],
 ['retornoTolerancia','Tolerância, eletrólitos e risco de realimentação avaliados'],
] as const
