'use client'

import { useEffect, useState } from 'react'
import type { LeitoState } from '@/lib/uti'
import { PROMPT_DISCUSSAO_CLINICA } from '@/lib/prompt-discussao-clinica'

// Apenas leitura: não modifica s nem chama as rotinas de salvamento.
const grupos: Array<[string, string[]]> = [
  ['Hipóteses e antecedentes', ['diag', 'diagSecundaria', 'cid', 'antecedentes', 'alergias', 'estadoGeralP6']],
  ['História, admissões e evoluções', ['hdaP6', 'hdaHistoricoP6', 'admissoesP6', 'evolucoesEstruturadasP6', 'evolucoesClinicasP6', 'examesFisicosP6', 'evolucaoRascunhoP6']],
  ['Problemas ativos e condutas', ['p6Problemas', 'probOverride', 'probResolvido', 'condutas', 'condutasEditadas', 'metas', 'metasHistoricoP6']],
  ['Sinais vitais e balanço', ['pa', 'fc', 'fr', 'spo2', 'temp', 'glicemia', 'glicemiaValor', 'tec', 'lactato', 'balanco', 'svdDebito', 'sngDebito', 'p6ControlesHistorico', 'fcAfericoes', 'paAfericoes', 'p6Integracoes']],
  ['Exames laboratoriais e culturas', ['hb', 'ht', 'leuco', 'padraoLeuco', 'plaquetas', 'magnesio', 'creat', 'ureia', 'sodio', 'potassio', 'tp', 'ttpa', 'inr', 'tgo', 'tgp', 'gaso', 'labTexto', 'outrosLabs', 'outrosLaboratorios', 'labHistory', 'culturas', 'outrasCulturas', 'resultadoCultura', 'resultadoCulturaData']],
  ['Imagem', ['rxAchados', 'rxData', 'tcLaudo', 'tc', 'tcOutros', 'examesImagem']],
  ['Antibióticos e profilaxias', ['atbs', 'atbsPrev', 'atbSim', 'atbPrevSim', 'tevTxt', 'tevSim', 'lamgTxt', 'lamgSim', 'acaoAntibiotico']],
  ['Suporte e dispositivos', ['o2Sim', 'o2Interface', 'o2Litros', 'vmModo', 'vmParams', 'vmParametrosP6', 'vmHistoricoP6', 'rass', 'bps', 'glasgowOcular', 'glasgowVerbal', 'glasgowMotora', 'neuroDescricao', 'pupilas', 'camIcu', 'sedo', 'dva', 'dvaSim', 'sedoSim', 'viaAereaImplante', 'viaAereaTroca', 'cvcTxt', 'cvcSim', 'svdSim', 'sngSim', 'outrosDispositivos', 'drenos', 'hdSim', 'hdTxt']],
  ['Prescrições e cuidados', ['prescManual', 'prescEditados', 'prescManualDetalhes', 'prescEditadosDetalhes', 'prescricaoAcrescimos', 'prescricaoHistorico', 'dietaVia', 'dietaTipo', 'dietaVazao', 'hidroVia', 'hidroSol', 'hidroVol', 'hidroMlH']],
  ['Especialistas e pendências', ['avaliacaoPreviaDetalhes', 'avaliacoesEspecialistasP6', 'avaliacaoPreviaOutros', 'p6Pendencias', 'pendencias', 'pendCultura', 'pendImagem', 'pendLaboratorio', 'pendEspecialidade', 'pendOutrasTexto']],
]

