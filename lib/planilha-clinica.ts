import {createHash} from 'node:crypto'
import {MEDICAMENTOS,prescricaoAuto,createLeito,type LeitoState} from './uti'
import {somenteNomeAntibioticoP6,antibioticoNoInicioP6} from './antibioticos-alias-p6'
import {lerBlocoLabGasoP6,textoResumoLabGasoP6} from './laboratorio-gasometria-p6'
import {numeroClinicoP6} from './numero-clinico-p6'
import {espelharTopicosPlanilha,classificarItensPrescricaoPlanilha,itensHistoricoPrescricaoPlanilha} from './planilha-clinica-prescricao'
import {mesmaImagemPlanilhaP6,imagemExcluidaPlanilhaP6} from './imagens-planilha-p6'

export const PLANILHA_CLINICA_ID=process.env.ECLINIC_PLANILHA_ID||''
export const PLANILHA_CLINICA_GID=process.env.ECLINIC_PLANILHA_ABA_ID||''
export const PLANILHA_CLINICA_URL=`https://docs.google.com/spreadsheets/d/${PLANILHA_CLINICA_ID}/edit#gid=${PLANILHA_CLINICA_GID}`
export type RegistroPlanilha={id:string;celula:string;grupo:string;rotulo:string;valor:string}
export const VERSAO_MAPEAMENTO_PLANILHA=5
export type PlanilhaPaciente={versaoMapeamento?:number;idadeCalculada?:string;fonte:string;hash:string;sincronizadoEm:string;linha:number;leitoOrigem:string;registros:RegistroPlanilha[];atuais:string[];divergencias:string[]}
export type PacienteFonte={linha:number;leito:string;nome:string;nascimento:string;prontuario:string;admissao:string;celulas:string[];registros:RegistroPlanilha[];hash:string}
export type LeitoPlanilha={setor:string;numero:number;dados:LeitoState;versao:number;saved_at?:number}
type Dados=LeitoState&Record<string,any>&{planilhaClinicaP6?:PlanilhaPaciente}
export const normalPlanilha=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim()
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const pront=(s:unknown)=>normalPlanilha(s).replace(/[.\s/-]/g,'')
const igual=(a:unknown,b:unknown)=>normalPlanilha(a)===normalPlanilha(b)
function mesmoResultado(a:unknown,b:unknown){
 if(igual(a,b))return true
 const pa=/^([<>≤≥]?)([+-]?\d+(?:[.,]\d+)*)(%?)$/.exec(String(a).trim()),pb=/^([<>≤≥]?)([+-]?\d+(?:[.,]\d+)*)(%?)$/.exec(String(b).trim())
 return !!(pa&&pb&&pa[1]===pb[1]&&pa[3]===pb[3]&&Number.isFinite(numeroClinicoP6(pa[2]))&&numeroClinicoP6(pa[2])===numeroClinicoP6(pb[2]))
}
const vazio=(v:unknown)=>v===undefined||v===null||typeof v==='string'&&!v.trim()
const coluna=(n:number)=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
export function dataPlanilha(v:string,clinica=false){
 const t=v.trim(),br=/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(t),iso=/^\d{4}-\d{2}-\d{2}$/.test(t)?t:''
 const d=iso||(br?`${br[3].length===2?'20':''}${br[3]}-${br[2].padStart(2,'0')}-${br[1].padStart(2,'0')}`:'')
 if(!d||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d||d<(clinica?'2000-01-01':'1900-01-01')||d>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Belem'}))return ''
 return d
}
export function lerCsvPlanilha(texto:string){
 const linhas:string[][]=[];let linha:string[]=[],celula='',aspas=false,inicio=true
 for(let i=0;i<texto.length;i++){
  const c=texto[i]
  if(c==='"'){
   if(aspas&&texto[i+1]==='"'){celula+='"';i++}
   else if(aspas)aspas=false
   else if(inicio)aspas=true
   else celula+=c
  }else if(!aspas&&(c===','||c==='\n'||c==='\r')){
   linha.push(celula);celula='';inicio=true
   if(c!==','){linhas.push(linha);linha=[];if(c==='\r'&&texto[i+1]==='\n')i++}
  }else{celula+=c;inicio=false}
 }
 if(aspas)throw Error('A planilha retornou uma célula incompleta.')
 if(celula||linha.length){linha.push(celula);linhas.push(linha)}
 return linhas
}
function grupoColuna(i:number){
 if(i<14)return 'Identificação'
 if(i<68)return 'Prescrição'
 if(i<82)return 'Acréscimos'
 if(i<91)return 'Diagnósticos e antecedentes'
 if(i<96)return 'Dispositivos'
 if(i<109)return 'Antimicrobianos'
 if(i===109)return 'História clínica'
 if(i<115)return 'Admissões'
 if(i<120)return 'Evolução clínica'
 if(i<129)return 'Exame físico'
 if(i<150)return 'Laboratório'
 if(i<169)return 'Laudos e pareceres'
 if(i<174)return 'Problemas ativos'
 if(i<181)return 'Pendências'
 if(i<199)return 'Condutas'
 if(i<211)return 'Solicitações'
 if(i<255)return 'Avaliações de especialistas'
 return 'Alta e saída'
}
export function lerFontePlanilha(grade:string[][]):PacienteFonte[]{
 const h=grade[8]||[],compacto=(s:string)=>normalPlanilha(s).replace(/\s/g,'')
 if(compacto(h[3])!=='DN'||compacto(h[7])!=='PEP'||compacto(h[117])!=='TEXTO'||!normalPlanilha(h[129]).includes('DATA'))throw Error('As colunas da planilha mudaram. Sincronização pausada para conferir o mapeamento.')
 const pacientes:PacienteFonte[]=[]
 // A fórmula C9 do modelo conta exatamente C10:C22. As linhas 100 em
 // diante contêm fichas auxiliares e não integram o painel ativo.
 for(let r=9;r<Math.min(grade.length,22);r++){
  const c=Array.from({length:265},(_,i)=>String(grade[r]?.[i]??'').trim())
  if(!c[2]||!dataPlanilha(c[3])||!/\bUTI\b/.test(normalPlanilha(c[1])))continue
  if(/ALTA|OBITO|EVASAO|TRANSF EXTERNA/.test(normalPlanilha(c[0])))continue
  const registros=c.flatMap((valor,i)=>!valor?[]:[{id:digest([i,valor]),celula:coluna(i)+(r+1),grupo:grupoColuna(i),rotulo:(h[i]||({109:'HDA'} as Record<number,string>)[i]||coluna(i)).replace(/\s+/g,' ').trim(),valor}])
  pacientes.push({linha:r+1,leito:c[1],nome:c[2],nascimento:dataPlanilha(c[3]),prontuario:c[7],admissao:dataPlanilha(c[5],true),celulas:c,registros,hash:digest(c)})
 }
 if(!pacientes.length)throw Error('Nenhum paciente com nome e nascimento válidos foi encontrado.')
 return pacientes
}
export function localizarPacientePlanilha(p:PacienteFonte,leitos:LeitoPlanilha[]){
 const nomes=leitos.filter(l=>igual(l.dados.nomeCompleto,p.nome))
 const candidatos=nomes.filter(l=>{
  const d=l.dados,dn=dataPlanilha(d.dataNascimento||''),registro=pront(d.prontuario)
  if(dn&&dn!==p.nascimento)return false
  if(registro&&p.prontuario&&registro!==pront(p.prontuario))return false
  const adm=dataPlanilha(d.admissaoHospital||'',true)
  if(adm&&p.admissao&&adm!==p.admissao)return false
  return dn===p.nascimento||!!(registro&&registro===pront(p.prontuario))
 })
 return {leito:candidatos.length===1?candidatos[0]:undefined,motivo:candidatos.length>1?'Identificação repetida em mais de um leito.':nomes.length&&!candidatos.length?'Identificação ou internação divergente.':!candidatos.length?'Paciente não localizado entre os leitos atuais.':''}
}
export function complementarPacientePlanilha(base:LeitoState,p:PacienteFonte,agora=new Date().toISOString(),novaFicha=false){
 const plano=importarCamposPlanilha(base,p,agora,novaFicha)
 const {dados}=plano,fonte=dados.planilhaClinicaP6
 // A idade pode mudar sem nenhuma edição na planilha. Uma correção manual prevalece.
 if(!fonte||(!vazio(dados.idade)&&dados.idade!==base.planilhaClinicaP6?.idadeCalculada))return plano
 const nascimento=dataPlanilha(dados.dataNascimento||'')
 const hoje=new Date(agora).toLocaleDateString('sv-SE',{timeZone:'America/Belem'})
 if(!nascimento||nascimento!==p.nascimento||nascimento>hoje)return plano
 const anos=Number(hoje.slice(0,4))-Number(nascimento.slice(0,4))
 const idade=String(hoje.slice(5)<nascimento.slice(5)?anos-1:anos)
 if(idade===dados.idade&&fonte.idadeCalculada===idade)return plano
 return {...plano,alterado:true,adicionados:idade===dados.idade?plano.adicionados:[...plano.adicionados,'idade'],
  dados:{...dados,idade,planilhaClinicaP6:{...fonte,idadeCalculada:idade,sincronizadoEm:agora}}}
}
function importarCamposPlanilha(base:LeitoState,p:PacienteFonte,agora:string,novaFicha:boolean){
 if(base.planilhaClinicaP6?.hash===p.hash&&base.planilhaClinicaP6.versaoMapeamento===VERSAO_MAPEAMENTO_PLANILHA)return {dados:base,adicionados:[] as string[],divergencias:base.planilhaClinicaP6.divergencias,alterado:false}
 // For an unchanged source, migrate only the classification. Previously
 // imported clinical fields or orders may have been deliberately cleared.
 if(base.planilhaClinicaP6?.hash===p.hash){
  const grupos=classificarItensPrescricaoPlanilha(base,p.celulas)
  const anterior=base.planilhaClinicaP6
  const espelho=(anterior.versaoMapeamento||0)<4&&dataPlanilha(p.celulas[14],true)?espelharTopicosPlanilha(grupos.dados,p.celulas.slice(16,66).filter(Boolean)):{dados:grupos.dados,adicionados:[],divergencias:[]}
  const divergencias=[...new Set([...(anterior.divergencias||[]),...grupos.divergencias,...espelho.divergencias])].sort()
  const dados={...espelho.dados,planilhaClinicaP6:{...anterior,versaoMapeamento:VERSAO_MAPEAMENTO_PLANILHA,sincronizadoEm:agora,divergencias}}
  return {dados,adicionados:[...grupos.adicionados,...espelho.adicionados],divergencias,alterado:true}
 }
 const next=structuredClone(base) as Dados,c=p.celulas,adicionados:string[]=[],divergencias=new Set<string>()
 const scalar=(key:string,value:string,rotulo=key)=>{
  if(!value)return
  if(vazio(next[key])){next[key]=value;adicionados.push(rotulo)}
  else if(!(key==='prontuario'||key==='cid'?pront(next[key])===pront(value):/^(?:dataNascimento|admissaoHospital)$/.test(key)?dataPlanilha(String(next[key]))===value:igual(next[key],value)))divergencias.add(rotulo)
 }
 const lista=(key:string,itens:any[],chave:(v:any)=>string,rotulo=key)=>{
  if(!itens.length)return
  const anteriores=Array.isArray(next[key])?next[key]:[],vistos=new Set(anteriores.map(chave)),novos=itens.filter(x=>{const k=chave(x);if(vistos.has(k))return false;vistos.add(k);return true})
  if(novos.length){next[key]=[...anteriores,...novos];adicionados.push(rotulo)}
 }
 const registroId=(grupo:string,valor:unknown)=>'planilha-'+digest([grupo,valor]).slice(0,32)
 // A última cópia importada permite respeitar também exclusões anteriores
 // a esta versão, mesmo quando outra célula muda e o hash da planilha muda.
 const idsAnteriores=new Set(base.planilhaClinicaP6?.atuais||[])
 const celulasAnteriores=new Map((base.planilhaClinicaP6?.registros||[]).filter(r=>idsAnteriores.has(r.id)).map(r=>[r.celula.replace(/\d+$/,''),r.valor]))
 const imagensAnteriores:Array<{id:string;tipo:string;data:string}>=[]
 if((base.planilhaClinicaP6?.versaoMapeamento||0)>=5)for(let i=150;i<168;i+=3){
  const tipo=celulasAnteriores.get(coluna(i))||'',data=dataPlanilha(celulasAnteriores.get(coluna(i+1))||'',true),texto=celulasAnteriores.get(coluna(i+2))||''
  if(tipo&&texto)imagensAnteriores.push({id:registroId('imagem',[tipo,data,texto]),tipo,data})
 }
 const textual=(s:unknown)=>normalPlanilha(s).replace(/[\s.,;:]+/g,' ').trim()
 const registroDated=(key:string,item:any,identificar:(x:any)=>string,rotulo:string)=>{
  const antigos=Array.isArray(next[key])?next[key]:[]
  const textoSemData=item.texto||item.laudo||item.conduta
  if(!item.data&&textoSemData&&antigos.some((x:any)=>textual(x.texto||x.laudo||x.conduta)===textual(textoSemData)))return
  const igualId=antigos.find((x:any)=>identificar(x)===identificar(item))
  if(igualId){const semId=(x:any)=>{const v={...x};delete v.id;return v};if(JSON.stringify(semId(igualId))!==JSON.stringify(semId(item))&&!Object.values(igualId).some(v=>typeof v==='string'&&textual(v)===textual(item.texto||item.laudo||item.conduta||'')))divergencias.add(rotulo);return}
  lista(key,[item],identificar,rotulo)
 }
 for(const [key,value]of Object.entries({nomeCompleto:p.nome,dataNascimento:p.nascimento,prontuario:p.prontuario,nomeMae:c[11],cartaoSus:/^\d{15}$/.test(c[8])?c[8]:'',admissaoHospital:p.admissao,diag:c[9],cid:c[10],antecedentes:c[88],alergias:c[89],hdaP6:c[109]}))scalar(key,value)
 if(c[8]&&!/^\d{15}$/.test(c[8]))divergencias.add('CNS incompleto na planilha')
 if(c[5]&&!p.admissao)divergencias.add('Data de admissão inválida na planilha')
 const diagnosticos=c.slice(82,88).filter(v=>v&&!igual(v,c[9]))
 if(diagnosticos.length)scalar('diagSecundaria',diagnosticos.join('\n'),'Diagnósticos secundários')
 for(let i=110;i<=113;i++)if(c[i]){
  const m=/^\s*(.{1,70}?)\s*[-:–—]?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})\s*[:–—-]?/.exec(c[i]),data=dataPlanilha(m?.[2]||'',true),local=m?.[1]?.replace(/[-:–—\s]+$/,'').trim()||'Admissão importada'
  registroDated('admissoesP6',{id:registroId('admissao',c[i]),data,local,texto:c[i]},x=>x.data+'|'+normalPlanilha(x.local)+(x.data?'':'|'+textual(x.texto)),'Admissões')
 }
 const dataEvolucao=dataPlanilha(c[115],true)
 if(c[117]){
  scalar('evolucaoRascunhoP6',c[117],'Evolução clínica atual')
  registroDated('evolucoesClinicasP6',{id:registroId('evolucao',[dataEvolucao,c[117]]),data:dataEvolucao,texto:c[117],profissional:c[116]},x=>x.data+(x.data?'':'|'+textual(x.texto)),'Histórico de evoluções')
 }
 if(c.slice(120,128).some(Boolean)){
  const exame={id:registroId('exame',[dataEvolucao,...c.slice(120,128)]),data:dataEvolucao,geral:c[120],neurologico:c[121],cardiovascular:c[122],respiratorio:c[123],abdominal:c[124],geniturinario:c[125],extremidades:c[126]}
  if(c[127])exame.geral=[exame.geral,'Pele e anexos: '+c[127]].filter(Boolean).join('\n')
  registroDated('examesFisicosP6',exame,x=>x.data||(textual(x.geral)+'|'+textual(x.neurologico)),'Exame físico')
 }
 for(let i=129;i<149;i+=2){
  const texto=c[i+1],date=dataPlanilha(c[i],true)
  if(!texto)continue
  if(!date){divergencias.add('Laboratório sem data válida: '+coluna(i));continue}
  const bloco=lerBlocoLabGasoP6(texto,Number(date.slice(0,4))),atuais=(base.labHistory||[]).filter((x:any)=>x.date===date)
  const origemPlanilha=registroId('lab-fonte',[date,texto])
  if(atuais.some((x:any)=>x.origemPlanilha===origemPlanilha))continue
  if(atuais.length>1){divergencias.add('Coletas múltiplas em '+date);continue}
  const values:Record<string,unknown>={},valoresExistentes=atuais.flatMap((x:any)=>[x,...(x.partesColeta||[])]).map((x:any)=>x.values||{})
  for(const [k,v]of Object.entries(bloco.values||{})){
   if(k==='outrosExames'&&Array.isArray(v)){
    const anteriores=valoresExistentes.flatMap((x:any)=>x.outrosExames||[])
    const novos=v.filter(e=>{const iguais=anteriores.filter((x:any)=>igual(x.nome,e.nome));if(iguais.length&&!iguais.some((x:any)=>mesmoResultado(x.valor,e.valor)))divergencias.add('Laboratório '+date+' · '+e.nome);return !iguais.length})
    if(novos.length)values[k]=novos
    continue
   }
   const old=valoresExistentes.map((x:any)=>x[k]).filter((v:any)=>!vazio(v))
   if(!old.length)values[k]=v
   else if(!old.some((x:any)=>mesmoResultado(x,v)))divergencias.add('Laboratório '+date+' · '+k)
  }
  if(Object.keys(values).length){lista('labHistory',[{id:origemPlanilha,origemPlanilha,date,text:textoResumoLabGasoP6({date,values:values as any},true),values}],x=>x.id,'Laboratório')}
  for(const gas of bloco.gasometrias||[]){
   const item={...gas,id:registroId('gaso',[date,gas.tipo,gas.valores]),data:date}
   registroDated('gasometriasP6',item,x=>x.data+'|'+x.tipo+(x.horaColeta||''),'Gasometria')
  }
 }
 for(let i=150;i<168;i+=3)if(c[i]&&c[i+2]){
  const tipo=c[i],data=dataPlanilha(c[i+1],true),texto=c[i+2]
  if(/^(?:RX|TC|RM|USG|US|ECG|ECO|TOMO|RESSON|ULTRASS|DOPPLER|ANGIO|EDA|COLONOSCOPIA|ENDOSCOPIA)/i.test(tipo)){
   const item={id:registroId('imagem',[tipo,data,texto]),tipo,data,laudo:texto,solicitado:false}
   if(imagemExcluidaPlanilhaP6(next.examesImagemExcluidosP6,item))continue
   const existente=next.examesImagem?.find(x=>mesmaImagemPlanilhaP6(x,item))
   if(existente){
    if(!existente.id.startsWith('mm-')&&textual(existente.laudo)!==textual(texto))divergencias.add('Exames de imagem')
    continue
   }
   if(imagensAnteriores.some(x=>mesmaImagemPlanilhaP6(x,item)))continue
   registroDated('examesImagem',item,x=>normalPlanilha(x.tipo)+'|'+x.data+(x.hora||'')+(x.data?'':'|'+textual(x.laudo)),'Exames de imagem')
  }else if(/cultura|baciloscopia|baar|\btrm\b/i.test(tipo)){
   const item={texto:tipo+'\n'+texto,data}
   const existentes=(next.outrasCulturas||[]).filter((x:any)=>x.data===data&&normalPlanilha(x.texto).startsWith(normalPlanilha(tipo)))
   if(existentes.some((x:any)=>!igual(x.texto,item.texto)))divergencias.add('Culturas · '+tipo+' '+data)
   else lista('outrasCulturas',[item],x=>x.data+'|'+textual(x.texto),'Culturas')
  }else{
   registroDated('avaliacoesEspecialistasP6',{id:registroId('parecer',[tipo,data,texto]),especialidade:tipo,data,conduta:texto,solicitacao:''},x=>normalPlanilha(x.especialidade)+'|'+x.data+(x.data?'':'|'+textual(x.conduta)),'Laudos e pareceres')
  }
 }
 for(let i=211;i<=239;i+=7){
  const tipo=c[i],data=dataPlanilha(c[i+1],true),texto=[c[i+2]&&'Médico: '+c[i+2],c[i+3],c[i+4]&&'Conduta: '+c[i+4],c[i+5]&&'Recomendações: '+c[i+5]].filter(Boolean).join('\n')
  if(tipo&&texto)registroDated('avaliacoesEspecialistasP6',{id:registroId('especialista',[tipo,data,texto]),especialidade:tipo,data,conduta:texto,solicitacao:''},x=>normalPlanilha(x.especialidade)+'|'+x.data+(x.data?'':'|'+textual(x.conduta)),'Avaliações de especialistas')
 }
 for(const [inicio,fim,key,status]of [[169,174,'p6Problemas','Ativo'],[174,180,'p6Pendencias','Pendente']] as const){
  lista(key,c.slice(inicio,fim).filter(Boolean).map(nome=>({id:registroId(key,nome),nome,detalhe:'',prazo:'',status})),x=>textual(x.nome),key==='p6Problemas'?'Problemas ativos':'Pendências')
 }
 lista('condutas',c.slice(181,197).filter(Boolean),textual,'Condutas')
 for(let i=91;i<=95;i++)if(c[i]){
  const texto=c[i],datas=[...texto.matchAll(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g)].map(m=>dataPlanilha(m[0],true)).filter(Boolean)
  if(/retirad|removid|encerrad|stop|suspens/i.test(texto)){divergencias.add('Dispositivo com retirada para conferir: '+coluna(i));continue}
  const dispositivos=next.p6Integracoes?.dispositivos||[]
  const nome=texto.replace(/\s*\(?\d{1,2}\/\d{1,2}(?:\/\d{2,4})?.*$/,'').trim()||texto
  const conhecido=/^CVC\b/i.test(nome)?['cvcSim','cvcData']:/^SVD\b/i.test(nome)?['svdSim','svdData']:/^SNG\b/i.test(nome)?['sngSim','sngData']:/^SNE\b/i.test(nome)?['sneSim','sneData']:null
  if(conhecido&&novaFicha){next[conhecido[0]]=true;if(datas[0])next[conhecido[1]]=datas[0];adicionados.push('Dispositivos');continue}
  if(conhecido&&typeof next[conhecido[0]]==='boolean'){
   if(next[conhecido[0]]&&datas[0])scalar(conhecido[1],datas[0],'Data de '+nome)
   if(!next[conhecido[0]])divergencias.add('Dispositivo · '+nome)
   continue
  }
  if(dispositivos.some((x:any)=>igual(x.nome,nome))){continue}
  next.p6Integracoes={...next.p6Integracoes,dispositivos:[...dispositivos,{id:registroId('dispositivo',texto),nome,data:datas[0]||'',local:'',debito:'',aspecto:'',revisao:'',justificativa:'Importado da planilha: '+texto}]}
  adicionados.push('Dispositivos')
 }
 for(const texto of c.slice(106,108).filter(Boolean)){
  const nomes=texto.split(/[\n,+;]+/).map(x=>somenteNomeAntibioticoP6(x.trim())).filter((x):x is string=>!!x)
  lista('atbsPrev',nomes.map(nome=>({nome,data:'',conc:'',vazao:''})),x=>normalPlanilha(x.nome),'Antimicrobianos prévios')
  if(nomes.length&&(novaFicha||next.atbPrevSim!==false))next.atbPrevSim=true
 }
 // Colunas de registro de antimicrobianos não são a prescrição de doses.
 for(let i=96;i<=104;i+=2){
  const nome=somenteNomeAntibioticoP6(c[i]),data=dataPlanilha(c[i+1],true)
  if(!c[i])continue
  if(!nome){divergencias.add('Antimicrobiano não identificado: '+coluna(i));continue}
  const existente=(next.atbs||[]).find((a:any)=>igual(somenteNomeAntibioticoP6(a.nome)||a.nome,nome))
  if(existente){if(data&&existente.data&&existente.data!==data)divergencias.add('Início do antimicrobiano '+nome);continue}
  // Um "não" já confirmado na ficha não é convertido em uso pela importação.
  if(!novaFicha&&next.atbSim===false){divergencias.add('Antimicrobianos atuais');continue}
  lista('atbs',[{nome,data,conc:'',vazao:''}],x=>normalPlanilha(x.nome),'Antimicrobianos atuais')
  next.atbSim=true
 }
 // Preservar doses/aprazamentos existentes. Ordens de igual medicamento com
 // conteúdo diferente são divergências, nunca uma segunda dose automática.
 const dataPrescricao=dataPlanilha(c[14],true),ordens=c.slice(16,66).filter(Boolean)
 if(dataPrescricao&&ordens.length){
  const nomes=[...MEDICAMENTOS].sort((a,b)=>b.length-a.length)
  const chaveOrdem=(valor:string)=>{const t=valor.replace(/^\s*CUIDADOS?\s*:\s*/i,'');return /^\s*dieta\b/i.test(t)?'DIETA':antibioticoNoInicioP6(t)?.nome||nomes.find(n=>normalPlanilha(t).startsWith(normalPlanilha(n)))||normalPlanilha(t).split(/\d|[+\n]/)[0].trim()}
  const antigas=[...(next.prescManual||[]),...(novaFicha?[]:prescricaoAuto(next))].filter(Boolean),novas:string[]=[]
  for(let i=16;i<66;i++){
   const ordem=c[i];if(!ordem)continue
   const comparar=(t:string)=>textual(i>=63?t.replace(/^\s*CUIDADOS?\s*:\s*/i,''):t)
   if(antigas.some((x:string)=>comparar(x)===comparar(ordem)))continue
   if(!novaFicha&&(i>=21&&i<=25&&base.atbSim===false||i>=31&&i<=34&&base.sedoSim===false||i>=40&&i<=41&&base.dvaSim===false)){divergencias.add('Prescrição · '+chaveOrdem(ordem));continue}
   const semelhantes=antigas.filter((x:string)=>chaveOrdem(x)&&igual(chaveOrdem(x),chaveOrdem(ordem)))
   if(semelhantes.length){divergencias.add('Prescrição · '+chaveOrdem(ordem));continue}
   novas.push(ordem);antigas.push(ordem)
  }
  if(novas.length){const manuais=[...(next.prescManual||[])];if(manuais.at(-1)==='')manuais.pop();next.prescManual=[...manuais,...novas,''];adicionados.push('Prescrição')}
  const grupos=classificarItensPrescricaoPlanilha(next,c)
  Object.assign(next,grupos.dados);adicionados.push(...grupos.adicionados);grupos.divergencias.forEach(d=>divergencias.add(d))
  const espelho=espelharTopicosPlanilha(next,ordens)
  Object.assign(next,espelho.dados);adicionados.push(...espelho.adicionados);espelho.divergencias.forEach(d=>divergencias.add(d))
  registroDated('prescricaoHistorico',{id:registroId('prescricao',[dataPrescricao,ordens]),data:dataPrescricao,profissional:c[15],itens:itensHistoricoPrescricaoPlanilha(c),antibioticos:[]},x=>x.data,'Histórico de prescrições')
 }
 if(c[68]&&c.slice(70,80).some(Boolean)){
  const data=dataPlanilha(c[68],true),itens=c.slice(70,80).filter(Boolean)
  if(data)lista('prescricaoAcrescimosHistorico',[{id:registroId('acrescimo',[data,itens]),data,geradoEm:agora,profissional:c[69],itens}],x=>x.data+'|'+JSON.stringify(x.itens),'Acréscimos')
 }
 // Todas as células originais ficam disponíveis no app, inclusive campos sem
 // equivalente e as divergências que não puderam entrar nos cards existentes.
 const anterior=next.planilhaClinicaP6
 const registros=new Map((anterior?.registros||[]).map(r=>[r.id,r]))
 for(const r of p.registros)if(!registros.has(r.id))registros.set(r.id,r)
 const atuais=p.registros.map(r=>r.id),divs=[...divergencias].sort()
 if(anterior?.versaoMapeamento!==VERSAO_MAPEAMENTO_PLANILHA||anterior?.hash!==p.hash||JSON.stringify(anterior?.divergencias)!==JSON.stringify(divs)){
  next.planilhaClinicaP6={versaoMapeamento:VERSAO_MAPEAMENTO_PLANILHA,fonte:PLANILHA_CLINICA_URL,hash:p.hash,sincronizadoEm:agora,linha:p.linha,leitoOrigem:p.leito,registros:[...registros.values()],atuais,divergencias:divs}
  adicionados.push('Cópia integral da planilha')
 }
 return {dados:next as LeitoState,adicionados:[...new Set(adicionados)],divergencias:divs,alterado:JSON.stringify(next)!==JSON.stringify(base)}
}


