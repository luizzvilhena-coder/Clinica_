import type {LeitoState} from './uti'
import {itensLinhaUnicaP6} from './itens-linha-unica-p6'
import {filtrarSecoesEvolucaoP6} from './configuracao-evolucao-p6'
import {pesoCaloricoPediatrico,formatarPcalPediatrico} from './peso-calorico-pediatria'

type Secao={heading:string;lines:string[]}
const upper=(v:unknown)=>String(v??'').trim().toLocaleUpperCase('pt-BR')
const norm=(v:string)=>upper(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/g,' ').trim()
const dataBR=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('/'):v
const linhas=(v:string)=>v.split(/\r?\n/).map(l=>upper(l.replace(/^\s*[-•*]\s*/,''))).filter(Boolean)

export function identificacaoEvolucaoPediatrica(s:LeitoState,data:string):Secao{
 const pcal=pesoCaloricoPediatrico(s.peso)
 const nome=(s.nomeCompleto||s.iniciais||'').trim()
 const palavras=nome.split(/\s+/).filter(Boolean)
 const iniciais=/^(?:\p{L}\.?){1,12}$/u.test(nome)&&nome.includes('.')
  ? Array.from(nome.replace(/\./g,'')).map(upper).join('.')+'.'
  : palavras.map(p=>p.match(/\p{L}/u)?.[0]||'').filter(Boolean).map(upper).join('.')+(palavras.length?'.':'')
 let meses:number|null=null
 if(s.dataNascimento&&/^\d{4}-\d{2}-\d{2}$/.test(data)){
  const n=new Date(s.dataNascimento+'T12:00:00Z'),d=new Date(data+'T12:00:00Z')
  if(Number.isFinite(n.getTime())&&n.toISOString().slice(0,10)===s.dataNascimento&&n<=d)meses=(d.getUTCFullYear()-n.getUTCFullYear())*12+d.getUTCMonth()-n.getUTCMonth()-(d.getUTCDate()<n.getUTCDate()?1:0)
 }
 if(meses===null&&s.idadeMesesPediatria?.trim()&&/^\d+$/.test(s.idadeMesesPediatria))meses=Number(s.idadeMesesPediatria)
 if(meses===null&&s.idade?.trim()&&/^\d+(?:[.,]\d+)?$/.test(s.idade))meses=Math.round(Number(s.idade.replace(',','.'))*12)
 const unidade=(n:number,singular:string,plural:string)=>n+' '+(n===1?singular:plural)
 const anos=meses===null?0:Math.floor(meses/12),resto=meses===null?0:meses%12
 const idade=meses===null?'NÃO INFORMADA':meses<24?unidade(meses,'MÊS','MESES'):unidade(anos,'ANO','ANOS')+(resto?' E '+unidade(resto,'MÊS','MESES'):'')
 return {heading:'ID: '+(iniciais||'NÃO INFORMADO'),lines:[
  'IDADE: '+idade,
  'PESO: '+(s.peso?.trim()?upper(s.peso).replace('.',',')+' KG':'NÃO INFORMADO')+' // PCAL: '+(pcal?formatarPcalPediatrico(pcal.pcal)+' (×100 KCAL)':'NÃO INFORMADO'),
  'ALERGIAS: '+(upper(s.alergias)||'NÃO INFORMADAS'),
  'DIH: '+(s.admissaoHospital?dataBR(s.admissaoHospital):'NÃO INFORMADA')
 ]}
}

