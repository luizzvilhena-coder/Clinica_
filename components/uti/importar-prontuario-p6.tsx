'use client'
import { useMemo, useState } from 'react'
import { ANTIBIOTICOS, type Atb, type LeitoState } from '@/lib/uti'
import type { SectionProps } from './types'

type Candidate = {
  id: string
  campo: string
  destino: string
  valor: string
  evidencia: string
  confianca: 'alta' | 'media' | 'baixa'
  incluir: boolean
  modo: 'substituir' | 'acrescentar'
  data?: string
  dataRetirada?: string
  local?: string
}
const DESTINOS = [
  ['semDestino','Sem destino — deixar sem aplicar'],
  ['nomeCompleto','Nome completo'],
  ['prontuario','Prontuário'],
  ['sexo','Sexo'],
  ['idade','Idade'],
  ['peso','Peso'],
  ['dataNascimento','Data de nascimento'],
  ['admissaoHospital','Admissão hospitalar'],
  ['admissaoSetor','Admissão no setor'],
  ['diag','Diagnóstico principal'],
  ['diagSecundaria','Diagnóstico secundário'],
  ['cid','CID'],
  ['dataIctus','Data do ictus'],
  ['antecedentes','Antecedentes'],
  ['alergias','Alergias'],
  ['hdaP6','HDA'],
  ['admissaoRascunhoP6','Admissão — texto em rascunho'],
  ['evolucaoRascunhoP6','Evolução de hoje — texto em rascunho'],
  ['exameFisicoP6','Exame físico'],
  ['outrosLaboratorios','Laboratório corrido'],
  ['exameImagemP6','Exame de imagem'],
  ['culturasP6','Cultura'],
  ['tevTxt','Profilaxia TEV'],
  ['lamgTxt','Profilaxia LAMG'],
  ['atbAtualP6','Antibiótico atual'],
  ['atbPrevioP6','Antibiótico prévio'],
  ['dispositivoAtivoP6','Dispositivo ativo'],
  ['dispositivoRetiradoP6','Dispositivo retirado'],
  ['dietaVia','Via da dieta'],
  ['dietaTipo','Tipo de dieta'],
  ['dietaVazao','Vazão da dieta'],
  ['hidroVia','Via da hidratação'],
  ['hidroSol','Solução de hidratação'],
  ['fc','Frequência cardíaca'],
  ['pa','Pressão arterial'],
  ['fr','Frequência respiratória'],
  ['spo2','Saturação'],
  ['temp','Temperatura'],
  ['glicemiaValor','Glicemia'],
  ['balanco','Balanço hídrico'],
  ['prescManualP6','Prescrição — item em texto'],
  ['pendOutrasTexto','Pendência — texto'],
  ['condutasP6','Conduta'],
] as const
const labels = Object.fromEntries(DESTINOS) as Record<string,string>
const KEYS = new Set(DESTINOS.map(([key])=>key))
const CAMPOS_TEXTO = new Set(['antecedentes','alergias','hdaP6','admissaoRascunhoP6','evolucaoRascunhoP6','outrosLaboratorios','pendOutrasTexto'])
const DATE_TARGETS = new Set(['dataNascimento','admissaoHospital','admissaoSetor','dataIctus'])
function norm(v:string) { return v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR') }
function isoDate(raw?:string) {
  if (!raw) return ''
  const value=raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const m=value.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/)
  if (!m) return ''
  let year=Number(m[3]); if (year<100) year += year>=50?1900:2000
  const month=Number(m[2]), day=Number(m[1])
  const d=new Date(year,month-1,day)
  return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day?year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0'):''
}
function textDate(raw:string) {
  const m=raw.match(/(?:in[ií]cio|admiss[aã]o|coleta|implante|retirada|data)?[^\n]{0,36}\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})\b/i)
  return isoDate(m?.[1])
}
function formatAtb(raw:string, data?:string):Atb {
  const text=raw.trim()
  const found=[...ANTIBIOTICOS].sort((a,b)=>b.length-a.length).find(name=>norm(text).includes(norm(name)))
  const nomeBase=found||text
  const dose=found?text.slice(text.toLocaleLowerCase('pt-BR').indexOf(found.toLocaleLowerCase('pt-BR'))+found.length).trim().replace(/^[\s:—–-]+/,''):''
  const intervalo=dose.match(/\b(4\/4|6\/6|8\/8|12\/12|18\/18|24\/24|36\/36|48\/48|72\/72)\s*h\b/i)?.[0]?.toUpperCase()||''
  const inicio=data||textDate(text)
  const sufixo=dose.replace(/\s*\(?\s*(?:in[ií]cio\s*:?\s*)?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\s*\)?/ig,'').replace(/\b(?:4\/4|6\/6|8\/8|12\/12|18\/18|24\/24|36\/36|48\/48|72\/72)\s*h\b/ig,'').trim()
  return {nome:sufixo?nomeBase+' — '+sufixo:nomeBase,data:inicio,conc:'',vazao:'',aprazamento:intervalo}
}
function appendText(current:string, value:string, modo:string) {
  if (modo==='acrescentar'&&current.trim()) return current.trim()+'\n\n'+value.trim()
  return value.trim()
}
function currentValue(s:LeitoState, key:string) {
  const st=s as LeitoState&Record<string,any>
  if (key==='atbAtualP6') return (s.atbs||[]).filter(x=>x.nome).map(x=>x.nome).join(' · ')
  if (key==='atbPrevioP6') return (s.atbsPrev||[]).filter(x=>x.nome).map(x=>x.nome).join(' · ')
  if (key==='prescManualP6') return (s.prescManual||[]).filter(Boolean).join(' · ')
  if (key==='exameImagemP6') return (s.examesImagem||[]).map(x=>x.tipo+': '+x.laudo).join(' · ')
  if (key==='culturasP6') return (s.outrasCulturas||[]).map(x=>x.texto).filter(Boolean).join(' · ')
  if (key==='dispositivoAtivoP6'||key==='dispositivoRetiradoP6') return (s.p6Integracoes?.dispositivos||[]).filter(x=>key==='dispositivoRetiradoP6'?!!x.retirado:!x.retirado).map(x=>x.nome).join(' · ')
  if (key==='condutasP6') return (s.condutas||[]).filter(Boolean).join(' · ')
  return String(st[key]??'')
}
function mergeAtbs(list:Atb[], raw:string, data?:string) {
  const lower=raw.toLocaleLowerCase('pt-BR')
  const hits=[...ANTIBIOTICOS].sort((a,b)=>b.length-a.length).flatMap(name=>{const at=lower.indexOf(name.toLocaleLowerCase('pt-BR'));return at<0?[]:[{name,at}] }).sort((a,b)=>a.at-b.at)
  const starts=hits.filter((item,index)=>hits.findIndex(other=>other.at===item.at)===index)
  const candidates=starts.length>1?starts.map((item,index)=>raw.slice(item.at,starts[index+1]?.at??raw.length).trim()).filter(Boolean):raw.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean)
  const added=candidates.map(x=>formatAtb(x,data))
  const out=[...list.filter(x=>x.nome)]
  for(const item of added)if(!out.some(old=>norm(old.nome)===norm(item.nome)&&old.data===item.data))out.push(item)
  return out.length?out:[{nome:'',data:'',conc:'',vazao:''}]
}
function applyRows(prev:LeitoState, rows:Candidate[]) {
  const next={...prev} as LeitoState&Record<string,any>
  const selected=rows.filter(x=>x.incluir&&x.destino!=='semDestino'&&x.valor.trim())
  const textosSubstituidos=new Set<string>()
  for (const row of selected) {
    const key=row.destino, value=row.valor.trim(), date=isoDate(row.data)||textDate(value)
    if (DATE_TARGETS.has(key)) { next[key]=isoDate(value)||date; continue }
    if (key==='sexo') { const sx=norm(value); next.sexo=/^(m|masculino|homem)$/.test(sx)?'Masculino':/^(f|feminino|mulher)$/.test(sx)?'Feminino':value; continue }
    if (key==='hidroVia') { const via=norm(value); next.hidroVia=/mista|ambas|oral.*venosa|venosa.*oral/.test(via)?'ambas':/venosa|endovenosa|intravenosa|ev|iv/.test(via)?'venosa':/oral|gavagem|sonda|sng|sne/.test(via)?'oral_gavagem':value; continue }
    if (key==='atbAtualP6'||key==='atbPrevioP6') {
      if(key==='atbAtualP6') next.atbs=mergeAtbs(next.atbs||[],value,date)
      else next.atbsPrev=mergeAtbs(next.atbsPrev||[],value,date)
      if(key==='atbAtualP6')next.atbSim=true;else next.atbPrevSim=true
      continue
    }
    if (key==='tevTxt') { next.tevTxt=value; next.tevSim=true; continue }
    if (key==='lamgTxt') { next.lamgTxt=value; next.lamgSim=true; continue }
    if (key==='exameImagemP6') {
      const atuais=next.examesImagem||[]; if(!atuais.some((x:any)=>x.data===date&&norm(x.laudo)===norm(value)))next.examesImagem=[...atuais,{id:crypto.randomUUID(),tipo:(value.match(/\b(RX|TC|TOMOGRAFIA|ULTRASSOM|USG|RESSONÂNCIA|RM)\b/i)?.[0]||'Exame importado'),data:date,laudo:value,solicitado:false}]
      continue
    }
    if (key==='culturasP6') { const atuais=(next.outrasCulturas||[]).filter(x=>x.texto); if(!atuais.some(x=>x.data===date&&norm(x.texto)===norm(value)))next.outrasCulturas=[...atuais,{texto:value,data:date}]; continue }
    if (key==='dispositivoAtivoP6'||key==='dispositivoRetiradoP6') {
      const old=next.p6Integracoes||{}, list=old.dispositivos||[]
      const retirada=key==='dispositivoRetiradoP6'?(isoDate(row.dataRetirada)||date||''):undefined
      if(!list.some((x:any)=>norm(x.nome)===norm(value)&&x.data===date&&(x.retirado||'')===(retirada||'')))next.p6Integracoes={...old,dispositivos:[...list,{id:crypto.randomUUID(),nome:value,data:date,local:row.local||'',debito:'',aspecto:'',revisao:'',justificativa:'',...(retirada?{retirado:retirada}:{})}] }
      continue
    }
    if (key==='prescManualP6') { const items=value.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean); const atuais=(next.prescManual||[]).filter(Boolean); next.prescManual=[...atuais,...items.filter(x=>!atuais.some(y=>norm(x)===norm(y))),'']; continue }
    if (key==='condutasP6') { const items=value.split(/[\n;]+/).map(x=>x.trim()).filter(Boolean); const atuais=(next.condutas||[]).filter(Boolean); next.condutas=[...atuais,...items.filter(x=>!atuais.some(y=>norm(x)===norm(y))),'']; continue }
    if (key==='exameFisicoP6') {
      const old=next.examesFisicosP6||[]
      next.examesFisicosP6=[...old,{id:crypto.randomUUID(),data:date,geral:value,neurologico:'',cardiovascular:'',respiratorio:'',abdominal:'',geniturinario:'',extremidades:''}]
      continue
    }
    if (!KEYS.has(key)) continue
    const dest=key
    const oldValue=String(next[dest]??'')
    const modoEfetivo=CAMPOS_TEXTO.has(dest)&&textosSubstituidos.has(dest)?'acrescentar':row.modo
    next[dest]=appendText(oldValue,value,modoEfetivo)
    if(CAMPOS_TEXTO.has(dest))textosSubstituidos.add(dest)
  }
  const nasc=String(next.dataNascimento||'')
  if (nasc&&/^\d{4}-\d{2}-\d{2}$/.test(nasc)) {
    const [y,m,d]=nasc.split('-').map(Number), birth=new Date(y,m-1,d), today=new Date()
    if(birth.getFullYear()===y&&birth.getMonth()===m-1&&birth.getDate()===d&&birth<=today){
      let age=today.getFullYear()-y
      if(today.getMonth()<m-1||(today.getMonth()===m-1&&today.getDate()<d))age--
      next.idade=String(age)
    }
  }
  return next as LeitoState
}
export function ImportarProntuarioP6({s,update}:Pick<SectionProps,'s'|'update'>) {
  const [texto,setTexto]=useState('')
  const [rows,setRows]=useState<Candidate[]>([])
  const [busy,setBusy]=useState(false)
  const [erro,setErro]=useState('')
  const [aviso,setAviso]=useState('')
  const [aberto,setAberto]=useState(false)
  const pendentes=useMemo(()=>rows.filter(x=>x.incluir&&x.destino==='semDestino').length,[rows])
  const selected=useMemo(()=>rows.filter(x=>x.incluir&&x.destino!=='semDestino'&&x.valor.trim()).length,[rows])
  function patch(id:string,patch:Partial<Candidate>) { setRows(prev=>prev.map(row=>row.id===id?{...row,...patch}:row)) }
  async function interpretar() {
    setErro('');setAviso('');setRows([])
    if(!texto.trim()){setErro('Cole o texto do prontuário antes de interpretar.');return}
    setBusy(true)
    try{
      const response=await fetch('/api/importar-prontuario-p6',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto})})
      const json=await response.json().catch(()=>({}))
      if(!response.ok)throw new Error(json.error||'Não foi possível interpretar o prontuário.')
      const parsed=(Array.isArray(json.sugestoes)?json.sugestoes:[]).map((item:any,index:number)=>{
        const campo=String(item.campo||'naoClassificado')
        const target=KEYS.has(campo)?campo:'semDestino'
        return {id:String(item.id||('sugestao-'+index)),campo:labels[campo]||'Trecho para revisar',destino:target,valor:String(item.valor||''),evidencia:String(item.evidencia||''),confianca:['alta','media','baixa'].includes(item.confianca)?item.confianca:'baixa',incluir:target!=='semDestino',modo:'substituir',data:String(item.data||''),dataRetirada:String(item.dataRetirada||''),local:String(item.local||'')} as Candidate
      }).filter((item:Candidate)=>item.valor.trim())
      const unknown=(Array.isArray(json.trechosNaoClassificados)?json.trechosNaoClassificados:[]).slice(0,15).map((item:any,index:number)=>({id:'trecho-'+index,campo:'Trecho não classificado',destino:'semDestino',valor:String(typeof item==='string'?item:item.texto||''),evidencia:String(typeof item==='string'?item:item.evidencia||''),confianca:'baixa',incluir:false,modo:'acrescentar'} as Candidate)).filter((item:Candidate)=>item.valor.trim())
      const all=[...parsed,...unknown]
      if(!all.length){
        setRows([{id:'texto-integral',campo:'Texto integral sem trechos reconhecidos',destino:'semDestino',valor:texto,evidencia:texto.slice(0,320),confianca:'baixa',incluir:false,modo:'acrescentar'}])
        setAviso('A interpretação não identificou campos com segurança. O texto continua disponível abaixo para você escolher um destino manualmente; nada foi aplicado.')
      }else{
        setRows(all)
        setAviso(parsed.length?'Revise cada sugestão, corrija o destino e confirme para preencher o leito.':'Não encontrei campos para preencher automaticamente; os trechos abaixo podem ser atribuídos manualmente.')
      }
    }catch(e){setErro(e instanceof Error?e.message:'Falha ao interpretar o prontuário. Nada foi aplicado.')}
    finally{setBusy(false)}
  }
  function confirmar() {
    const valid=rows.filter(x=>x.incluir&&x.destino!=='semDestino'&&x.valor.trim())
    const invalidDate=valid.find(x=>DATE_TARGETS.has(x.destino)&&!isoDate(x.valor))
    if(invalidDate){setErro('Revise a data de '+(labels[invalidDate.destino]||invalidDate.destino)+'. Use AAAA-MM-DD ou mude o destino; nada foi aplicado.');return}
    if(!valid.length){setErro('Selecione ao menos uma sugestão com destino definido.');return}
    update(prev=>applyRows(prev,rows))
    setAviso(valid.length+' sugestão(ões) aplicada(s) ao leito. A sincronização automática foi iniciada.')
    setErro('')
    setRows([])
  }
  return <details open={aberto} onToggle={e=>setAberto(e.currentTarget.open)} className="rounded border p-2">
    <summary className="cursor-pointer text-xs font-semibold">Importar prontuário completo — texto corrido</summary>
    <div className="mt-2 space-y-2">
      <p className="text-xs text-muted-foreground">Cole a história completa. O serviço de IA configurado no P6 vai sugerir identificação e informações clínicas; nada entra no leito até você revisar e confirmar. O texto é enviado para esse serviço para interpretação.</p>
      <textarea aria-label="Texto completo do prontuário" rows={6} value={texto} onChange={e=>{setTexto(e.target.value);setRows([]);setAviso('');setErro('')}} placeholder="Cole aqui o prontuário, evolução ou passagem de plantão..." className="w-full rounded border bg-background p-2 text-xs"/>
      <button type="button" disabled={busy||!texto.trim()} className="rounded bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-40" onClick={interpretar}>{busy?'Interpretando prontuário…':'Interpretar prontuário completo'}</button>
      {!!erro&&<p role="alert" className="rounded border border-red-500/50 bg-red-500/10 p-2 text-xs text-red-700">{erro}</p>}
      {!!aviso&&<p role="status" className="rounded border border-primary/30 bg-primary/5 p-2 text-xs">{aviso}</p>}
      {rows.length>0&&<div className="space-y-2">
        <div className="rounded border bg-muted/40 p-2 text-xs"><b>{rows.length} sugestão(ões)</b> · {selected} pronta(s) para aplicar{pendentes ? ' · '+pendentes+' sem destino' : ''}. Para cada uma, confira o trecho de origem, o valor e o campo.</div>
        {rows.map(row=><div key={row.id} className="space-y-1.5 rounded border bg-card p-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2"><b>{row.campo}</b><label className="flex items-center gap-1"><input type="checkbox" checked={row.incluir} onChange={e=>patch(row.id,{incluir:e.target.checked})}/> Incluir</label></div>
          {row.evidencia&&<p className="rounded bg-muted p-1.5 text-muted-foreground"><b>Trecho encontrado:</b> {row.evidencia}</p>}
          <label className="block">Destino<select className="mt-1 w-full rounded border bg-background p-2" value={row.destino} onChange={e=>patch(row.id,{destino:e.target.value,modo:'substituir',incluir:e.target.value==='semDestino'?row.incluir:true})}>{DESTINOS.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          <label className="block">Valor para preencher<textarea rows={row.valor.length>180?4:2} className="mt-1 w-full rounded border bg-background p-2" value={row.valor} onChange={e=>patch(row.id,{valor:e.target.value})}/></label>
          {(row.destino==='exameImagemP6'||row.destino==='culturasP6'||row.destino==='dispositivoAtivoP6'||row.destino==='dispositivoRetiradoP6'||row.destino==='atbAtualP6'||row.destino==='atbPrevioP6')&&<div className="grid grid-cols-2 gap-2">
            <label>Data explícita<input type="date" className="mt-1 w-full rounded border bg-background p-1.5" value={isoDate(row.data)||''} onChange={e=>patch(row.id,{data:e.target.value})}/></label>
            {(row.destino==='dispositivoAtivoP6'||row.destino==='dispositivoRetiradoP6')&&<label>Local/lado<input className="mt-1 w-full rounded border bg-background p-1.5" value={row.local||''} onChange={e=>patch(row.id,{local:e.target.value})}/></label>}
            {row.destino==='dispositivoRetiradoP6'&&<label>Data da retirada<input type="date" className="mt-1 w-full rounded border bg-background p-1.5" value={isoDate(row.dataRetirada)||''} onChange={e=>patch(row.id,{dataRetirada:e.target.value})}/></label>}
          </div>}
          {row.destino!=='semDestino'&&currentValue(s,row.destino).trim()&&<p className="text-amber-700">O destino já contém: {currentValue(s,row.destino).slice(0,180)}{currentValue(s,row.destino).length>180?'…':''}</p>}
          {CAMPOS_TEXTO.has(row.destino)&&<label className="flex items-center gap-1">Se já houver conteúdo<select className="rounded border bg-background p-1" value={row.modo} onChange={e=>patch(row.id,{modo:e.target.value as Candidate['modo']})}><option value="acrescentar">acrescentar</option><option value="substituir">substituir</option></select></label>}
          <span className="text-muted-foreground">Confiança estimada: {row.confianca}. Confira os dados antes de confirmar.</span>
        </div>)}
        <button type="button" disabled={!selected||pendentes>0} className="rounded bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-40" onClick={confirmar}>Confirmar e preencher leito</button>
      </div>}
    </div>
  </details>
}
