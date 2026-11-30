'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
import {plantaoAtual} from '@/lib/plantao-atual'
import {montarEvolucaoP6,type OpcoesEvolucaoTexto} from './documentos-evolucao-p6'
import {atualizarCabecalhoEvolucaoMedicaP6} from '@/lib/cabecalho-evolucao-p6'
import {evolutionText} from './evolucao-plantao'
import {downloadEvolucaoEditavelPdf} from '@/lib/pdf-evolucao-editavel'
import {ExportarExcelModal} from './exportar-excel-modal'
import {ExportacaoIaClinica} from './exportacao-ia-clinica'
import {DiscussaoChatgpt} from './discussao-chatgpt'
import {usePremium} from './premium-access'
import {AjusteFonteEvolucao} from './ajuste-fonte-evolucao'
import {aplicarModeloEvolucaoPediatrica,textoSecoesPediatricas} from '@/lib/evolucao-pediatrica'

const PAUSA_DIGITACAO_MS=1800

type DiscussaoSalva={id:string;dataHora:string;texto:string;origem:'chatgpt'}
type Dados=LeitoState&{evolucaoRascunhoP6?:string;evolucoesEstruturadasP6?:{evolucao:string;salvoEm?:string;data:string}[];evolucoesClinicasP6?:{texto:string;data:string}[];discussoesIAP6?:DiscussaoSalva[]}
type Props={cabecalhoCompartilhado?:boolean;s:LeitoState;numero:number;setor:string;profissional:string;hospital?:string;somenteLeitura?:boolean;permitirExportar?:boolean;onVoltar?:()=>void}

// Ao colar uma evolução, normaliza CR/LF e transforma qualquer quantidade de
// quebras vazias em exatamente uma linha em branco entre as linhas do texto.
function normalizarEvolucaoColada(valor:string){
 const linhas=valor.replace(/\r\n?/g,'\n').split('\n').map(linha=>linha.replace(/[ \t]+$/,'' )).filter(linha=>linha.trim().length>0)
 return linhas.join('\n\n')
}

