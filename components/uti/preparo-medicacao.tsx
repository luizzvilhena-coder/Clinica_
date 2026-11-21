'use client'
import {useState} from 'react'
import {
 PREPAROS,concentracaoPreparo,concentracaoArmazenada,concentracaoDigitadaArmazenada,
 padraoInfusao,numeroInfusao,type PreparoInfusao
} from '@/lib/preparos-infusao'

type Unidade=PreparoInfusao['unidade']
type Valor={preparo?:PreparoInfusao;conc?:string}
type Edicao={texto:string;unidade:Unidade}

export function PreparoMedicacao({droga,valor,onChange}:{droga:string;valor:Valor;onChange:(v:{preparo?:PreparoInfusao;conc:string})=>void}){
 const [edicao,setEdicao]=useState<Edicao|null>(null)
 const [aviso,setAviso]=useState('')
 const preparo=valor.preparo
 const mg=['midazolam','propofol','ketamina','morfina'].includes(droga)
 const unidadePadrao:Unidade=droga==='vasopressina'?'UI/mL':mg?'mg/mL':'mcg/mL'
 const unidadeExibida=edicao?.unidade??preparo?.unidade??unidadePadrao
 const fatorUnidade=unidadeExibida==='mg/mL'&&droga!=='midazolam'?1000:1
 const armazenada=valor.conc?.trim()?numeroInfusao(String(valor.conc))/fatorUnidade:null
 const calculada=preparo?concentracaoPreparo(preparo):armazenada
 const exibida=edicao?edicao.texto:calculada!==null&&Number.isFinite(calculada)?String(Number(calculada.toFixed(6))):''
 const campo='mt-0.5 block min-w-0 w-full rounded border bg-background px-1.5 py-1 text-xs'
 const mudar=(campo:keyof PreparoInfusao,v:string)=>{
   if(!preparo)return
   const proximo={...preparo,[campo]:v}
   setEdicao(null);setAviso('')
   onChange({preparo:proximo,conc:concentracaoArmazenada(droga,proximo)})
 }
 const editarConcentracao=(texto:string)=>{
   const unidade=edicao?.unidade??unidadeExibida
   setEdicao({texto,unidade});setAviso('')
   const convertida=concentracaoDigitadaArmazenada(droga,texto,unidade)
   // Um valor incompleto (p.ex. "0,") fica visível para continuar digitando;
   // não substitui o preparo nem a concentração clínica até se tornar válido.
   if(convertida!==null)onChange({preparo:undefined,conc:convertida})
 }
 const aplicarPadrao=()=>{
   const proximo=padraoInfusao(droga)
   if(!proximo.conc){setAviso('Não há preparo padrão cadastrado para esta medicação.');return}
   onChange(proximo)
   setEdicao(null)
   setAviso('Preparo padrão selecionado. Confira apresentação, concentração e volumes antes do uso.')
 }
 const manual=()=>{
   setEdicao(null);setAviso('')
   onChange({preparo:undefined,conc:valor.conc||concentracaoArmazenada(droga,preparo!)})
 }
 return <div className="space-y-1.5 rounded border bg-background/70 p-2 text-xs">
  <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">
   {preparo&&([['medicamentoMl','Medicação [mL]'],['diluenteMl','Diluente [mL]']] as const).map(([k,label])=><label key={k} className="p-1">{label}<input aria-label={label} type="number" min="0" step="any" className={campo} value={preparo[k]} onChange={e=>mudar(k,e.target.value)}/></label>)}
   {preparo&&<label className="p-1">Apresentação [{preparo.unidade}]<input aria-label={'Apresentação ['+preparo.unidade+']'} type="number" min="0" step="any" className={campo} value={preparo.apresentacao} onChange={e=>mudar('apresentacao',e.target.value)}/></label>}
   <label className={(preparo?'':'col-span-2 ')+'min-w-0 rounded bg-violet-700 p-1 font-semibold text-white'}>
    Concentração final [{unidadeExibida}]
    <input
      aria-label={'Editar concentração final ['+unidadeExibida+']'}
      type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
      className="mt-0.5 block min-w-0 w-full rounded border border-violet-300 bg-white px-1.5 py-1 text-xs font-bold text-violet-950 dark:bg-violet-50 dark:text-violet-950"
      value={exibida}
      onFocus={()=>setEdicao({texto:exibida,unidade:unidadeExibida})}
      onChange={e=>editarConcentracao(e.target.value)}
      onBlur={()=>setEdicao(null)}
    />
   </label>
  </div>
  {preparo&&<p className="text-[10px] text-muted-foreground">{preparo.diluente}</p>}
  {preparo&&calculada===null&&<p className="text-[10px] text-amber-700 dark:text-amber-300">Concentração não calculada: confira apresentação e volumes.</p>}
  <div className="flex flex-wrap items-center gap-2">
   {preparo&&<button type="button" className="rounded border px-2 py-1 text-[11px] font-semibold" onClick={manual}>Informar concentração manualmente</button>}
   {(Boolean(PREPAROS[droga])||droga==='noradrenalina')&&<button type="button" className="rounded border border-violet-500 bg-violet-50 px-2 py-1 text-[11px] font-bold text-violet-950 dark:bg-violet-950 dark:text-violet-100" onClick={aplicarPadrao}>{preparo?'Restaurar preparo padrão':'Usar preparo padrão'}</button>}
  </div>
  {aviso&&<p role="status" className="text-[10px] font-medium text-violet-900 dark:text-violet-200">{aviso}</p>}
 </div>
}