export function montarSecoesEvolucaoPediatrica(s:LeitoState,data:string,originais:Secao[],prescricao:string[],laboratorioSeparado=false,excluidos:string[]=[]):Secao[]{
 const achar=(titulo:string)=>originais.find(sec=>sec.heading===titulo)?.lines||[]
 const sec=(heading:string,lines:string[]):Secao=>({heading,lines})
 const topico=(titulo:string)=>sec(titulo,achar(titulo))
 const h=s.pediatricHistory
 const pessoais=[...itensLinhaUnicaP6(s.antecedentes||'').map(upper),...(['gestacao','parto','prematuridade','antecedentes','cirurgias','internacoes'] as const).flatMap(k=>h?.[k]?linhas(h[k]!):[])]
 const vacinas=(s.pediatricVaccines||[]).filter(v=>v.status==='confirmada'||v.status==='atrasada'||v.status==='nao_aplicada')
 pessoais.push(...vacinas.map(v=>'VACINA '+upper(v.nome)+': '+(v.status==='confirmada'?'CONFIRMADA':v.status==='atrasada'?'ATRASADA':'NÃO APLICADA')))
 const unicas=(ls:string[])=>Array.from(new Set(ls))
 const resultado:Secao[]=[identificacaoEvolucaoPediatrica(s,data),sec('HD:',[...achar('HIPÓTESE DIAGNÓSTICA:'),...achar('DIAGNÓSTICO SECUNDÁRIO:')]),
  sec('AMP:',unicas(pessoais).map(l=>'- '+l)),sec('AMF:',itensLinhaUnicaP6(h?.familiares||'').map(l=>'- '+upper(l))),
  sec('DIETA: '+upper([s.dietaVia,s.dietaTipo,s.dietaVazao?s.dietaVazao+' ML/H':''].filter(Boolean).join(' — ')),[]),
  sec('RECEBE (HPSM-MP SALA VERMELHA PEDIÁTRICA):',originais.some(sec=>sec.heading==='PRESCRIÇÃO:')?achar('PRESCRIÇÃO:'):[]),topico('DISPOSITIVOS:'),
  sec('HDA:',achar('HDA:').map(l=>l.replace(/^- /,'')))
 ]
 for(const titulo of ['ADMISSÕES:','EVOLUÇÃO:'])if(titulo==='EVOLUÇÃO:'||achar(titulo).length)resultado.push(topico(titulo))
 resultado.push(topico('EXAME FÍSICO:'))
 if(laboratorioSeparado)resultado.push(topico('LABORATÓRIO:'))
 resultado.push(sec('EXAMES COMPLEMENTARES:',[
  ...(laboratorioSeparado?[]:achar('LABORATÓRIO:')),...achar('EXAMES DE IMAGEM:'),...achar('CULTURAS:')
 ]),sec('AVALIAÇÕES DE ESPECIALISTAS:',achar('AVALIAÇÃO:')))
 const problemas=achar('PROBLEMAS ATIVOS:')
 if(problemas.length)resultado.push(sec('PROBLEMAS ATIVOS:',problemas))
 for(const titulo of ['ANTIMICROBIANOS ATUAIS:','ANTIMICROBIANOS PRÉVIOS:','SEDAÇÃO:','DROGAS VASOATIVAS:','PENDÊNCIAS:'])if(achar(titulo).length||originais.some(sec=>sec.heading===titulo)&&titulo.startsWith('ANTIMICROBIANOS'))resultado.push(topico(titulo))
 for(const titulo of ['HIDRATAÇÃO:','RECONCILIAÇÃO MEDICAMENTOSA:','PROFILAXIAS:','PARÂMETROS VENTILATÓRIOS:','AVALIAÇÃO NEUROLÓGICA:','HEMODIÁLISE:','SINAIS VITAIS:','DIURESE E BALANÇO HÍDRICO:','EVACUAÇÃO:','GASOMETRIA:','METAS:'])if(originais.some(sec=>sec.heading===titulo))resultado.push(topico(titulo))
 resultado.push(topico('CONDUTA:'))
 return filtrarSecoesEvolucaoP6(resultado,excluidos)
}

export function textoSecoesPediatricas(secoes:Secao[]){return secoes.map(sec=>['# '+sec.heading,...sec.lines].join('\n')).join('\n\n')}

