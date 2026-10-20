'use client'

import { useEffect, useState } from 'react'
import { Activity, Moon, Sun, X } from 'lucide-react'
import { loadLeito, loadPlantao, removeAllLeitos, savePlantao, type Plantao } from '@/lib/leito-storage'
import { PROBLEMAS, computeAutoProblems, detalheLaboratorialProblema, isProblemaAtivo, prescricaoAuto, todayISO, type LeitoState } from '@/lib/uti'
import { Field, Segmented, TextInput } from './form'
import { LeitoCard } from './leito-card'
import { NovoPainelButton } from './novo-painel-button'
import { RelatorioPlantaoButton } from './relatorio-plantao'
import { PrescricoesPlantaoButton } from './prescricoes-plantao'
import { EvolucaoPlantaoButton } from './evolucao-plantao'
import { extrairEstoque, extrairPacientes, identidadeImportada, type ItemEstoqueFarmacia, type PacienteImportado } from '@/lib/importacao-planilha'

type GoogleToken={access_token?:string;expires_in?:number;error?:string}
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (token: GoogleToken) => void
            error_callback?: (error: { type?: string }) => void
          }) => { requestAccessToken: (options?: { prompt?: string }) => void }
        }
      }
    }
  }
}

const LEITOS = Array.from({ length: 10 }, (_, i) => i + 1)

function linhasCopiadas(texto: string, html = ''): string[][] {
  if (html && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const tabela = doc.querySelector('table')
    if (tabela) {
      const linhas = Array.from(tabela.rows).map(linha => Array.from(linha.cells).map(celula => celula.innerText.trim()))
      if (linhas.length) return linhas
    }
  }
  return texto.replace(/\r/g, '').trim().split('\n').filter(Boolean).map(linha => linha.split('\t').map(celula => celula.trim()))
}