export type OperacaoPlanilha =
 | {tipo:'troca';origem:LeitoPlanilha;destino:LeitoPlanilha}
 | {tipo:'gravar';destino:LeitoPlanilha;dados:LeitoState;substituicao:boolean}
export function planejarSincronizacaoPlanilha(pacientes:PacienteFonte[],atuais:LeitoPlanilha[]){
 const leitos=structuredClone(atuais.filter(l=>l.setor==='UTI')),operacoes:OperacaoPlanilha[]=[],detalhes:any[]=[]
 const numero=(p:PacienteFonte)=>{
  const rotulo=normalPlanilha(p.leito)
  // Na UTI principal, o leito de isolamento também aparece como UTI ISOL.
  if(rotulo==='UTI ISOL')return 10
  return Number(/^UTI\s*0?(\d{1,2})$/.exec(rotulo)?.[1])
 }
 const destinos=pacientes.map(numero)
 if(destinos.some(n=>!Number.isInteger(n)||n<1||n>10)||new Set(destinos).size!==destinos.length)throw Error('Leitos inválidos ou repetidos na planilha. Nenhum leito foi alterado.')
 const ids=pacientes.map(p=>normalPlanilha(p.nome)+'|'+p.nascimento)
 if(new Set(ids).size!==ids.length)throw Error('Paciente repetido na planilha. Nenhum leito foi alterado.')
 const destino=(p:PacienteFonte)=>{
  let l=leitos.find(l=>l.setor==='UTI'&&l.numero===numero(p))
  if(!l){l={setor:'UTI',numero:numero(p),dados:{} as LeitoState,versao:0};leitos.push(l)}
  return l
 }
 // Reordenar primeiro as fichas existentes preserva todos os dados em trocas
 // de leito, inclusive ciclos A/B/C. As versões acompanham cada operação.
 for(const p of pacientes){
  const alvo=destino(p)
  if(localizarPacientePlanilha(p,[alvo]).leito)continue
  const origem=localizarPacientePlanilha(p,leitos.filter(l=>l.setor==='UTI')).leito
  if(!origem)continue
  operacoes.push({tipo:'troca',origem:structuredClone(origem),destino:structuredClone(alvo)})
  const dados=origem.dados;origem.dados=alvo.dados;alvo.dados=dados
  origem.versao++;alvo.versao++
 }
 for(const p of pacientes){
  const alvo=destino(p),mesmo=!!localizarPacientePlanilha(p,[alvo]).leito
  const nova=!mesmo,base=nova?createLeito():alvo.dados
  // O sexo não consta na fonte: não inferir o padrão masculino da ficha vazia.
  if(nova)base.sexo='' as LeitoState['sexo']
  const plano=complementarPacientePlanilha(base,p,undefined,nova)
  const substituicao=nova&&!!alvo.dados?.nomeCompleto
  if(plano.alterado)operacoes.push({tipo:'gravar',destino:structuredClone(alvo),dados:plano.dados,substituicao})
  detalhes.push({nome:p.nome,origem:p.leito,destino:'UTI '+alvo.numero,linha:p.linha,situacao:plano.alterado?'pronto':'sem_alteracao',acao:substituicao?'arquivar_e_substituir':nova?'cadastrar':'complementar',adicionados:plano.adicionados,divergencias:plano.divergencias})
 }
 return {operacoes,detalhes}
}

