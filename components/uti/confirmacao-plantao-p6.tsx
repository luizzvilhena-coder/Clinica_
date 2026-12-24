'use client'
import {profissionalDaSessao} from '@/lib/profissional-cliente'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {CHAVE_CONFIRMACAO_PLANTAO,plantaoAtual} from '@/lib/plantao-atual'

export function ConfirmacaoPlantaoP6({profissional,somenteLeitura,onConfirmar,onSair}:{profissional:string;somenteLeitura:boolean;onConfirmar:(nome:string)=>void;onSair:()=>void}) {
  const [aberto,setAberto]=useState(false)
  const [nome,setNome]=useState('')
  const [lembrar,setLembrar]=useState(true)
  const [periodo,setPeriodo]=useState('')
  const confirmadoRef=useRef('')
  const nomeRef=useRef(profissional)
  nomeRef.current=profissional
  const abrirRef=useRef(false)
  useEffect(()=>{
    if(somenteLeitura)return
    confirmadoRef.current=sessionStorage.getItem(CHAVE_CONFIRMACAO_PLANTAO)||plantaoAtual().chave
    const conferir=(event:Event)=>{
      const alvo=event.target
      if(!(alvo instanceof Element)||alvo.closest('[data-confirmacao-plantao]'))return
      const campo=alvo.closest('input,textarea,select,[contenteditable="true"]')
      const botao=alvo.closest('button')
      const alteraBotao=botao&&/salvar|aplicar|confirmar|replicar|excluir|apagar|limpar|recuperar|preencher|adicionar|incluir|retirar|remover|stop|manejad|transferir/i.test(botao.textContent||'')
      const tecla=event as KeyboardEvent
      if(event.type==='keydown'&&(!campo||!(['Backspace','Delete','Enter',' ','ArrowUp','ArrowDown'].includes(tecla.key)||tecla.key.length===1)))return
      if(!campo&&!alteraBotao)return
      const atual=plantaoAtual()
      if(confirmadoRef.current===atual.chave)return
      event.preventDefault()
      event.stopImmediatePropagation()
      if(abrirRef.current)return
      abrirRef.current=true
      setNome(nomeRef.current)
      setLembrar(true)
      setPeriodo(atual.turno)
      setAberto(true)
      window.dispatchEvent(new Event('uti:relogio-plantao'))
    }
    const eventos=['pointerdown','click','keydown','beforeinput']
    eventos.forEach(tipo=>document.addEventListener(tipo,conferir,true))
    return()=>eventos.forEach(tipo=>document.removeEventListener(tipo,conferir,true))
  },[somenteLeitura])
  const confirmar=()=>{
    const perfil=profissionalDaSessao()?.perfil;const responsavel=perfil?.nomeProfissional||nome.trim();if(!responsavel)return
    const atual=plantaoAtual()
    confirmadoRef.current=atual.chave
    if(lembrar)sessionStorage.setItem(CHAVE_CONFIRMACAO_PLANTAO,atual.chave)
    localStorage.setItem('uti-painel:profissional',responsavel)
    onConfirmar(responsavel)
    abrirRef.current=false
    setAberto(false)
  }
  if(!aberto)return null
  return createPortal(<div data-confirmacao-plantao className="fixed inset-0 z-[20000] flex items-center justify-center bg-black/60 p-4">
    <form role="dialog" aria-modal="true" aria-labelledby="titulo-confirmar-plantao" className="w-full max-w-md space-y-3 rounded-xl border bg-card p-4 shadow-xl" onSubmit={e=>{e.preventDefault();confirmar()}} onKeyDown={e=>{if(e.key!=='Tab')return;const itens=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input,button:not([disabled])'));const primeiro=itens[0],ultimo=itens[itens.length-1];if(e.shiftKey&&document.activeElement===primeiro){e.preventDefault();ultimo?.focus()}else if(!e.shiftKey&&document.activeElement===ultimo){e.preventDefault();primeiro?.focus()}}}>
      <h2 id="titulo-confirmar-plantao" className="text-lg font-bold">Confirme o plantonista · {periodo}</h2>
      <p className="text-sm">O plantão mudou. O profissional identificado é <b>{profissional||'não informado'}</b>. Você continua neste plantão? Confirme sua permanência no plantão; se outro médico assumiu, saia e entre com a conta dele.</p>
      <label className="block text-sm font-semibold">Profissional deste plantão<input autoFocus required readOnly={!!profissionalDaSessao()?.perfil} value={profissionalDaSessao()?.perfil?.nomeProfissional||nome} onChange={e=>setNome(e.target.value)} className="mt-1 w-full rounded border bg-background p-2 text-base"/></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={lembrar} onChange={e=>setLembrar(e.target.checked)}/><span>Não mostrar novamente neste plantão, mesmo ao recarregar a página.</span></label>
      <div className="flex flex-wrap gap-2" data-p6-acoes="linha"><button type="button" className="rounded border px-3 py-2" onClick={onSair} data-p6-acao="secundaria">Sair e entrar novamente</button><button type="button" className="rounded border px-3 py-2" onClick={()=>{abrirRef.current=false;setAberto(false)}} data-p6-acao="cancelar">Cancelar</button><button type="submit" disabled={!nome.trim()} className="rounded bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50" data-p6-acao="principal">Confirmar plantonista</button></div>
      <p className="text-xs text-muted-foreground">Após confirmar, volte ao campo que deseja editar.</p>
    </form>
  </div>,document.body)
}

