'use client'
import {useState} from 'react'
import {apresentacoesParaMedicamento} from '@/lib/medication-presentations'
import {NOMES_INFUSAO_P6,editarVolumePreparoP6,selecionarEmbalagemInfusaoP6} from '@/lib/prescricao-infusoes-p6'
import {
 PREPAROS,concentracaoPreparo,concentracaoArmazenada,concentracaoDigitadaArmazenada,
 padraoInfusao,numeroInfusao,diluentePadraoInfusao,type PreparoInfusao
} from '@/lib/preparos-infusao'

type Unidade=PreparoInfusao['unidade']
type Valor={preparo?:PreparoInfusao;conc?:string}
type Edicao={texto:string;unidade:Unidade}

export function PreparoMedicacao({droga,valor,onChange,sedacao=false}:{droga:string;valor:Valor;sedacao?:boolean;onChange:(v:{preparo?:PreparoInfusao;conc:string})=>void}){
 const [edicao,setEdicao]=useState<Edicao|null>(null)
 const [aviso,setAviso]=useState('')
 const preparo=valor.preparo
 const embalagens=apresentacoesParaMedicamento(NOMES_INFUSAO_P6[droga]||droga)?.opcoes||[]
 const volumeFinal=preparo?(preparo.volumeFinalMl?numeroInfusao(preparo.volumeFinalMl):numeroInfusao(preparo.medicamentoMl)+numeroInfusao(preparo.diluenteMl)):NaN
 const diluente=preparo&&/conforme protocolo|\bou\b/i.test(preparo.diluente)?diluentePadraoInfusao(droga):preparo?.diluente.split(' · ')[0]||''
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
   const proximo=campo==='medicamentoMl'||campo==='diluenteMl'?editarVolumePreparoP6(preparo,campo,v):{...preparo,[campo]:v}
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
 return <div className={"space-y-1.5 rounded border bg-background/70 p-2 text-xs"+(sedacao?" p6-preparo-sedacao":"")}>
  <div className={sedacao&&preparo?"p6-preparo-sedacao-campos":"grid grid-cols-2 gap-1.5 [&>*]:min-w-0"}>
   {preparo&&<label className="col-span-full p-1">Embalagem disponível<select aria-label="Embalagem da infusão" className={campo} value={preparo.embalagem||''} onChange={e=>{const p=selecionarEmbalagemInfusaoP6(preparo,e.target.value);setEdicao(null);onChange({preparo:p,conc:concentracaoArmazenada(droga,p)})}}><option value="">Selecionar para calcular ampolas/frasco</option>{preparo.embalagem&&!embalagens.includes(preparo.embalagem)&&<option>{preparo.embalagem}</option>}{embalagens.map(e=><option key={e} value={e}>{e}</option>)}</select></label>}
   {preparo&&([['medicamentoMl','Medicação [mL]'],['diluenteMl','Diluente [mL]']] as const).map(([k,label])=><label key={k} className="p-1">{label}<input aria-label={label} type="number" min="0" step="any" className={campo} value={preparo[k]} onChange={e=>mudar(k,e.target.value)}/></label>)}
   {preparo&&<label className="p-1">Volume final [mL]<input aria-label="Volume final da infusão [mL]" type="number" min="0" step="any" className={campo} value={Number.isFinite(volumeFinal)?volumeFinal:''} onChange={e=>{const p=editarVolumePreparoP6(preparo,'volumeFinalMl',e.target.value);setEdicao(null);onChange({preparo:p,conc:concentracaoArmazenada(droga,p)})}}/></label>}
   {preparo&&<label className="p-1">Soro / diluente<select aria-label="Soro ou diluente da infusão" className={campo} value={diluente} onChange={e=>mudar('diluente',e.target.value)}><option value="">Selecionar diluente</option>{diluente&&!['SF 0,9%','SG 5%','SG 10%','Ringer lactato','Água para injetáveis','Sem diluição'].includes(diluente)&&<option>{diluente}</option>}{['SF 0,9%','SG 5%','SG 10%','Ringer lactato','Água para injetáveis','Sem diluição'].map(d=><option key={d}>{d}</option>)}</select></label>}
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
  {preparo&&<p className="text-[10px] text-muted-foreground">Ao alterar a medicação, o diluente completa o volume final informado. O preparo segue para a prescrição. Confira a compatibilidade do soro escolhido.</p>}
  {preparo&&calculada===null&&<p className="text-[10px] text-amber-700 dark:text-amber-300">Concentração não calculada: confira apresentação e volumes.</p>}
  <div className="flex flex-wrap items-center justify-end gap-2" data-p6-acoes="linha">
   {preparo&&<button type="button" className="rounded border px-2 py-1 text-[11px] font-semibold" onClick={manual} data-p6-acao="secundaria">Informar concentração manualmente</button>}
   {(Boolean(PREPAROS[droga])||droga==='noradrenalina')&&<button type="button" className="rounded border border-violet-500 bg-violet-50 px-2 py-1 text-[11px] font-bold text-violet-950 dark:bg-violet-950 dark:text-violet-100" onClick={aplicarPadrao} data-p6-acao="secundaria">{preparo?'Restaurar preparo padrão':'Usar preparo padrão'}</button>}
  </div>
  {aviso&&<p role="status" className="text-[10px] font-medium text-violet-900 dark:text-violet-200">{aviso}</p>}
 </div>
}

