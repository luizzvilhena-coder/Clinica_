'use client'
import {useEffect,useRef,useState} from 'react'
import {calcTfg,creatininaClcrP6,type LeitoState} from '@/lib/uti'
import {identidadeCondutas} from '@/lib/identidade-condutas'
const positivo=(v:string|undefined)=>/^\d+(?:[.,]\d+)?$/.test((v||'').trim())&&Number(v!.replace(',','.'))>0
export function ClearanceResumoP6({s,numero,setor,somenteLeitura,onLaboratorio}:{s:LeitoState;numero:number;setor:string;somenteLeitura?:boolean;onLaboratorio:()=>void}){
 const [aberto,setAberto]=useState(false),[peso,setPeso]=useState(''),[idade,setIdade]=useState(''),[sexo,setSexo]=useState(''),[salvando,setSalvando]=useState(false),[aviso,setAviso]=useState('')
 const area=useRef<HTMLDivElement>(null)
 const origemCreat=creatininaClcrP6(s),creat=origemCreat.texto
 const idadeAtual=Number(s.idade),pediatria=setor==='Pediatria'||(positivo(s.idade)&&idadeAtual<18)
 const sexoValido=['Masculino','Feminino'].includes(s.sexo)
 const faltam=[!positivo(s.peso)&&'peso',(!positivo(s.idade)||idadeAtual>=140)&&'idade',!sexoValido&&'sexo',origemCreat.valor===null&&'creatinina'].filter(Boolean)
 const clearance=!pediatria&&!faltam.length?calcTfg(s):null
 const valor=clearance!==null&&Number.isFinite(clearance)&&clearance>0?clearance:null
 useEffect(()=>{if(!aberto)return;const fechar=(e:PointerEvent)=>{if(!salvando&&e.target instanceof Node&&!area.current?.contains(e.target))setAberto(false)};document.addEventListener('pointerdown',fechar);return()=>document.removeEventListener('pointerdown',fechar)},[aberto,salvando])
 const abrir=()=>{setPeso(s.peso||'');setIdade(s.idade||'');setSexo(sexoValido?s.sexo:'');setAviso('');setAberto(true)}
 const salvar=()=>{
  if(salvando||somenteLeitura||!positivo(peso)||! /^\d+$/.test(idade)||Number(idade)<18||Number(idade)>=140||!['Masculino','Feminino'].includes(sexo)){setAviso('Confira idade adulta, peso e sexo.');return}
  setSalvando(true);setAviso('')
  let concluido=false
  const concluir=(ok:boolean)=>{if(concluido)return;concluido=true;clearTimeout(timer);setSalvando(false);if(ok){setAberto(false);setAviso('Dados salvos.')}else setAviso('Não foi possível confirmar o salvamento. Confira os dados e tente novamente.')}
  const timer=window.setTimeout(()=>concluir(false),24000)
  window.dispatchEvent(new CustomEvent('uti:preencher-clearance',{detail:{numero,setor,identidade:identidadeCondutas(numero,setor,s),campos:{peso:peso.trim(),idade:idade.trim(),sexo},concluir}}))
 }
 return <div ref={area} className="p6-resumo-renal text-[10px] lg:text-sm">
  <div className="p6-renal-cabecalho"><span><span aria-hidden="true"> / </span><b>Clearance de creatinina</b> {pediatria?'Não se aplica à pediatria':valor!==null?valor.toFixed(1)+' mL/min':faltam.length?'Falta: '+faltam.join(', '):'Dados insuficientes'}</span>{!pediatria&&!somenteLeitura&&<button type="button" className="rounded border bg-background" aria-expanded={aberto} onClick={()=>aberto?setAberto(false):abrir()} disabled={salvando}>Editar dados</button>}</div>
  {aberto&&<div className="mt-2 w-full min-w-0 space-y-2 rounded border bg-card p-2 text-foreground text-xs" aria-label="Dados do clearance" onKeyDown={e=>{if(e.key==='Escape'&&!salvando){e.stopPropagation();setAberto(false)}}}>
   <div className="flex items-center justify-between"><b>Dados do clearance</b><button type="button" disabled={salvando} aria-label="Fechar preenchimento" onClick={()=>setAberto(false)}>✕</button></div>
   <div data-p6-no-swipe className="p6-clearance-linha grid min-w-0 grid-cols-[minmax(3rem,1fr)_minmax(3rem,1fr)_minmax(3.4rem,1fr)_auto_auto] items-end gap-1.5 overflow-x-auto pb-1">
    <label className="min-w-0">Peso (kg)<input className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" inputMode="decimal" value={peso} disabled={salvando} onChange={e=>setPeso(e.target.value)}/></label>
    <label className="min-w-0">Idade (anos)<input className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" inputMode="numeric" value={idade} disabled={salvando} onChange={e=>setIdade(e.target.value)}/></label>
    <label className="min-w-0">Sexo<select className="mt-1 block h-8 w-full min-w-0 rounded border bg-background p-1" value={sexo} disabled={salvando} onChange={e=>setSexo(e.target.value)}><option value="">Selecione</option><option value="Masculino">M</option><option value="Feminino">F</option></select></label>
    <button type="button" className="h-8 whitespace-nowrap rounded border px-2" disabled={salvando} onClick={()=>setAberto(false)}>Cancelar</button>
    <button type="button" className="h-8 whitespace-nowrap rounded bg-primary px-2 text-primary-foreground" disabled={salvando} onClick={salvar}>{salvando?'Salvando…':'Salvar'}</button>
   </div>
   <p className="font-normal">Confira o sexo e os dados de identificação. Creatinina: {origemCreat.valor!==null?creat+(origemCreat.unidadeAssumida?' mg/dL (unidade assumida)':''):'não registrada'}</p>
   {!positivo(creat)&&<button type="button" className="underline text-primary" disabled={salvando} onClick={()=>{setAberto(false);onLaboratorio()}}>Preencher creatinina no laboratório</button>}
   {aviso&&<p role="status">{aviso}</p>}
  </div>}
  {!aberto&&aviso&&<span role="status" className="ml-2">{aviso}</span>}
 </div>
}