// Atualiza os tópicos vindos do prontuário, preservando a narrativa e as
// demais seções que o médico já revisou.
export function completarTopicosEvolucao(s:LeitoState,data:string,setor:string,texto:string,opcoes:OpcoesEvolucaoTexto={}){
 const secoes=montarEvolucaoP6(s,data,setor,'',opcoes)
 const norm=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Z0-9]+/gi,' ').trim().toUpperCase()
 const alvos=new Set(['ANTIBIOTICOS ATUAIS','ANTIBIOTICOS PREVIOS','CULTURAS','SEDACAO','DROGAS VASOATIVAS','PARAMETROS VENTILATORIOS','AVALIACAO','PROBLEMAS ATIVOS'])
 if(opcoes.todosLabs)alvos.add('LABORATORIO')
 if(opcoes.incluirAtbs===false){alvos.delete('ANTIBIOTICOS ATUAIS');alvos.delete('ANTIBIOTICOS PREVIOS')}
 const partes=texto.split(/(?=^[ \t]*#[ \t]*[^\r\n]+)/m).map(t=>t.trim()).filter(Boolean)
 const chave=(bloco:string)=>{
  const nome=norm(bloco.match(/^[ \t]*#[ \t]*([^:\r\n]+)/)?.[1]||'')
  if(['AVALIACOES DE ESPECIALISTAS','AVALIACAO DE ESPECIALISTAS','PARECERES'].includes(nome))return 'AVALIACAO'
  if(/^ANTIBIOTICO(?:S)? ATUA(?:L|IS)$/.test(nome)||nome==='ATB ATUAL'||nome==='ATBS ATUAIS')return 'ANTIBIOTICOS ATUAIS'
  if(/^ANTIBIOTICO(?:S)? PREVIO(?:S)?$/.test(nome)||nome==='ATB PREVIO'||nome==='ATBS PREVIOS')return 'ANTIBIOTICOS PREVIOS'
  if(['CONDUTAS','PLANO DE CONDUTA'].includes(nome))return 'CONDUTA'
  if(['LAB','LABORATORIOS','EXAMES LABORATORIAIS'].includes(nome))return 'LABORATORIO'
  if(nome==='HD')return 'HIPOTESE DIAGNOSTICA'
  return nome
 }
 const corpo=(bloco:string)=>bloco.replace(/^[ \t]*#[^:\r\n]*(?::[ \t]*|\r?\n|$)/,'').replace(/[-•*\s]/g,'')
 const render=(sec:typeof secoes[number])=>['# '+sec.heading,...sec.lines].join('\n')
 // Ordem do modelo adulto anterior às opções de laboratório e ATB.
 // A ordem do rascunho (que pode ter sido gerado incorretamente) nunca
 // determina a ordem dos tópicos clínicos conhecidos.
 const ordem=['NOME COMPLETO','IDADE','HIPOTESE DIAGNOSTICA','DIAGNOSTICO SECUNDARIO','ANTECEDENTES PESSOAIS','ALERGIAS','ANTIBIOTICOS ATUAIS','ANTIBIOTICOS PREVIOS','CULTURAS','DISPOSITIVOS','DISPOSITIVOS PREVIOS','SEDACAO','DROGAS VASOATIVAS','PROFILAXIAS','PARAMETROS VENTILATORIOS','HDA','ADMISSOES','EVOLUCAO','EXAME FISICO','LABORATORIO','EXAMES DE IMAGEM','AVALIACAO','PROBLEMAS ATIVOS','PENDENCIAS','CONDUTA']
 const gerados=new Map(secoes.map(sec=>[chave('# '+sec.heading),sec]))
 const salvos=new Map<string,string[]>()
 const cabecalhos:string[]=[],extras:string[]=[]
 for(const parte of partes){
  const nome=chave(parte)
  if(!nome||nome==='EVOLUCAO MEDICA'){cabecalhos.push(parte);continue}
  if(!ordem.includes(nome)&&!gerados.has(nome)){extras.push(parte);continue}
  salvos.set(nome,[...(salvos.get(nome)||[]),parte])
 }
 const resultado=[...cabecalhos]
 for(const nome of [...ordem,...Array.from(gerados.keys()).filter(k=>!ordem.includes(k))]){
  const sec=gerados.get(nome),existentes=salvos.get(nome)||[]
  const temConteudo=existentes.some(p=>corpo(p).length>0)
  const atualizarConduta=nome==='CONDUTA'&&(!!s.condutasAtualizadasEmP6||(s.condutas||[]).some(v=>v.trim()))
  if(sec&&(!existentes.length||atualizarConduta||sec.lines.length&&(alvos.has(nome)||!temConteudo))){
   resultado.push(render(sec))
  }else if(existentes.length){
   // Preserve manual text, including optional sections no longer present
   // in structured data. Only exact duplicated blocks are suppressed.
   resultado.push(...new Set(existentes))
  }
 }
 return [...resultado,...extras].join('\n\n').trim()

}

// Only Premium fills an empty clinical narrative, using the former per-bed PDF routine.
// Existing document sections and manually written narratives are preserved.
export function gerarTextoEvolucaoResumo(s:LeitoState,data:string,setor:string,texto:string,premium:boolean,opcoes:OpcoesEvolucaoTexto={}){
 let atual=texto.trim()
 if(setor==='Pediatria'){
  const documento=/^\s*#\s*(?:ID\s*:|NOME|IDADE|HD\s*:|HDA|EXAME|EVOLU[ÇC][ÃA]O)/im.test(atual)
  const secoes=montarEvolucaoP6(s,data,setor,documento?'':atual,opcoes)
  return documento?aplicarModeloEvolucaoPediatrica(secoes,atual,opcoes.todosLabs,opcoes.incluirAtbs!==false,!!s.condutasAtualizadasEmP6||(s.condutas||[]).some(v=>v.trim())):textoSecoesPediatricas(secoes)
 }
 const documento=/^[ \t]*#[ \t]*(?:NOME|IDADE|HIP[ÓO]TESE|ANTECEDENTES|EVOLU[ÇC][ÃA]O|HDA|ADMISS[ÕO]ES|EXAME F[ÍI]SICO|LABORAT[ÓO]RIO|ANTIBI[ÓO]TICOS?|ATBS?|PROFILAXIAS|CULTURAS|CONDUTAS?)\b/im.test(atual)
 if(documento){
   atual=completarTopicosEvolucao(s,data,setor,atual,opcoes)
   if(!premium)return atual
   const secao=/^([ \t]*#[ \t]*EVOLU[ÇC][ÃA]O[ \t]*:?[ \t]*)(?:\r?\n|$)([\s\S]*?)(?=^\s*#|$(?![\s\S]))/im
   const encontrada=secao.exec(atual)
   if(encontrada){
     if(encontrada[2].replace(/[-•*\s]/g,'').length)return atual
     return atual.replace(secao,()=>encontrada[1]+'\n- '+evolutionText(s,data)+'\n\n')
   }
   return atual+'\n\n# EVOLUÇÃO:\n- '+evolutionText(s,data)
 }
 const narrativa=atual||(premium?evolutionText(s,data):'')
 return montarEvolucaoP6(s,data,setor,narrativa,opcoes).map(sec=>[sec.heading?'# '+sec.heading:'',...sec.lines].filter(Boolean).join('\n')).join('\n\n')
}

export function EvolucaoCompletaResumo({s,numero,setor,profissional,hospital='',somenteLeitura=false,permitirExportar=true,onVoltar,cabecalhoCompartilhado=false}:Props){
 const premium=usePremium()
 const permitirExcel=permitirExportar
 const [originalId,setOriginalId]=useState('')
 const originais=useMemo(()=>[...(s.importacoesOriginaisP6||[])].filter(item=>item?.texto?.trim()).reverse(),[s.importacoesOriginaisP6])
 const original=originais.find(item=>item.id===originalId)||originais[0]
 const registro=s as Dados
 const salvas=useMemo(()=>[...(registro.evolucoesEstruturadasP6||[])].sort((a,b)=>(a.salvoEm||a.data).localeCompare(b.salvoEm||b.data)),[registro.evolucoesEstruturadasP6])
 const origem=typeof registro.evolucaoRascunhoP6==='string'?registro.evolucaoRascunhoP6:(salvas.at(-1)?.evolucao||registro.evolucoesClinicasP6?.at(-1)?.texto||'')
 const [texto,setTexto]=useState(origem),[excel,setExcel]=useState<string|null>(null),[fonteExcel,setFonteExcel]=useState('10px'),[aviso,setAviso]=useState(''),[salvando,setSalvando]=useState(false)
 const [tecladoAberto,setTecladoAberto]=useState(false)
 const [evolucaoDoDia,setEvolucaoDoDia]=useState<string|null>(null)
 const [avisoCopia,setAvisoCopia]=useState('')
 const alturaBase=useRef(0)
 const [pdfAberto,setPdfAberto]=useState(false),[pdfDraft,setPdfDraft]=useState(''),[pdfCarregando,setPdfCarregando]=useState(false),[ia,setIa]=useState<'gemini'|'chatgpt'|null>(null)
 const ref=useRef<HTMLTextAreaElement>(null),pendente=useRef<string|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),montado=useRef(true)
 const textoAtual=useRef(origem)
 const valorInicial=useRef(origem)
 const normalizarAoSair=useRef(false)
 const aguardandoEspelho=useRef<string|null>(null)
 const origemAtual=useRef(origem);origemAtual.current=origem
 const identidade=identidadeCondutas(numero,setor,s)
 const aplicarTexto=(valor:string)=>{
   textoAtual.current=valor
   if(ref.current&&ref.current.value!==valor)ref.current.value=valor
   setTexto(valor)
 }
 useEffect(()=>{
   const viewport=window.visualViewport
   const verificar=()=>{
     if(!window.matchMedia('(max-width: 767px)').matches){setTecladoAberto(false);return}
     const active=document.activeElement
     const editando=active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement || (active instanceof HTMLElement && active.isContentEditable)
     const alturaVisivel=viewport?.height??window.innerHeight
     if(!editando)alturaBase.current=Math.max(alturaBase.current,alturaVisivel)
     const sobreposicao=Math.max(window.innerHeight-alturaVisivel-(viewport?.offsetTop||0),alturaBase.current-alturaVisivel)
     setTecladoAberto(Boolean(editando&&sobreposicao>115))
   }
   viewport?.addEventListener('resize',verificar)
   viewport?.addEventListener('scroll',verificar)
   window.addEventListener('resize',verificar)
   document.addEventListener('focusin',verificar)
   document.addEventListener('focusout',verificar)
   verificar()
   return()=>{viewport?.removeEventListener('resize',verificar);viewport?.removeEventListener('scroll',verificar);window.removeEventListener('resize',verificar);document.removeEventListener('focusin',verificar);document.removeEventListener('focusout',verificar)}
 },[])
 const enviar=(valor:string,salvar=false)=>window.dispatchEvent(new CustomEvent('uti:editar-evolucao-completa',{detail:{numero,setor,identidade,texto:valor,salvar,profissional,concluir:(ok:boolean)=>{if(!montado.current)return;setSalvando(false);if(salvar)setAviso(ok?'Evolução salva no banco.':'Salvamento não confirmado. Mantenha esta janela aberta e tente novamente.')}}}))
 // Digitar atualiza somente a caixa local. O prontuário recebe um único
 // snapshot após a pausa, sem bloquear o teclado a cada caractere.
 const enviarRascunho=(valor:string)=>{
   aguardandoEspelho.current=valor===origemAtual.current?null:valor
   enviar(valor)
 }
 const confirmarRascunho=()=>{
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null
   if(pendente.current===null)return
   const valor=pendente.current
   pendente.current=null
   if(document.documentElement.dataset.p6ResumoPausado!=='true')setTexto(valor)
   enviarRascunho(valor)
 }
 const editarTexto=(valor:string)=>{
   // O textarea nativo mantém o cursor e o texto sem renderizar o editor a cada tecla.
   textoAtual.current=valor
   pendente.current=valor
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=setTimeout(confirmarRascunho,PAUSA_DIGITACAO_MS)
 }
 // A caixa longa nunca é reescrita enquanto o usuário digita. A convenção
 // de maiúsculas é aplicada somente quando termina a edição do campo.
 const concluirEdicao=()=>{
   if(normalizarAoSair.current){
     normalizarAoSair.current=false
     const atual=textoAtual.current
     const maiusculo=atual.toLocaleUpperCase('pt-BR')
     if(maiusculo!==atual){
       aplicarTexto(maiusculo)
       pendente.current=maiusculo
     }
   }
   confirmarRascunho()
   setTexto(textoAtual.current)
 }
 const flush=()=>{concluirEdicao();window.dispatchEvent(new CustomEvent('uti:sincronizar-resumo',{detail:{numero,setor,identidade}}))}
 useEffect(()=>{
   if(aguardandoEspelho.current===origem)aguardandoEspelho.current=null
   // Não sobrescrever o texto local por um snapshot anterior em trânsito.
   if(pendente.current===null&&aguardandoEspelho.current===null)aplicarTexto(origem)
 },[origem])
 useEffect(()=>{montado.current=true;const ocultar=()=>{if(document.visibilityState==='hidden')flush()};window.addEventListener('uti:flush-evolucao-completa',flush);window.addEventListener('uti:salvar-tudo',concluirEdicao,true);window.addEventListener('pagehide',flush,true);document.addEventListener('visibilitychange',ocultar,true);return()=>{montado.current=false;flush();window.removeEventListener('uti:flush-evolucao-completa',flush);window.removeEventListener('uti:salvar-tudo',concluirEdicao,true);window.removeEventListener('pagehide',flush,true);document.removeEventListener('visibilitychange',ocultar,true)}},[identidade])
 const [opcoesGeracao,setOpcoesGeracao]=useState(false)
 const [todosLabs,setTodosLabs]=useState(false)
 const [incluirAtbs,setIncluirAtbs]=useState(true)
 const gerarEvolucao=()=>{
   if(somenteLeitura)return
   normalizarAoSair.current=false
   const plantao=plantaoAtual()
   setOpcoesGeracao(false)
   let dadosAtuais=s
   window.dispatchEvent(new CustomEvent('uti:flush-condutas-paciente',{detail:{identidade:identidadeCondutas(numero,setor,s)}}))
   window.dispatchEvent(new CustomEvent('uti:ler-leito-evolucao-diaria',{detail:{numero,setor,receber:(dados:LeitoState)=>{if(identidadeCondutas(numero,setor,dados)===identidadeCondutas(numero,setor,s))dadosAtuais=dados}}}))
   const gerado=atualizarCabecalhoEvolucaoMedicaP6(gerarTextoEvolucaoResumo(dadosAtuais,plantao.data,setor,textoAtual.current,premium,{todosLabs,incluirAtbs}),dadosAtuais,plantao.data,setor,numero,plantao.turno,hospital)
   if(timer.current!==null)clearTimeout(timer.current)
   timer.current=null;pendente.current=null;aplicarTexto(gerado);enviarRascunho(gerado)
   void navigator.clipboard?.writeText(gerado).catch(()=>{})
   setAviso('Evolução gerada no modelo habitual e colocada na caixa de texto para revisão.')
   ref.current?.focus()
 }
 const abrirEvolucaoDoDia=()=>{setAvisoCopia('');const data=plantaoAtual().data;setEvolucaoDoDia(setor==='Pediatria'?gerarTextoEvolucaoResumo(s,data,setor,'',premium):evolutionText(s,data))}
 const copiarEvolucaoDoDia=async()=>{
   if(evolucaoDoDia===null)return
   try{await navigator.clipboard.writeText(evolucaoDoDia);setAvisoCopia('Evolução do dia copiada.')}
   catch{setAvisoCopia('Não foi possível copiar automaticamente. Selecione o texto e copie pelo teclado.')}
 }
 const voltar=()=>{flush();onVoltar?.()}
 const abrirPdf=()=>{flush();const plantao=plantaoAtual();const conteudo=textoAtual.current.trim()||montarEvolucaoP6(s,plantao.data,setor,'').map(sec=>[sec.heading?'# '+sec.heading:'',...sec.lines].filter(Boolean).join('\n')).join('\n\n');setPdfDraft(atualizarCabecalhoEvolucaoMedicaP6(conteudo,s,plantao.data,setor,numero,plantao.turno,hospital));setPdfAberto(true)}
 const baixarPdf=async()=>{
   if(pdfCarregando)return
   setPdfCarregando(true)
   try{
     const data=plantaoAtual().data
     await downloadEvolucaoEditavelPdf('evolucao-editavel-leito-'+String(numero).padStart(2,'0')+'-'+data+'.pdf',{nome:s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO',leito:numero,data,hospital:hospital||setor,profissional,prontuario:s.prontuario||'',texto:pdfDraft})
     setAviso('PDF editável gerado. Alterações no PDF não mudam o prontuário.');setPdfAberto(false)
   }catch(error){console.error('Falha ao gerar PDF editável',error);setAviso('Não foi possível gerar o PDF editável.')}
   finally{setPdfCarregando(false)}
 }
 const salvarDiscussao=(resposta:string):Promise<boolean>=>new Promise(resolve=>{
    if(somenteLeitura||!resposta.trim()){resolve(false);return}
    window.dispatchEvent(new CustomEvent('uti:salvar-discussao-evolucao',{detail:{numero,setor,identidade,texto:resposta,concluir:resolve}}))
 })
 const btn='p6-evolucao-botao flex min-h-11 min-w-0 w-full items-center justify-center rounded-md border px-2 py-2 text-center text-xs font-semibold leading-tight disabled:opacity-50'
 const dadosIA={...s,evolucaoRascunhoP6:texto}
 return <section data-p6-area={premium?'premium':'normal'} className="p6-evolucao-completa-resumo flex h-full min-h-0 flex-col gap-2 overflow-y-auto rounded-lg border bg-card p-2" aria-label="Evolução do leito">
  {!cabecalhoCompartilhado&&<header className="p6-evolucao-cabecalho-texto shrink-0"><strong>Evolução · Leito {numero}</strong><span> · Salvamento automático</span></header>}
  {!somenteLeitura&&originais.length>1&&<div className="flex shrink-0 flex-wrap items-center gap-1">
   {originais.length>1&&<select aria-label="Texto original da importação" value={original?.id||''} onChange={e=>setOriginalId(e.target.value)} className="min-w-0 rounded border bg-background px-2 py-1 text-xs">{originais.map((item,i)=><option key={item.id} value={item.id}>Importação {originais.length-i}{item.importadoEm?' · '+new Date(item.importadoEm).toLocaleString('pt-BR',{timeZone:'America/Belem'}):''}</option>)}</select>}

  </div>}
  <AjusteFonteEvolucao chave="normal" seletor="[data-p6-digitacao-evolucao]" />
  <textarea ref={ref} aria-label="Editar evolução completa no resumo" readOnly={somenteLeitura} className="min-h-36 w-full flex-1 resize-none rounded border bg-background p-2 text-sm leading-relaxed" defaultValue={valorInicial.current} data-p6-digitacao-evolucao="true" data-p6-evolucao-leito={numero} data-p6-evolucao-setor={setor} spellCheck={true} autoCorrect="on" autoComplete="off" autoCapitalize="characters" style={{textTransform:"uppercase"}} placeholder="Escreva a evolução, incluindo as condutas ao final." onPaste={e=>{
    if(somenteLeitura)return
    const colado=normalizarEvolucaoColada(e.clipboardData.getData('text/plain'))
    if(!colado)return
    e.preventDefault()
    const campo=e.currentTarget
    const inicio=campo.selectionStart
    const fim=campo.selectionEnd
    const proximo=campo.value.slice(0,inicio)+colado+campo.value.slice(fim)
    setAviso('Texto colado com espaçamento entre as linhas')
    campo.value=proximo
    editarTexto(proximo)
    requestAnimationFrame(()=>{const pos=inicio+colado.length;campo.selectionStart=pos;campo.selectionEnd=pos})
  }} onChange={e=>{const entrada=e.nativeEvent as InputEvent;if(!entrada.isComposing&&!entrada.inputType?.startsWith('delete')&&(/\s/.test(entrada.data||'')||/insertLineBreak|insertParagraph/.test(entrada.inputType||'')))normalizarAoSair.current=true;editarTexto(e.target.value)}} onBlur={flush}/>
  <div className={'p6-evolucao-botoes p6-evolucao-acoes-principais grid shrink-0 grid-cols-3 gap-1 '+(premium?'md:grid-cols-5':'md:grid-cols-4')} aria-label="Ações da evolução" data-p6-oculto-teclado={tecladoAberto?"true":undefined}>
   <button type="button" disabled={somenteLeitura} className={btn+' bg-primary text-primary-foreground'} onClick={()=>setOpcoesGeracao(true)}>Gerar evolução em texto</button>
   <button type="button" className={btn+' p6-evolucao-voltar bg-background md:hidden'} onClick={voltar}><span aria-hidden="true" className="mr-1">←</span> Voltar ao resumo</button>
  {permitirExcel&&<button type="button" className={btn+' p6-evolucao-documento hidden bg-background md:flex'} onClick={()=>{flush();if(ref.current)setFonteExcel(getComputedStyle(ref.current).fontSize);setExcel('')}}>Exportar para Excel</button>}
   <button type="button" className={btn+' p6-evolucao-documento hidden bg-background md:flex'} onClick={abrirPdf}>Gerar PDF editável</button>
   <button type="button" disabled={somenteLeitura||!original||salvando} title={original?'Copiar o texto integral para esta evolução':'Nenhum texto original salvo neste leito'} className={btn+' bg-background'} onClick={()=>{
    if(!original||somenteLeitura)return
    if(textoAtual.current.trim()&&textoAtual.current!==original.texto&&!window.confirm('Substituir a evolução atual deste leito pelo texto original selecionado?'))return
    if(timer.current)clearTimeout(timer.current)
    timer.current=null
    pendente.current=null
    normalizarAoSair.current=false
    aplicarTexto(original.texto)
    setSalvando(true)
    setAviso('Salvando evolução…')
    aguardandoEspelho.current=original.texto===origemAtual.current?null:original.texto
    enviar(original.texto,true)
   }}>Usar admissão salva</button>
   {premium&&<button type="button" className={btn+' hidden bg-background md:flex'} onClick={abrirEvolucaoDoDia}>Gerar evolução do dia</button>}
  </div>
{premium&&<>
  <div className="p6-evolucao-botoes p6-evolucao-ia grid shrink-0 grid-cols-2 gap-1 md:grid-cols-2" aria-label="Discussão clínica com inteligência artificial" data-p6-oculto-teclado={tecladoAberto?"true":undefined}>
   <button type="button" aria-pressed={ia==='gemini'} className={btn+' border-violet-500/60 '+(ia==='gemini'?'bg-violet-700 text-white':'bg-background')} onClick={()=>{flush();setIa(v=>v==='gemini'?null:'gemini')}}>Discutir com Gemini</button>
   <button type="button" aria-pressed={ia==='chatgpt'} className={btn+' border-sky-500/60 '+(ia==='chatgpt'?'bg-sky-700 text-white':'bg-background')} onClick={()=>{flush();setIa(v=>v==='chatgpt'?null:'chatgpt')}}>Discutir com ChatGPT</button>
  </div>
  {ia==='gemini'&&<div className="shrink-0"><ExportacaoIaClinica s={dadosIA} abertoInicial/></div>}
  {ia==='chatgpt'&&<div className="shrink-0"><DiscussaoChatgpt s={dadosIA} abertoInicial onSalvar={salvarDiscussao} historico={registro.discussoesIAP6||[]}/></div>}
  </>}
  {opcoesGeracao&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Opções da evolução em texto" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setOpcoesGeracao(false)}}}><section className="p6-clinical-dialog-panel w-full max-w-lg space-y-3 rounded-lg bg-background p-4"><div className="flex items-center justify-between"><h3 className="font-bold">Gerar evolução em texto</h3><button type="button" className="rounded border px-2" aria-label="Fechar opções" onClick={()=>setOpcoesGeracao(false)}>×</button></div><label className="flex items-center gap-2"><input type="checkbox" checked={todosLabs} onChange={e=>setTodosLabs(e.target.checked)}/>Todos os laboratórios salvos ({s.labHistory?.length||0})</label><p className="text-xs text-muted-foreground">Desmarcado: mantém o padrão dos dois últimos na nova evolução. Ao incluir todos, atualiza o bloco de laboratório.</p><label className="flex items-center gap-2"><input type="checkbox" checked={incluirAtbs} onChange={e=>setIncluirAtbs(e.target.checked)}/>Incluir / atualizar todos os ATBs atuais e prévios</label><p className="text-xs text-muted-foreground">Desmarcado: mantém os títulos e os ATBs já escritos, sem atualizar pelo prontuário.</p><div className="flex justify-end gap-2"><button type="button" className="rounded border px-3 py-2" onClick={()=>setOpcoesGeracao(false)}>Cancelar</button><button type="button" disabled={somenteLeitura} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground" onClick={gerarEvolucao}>Gerar evolução</button></div></section></div>}
  {permitirExcel&&excel!==null&&<ExportarExcelModal inicial={excel} fonte={fonteExcel} onClose={()=>setExcel(null)}/>}
  {aviso&&<p role="status" className="shrink-0 text-xs">{aviso}</p>}
  {evolucaoDoDia!==null&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Evolução do dia gerada" onClick={()=>setEvolucaoDoDia(null)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setEvolucaoDoDia(null)}}}>
    <div className="p6-clinical-dialog-panel flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-xl bg-background p-3 shadow-2xl" onClick={e=>e.stopPropagation()}>
      <header className="p6-clinical-dialog-title flex shrink-0 items-center justify-between gap-2 px-3 py-2"><strong>Evolução do dia gerada</strong><button type="button" aria-label="Fechar evolução gerada" className="rounded border px-3 py-1" onClick={()=>setEvolucaoDoDia(null)}>×</button></header>
      <textarea readOnly aria-label="Texto gerado da evolução do dia" value={evolucaoDoDia} className="min-h-40 flex-1 resize-y rounded border bg-background p-3 text-sm leading-relaxed" rows={16}/>
      <footer className="p6-clinical-dialog-actions mt-2 flex shrink-0 items-center justify-end gap-2"><span role="status" className="mr-auto text-xs">{avisoCopia}</span><button type="button" className="rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" onClick={()=>void copiarEvolucaoDoDia()}>Copiar evolução</button></footer>
    </div>
  </div>}
  {pdfAberto&&<div className="p6-clinical-dialog fixed inset-0 z-[13000] flex items-center justify-center bg-black/60 p-3" role="dialog" aria-modal="true" aria-label="Revisar evolução antes de gerar PDF editável" onClick={()=>setPdfAberto(false)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPdfAberto(false)}}}>
    <div onClick={e=>e.stopPropagation()} className="p6-clinical-dialog-panel flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-background p-3 shadow-2xl">
      <header className="p6-clinical-dialog-title flex shrink-0 items-center justify-between gap-2 px-4 py-3"><div><strong>EVOLUÇÃO CLÍNICA — PDF EDITÁVEL</strong><p className="text-xs">{s.nomeCompleto||'PACIENTE NÃO IDENTIFICADO'} · Leito {numero}</p></div><button type="button" aria-label="Fechar PDF da evolução" className="rounded border px-3 py-1" onClick={()=>setPdfAberto(false)}>×</button></header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3"><p className="mb-2 text-xs text-muted-foreground">Revise o documento antes de gerar o mesmo PDF editável utilizado anteriormente.</p><textarea aria-label="Texto para o PDF editável" rows={18} className="min-h-[50vh] w-full resize-y rounded border bg-background p-3 text-sm leading-relaxed" value={pdfDraft} onChange={e=>setPdfDraft(e.target.value)}/></div>
      <footer className="p6-clinical-dialog-actions flex shrink-0 justify-end gap-2 border-t p-3"><button type="button" className="rounded border px-3 py-2" onClick={()=>setPdfAberto(false)}>Cancelar</button><button type="button" disabled={pdfCarregando||!pdfDraft.trim()} className="rounded bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50" onClick={()=>void baixarPdf()}>{pdfCarregando?'Gerando…':'Gerar PDF editável'}</button></footer>
    </div>
  </div>}
 </section>
}