// Identificadores diretos nunca são incluídos, nem dentro de objetos aninhados.
const identificadores = /^(?:nome|nomeCompleto|iniciais|prontuario|dataNascimento|cpf|cns|cartaoSus|telefone|email|endereco|hospital|setor|leito|numero|profissional|autor|usuario|userId|pacienteId)$/i
function limpar(valor: unknown, profundidade = 0): unknown {
  if (profundidade > 10 || valor == null) return undefined
  if (typeof valor === 'string') return valor.trim() || undefined
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : undefined
  if (typeof valor === 'boolean') return valor ? true : undefined
  if (Array.isArray(valor)) {
    const itens = valor.map(v => limpar(v, profundidade + 1)).filter(v => v !== undefined)
    return itens.length ? itens : undefined
  }
  if (typeof valor === 'object') {
    const saida: Record<string, unknown> = {}
    for (const [chave, dado] of Object.entries(valor as Record<string, unknown>)) {
      if (identificadores.test(chave) || /(?:paciente|profissional|usuario|autor|criadoPor|salvoPor|identificacao)/i.test(chave)) continue
      const limpo = limpar(dado, profundidade + 1)
      if (limpo !== undefined) saida[chave] = limpo
    }
    return Object.keys(saida).length ? saida : undefined
  }
  return undefined
}

// Cronologia auxiliar apenas quando o próprio registro traz data explícita; nunca atribuir datas por inferência.
function cronologiaExplicita(s: LeitoState): string[] {
  const dados=s as unknown as Record<string,unknown>
  const chaves=[
    'admissoesP6','evolucoesEstruturadasP6','evolucoesClinicasP6',
    'examesFisicosP6','labHistory','vmHistoricoP6','p6ControlesHistorico',
    'avaliacoesEspecialistasP6','p6Pendencias','metasHistoricoP6'
  ]
  const eventos:Array<{dia:string;rotulo:string;resumo:string}>=[]
  const extrairData=(item:Record<string,unknown>)=>{
    for(const k of ['data','date','dataRegistro','dataEvolucao','dataColeta']){
      const v=item[k]
      if(typeof v!=='string')continue
      const iso=v.match(/^(\d{4})-(\d{2})-(\d{2})/)
      if(iso)return iso[0]
      const br=v.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
      if(br)return br[3]+'-'+br[2]+'-'+br[1]
    }
    return ''
  }
  for(const chave of chaves){
    const colecao=dados[chave]
    if(!Array.isArray(colecao))continue
    for(const item of colecao){
      if(!item||typeof item!=='object'||Array.isArray(item))continue
      const objeto=item as Record<string,unknown>
      const dia=extrairData(objeto)
      if(!dia)continue
      const limpo=limpar(objeto)
      if(!limpo)continue
      const resumo=JSON.stringify(limpo)
      eventos.push({dia,rotulo:chave,resumo:resumo.slice(0,520)})
    }
  }
  return eventos.sort((a,b)=>a.dia.localeCompare(b.dia)).slice(-24)
    .map(e=>e.dia+' | '+e.rotulo+': '+e.resumo)
}

function construirCaso(s: LeitoState, destino:'gemini'|'gpt'='gemini'): string {
  const dados = s as unknown as Record<string, unknown>
  const partes = [
    'CASO CLÍNICO PARA DISCUSSÃO — REVISAR IDENTIFICADORES ANTES DO ENVIO',
    ...(destino==='gemini'?[PROMPT_DISCUSSAO_CLINICA]:[]),
    ...(destino==='gpt'?[
      'LEITURA TEMPORAL: datas ausentes significam momento desconhecido; condutas sem data não devem ser ligadas automaticamente a exames ou eventos antigos.',
      'DATA DA CONSULTA: '+new Date().toLocaleDateString('pt-BR')+' (não é data dos registros clínicos).'
    ]:[]),
    '',
    'IDADE: ' + (s.idade?.trim() || 'não informada'),
    'SEXO: ' + (s.sexo || 'não informado'),
    'PESO: ' + (s.peso?.trim() || 'não informado'),
  ]
  for (const [titulo, campos] of grupos) {
    const secao: Record<string, unknown> = {}
    for (const chave of campos) {
      const valor = limpar(dados[chave])
      if (valor !== undefined) secao[chave] = valor
    }
    if (Object.keys(secao).length) partes.push('', '## ' + titulo, JSON.stringify(secao, null, 2))
  }
  if(destino==='gpt'){
    const eventos=cronologiaExplicita(s)
    if(eventos.length)partes.push('', '## LINHA DO TEMPO — SOMENTE DATAS EXPLICITAMENTE REGISTRADAS',...eventos)
    partes.push('', '## CONDUTAS SEM DATA EXPLÍCITA','Se não houver data no registro de conduta, NÃO associe automaticamente a intercorrências, exames ou problemas antigos.')
  }
  return partes.join('\n')
}