export function Painel() {
  const [geracao, setGeracao] = useState(0)
  const [plantao, setPlantao] = useState<Plantao>({ data: '', turno: '' })
  const [hojeReal, setHojeReal] = useState('')
  const [hospital,setHospital] = useState('')
  const [leitoAtivo, setLeitoAtivo] = useState<number | null>(null)
  const [navegador, setNavegador] = useState(false)
  const [iniciaisAtivas, setIniciaisAtivas] = useState('')
  const [darkMode, setDarkMode] = useState(false)
  const [escala, setEscala] = useState(100)
  const [dbStatus, setDbStatus] = useState<'verificando'|'conectado'|'erro'>('verificando')
  const [resumo, setResumo] = useState<LeitoState | null>(null)
  const [transferenciaOrigem, setTransferenciaOrigem] = useState('')
  const [transferenciaDestino, setTransferenciaDestino] = useState('')
  const [transferindo, setTransferindo] = useState(false)
  const [transferenciaErro, setTransferenciaErro] = useState('')
  const [urlPlanilha, setUrlPlanilha] = useState('')
  const [urlFarmacia, setUrlFarmacia] = useState('')
  const [dadosCensoColados, setDadosCensoColados] = useState('')
  const [dadosFarmaciaColados, setDadosFarmaciaColados] = useState('')
  const [lendoPlanilha, setLendoPlanilha] = useState(false)
  const [lendoFarmacia, setLendoFarmacia] = useState(false)
  const [erroPlanilha, setErroPlanilha] = useState('')
  const [erroFarmacia, setErroFarmacia] = useState('')
  const [planilhaLida, setPlanilhaLida] = useState<{rows:string[][];count:number;columns:number}|null>(null)
  const [pacientesImportados, setPacientesImportados] = useState<PacienteImportado[]>([])
  const [estoqueFarmacia, setEstoqueFarmacia] = useState<ItemEstoqueFarmacia[]>([])
  const [leitosImportacao, setLeitosImportacao] = useState<Record<number,number>>({})
  const [tokenGoogle,setTokenGoogle]=useState('')
  const [tokenGoogleExpira,setTokenGoogleExpira]=useState(0)
  const [googleScriptReady,setGoogleScriptReady]=useState(false)
  const [mostrarTodasLinhas,setMostrarTodasLinhas]=useState(false)

  useEffect(() => {
    let active = true
    const check = () => fetch('/api/leito?numero=1',{cache:'no-store'}).then(r=>{if(active)setDbStatus(r.ok?'conectado':'erro')}).catch(()=>{if(active)setDbStatus('erro')})
    check()
    const healthTimer = window.setInterval(check,30000)
    const hoje = todayISO()
    setHojeReal(hoje)
    setPlantao(loadPlantao() ?? { data: hoje, turno: '' })
    setHospital(localStorage.getItem('uti-painel:hospital')||'')
    setUrlPlanilha(localStorage.getItem('uti-painel:link-planilha')||'')
    setUrlFarmacia(localStorage.getItem('uti-painel:link-farmacia')||'')
    try { setEstoqueFarmacia(JSON.parse(localStorage.getItem('uti-painel:estoque-farmacia')||'[]')) } catch {}
    const savedTheme = localStorage.getItem('uti-painel:theme')
    const dark = savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setDarkMode(dark)
    const savedScale = Number(localStorage.getItem('uti-painel:escala'))
    if ([50,60,70,80,90,100,110].includes(savedScale)) setEscala(savedScale)
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.classList.toggle('light', !dark)
    return () => { active=false;window.clearInterval(healthTimer) }
  }, [])

  useEffect(()=>{
    if(!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)return
    if(window.google){setGoogleScriptReady(true);return}
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;script.onload=()=>setGoogleScriptReady(true);document.head.appendChild(script)
    return()=>{script.remove()}
  },[])

  const alterarEscala = (valor: number) => { setEscala(valor); localStorage.setItem('uti-painel:escala', String(valor)) }

  const abrirPlanilhaGoogle = (link=urlPlanilha) => {
    setErroPlanilha('')
    try {
      const parsed = new URL(link.trim())
      if (parsed.hostname !== 'docs.google.com' || !/\/spreadsheets\/(?:u\/\d+\/)?d\/[\w-]+/.test(parsed.pathname)) {
        throw new Error('Cole um link válido do Google Sheets.')
      }
      // A pessoa entra na própria conta e visualiza a planilha em outra guia.
      // A leitura dos dados continua sendo autorizada pelo botão "Ler painel".
      window.open(parsed.toString(), '_blank', 'noopener,noreferrer')
    } catch (error) {
      setErroPlanilha(error instanceof Error ? error.message : 'Cole um link válido do Google Sheets.')
    }
  }

  const updatePlantao = (patch: Partial<Plantao>) =>
    setPlantao((p) => {
      const next = { ...p, ...patch }
      savePlantao(next)
      return next
    })

  const hoje = plantao.data || hojeReal

  const transferir = async () => {
    const origem=Number(transferenciaOrigem), destino=Number(transferenciaDestino)
    setTransferenciaErro('')
    if (!origem || !destino || origem===destino) { setTransferenciaErro('Selecione leitos diferentes.'); return }
    if (!window.confirm('Transferir o paciente do leito '+origem+' para o leito '+destino+'? O destino precisa estar vazio.')) return
    setTransferindo(true)
    try {
      const [estado, a, b]=await Promise.all([fetch('/api/leito?numero=1',{cache:'no-store'}),fetch('/api/leito?numero='+origem,{cache:'no-store'}),fetch('/api/leito?numero='+destino,{cache:'no-store'})])
      if (!estado.ok || !a.ok || !b.ok) throw Error('Não foi possível consultar o banco.')
      const [g, origemAtual, destinoAtual]=await Promise.all([estado.json(),a.json(),b.json()])
      if (!origemAtual?.dados || Object.keys(origemAtual.dados).length===0) throw Error('Leito de origem vazio.')
      if (destinoAtual?.dados && Object.keys(destinoAtual.dados).length>0) throw Error('Leito de destino ocupado. Limpe-o antes de transferir.')
      const response=await fetch('/api/transferencia',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({origem,destino,geracao:Number(g.geracao),versaoOrigem:Number(origemAtual.versao)||0,versaoDestino:Number(destinoAtual?.versao)||0})})
      const result=await response.json()
      if (!response.ok) throw Error(result.error||'Transferência não realizada.')
      // Recarrega os dois leitos a partir do Supabase, sem reutilizar dados locais antigos.
      removeAllLeitos()
      setLeitoAtivo(destino)
      setGeracao(v=>v+1)
      setTransferenciaOrigem('')
      setTransferenciaDestino('')
    } catch(e) {setTransferenciaErro(e instanceof Error?e.message:'Falha na transferência')}
    finally {setTransferindo(false)}
  }

  const lerGoogleSheet = async (link: string): Promise<string[][]> => {
      const clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
      if(!clientId)throw new Error('Falta configurar o Client ID OAuth do Google no P6. A conexão deve usar somente leitura da planilha.')
      const parsed=new URL(link.trim()),match=parsed.pathname.match(/\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]+)/)
      if(parsed.hostname!=='docs.google.com'||!match)throw new Error('Cole um link válido do Google Sheets.')
      const gid=parsed.searchParams.get('gid')||parsed.hash.match(/gid=(\d+)/)?.[1]||''
      const accessToken=await new Promise<string>((resolve,reject)=>{
        if(tokenGoogle&&Date.now()<tokenGoogleExpira-30000){resolve(tokenGoogle);return}
        if(!window.google)throw new Error('A conexão Google ainda está carregando. Tente novamente.')
        const client=window.google.accounts.oauth2.initTokenClient({client_id:clientId,scope:'https://www.googleapis.com/auth/spreadsheets.readonly',callback:(token)=>{if(token.error||!token.access_token){reject(new Error('O Google não autorizou a leitura da planilha.'));return}const expiry=Date.now()+(Number(token.expires_in)||3600)*1000;setTokenGoogle(token.access_token);setTokenGoogleExpira(expiry);resolve(token.access_token)},error_callback:()=>reject(new Error('Não foi possível abrir a autorização do Google. Permita a janela de autorização e tente novamente.'))})
        client.requestAccessToken({prompt:tokenGoogle?'':'consent'})
      })
      const headers={Authorization:'Bearer '+accessToken}
      const api='https://sheets.googleapis.com/v4/spreadsheets/'+match[1]
      const metaResponse=await fetch(api+'?fields='+encodeURIComponent('sheets.properties(sheetId,title)'),{headers})
      const meta=await metaResponse.json() as {error?:{message?:string};sheets?:{properties:{sheetId:number;title:string}}[]}
      if(!metaResponse.ok)throw new Error(meta.error?.message||'O Google não liberou a leitura. Verifique se a Google Sheets API está habilitada no projeto OAuth.')
      const sheets=(meta.sheets||[]).map(x=>x.properties)
      const sheet=sheets.find(x=>String(x.sheetId)===gid)||(!gid?sheets[0]:undefined)
      if(!sheet)throw new Error('A aba indicada por gid='+gid+' não existe nesta planilha.')
      const range="'"+sheet.title.replace(/'/g,"''")+"'!A:ZZ"
      const dataResponse=await fetch(api+'/values/'+encodeURIComponent(range),{headers})
      const data=await dataResponse.json() as {error?:{message?:string};values?:unknown[][]}
      if(!dataResponse.ok)throw new Error(data.error?.message||'Não foi possível ler as células desta aba.')
      return (data.values||[]).map((row:unknown[])=>row.map(value=>String(value??''))) as string[][]
  }

  const lerPlanilha = async () => {
    setErroPlanilha('')
    setPlanilhaLida(null)
    setPacientesImportados([])
    setMostrarTodasLinhas(false)
    setLendoPlanilha(true)
    try {
      const rows=await lerGoogleSheet(urlPlanilha)
      setPlanilhaLida({rows,count:rows.length,columns:rows.reduce((max,row)=>Math.max(max,row.length),0)})
      const pacientes=extrairPacientes(rows)
      setPacientesImportados(pacientes)
      setLeitosImportacao(Object.fromEntries(pacientes.map((p,i)=>[i,p.leitoSugerido||i+1])))
    } catch(error) { setErroPlanilha(error instanceof Error?error.message:'Falha ao ler a planilha.') }
    finally { setLendoPlanilha(false) }
  }

  const lerDadosCensoColados = () => {
    setErroPlanilha('')
    const rows=linhasCopiadas(dadosCensoColados)
    if(rows.length<2){setErroPlanilha('Cole aqui as linhas copiadas da planilha, incluindo a linha dos títulos das colunas.');return}
    const pacientes=extrairPacientes(rows)
    if(!pacientes.length){setErroPlanilha('Não encontrei pacientes nessa tabela. Copie a linha de cabeçalhos junto com os dados e confira se há uma coluna “Paciente” ou “Nome”.');return}
    setPlanilhaLida({rows,count:rows.length,columns:rows.reduce((max,row)=>Math.max(max,row.length),0)})
    setPacientesImportados(pacientes)
    setLeitosImportacao(Object.fromEntries(pacientes.map((p,i)=>[i,p.leitoSugerido||i+1])))
    setMostrarTodasLinhas(true)
  }

  const lerFarmacia = async () => {
    setErroFarmacia('')
    setLendoFarmacia(true)
    try {
      const rows=await lerGoogleSheet(urlFarmacia)
      const itens=extrairEstoque(rows)
      if(!itens.length) throw new Error('Não identifiquei colunas de medicamento e quantidade. Use cabeçalhos como Medicamento, Apresentação/Dose e Quantidade/Estoque.')
      setEstoqueFarmacia(itens)
      localStorage.setItem('uti-painel:estoque-farmacia',JSON.stringify(itens))
      window.dispatchEvent(new CustomEvent('uti:estoque-farmacia-atualizado',{detail:itens}))
    } catch(error) { setErroFarmacia(error instanceof Error?error.message:'Falha ao ler o estoque da farmácia.') }
    finally { setLendoFarmacia(false) }
  }

  const importarEstoqueColado = () => {
    setErroFarmacia('')
    const itens=extrairEstoque(linhasCopiadas(dadosFarmaciaColados))
    if(!itens.length){setErroFarmacia('Não identifiquei medicamento e quantidade. Cole também os cabeçalhos da planilha, como Medicamento e Quantidade/Estoque.');return}
    setEstoqueFarmacia(itens)
    localStorage.setItem('uti-painel:estoque-farmacia',JSON.stringify(itens))
    window.dispatchEvent(new CustomEvent('uti:estoque-farmacia-atualizado',{detail:itens}))
  }

  const importarPaciente = (paciente: PacienteImportado, idx: number) => {
    const numero=leitosImportacao[idx]||idx+1
    window.dispatchEvent(new CustomEvent('uti:importar-identificacao',{detail:{numero,dados:identidadeImportada(paciente)}}))
    setLeitoAtivo(numero)
    setNavegador(false)
    window.setTimeout(()=>document.getElementById(`leito-${numero}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)
  }

  const importarTodosPacientes = () => {
    if(!pacientesImportados.length)return
    const assignments=pacientesImportados.map((paciente,i)=>({paciente,numero:leitosImportacao[i]||i+1}))
    const numeros=assignments.map(x=>x.numero)
    if(new Set(numeros).size!==numeros.length){setErroPlanilha('Há dois pacientes direcionados ao mesmo leito. Corrija os leitos na prévia antes de importar.');return}
    if(!window.confirm(`Importar ${assignments.length} pacientes para os leitos selecionados? Se houver dados nos leitos, serão substituídos somente os campos de identificação encontrados na planilha.`))return
    assignments.forEach(({paciente,numero})=>window.dispatchEvent(new CustomEvent('uti:importar-identificacao',{detail:{numero,dados:identidadeImportada(paciente),confirmarSeOcupado:true}})))
    const primeiro=assignments[0].numero
    setLeitoAtivo(primeiro)
    setNavegador(false)
    window.setTimeout(()=>document.getElementById(`leito-${primeiro}`)?.scrollIntoView({behavior:'smooth',block:'start'}),50)
  }

  const dadosLeito = (n: number) => loadLeito(n)?.data ?? null
  const abrirNavegador = () => {
    setResumo(leitoAtivo ? dadosLeito(leitoAtivo) : null)
    setNavegador(true)
  }
  const selecionarResumo = (n: number) => {
    const dados = dadosLeito(n)
    setLeitoAtivo(n)
    setIniciaisAtivas(dados?.iniciais ?? '')
    setResumo(dados)
  }

  const irParaLeito = (n: number) => {
    setLeitoAtivo(n)
    setIniciaisAtivas(loadLeito(n)?.data?.iniciais ?? '')
    setNavegador(false)
    window.setTimeout(() => document.getElementById(`leito-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  return (
    <div className="min-h-dvh bg-background" style={{ zoom: `${escala}%` }}>
      <header className="sticky top-0 z-10 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="truncate text-base font-semibold leading-tight text-foreground">Painel de UTI</h1>
            <p className="text-xs text-muted-foreground">Apaga 24h após o 1º preenchimento</p><p role="status" className={"text-[10px] font-semibold "+(dbStatus==='conectado'?'text-green-600':dbStatus==='erro'?'text-destructive':'text-muted-foreground')}>Supabase: {dbStatus==='conectado'?'conectado':dbStatus==='erro'?'falha na conexão':'verificando...'}</p>
          </div>
          <button type="button" onClick={() => { const next=!darkMode; setDarkMode(next); localStorage.setItem('uti-painel:theme', next?'dark':'light'); document.documentElement.classList.toggle('dark',next); document.documentElement.classList.toggle('light',!next) }} className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground shadow-sm transition-colors hover:bg-muted" aria-label={darkMode?'Ativar modo claro':'Ativar modo noturno'} title={darkMode?'Modo claro':'Modo noturno'}>{darkMode?<Sun className="size-4"/>:<Moon className="size-4"/>}</button>
          <label className="flex shrink-0 items-center gap-1 text-xs" title="Tamanho de toda a interface"><span className="sr-only">Tamanho da interface</span><select aria-label="Tamanho da interface" value={escala} onChange={e=>alterarEscala(Number(e.target.value))} className="h-9 rounded-md border border-border bg-background px-1 text-xs font-semibold"><option value={50}>50%</option><option value={60}>60%</option><option value={70}>70%</option><option value={80}>80%</option><option value={90}>90%</option><option value={100}>100%</option><option value={110}>110%</option></select></label>
          <NovoPainelButton
            onConfirm={async () => {
              const current=await fetch('/api/leito?numero=1',{cache:'no-store'})
              if(!current.ok)throw new Error('Não foi possível verificar a versão do painel.')
              const {geracao:epoch}=await current.json()
              const params=new URLSearchParams({todos:'1',geracao:String(epoch),hospital,data:plantao.data,turno:plantao.turno})
              const response=await fetch('/api/leito?'+params.toString(),{method:'DELETE',cache:'no-store'})
              if(!response.ok)throw new Error('O painel foi alterado em outro dispositivo ou o histórico não pôde ser salvo. Nada foi apagado deste aparelho.')
              removeAllLeitos()
              setLeitoAtivo(null)
              setNavegador(false)
              setResumo(null)
              setIniciaisAtivas('')
              setGeracao((g) => g + 1)
            }}
          />
        </div>
      </header>
      <main className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-4 pb-24">
        <section aria-label="Importar painel da planilha" className="overflow-hidden rounded-xl border-2 border-primary/60 bg-card shadow-sm">
          <details>
            <summary className="flex cursor-pointer list-none items-center gap-3 bg-primary/10 p-3 sm:p-4 [&::-webkit-details-marker]:hidden">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-lg font-black text-primary-foreground">↥</span>
              <span className="min-w-0 flex-1"><strong className="block text-base font-extrabold text-foreground sm:text-lg">IMPORTAR DADOS DO PAINEL</strong><span className="mt-0.5 block text-xs text-muted-foreground sm:text-sm">Abrir a planilha, entrar no Google e importar o censo completo</span></span>
              <span aria-hidden="true" className="shrink-0 text-lg font-bold text-primary">⌄</span>
            </summary>
            <div className="border-t border-primary/20 p-3 sm:p-5">
          <label className="mb-1 block text-sm font-bold" htmlFor="url-painel-planilha">Link da planilha</label>
          <div className="flex flex-col gap-2 sm:flex-row"><input id="url-painel-planilha" type="url" value={urlPlanilha} onChange={e=>{setUrlPlanilha(e.target.value);localStorage.setItem('uti-painel:link-planilha',e.target.value)}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();abrirPlanilhaGoogle()}}} placeholder="https://docs.google.com/spreadsheets/.../htmlview" className="min-h-12 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"/><button type="button" disabled={!urlPlanilha.trim()} onClick={()=>abrirPlanilhaGoogle()} className="min-h-12 rounded-lg border border-primary px-4 text-sm font-bold text-primary disabled:opacity-50">Abrir planilha / entrar</button><button type="button" disabled={lendoPlanilha||!urlPlanilha.trim()||!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID||!googleScriptReady} onClick={()=>void lerPlanilha()} className="min-h-12 rounded-lg bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-50">{lendoPlanilha?'Lendo painel…':!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?'Automático indisponível':!googleScriptReady?'Carregando Google…':'Ler painel automaticamente'}</button></div>
          <p className="mt-2 text-xs text-muted-foreground">Abrir a planilha permite visualizar. Para o P6 importar automaticamente, o Google precisa estar autorizado nesta aplicação; se não estiver, use a colagem da tabela abaixo.</p>
          <div className="mt-3 rounded-lg border border-border bg-background p-3"><label htmlFor="dados-censo-colados" className="block text-sm font-bold">Importar o censo copiado da planilha</label><p className="mt-1 text-xs text-muted-foreground">Na planilha, selecione e copie a tabela inteira, incluindo os títulos. Volte aqui, cole os dados e toque em “Ler tabela copiada”. O P6 mostra todos os pacientes para você conferir os leitos antes de preencher.</p><textarea id="dados-censo-colados" value={dadosCensoColados} onChange={e=>setDadosCensoColados(e.target.value)} placeholder="Cole aqui as células copiadas do Google Sheets" rows={4} className="mt-2 min-h-24 w-full rounded-md border border-input bg-background p-2 text-xs"/><button type="button" disabled={!dadosCensoColados.trim()} onClick={lerDadosCensoColados} className="mt-2 min-h-10 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Ler tabela copiada</button></div>
          {erroPlanilha&&<p role="alert" className="mt-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{erroPlanilha}</p>}
          {planilhaLida&&<div className="mt-3 overflow-hidden rounded-lg border border-border bg-background"><div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2"><strong className="text-sm">Prévia do painel</strong><span className="text-xs text-muted-foreground">{planilhaLida.count} linhas · {planilhaLida.columns} colunas · {mostrarTodasLinhas?'todas as linhas visíveis':'prévia das primeiras 12'}</span><button type="button" onClick={()=>void lerPlanilha()} className="rounded-md border px-3 py-1.5 text-xs font-semibold">Ler novamente</button><button type="button" onClick={()=>setMostrarTodasLinhas(v=>!v)} className="rounded-md border px-3 py-1.5 text-xs font-semibold">{mostrarTodasLinhas?'Mostrar prévia':'Ver todas as linhas'}</button></div>
          {pacientesImportados.length>0&&<div className="space-y-2 border-b p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-sm">Censo importável: {pacientesImportados.length} pacientes</b><button type="button" onClick={importarTodosPacientes} className="min-h-9 rounded-md bg-primary px-4 text-xs font-bold text-primary-foreground">Preencher todos os leitos</button></div><p className="text-xs text-muted-foreground">O P6 usa o número do leito encontrado na planilha. Confira a associação abaixo; se não houver leito na planilha, ajuste antes de importar o censo inteiro.</p>{pacientesImportados.map((p,i)=><div key={i} className="flex flex-wrap items-center gap-2 rounded-md border p-2"><span className="min-w-40 flex-1 text-sm font-semibold">{p.nomeCompleto}<small className="block font-normal text-muted-foreground">{[p.prontuario&&`PEP ${p.prontuario}`,p.diag,p.camposEncontrados.join(', ')].filter(Boolean).join(' · ')}</small></span><label className="text-xs">Leito <select className="ml-1 h-9 rounded border bg-background px-2" value={leitosImportacao[i]||i+1} onChange={e=>setLeitosImportacao(v=>({...v,[i]:Number(e.target.value)}))}>{LEITOS.map(n=><option key={n} value={n}>{n}</option>)}</select></label><button type="button" onClick={()=>importarPaciente(p,i)} className="min-h-9 rounded-md border border-primary px-3 text-xs font-bold text-primary">Só este</button></div>)}</div>}
          <div className="max-h-80 overflow-auto"><table className="min-w-full border-collapse text-xs"><tbody>{planilhaLida.rows.slice(0,mostrarTodasLinhas?planilhaLida.rows.length:12).map((row,i)=><tr key={i} className={i===0?'sticky top-0 bg-muted font-bold':'odd:bg-background even:bg-muted/30'}>{Array.from({length:planilhaLida.columns},(_,j)=><td key={j} className="max-w-64 border-b border-r px-2 py-1.5 align-top">{row[j]||''}</td>)}</tr>)}</tbody></table></div></div>}
          <div className="mt-4 border-t border-primary/20 pt-4"><h3 className="text-sm font-bold">Planilha da farmácia <span className="font-normal text-muted-foreground">(separada do painel)</span></h3><p className="mt-1 text-xs text-muted-foreground">Cole o link com colunas de medicamento, apresentação/dose e quantidade em estoque. Após importar, a quantidade aparece nas sugestões e na prescrição deste navegador.</p><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input type="url" aria-label="Link da planilha da farmácia" value={urlFarmacia} onChange={e=>{setUrlFarmacia(e.target.value);localStorage.setItem('uti-painel:link-farmacia',e.target.value)}} placeholder="Link da planilha da farmácia" className="min-h-11 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm"/><button type="button" disabled={!urlFarmacia.trim()} onClick={()=>abrirPlanilhaGoogle(urlFarmacia)} className="min-h-11 rounded-lg border border-primary px-3 text-xs font-bold text-primary">Abrir farmácia / entrar</button><button type="button" disabled={lendoFarmacia||!urlFarmacia.trim()||!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID||!googleScriptReady} onClick={()=>void lerFarmacia()} className="min-h-11 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50">{lendoFarmacia?'Lendo estoque…':!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?'Automático indisponível':!googleScriptReady?'Carregando Google…':'Importar estoque automaticamente'}</button></div>{!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID&&<div className="mt-3 rounded-lg border border-border bg-background p-3"><label htmlFor="dados-farmacia-colados" className="block text-sm font-bold">Ou cole os dados da farmácia</label><p className="mt-1 text-xs text-muted-foreground">Copie a tabela inteira com os cabeçalhos, cole aqui e importe para mostrar o estoque nas sugestões de medicamentos.</p><textarea id="dados-farmacia-colados" value={dadosFarmaciaColados} onChange={e=>setDadosFarmaciaColados(e.target.value)} placeholder="Medicamento    Apresentação    Quantidade" rows={3} className="mt-2 min-h-20 w-full rounded-md border border-input bg-background p-2 text-xs"/><button type="button" disabled={!dadosFarmaciaColados.trim()} onClick={importarEstoqueColado} className="mt-2 min-h-10 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Importar estoque copiado</button></div>}{erroFarmacia&&<p role="alert" className="mt-2 text-xs text-destructive">{erroFarmacia}</p>}{estoqueFarmacia.length>0&&<><p className="mt-2 text-xs font-semibold text-primary">{estoqueFarmacia.length} itens de estoque carregados neste navegador. Atualize pela planilha para buscar as quantidades mais recentes.</p><details className="mt-2 rounded-md border bg-background p-2"><summary className="cursor-pointer text-xs font-semibold">Conferir os medicamentos e as quantidades importadas</summary><div className="mt-2 max-h-56 overflow-auto"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-muted"><tr><th className="p-1">Medicamento</th><th className="p-1">Apresentação/dose</th><th className="p-1">Quantidade</th></tr></thead><tbody>{estoqueFarmacia.map((item,i)=><tr key={i} className="border-t"><td className="p-1">{item.medicamento}</td><td className="p-1">{item.apresentacao||'—'}</td><td className="p-1">{item.quantidade||'Não informada'} {item.unidade}</td></tr>)}</tbody></table></div></details></>}</div>
            </div>
          </details>
        </section>
        <section
          aria-label="Dados do plantão"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-end"
        >
          <div className="sm:flex-1">
            <Field label="Data do plantão">
              <TextInput type="date" value={plantao.data} onChange={(data) => updatePlantao({ data })} />
            </Field>
          </div>
          <div className="sm:flex-1">
            <Segmented
              label="Tipo do plantão"
              value={plantao.turno}
              onChange={(turno) => updatePlantao({ turno })}
              options={[
                { value: 'Diurno', label: 'Diurno' },
                { value: 'Noturno', label: 'Noturno' },
              ]}
            />
          </div>
        </section>
        <section className="rounded-lg border border-border bg-card px-4 py-3"><Field label="Hospital do plantão"><TextInput value={hospital} onChange={v=>{setHospital(v);localStorage.setItem('uti-painel:hospital',v)}} /></Field></section>
        <section className="rounded-lg border border-border bg-card p-3">
          <h2 className="mb-2 text-sm font-bold">Transferir paciente entre leitos</h2>
          <p className="mb-2 text-xs text-muted-foreground">O destino deve estar vazio. Aguarde todos os leitos indicarem “Supabase: salvo” antes de transferir.</p>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Leito de origem" className="min-h-10 rounded-md border bg-background px-2 text-sm" value={transferenciaOrigem} onChange={e=>setTransferenciaOrigem(e.target.value)}><option value="">Origem</option>{LEITOS.map(n=><option key={n} value={n}>Leito {n}</option>)}</select>
            <span aria-hidden="true">→</span>
            <select aria-label="Leito de destino" className="min-h-10 rounded-md border bg-background px-2 text-sm" value={transferenciaDestino} onChange={e=>setTransferenciaDestino(e.target.value)}><option value="">Destino</option>{LEITOS.map(n=><option key={n} value={n}>Leito {n}</option>)}</select>
            <button type="button" disabled={transferindo||!transferenciaOrigem||!transferenciaDestino} onClick={()=>void transferir()} className="min-h-10 rounded-md bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-50">{transferindo?'Transferindo...':'Confirmar transferência'}</button>
          </div>
          {transferenciaErro&&<p role="alert" className="mt-2 text-xs text-destructive">{transferenciaErro}</p>}
        </section>
        {LEITOS.map((n) => (
          <LeitoCard key={`${geracao}-${n}`} numero={n} hoje={hoje} hospital={hospital} turno={plantao.turno} active={leitoAtivo===n} onToggle={(x)=>setLeitoAtivo(v=>{const next=v===x?null:x;setIniciaisAtivas(next?loadLeito(next)?.data?.iniciais??'':'');return next})} onJump={irParaLeito} />
        ))}
        {leitoAtivo && <button type="button" onClick={()=>{abrirNavegador()}} className="fixed left-1/2 top-[70px] z-30 -translate-x-1/2 rounded-full border border-primary/30 bg-card/95 px-4 py-2 text-xs font-bold text-primary shadow-lg backdrop-blur">LEITO {String(leitoAtivo).padStart(2,'0')}{iniciaisAtivas ? ' — '+iniciaisAtivas : ''}</button>}
        <button type="button" onClick={abrirNavegador} className="fixed bottom-5 right-4 z-30 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg">Ir para leito</button>
        {(navegador) && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={()=>setNavegador(false)}>
          <div className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-card p-4 shadow-2xl" onClick={e=>e.stopPropagation()}>
            <div className="mb-3 flex items-center">
              <div className="flex-1"><b className="text-lg">Resumo do paciente</b><p className="text-xs text-muted-foreground">Selecione o leito; o resumo muda automaticamente.</p></div>
              <button type="button" onClick={()=>setNavegador(false)} className="flex size-10 items-center justify-center rounded-full border"><X className="size-5"/></button>
            </div>
            <div className="mb-4 grid grid-cols-5 gap-2">{LEITOS.map(n=><button key={n} type="button" onClick={()=>selecionarResumo(n)} className={"h-10 rounded-lg border text-xs font-bold "+(leitoAtivo===n?'bg-primary text-primary-foreground':'bg-background')}>{n}</button>)}</div>
            {leitoAtivo && resumo ? <div className="space-y-3">
              <div className="rounded-lg border bg-muted/30 p-3"><div className="font-bold">LEITO {String(leitoAtivo).padStart(2,'0')}{resumo.iniciais?' — '+resumo.iniciais:''}</div><div className="mt-1 text-xs text-muted-foreground">{resumo.diag||'Sem diagnóstico preenchido'}</div></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3"><b className="text-xs uppercase text-primary">Sinais vitais</b><p className="mt-2 text-xs leading-5">FC: {resumo.fc||'—'}<br/>PA: {resumo.pa||'—'}<br/>Temperatura: {resumo.temp||'—'}{resumo.febreSim?' (febre)':''}<br/>Glicemia: {resumo.glicemia||'—'}{resumo.glicemiaValor?' — '+resumo.glicemiaValor:''}</p></div>
                <div className="rounded-lg border p-3"><b className="text-xs uppercase text-primary">Laboratório</b><p className="mt-2 text-xs leading-5">{[['HB',resumo.hb],['HT',resumo.ht],['LEUCO',resumo.leuco],['PLAQ',resumo.plaquetas],['CR',resumo.creat],['UR',resumo.ureia],['NA',resumo.sodio],['K',resumo.potassio],['MG',resumo.magnesio],['INR',resumo.inr],['pH',resumo.gaso?.ph],['HCO3',resumo.gaso?.hco3]].filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join(' / ')||'Sem laboratório preenchido'}</p></div>
                <div className="rounded-lg border p-3"><b className="text-xs uppercase text-primary">Problemas ativos</b><div className="mt-2 text-xs leading-5">{(()=>{const auto=computeAutoProblems(resumo);const p=PROBLEMAS.filter(x=>isProblemaAtivo(resumo,x.k,auto)&&!resumo.probResolvido[x.k]).map(x=>{const detalhe=detalheLaboratorialProblema(resumo,x.k);return detalhe?x.label+' — '+detalhe:x.label});return p.length?p.join(' • '):'Sem problemas ativos'})()}</div></div>
                <div className="rounded-lg border p-3"><b className="text-xs uppercase text-primary">Prescrição</b><ol className="mt-2 list-decimal space-y-1 pl-4 text-xs">{[...prescricaoAuto(resumo),...resumo.prescManual.filter(x=>x.trim())].length?[...prescricaoAuto(resumo),...resumo.prescManual.filter(x=>x.trim())].map((x,i)=><li key={i}>{x}</li>):<li className="list-none">Sem itens preenchidos</li>}</ol></div>
              </div>
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-2.5">
                <div className="mb-2 flex items-center justify-between gap-2"><b className="text-xs uppercase text-primary">Condutas — edição direta</b><span className="text-[10px] text-muted-foreground">Salva no leito automaticamente</span></div>
                <div className="grid gap-1.5">
                  {(resumo.condutas?.length ? resumo.condutas : ['']).map((conduta,i)=>(
                    <div key={i} className="flex min-w-0 items-start gap-1.5">
                      <span className="pt-2 text-[10px] text-muted-foreground">{i+1}.</span>
                      <textarea aria-label={`Conduta ${i+1}`} rows={2} className="min-h-12 min-w-0 flex-1 resize-y rounded-md border border-border bg-background px-2 py-1.5 text-xs text-foreground" value={conduta} placeholder="Escreva a conduta enquanto consulta os problemas..." onChange={e=>{if(!leitoAtivo)return;const lista=[...(resumo.condutas?.length?resumo.condutas:[''])];lista[i]=e.target.value;if(i===lista.length-1 && e.target.value.trim())lista.push('');setResumo({...resumo,condutas:lista});window.dispatchEvent(new CustomEvent('uti:condutas-popup',{detail:{numero:leitoAtivo,condutas:lista}}))}}/>
                    </div>
                  ))}
                </div>
              </div>
              <button type="button" onClick={()=>{setNavegador(false);window.setTimeout(()=>document.getElementById('leito-'+leitoAtivo)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}} className="h-11 w-full rounded-lg bg-primary text-sm font-bold text-primary-foreground">Ir para este leito</button>
            </div> : <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Selecione um leito acima.</div>}
          </div>
        </div>}
        <section className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <p className="mb-3 text-sm text-muted-foreground">Ao finalizar o plantão, gere o relatório com os problemas manejados, não manejados e as pendências ainda não confirmadas no checkout.</p>
          <div className="flex flex-col gap-2"><PrescricoesPlantaoButton plantao={plantao} /><EvolucaoPlantaoButton plantao={plantao} /><RelatorioPlantaoButton plantao={plantao} hoje={hoje} /></div>
        </section>
      </main>
    </div>
  )
}

