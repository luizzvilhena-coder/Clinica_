'use client'
import {useEffect,useRef,useState} from 'react'
import {calcTfg,creatininaClcrP6,type LeitoState} from '@/lib/uti'
import {validarEdicaoClearanceP6,type EdicaoClearanceP6} from '@/lib/dados-clearance-p6'
import {identidadeCondutas} from '@/lib/identidade-condutas'
const positivo=(v:string|undefined)=>/^\d+(?:[.,]\d+)?$/.test(String(v??'').trim())&&Number(String(v).replace(',','.'))>0
export function ClearanceResumoP6({s,numero,setor,somenteLeitura,onLaboratorio}:{s:LeitoState;numero:number;setor:string;somenteLeitura?:boolean;onLaboratorio:()=>void}){
 const [aberto,setAberto]=useState(false),[peso,setPeso]=useState(''),[idade,setIdade]=useState(''),[sexo,setSexo]=useState(''),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const base=useRef({peso:'',idade:'',sexo:''})
 const area=useRef<HTMLDivElement>(null)
 const origemCreat=creatininaClcrP6(s),creat=origemCreat.texto
 const idadeAtual=Number(s.idade),pediatria=setor==='Pediatria'||(positivo(s.idade)&&idadeAtual<18)
 const sexoValido=['Masculino','Feminino'].includes(s.sexo)
 const faltam=[!positivo(s.peso)&&'peso',(!positivo(s.idade)||idadeAtual>=140)&&'idade',!sexoValido&&'sexo',origemCreat.valor===null&&'creatinina'].filter(Boolean)
 const clearance=!pediatria&&!faltam.length?calcTfg(s):null
 const valor=clearance!==null&&Number.isFinite(clearance)&&clearance>0?clearance:null
 useEffect(()=>{if(!aberto)return;const fechar=(e:PointerEvent)=>{if(!salvando&&e.target instanceof Node&&!area.current?.contains(e.target))setAberto(false)};document.addEventListener('pointerdown',fechar);return()=>document.removeEventListener('pointerdown',fechar)},[aberto,salvando])
 const abrir=()=>{
  const inicial={peso:String(s.peso??'').trim(),idade:String(s.idade??'').trim(),sexo:sexoValido?s.sexo:''}
  base.current=inicial
  setPeso(inicial.peso);setIdade(inicial.idade);setSexo(inicial.sexo);setAviso('');setAberto(true)
 }
 const salvar=()=>{
  if(salvando||somenteLeitura)return
  const edicao:EdicaoClearanceP6={}
  if(peso!==base.current.peso)edicao.peso=peso
  if(idade!==base.current.idade)edicao.idade=idade
  if(sexo!==base.current.sexo)edicao.sexo=sexo
  if(!Object.keys(edicao).length){setAberto(false);return}
  const validacao=validarEdicaoClearanceP6(edicao)
  if(!validacao.campos){setAviso(validacao.erro);return}
  setSalvando(true);setAviso('')
  let concluido=false
  const concluir=(ok:boolean)=>{if(concluido)return;concluido=true;clearTimeout(timer);setSalvando(false);if(ok){setAberto(false);setAviso('Dados salvos.')}else setAviso('Não foi possível confirmar o salvamento. Confira os dados e tente novamente.')}
  const timer=window.setTimeout(()=>concluir(false),24000)
  window.dispatchEvent(new CustomEvent('uti:preencher-clearance',{detail:{numero,setor,identidade:identidadeCondutas(numero,setor,s),campos:validacao.campos,concluir}}))
 }
 return <div ref={area} className="p6-resumo-renal text-[10px] lg:text-sm">
  <div className="p6-renal-cabecalho" data-p6-acoes="campo"><span><span aria-hidden="true"> / </span><b>Clearance de creatinina</b> {pediatria?'Não se aplica à pediatria':valor!==null?valor.toFixed(1)+' mL/min':faltam.length?'Falta: '+faltam.join(', '):'Dados insuficientes'}</span>{!pediatria&&!somenteLeitura&&<button type="button" className="rounded border bg-background" aria-expanded={aberto} onClick={()=>aberto?setAberto(false):abrir()} disabled={salvando} data-p6-acao="editar">Editar dados</button>}</div>
  {aberto&&<div className="mt-2 w-full min-w-0 space-y-2 rounded border bg-card p-2 text-foreground text-xs" aria-label="Dados do clearance" onKeyDown={e=>{if(e.key==='Enter'&&e.target instanceof HTMLInputElement){e.preventDefault();e.stopPropagation();salvar();return}if(e.key==='Escape'&&!salvando){e.stopPropagation();setAberto(false)}}} data-p6-acoes="bloco">
   <div className="flex items-center justify-between"><b>Dados do clearance</b><button data-p6-x type="button" disabled={salvando} aria-label="Fechar preenchimento" onClick={()=>setAberto(false)} data-p6-acao="fechar">✕</button></div>
   <div data-p6-no-swipe className="p6-clearance-linha grid min-w-0 grid-cols-3 sm:grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-1.5 pb-1">
    <label className="min-w-0">Peso (kg)<input className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" inputMode="decimal" value={peso} disabled={salvando} onChange={e=>setPeso(e.target.value)}/></label>
    <label className="min-w-0">Idade (anos)<input className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" inputMode="numeric" value={idade} disabled={salvando} onChange={e=>setIdade(e.target.value)}/></label>
    <label className="min-w-0">Sexo<select className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" value={sexo} disabled={salvando} onChange={e=>setSexo(e.target.value)}><option value="">Selecione</option><option value="Masculino">M</option><option value="Feminino">F</option></select></label>
    <div className="col-span-3 flex justify-end gap-1.5 sm:col-span-1" data-p6-acoes="linha">
    <button type="button" className="h-8 whitespace-nowrap rounded border px-2" disabled={salvando} onClick={()=>setAberto(false)} data-p6-acao="cancelar">Cancelar</button>
    <button type="button" className="h-8 whitespace-nowrap rounded bg-primary px-2 text-primary-foreground" disabled={salvando} onClick={salvar} data-p6-acao="principal">{salvando?'Salvando…':'Salvar'}</button>
    </div>
   </div>
   <p className="font-normal">Confira o sexo e os dados de identificação. Creatinina: {origemCreat.valor!==null?creat+(origemCreat.unidadeAssumida?' mg/dL (unidade assumida)':''):'não registrada'}</p>
   {origemCreat.valor===null&&<button type="button" className="underline text-primary" disabled={salvando} onClick={()=>{setAberto(false);onLaboratorio()}} data-p6-acao="secundaria">Preencher creatinina no laboratório</button>}
   {aviso&&<p role="status">{aviso}</p>}
  </div>}
  {!aberto&&aviso&&<span role="status" className="ml-2">{aviso}</span>}
 </div>
}