export function atualizarIdentificacaoPediatrica(texto:string,s:LeitoState,data:string){
 const partes=texto.trim().split(/(?=^[ \t]*#\s*\S)/m).map(p=>p.trim()).filter(Boolean)
 const clinico=partes.filter(p=>!/^#\s*(?:ID|NOME COMPLETO|IDADE|ALERGIAS)\s*:/i.test(p)&&!/^#\s*EVOLUÇÃO MÉDICA\b/i.test(p))
 return [textoSecoesPediatricas([identificacaoEvolucaoPediatrica(s,data)]),...clinico].join('\n\n')
}

/** Aplica a estrutura nova sem substituir os blocos que já foram revisados. */
export function aplicarModeloEvolucaoPediatrica(secoes:Secao[],texto:string,laboratorioSeparado=false,atualizarAtbs=true,atualizarConduta=false){
 const chave=(titulo:string)=>{
  const n=norm(titulo.split(':')[0]).replace(/^ANTIMICROBIANOS\b/,'ANTIBIOTICOS')
  if(n==='HIPOTESE DIAGNOSTICA'||n==='DIAGNOSTICO SECUNDARIO')return 'HD'
  if(n==='ANTECEDENTES PESSOAIS')return 'AMP'
  if(n==='ANTECEDENTES FAMILIARES')return 'AMF'
  if(n==='CONDUTAS'||n==='PLANO DE CONDUTA')return 'CONDUTA'
  if(n==='LABORATORIO'&&laboratorioSeparado)return 'LABORATORIO'
  if(/^(LABORATORIO|EXAMES DE IMAGEM|CULTURAS)$/.test(n))return 'EXAMES COMPLEMENTARES'
  if(/^(AVALIACAO|AVALIACAO DE ESPECIALISTAS|AVALIACOES DE ESPECIALISTAS)$/.test(n))return 'AVALIACOES DE ESPECIALISTAS'
  if(n.startsWith('RECEBE'))return 'RECEBE'
  return n
 }
 const blocos=texto.split(/(?=^[ \t]*#\s*\S)/m).map(p=>p.trim()).filter(Boolean)
 const corpo=(b:string)=>b.replace(/^#[^:\n]*(?::[ \t]*|\n|$)/,'').trim()
 const existentes=new Map<string,string[]>()
 for(const bloco of blocos){
  const cab=bloco.match(/^#\s*([^\n]+)/)?.[1]
  if(!cab){existentes.set('PREFÁCIO',[...(existentes.get('PREFÁCIO')||[]),bloco]);continue}
  const k=chave(cab)
  if(['ID','IDADE','NOME COMPLETO','ALERGIAS','EVOLUCAO MEDICA'].includes(k))continue
  existentes.set(k,[...(existentes.get(k)||[]),bloco])
 }
 const saida=secoes.map(sec=>{
  const k=chave(sec.heading),salvos=existentes.get(k)
  existentes.delete(k)
  if((k==='CONDUTA'&&atualizarConduta)||(laboratorioSeparado&&k==='LABORATORIO')||(atualizarAtbs&&/^ANTIBIOTICOS (?:ATUAIS|PREVIOS)$/.test(k)))return textoSecoesPediatricas([sec])
  if(!salvos?.length||!salvos.some(b=>corpo(b).replace(/[-•*\s]/g,'')))return textoSecoesPediatricas([sec])
  if(k==='DIETA')return salvos.join('\n\n')
  const laboratorios=new Set(laboratorioSeparado?(secoes.find(x=>x.heading==='LABORATÓRIO:')?.lines||[]).map(norm):[])
  const corpos=salvos.map(corpo).map(b=>k==='EXAMES COMPLEMENTARES'&&laboratorioSeparado?b.split('\n').filter(l=>!laboratorios.has(norm(l))).join('\n').trim():b)
  return ['# '+sec.heading,...corpos].filter(Boolean).join('\n')
 })
 return [...saida,...Array.from(existentes.values()).flat()].join('\n\n')
}