type RegistroIA={id:string;leito:number;origem:'openai'|'gemini';modelo:string;analise:string;criado_em:string;sessao_id?:string|null;rodada?:number|null;resposta_medico?:string|null}
export function ExportarCasoGemini({ s, numero }: { s: LeitoState; numero:number }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [revisado, setRevisado] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [analisando, setAnalisando] = useState(false)
  const [analise, setAnalise] = useState('')
  const [erroAnalise, setErroAnalise] = useState('')
  const [tokens, setTokens] = useState<{input_tokens?:number;output_tokens?:number}|null>(null)
  const [sessaoId,setSessaoId]=useState('')
  const [rodada,setRodada]=useState(0)
  const [respostaMedico,setRespostaMedico]=useState('')
  const [rodadas,setRodadas]=useState<Array<{rodada:number;respostaMedico?:string;analise:string}>>([])
  const [registros,setRegistros] = useState<RegistroIA[]>([])
  const [carregando,setCarregando]=useState(false)
  const [statusSalvamento,setStatusSalvamento]=useState('')
  const [geminiResposta,setGeminiResposta]=useState('')
  const [salvandoGemini,setSalvandoGemini]=useState(false)
  const identificacao = {nomeCompleto:s.nomeCompleto||'',dataNascimento:s.dataNascimento||'',prontuario:s.prontuario||''}
  const identificacaoPronta = !!identificacao.nomeCompleto.trim() && !!(identificacao.dataNascimento.trim()||identificacao.prontuario.trim())
  const carregarHistorico = async () => {
    if(!identificacaoPronta){setRegistros([]);return}
    setCarregando(true)
    try{
      const qs=new URLSearchParams(identificacao)
      const r=await fetch('/api/discussoes-clinicas?'+qs.toString(),{cache:'no-store'})
      const j=await r.json()
      if(!r.ok)throw new Error(j.error||'Falha ao consultar histórico')
      setRegistros(Array.isArray(j.registros)?j.registros:[])
    }catch(e){setErroAnalise(e instanceof Error?e.message:'Falha ao buscar histórico')}
    finally{setCarregando(false)}
  }
  useEffect(()=>{if(aberto)void carregarHistorico()},[aberto,s.nomeCompleto,s.dataNascimento,s.prontuario])
  const salvarGemini=async()=>{
    if(!identificacaoPronta||!geminiResposta.trim())return
    setSalvandoGemini(true);setStatusSalvamento('')
    try{
      const r=await fetch('/api/discussoes-clinicas',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({identificacao,leito:numero,origem:'gemini',analise:geminiResposta}),cache:'no-store'})
      const j=await r.json()
      if(!r.ok||!j.ok)throw new Error(j.error||'Salvamento não confirmado')
      setGeminiResposta('');setStatusSalvamento('Resposta Gemini confirmada no Supabase.');await carregarHistorico()
    }catch(e){setStatusSalvamento((e instanceof Error?e.message:'Erro')+' — mantenha a resposta copiada até salvar.')}
    finally{setSalvandoGemini(false)}
  }
  const preparar = () => { setTexto(construirCaso(s,'gpt')); setRevisado(false); setCopiado(false); setAviso(''); setAnalise(''); setErroAnalise(''); setTokens(null); setStatusSalvamento(''); setSessaoId(''); setRodada(0); setRespostaMedico(''); setRodadas([]); setAberto(true) }
  const analisar = async () => {
    if(!revisado || analisando)return
    if(!identificacaoPronta){setErroAnalise('Informe nome completo e data de nascimento ou prontuário para garantir salvamento no Supabase.');return}
    setAnalisando(true); setAnalise(''); setErroAnalise(''); setTokens(null)
    try {
      const r=await fetch('/api/discussao-clinica',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({caso:texto,revisado:true,identificacao,leito:numero,sessaoId:crypto.randomUUID(),rodada:1}),cache:'no-store'})
      const data=await r.json()
      if(!r.ok)throw new Error(data.error||'Erro ao analisar o caso')
      if(!data.texto)throw new Error('Sem texto de resposta')
      setAnalise(data.texto);setSessaoId(data.sessaoId||'');setRodada(1);setRodadas([{rodada:1,analise:data.texto}]);setRespostaMedico('');setTokens(data.usage);setStatusSalvamento(data.salvo?'Análise confirmada no Supabase.':(data.avisoSalvamento||'Não foi possível confirmar o salvamento; copie a resposta.'));if(data.salvo)void carregarHistorico()
    }catch(e){setErroAnalise(e instanceof Error?e.message:'Falha de conexão')}
    finally{setAnalisando(false)}
  }
  const reavaliarComResposta = async () => {
    const resposta=respostaMedico.trim()
    if(!revisado||!sessaoId||!resposta||analisando)return
    const proximaRodada=rodada+1
    setAnalisando(true);setErroAnalise('');setStatusSalvamento('')
    try{
      const r=await fetch('/api/discussao-clinica',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
        caso:texto,revisado:true,identificacao,leito:numero,sessaoId,rodada:proximaRodada,respostaMedico:resposta,
        historico:rodadas.map(item=>({rodada:item.rodada,respostaMedico:item.respostaMedico||'',analise:item.analise}))
      }),cache:'no-store'})
      const data=await r.json()
      if(!r.ok||!data.texto)throw new Error(data.error||'Não foi possível reavaliar o caso')
      setAnalise(data.texto);setRodada(proximaRodada);setRodadas(old=>[...old,{rodada:proximaRodada,respostaMedico:resposta,analise:data.texto}]);setRespostaMedico('')
      setTokens(data.usage);setStatusSalvamento(data.salvo?'Nova rodada confirmada no Supabase.':(data.avisoSalvamento||'A análise não teve salvamento confirmado; copie a resposta.'))
      if(data.salvo)void carregarHistorico()
    }catch(e){setErroAnalise(e instanceof Error?e.message:'Falha de conexão')}
    finally{setAnalisando(false)}
  }
  const copiarCaso = async () => {
    if (!revisado) return
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Área de transferência indisponível')
      await navigator.clipboard.writeText(PROMPT_DISCUSSAO_CLINICA+'\n\n'+texto)
      setCopiado(true)
      setAviso('Caso completo copiado. Abra o Gemini, toque na caixa de mensagem e use Colar para enviar tudo de uma vez.')
    } catch {
      setCopiado(false)
      setAviso('Não foi possível copiar neste navegador. Baixe o arquivo único e anexe-o no Gemini.')
    }
  }
  const baixar = () => {
    if (!revisado) return
    const arquivo = new Blob([PROMPT_DISCUSSAO_CLINICA+'\n\n'+texto], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = 'caso-clinico-revisado.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <section aria-label="Gemini — interpretação clínica do leito" className="my-4 rounded-xl border-2 border-violet-500 bg-violet-500/10 p-4 shadow-md">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><strong className="text-base font-extrabold text-violet-800 dark:text-violet-200">✦ DISCUSSÃO CLÍNICA POR IA</strong><p className="text-xs text-muted-foreground">Gemini: discussão aprofundada • GPT: diagnósticos e condutas objetivas • Histórico no Supabase.</p></div>
      <button type="button" className="min-h-12 w-full rounded-lg bg-violet-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-violet-800 sm:w-auto" onClick={preparar}>✦ PREPARAR CASO PARA O GEMINI</button>
    </div>
    {aberto && <div className="mt-3 space-y-2">
      <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">Os campos de identificação são omitidos, mas HDA, evolução e outros textos livres podem conter nomes, datas, locais ou detalhes que identifiquem o paciente. Revise e remova esses dados antes de utilizar um serviço externo. Só a idade não garante anonimização.</p>
      <textarea aria-label="Revisar caso antes de enviar ao Gemini" className="h-64 w-full rounded-md border bg-background p-2 font-mono text-xs" value={texto} onChange={e => { setTexto(e.target.value); setRevisado(false); setCopiado(false); setAviso('') }} />
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={revisado} onChange={e => setRevisado(e.target.checked)}/> Revisei e retirei dados identificáveis e confirmei que posso compartilhar esse conteúdo com o serviço externo.</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!revisado||analisando||!identificacaoPronta} onClick={()=>void analisar()} className="min-h-11 rounded-lg bg-emerald-700 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-40">{analisando?"ANALISANDO...":"GPT — DIAGNÓSTICOS E CONDUTAS"}</button>
        <button type="button" disabled={!revisado} onClick={()=>void copiarCaso()} className="min-h-11 rounded-lg bg-violet-700 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-40">1. COPIAR CASO COMPLETO</button>
        <a href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" aria-disabled={!copiado} onClick={e=>{if(!copiado)e.preventDefault()}} className={copiado?'inline-flex min-h-11 items-center rounded-lg border-2 border-violet-500 bg-background px-4 py-3 text-xs font-bold':'pointer-events-none inline-flex min-h-11 items-center rounded-lg border px-4 py-3 text-xs font-bold opacity-40'}>2. ABRIR GEMINI E COLAR</a>
        <button type="button" disabled={!revisado} onClick={baixar} className="rounded-md border px-3 py-2 text-xs font-bold disabled:opacity-40">Ou baixar arquivo único</button>
        <button type="button" className="rounded-md border px-3 py-2 text-xs" onClick={()=>{setAberto(false);setRevisado(false);setCopiado(false);setAviso('')}}>Fechar</button>
      </div>
      {!identificacaoPronta&&<p className="rounded border border-amber-500 p-2 text-xs">Para salvar com segurança, preencha na Identificação o nome completo e a data de nascimento ou o prontuário. Não é possível vincular apenas pelo leito.</p>}
      {statusSalvamento&&<p role="status" className="rounded border border-sky-500 p-2 text-xs font-bold">{statusSalvamento}</p>}
      {erroAnalise && <p role="alert" className="rounded border border-red-500 p-3 text-sm text-red-700">{erroAnalise}</p>}
      {analise && <section aria-label="Discussão clínica com GPT" className="space-y-2 rounded-lg border border-emerald-500 bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>Diagnósticos e condutas — GPT</strong><button type="button" className="rounded border px-3 py-2 text-xs" onClick={()=>void navigator.clipboard.writeText(analise)}>Copiar análise</button></div>
        <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words text-sm leading-relaxed">{analise}</div>
        {tokens && <p className="text-xs text-muted-foreground">Tokens de entrada: {tokens.input_tokens??'—'} • saída: {tokens.output_tokens??'—'}. Cobrança conforme API.</p>}
        <p className="text-xs text-muted-foreground">Discussão complementar: nenhuma informação é salva automaticamente no prontuário.</p>
      </section>}
      {analise&&<section aria-label="Responder à IA clínica" className="space-y-2 rounded-xl border-2 border-primary/50 bg-primary/5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">REAVALIAÇÃO INTERATIVA</strong><span className="rounded-full border bg-background px-2 py-1 text-[10px] font-bold">SESSÃO {sessaoId?sessaoId.slice(0,8).toUpperCase():'—'} · RODADA {rodada}</span></div>
        <p className="text-xs text-muted-foreground">Responda às perguntas e informe o que mudou desde a última análise. A IA receberá novamente o caso revisado e o histórico desta sessão.</p>
        <textarea aria-label="Resposta do médico à IA clínica" value={respostaMedico} onChange={e=>setRespostaMedico(e.target.value)} rows={5} className="w-full rounded-md border bg-background p-2 text-sm" placeholder="Ex.: diurese atual..., nova creatinina..., resultado do ecocardiograma..., ajuste realizado..."/>
        <div className="flex flex-wrap items-center gap-2"><button type="button" disabled={!respostaMedico.trim()||analisando||!sessaoId} onClick={()=>void reavaliarComResposta()} className="min-h-11 rounded-lg bg-primary px-4 py-2 text-xs font-extrabold text-primary-foreground disabled:opacity-40">{analisando?'REAVALIANDO...':'ENVIAR RESPOSTA E REAVALIAR'}</button><button type="button" onClick={()=>void navigator.clipboard.writeText(sessaoId)} className="rounded-lg border px-3 py-2 text-xs">Copiar ID da sessão</button></div>
        {rodadas.length>1&&<details className="rounded-lg border bg-background p-2"><summary className="cursor-pointer text-xs font-bold">Ver rodadas anteriores ({rodadas.length-1})</summary><div className="mt-2 space-y-2">{rodadas.slice(0,-1).map(item=><div key={item.rodada} className="rounded border p-2 text-xs"><strong>Rodada {item.rodada}</strong>{item.respostaMedico&&<p className="mt-1 whitespace-pre-wrap"><b>Resposta médica:</b> {item.respostaMedico}</p>}<p className="mt-1 whitespace-pre-wrap">{item.analise}</p></div>)}</div></details>}
      </section>}
      <section className="rounded-lg border bg-background p-3 space-y-2" aria-label="Histórico de análises clínicas">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">Histórico de análises — Supabase</strong><button type="button" onClick={()=>void carregarHistorico()} disabled={carregando||!identificacaoPronta} className="rounded border px-2 py-1 text-xs disabled:opacity-50">{carregando?'Consultando...':'Atualizar histórico'}</button></div>
        {registros.length===0?<p className="text-xs text-muted-foreground">Nenhuma análise salva encontrada para esta identificação.</p>:registros.map(reg=><details key={reg.id} className="rounded border p-2"><summary className="cursor-pointer text-xs font-bold">{new Date(reg.criado_em).toLocaleString('pt-BR')} • {reg.origem==='openai'?'GPT':'Gemini'} • Leito {reg.leito}</summary><div className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap break-words text-xs leading-relaxed">{reg.analise}</div><button type="button" onClick={()=>void navigator.clipboard.writeText(reg.analise)} className="mt-2 rounded border px-2 py-1 text-xs">Copiar sem usar API</button></details>)}
      </section>
      <section className="rounded-lg border bg-background p-3 space-y-2" aria-label="Salvar resposta do Gemini">
        <strong className="text-xs">Salvar análise do Gemini no histórico</strong>
        <p className="text-xs text-muted-foreground">Cole abaixo a resposta recebida no Gemini para guardá-la no mesmo paciente.</p>
        <textarea aria-label="Resposta do Gemini" value={geminiResposta} onChange={e=>setGeminiResposta(e.target.value)} rows={4} className="w-full rounded border bg-background p-2 text-xs" placeholder="Cole a resposta do Gemini aqui..." />
        <button type="button" disabled={!identificacaoPronta||!geminiResposta.trim()||salvandoGemini} onClick={()=>void salvarGemini()} className="rounded bg-violet-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{salvandoGemini?'Salvando...':'Salvar resposta Gemini no Supabase'}</button>
      </section>
      {aviso && <p role="status" className="rounded-md border border-violet-500/40 bg-background p-2 text-xs font-semibold">{aviso}</p>}
      <p className="text-[11px] text-muted-foreground">No Gemini, toque no campo da conversa, escolha Colar e envie. Não há envio automático pelo site do Gemini: se preferir, baixe e anexe o arquivo único.</p>
    </div>}
  </section>
}
