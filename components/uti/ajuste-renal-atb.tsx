'use client'

import {createPortal} from 'react-dom'
import {useEffect,useState} from 'react'
import {calcTfg,creatininaClcrP6,type LeitoState} from '@/lib/uti'
import {
  alertas,faixaClcr,identificarAtbRenal,modalidades,opcoesRenais,
  type MedicamentoRenal,type Modalidade,
} from '@/lib/ajuste-renal-atb-p6'

export {identificarAtbRenal}

type Props={medicamento:string;dados:LeitoState;pediatria?:boolean;onClose:()=>void;fixo?:boolean}
const metodos=Object.keys(modalidades) as Modalidade[]
const campo='h-10 min-w-0 w-full rounded-md border bg-background px-2 text-sm font-normal text-foreground'
const aviso='rounded-lg border border-amber-500/50 bg-amber-500/10 p-2 text-amber-900 dark:text-amber-100'
const rotulo='flex min-w-0 flex-col gap-1 font-semibold'

function Consulta({nome,dados}:{nome:MedicamentoRenal;dados:LeitoState}){
  const [modo,setModo]=useState<Modalidade|''>(dados.hdSim?'':'sem')
  const [fonte,setFonte]=useState('')
  const [regime,setRegime]=useState('')
  const [confirmacao,setConfirmacao]=useState('')
  const opcoes=modo?opcoesRenais(nome,modo):[]
  const protocolo=opcoes.length===1?opcoes[0]:opcoes.find(o=>o.fonte.nome===fonte)
  const esquemas=protocolo?.regimes||[]
  const guia=esquemas.length===1?esquemas[0]:esquemas.find(r=>r.titulo===regime)
  const semDialise=modo==='sem'
  const porClcr=semDialise&&guia?.faixas&&!guia.indice
  const cr=porClcr?creatininaClcrP6(dados):null
  const assinatura=JSON.stringify([dados.idade,dados.sexo,dados.peso,cr?.texto,cr?.data])
  const calculo=porClcr&&cr?.valor&&Number(dados.idade)>=18&&/^\d+(?:[.,]\d+)?$/.test(String(dados.peso).trim())?calcTfg(dados):null
  const clcr=calculo!==null&&Number.isFinite(calculo)&&calculo>0&&assinatura===confirmacao?calculo:null
  const faixa=guia?faixaClcr(guia,clcr):null
  const disponiveis=metodos.filter(m=>opcoesRenais(nome,m).length)
  const continua=modo==='cvvh'||modo==='cvvhd'||modo==='cvvhdf'

  return <>
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label className={rotulo}>Modalidade
        <select className={campo} value={modo} onChange={e=>{
          setModo(e.target.value as Modalidade|'')
          setFonte('');setRegime('');setConfirmacao('')
        }}>
          <option value="">Selecione a modalidade</option>
          {metodos.map(m=><option key={m} value={m}>{modalidades[m]}{disponiveis.includes(m)?'':' · sem esquema'}</option>)}
        </select>
      </label>
      <label className={rotulo}>Protocolo ou bula
        <select className={campo} value={protocolo?.fonte.nome||''} disabled={!opcoes.length} onChange={e=>{
          setFonte(e.target.value);setRegime('');setConfirmacao('')
        }}>
          {opcoes.length!==1&&<option value="">{!modo?'Escolha a modalidade':opcoes.length?'Selecione a fonte':'Sem opção para o método'}</option>}
          {opcoes.map(o=><option key={o.fonte.nome} value={o.fonte.nome}>{o.fonte.nome}</option>)}
        </select>
      </label>
      {esquemas.length>1&&<label className={rotulo+' sm:col-span-2'}>Indicação, via ou esquema de base
        <select className={campo} value={regime} onChange={e=>{setRegime(e.target.value);setConfirmacao('')}}>
          <option value="">Selecione o esquema</option>
          {esquemas.map(r=><option key={r.titulo}>{r.titulo}</option>)}
        </select>
      </label>}
    </div>
    {dados.hdSim&&(!modo||semDialise)&&<p className={aviso}>Há registro de diálise no leito. Confirme o método atual antes de consultar.</p>}
    {modo&&!opcoes.length&&<p role="status" className={aviso}>
      Sem esquema verificado para {nome} em {modalidades[modo]}. Não extrapolar de outro método.
      Consulte a farmácia clínica e a nefrologia. Há referências para {disponiveis.map(m=>modalidades[m]).join(', ')}.
    </p>}
    {protocolo&&<div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-primary/5 px-3 py-2">
      <strong>{protocolo.fonte.nome}</strong>
      <a href={protocolo.fonte.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Abrir fonte original ↗</a>
    </div>}
    {guia&&modo&&<>
      {alertas[nome]&&<p className={aviso}>{alertas[nome]}</p>}
      {continua&&<p className={aviso}>Conferir efluente efetivo em mL/kg/h, função residual, filtro e pausas do circuito. Reavaliar a dose a cada mudança.</p>}
      {modo==='pirrt'&&<p className={aviso}>Evidência limitada. Conferir duração, fluxos, frequência e função residual com a nefrologia. Só usar se os parâmetros do protocolo corresponderem à sessão.</p>}
      {modo==='sled'&&<p className={aviso}>Conferir duração real, frequência e fluxos da sessão. Esta referência é para SLED.</p>}
      {modo==='dpac'&&<p className={aviso}>Esquema sistêmico para DPAC. Não extrapolar para diálise peritoneal automatizada ou administração intraperitoneal.</p>}
      {porClcr&&cr&&<div className="space-y-1.5 rounded-lg border p-2">
        <p className="font-semibold">ClCr por Cockcroft–Gault</p>
        <p>{cr.aviso.replace(/; /g,'. ')} {cr.texto&&<strong>{cr.texto}{cr.unidadeAssumida?' mg/dL (unidade presumida)':''}</strong>}</p>
        {calculo!==null&&calculo>0&&Number.isFinite(calculo)?<>
          <p>{dados.idade} anos · {dados.sexo} · {dados.peso} kg</p>
          <label className="flex items-start gap-2 py-1">
            <input type="checkbox" className="size-4 shrink-0" checked={confirmacao===assinatura} onChange={e=>setConfirmacao(e.target.checked?assinatura:'')}/>
            <span>Confirmei função renal estável, ausência de diálise, peso adequado e creatinina atual.</span>
          </label>
          {clcr!==null&&<p className="font-semibold" role="status">ClCr estimado em {clcr.toLocaleString('pt-BR',{maximumSignificantDigits:6})} mL/min. {!faixa&&'Sem faixa inequívoca na fonte. Confirmar antes de usar.'}</p>}
        </>:<p>Sem estimativa. Confira idade, sexo, peso em kg e creatinina. A tabela permanece disponível.</p>}
      </div>}
      <section aria-live="polite" className="overflow-hidden rounded-lg border border-primary/30">
        <div className="bg-primary px-3 py-2 text-primary-foreground">
          <p className="font-bold">{modalidades[modo]}</p>
          <p>{guia.titulo}</p>
        </div>
        {guia.nota&&<p className="bg-amber-500/10 px-3 py-2">{guia.nota}</p>}
        {guia.inicio&&<Linha titulo="Ataque ou dose inicial" texto={guia.inicio}/>}
        {guia.manutencao&&<Linha titulo="Manutenção" texto={guia.manutencao}/>}
        {guia.faixas&&<table className="w-full table-fixed text-left [font:inherit]">
          <thead><tr className="bg-primary/5">
            <th className="w-[36%] p-2"><span>{guia.indice||'ClCr (mL/min)'}</span></th>
            <th className="p-2"><span>Esquema por faixa renal</span></th>
          </tr></thead>
          <tbody>{guia.faixas.map(f=><tr key={f[0]} className={'border-t '+(faixa===f?'bg-primary/15 font-bold':'')}>
            <th scope="row" className="p-2 tabular-nums"><span>{f[0]}</span>{faixa===f&&<span className="block text-primary">Faixa do leito</span>}</th>
            <td className="p-2"><span>{f[1]}</span></td>
          </tr>)}</tbody>
        </table>}
        {guia.indice&&<p className="border-t px-3 py-2">A fonte usa {guia.indice}. O ClCr automático do leito não é usado nesta tabela.</p>}
        {guia.horario&&<Linha titulo="Horário da dose programada" texto={guia.horario}/>}
        {modo==='hd'&&guia.manutencao&&<Linha titulo="Dose suplementar pós-HD" texto={guia.suplemento||'Sem dose extra especificada neste esquema. Não repetir automaticamente a dose programada.'}/>}
        {guia.infusao&&<Linha titulo="Infusão" texto={guia.infusao}/>}
      </section>
    </>}
    <p className="text-[11px] leading-relaxed text-muted-foreground">Referências para adultos, sujeitas à validação da CCIH e da farmácia do serviço. A escolha não altera a prescrição. Não somar esquemas. Confirmar indicação, dose inicial e função renal. Em lesão renal aguda ou em mudança, individualizar a conduta.</p>
  </>
}

function Linha({titulo,texto}:{titulo:string;texto:string}){
  return <div className="space-y-1 border-t px-3 py-2"><h4 className="font-bold text-primary">{titulo}</h4><p>{texto}</p></div>
}

export function AjusteRenalAtbPopup({medicamento,dados,pediatria,onClose,fixo=false}:Props){
  const nome=identificarAtbRenal(medicamento)
  const idade=String(dados.idade??'').trim()
  const [adulto,setAdulto]=useState(false)
  const bloqueado=pediatria||!!idade&&(!/^\d+(?:[,.]\d+)?$/.test(idade)||Number(idade.replace(',','.'))<18)
  useEffect(()=>{
    const esc=(e:KeyboardEvent)=>{
      if(e.key!=='Escape')return
      e.preventDefault();e.stopImmediatePropagation();onClose()
    }
    document.addEventListener('keydown',esc,true)
    return ()=>document.removeEventListener('keydown',esc,true)
  },[onClose])
  const popup=<div className={(fixo?'fixed':'absolute')+' inset-0 z-[15000] flex items-center justify-center bg-black/55 p-2 sm:p-4'} onClick={e=>{e.stopPropagation();onClose()}}>
    <section role="dialog" aria-modal="true" aria-label="Consulta de ajuste renal do antibiótico" onClick={e=>e.stopPropagation()} className="flex max-h-[90%] w-full max-w-2xl flex-col overflow-hidden rounded-xl border bg-card text-foreground shadow-2xl">
      <header className="flex shrink-0 items-start justify-between gap-2 border-b p-3">
        <div className="min-w-0">
          <h2 className="break-words text-sm font-bold">Ajuste renal · {nome||'Antimicrobiano'}</h2>
          {medicamento!==nome&&<p className="mt-1 break-words text-xs text-muted-foreground">{medicamento}</p>}
        </div>
        <button data-p6-x type="button" onClick={onClose} aria-label="Fechar consulta renal" className="shrink-0 rounded-md border px-3 py-1.5 text-lg font-bold text-destructive">×</button>
      </header>
      <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-3 text-xs leading-relaxed">
        {bloqueado?<p className={aviso}>Tabelas adultas bloqueadas. Confira a idade e use a referência pediátrica quando indicada.</p>
          :!nome?<p className={aviso}>Não foi possível identificar um único antimicrobiano. Confira o nome e a apresentação.</p>
          :!idade&&!adulto?<button type="button" className="rounded-md border p-3 font-bold" onClick={()=>setAdulto(true)}>Idade não informada · Confirmo paciente adulto</button>
          :<Consulta key={nome+String(dados.hdSim)} nome={nome} dados={dados}/>}
      </div>
    </section>
  </div>
  return fixo&&typeof document!=='undefined'?createPortal(popup,document.body):popup
}
