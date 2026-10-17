'use client'
import {useRef,useState} from 'react'
import {usePremium} from './premium-access'
import type {SectionProps} from './types'
import {classificarFC,classificarPA,ANTIBIOTICOS,prescricaoSemDuplicatas,extrairInfusoesPrescricao} from '@/lib/uti'
type Tipo='identificacao'|'prescricao'|'controles'|'ventilador'
type TerapiaFoto={tipo:'tev'|'lamg'|'dva'|'sedo';nome:string;texto:string;conc?:string;vazao?:string;confirmado?:boolean}
type Extraido={terapias?:TerapiaFoto[];campos:Record<string,string>;itens?:string[];observacoes?:string[];fcAfericoes?:number[];paAfericoes?:Array<{pas:number;pad:number}>}
const defs:Record<Tipo,{title:string;fields:Record<string,string>}>={
 identificacao:{title:'Identificação',fields:{nomeCompleto:'Nome completo',idade:'Idade (anos)',dataNascimento:'DN / Nascimento (AAAA-MM-DD)',admissaoHospital:'DIH / Internação hospitalar (AAAA-MM-DD)',admissaoSetor:'Admissão no setor (AAAA-MM-DD)',prontuario:'Prontuário',diag:'Diagnóstico / HD / história e procedimentos',dataIctus:'Data do ictus (AAAA-MM-DD)',antecedentes:'Antecedentes (AMP)',alergias:'Alergias'}},
 prescricao:{title:'Prescrição',fields:{dietaVia:'Via da dieta',dietaTipo:'Tipo de dieta',dietaVazao:'Dieta (mL/h)',hidroVia:'Hidratação (venosa / oral_gavagem / ambas)',hidroOralSol:'Solução oral / gavagem',hidroOralDoseMl:'Volume oral por dose (mL)',hidroOralIntervaloH:'Intervalo oral (h)',hidroVenosaSol:'Solução venosa',hidroVenosaVol:'Volume venoso (mL/24h)',hidroVenosaMlH:'Vazão venosa (mL/h)',hidroSol:'Solução',hidroDoseMl:'Volume por administração (mL)',hidroIntervaloH:'Intervalo (horas)',hidroVol:'Volume de hidratação (mL/24h)',hidroMlH:'Vazão da hidratação (mL/h)',limiteHidrico24h:'Limite hídrico (mL/24h)',metaBalanco24h:'Meta máxima de BH (mL)',restricaoHidrica:'Restrição hídrica explícita (sim)'}},
 controles:{title:'Controles e balanço',fields:{temp:'Temperatura (°C)',glicemiaValor:'Glicemia (mg/dL)',svdDebito:'Diurese (mL)',balanco:'Balanço hídrico (mL)',ingestaHidrica24h:'Ingesta real (mL/24h)'}},
 ventilador:{title:'Ventilador mecânico',fields:{vmModo:'Modo (PSV, VCV ou PCV)',vmParams:'Parâmetros com unidades e indicação de ajustado/monitorado'}}
}
function FotoClinicaImpl({tipo,s,set,update}:SectionProps&{tipo:Tipo}){
 const file=useRef<HTMLInputElement>(null)
 const gallery=useRef<HTMLInputElement>(null)
 const [dados,setDados]=useState<Extraido|null>(null),[busy,setBusy]=useState(false),[erro,setErro]=useState('')
 const cfg=defs[tipo]
 async function capturar(files?:FileList|null){if(!files?.length)return;setBusy(true);setErro('');setDados(null)
 try{const fotos=Array.from(files);if(fotos.length>6)throw Error('Máximo de 6 fotos por leitura.')
 const b64=await Promise.all(fotos.map(f=>new Promise<string>((resolve,reject)=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>8*1024*1024){reject(Error('Cada foto deve ser JPEG, PNG ou WebP de até 8 MB.'));return}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Falha ao ler foto'));reader.readAsDataURL(f)})))
 const response=await fetch('/api/foto-clinica',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo,imagens:b64})})
 const json=await response.json()
 if(!response.ok)throw Error(json.error||'Falha ao interpretar foto')
 setDados({terapias:(json.terapias||[]).map((x:TerapiaFoto)=>({...x,confirmado:true})),campos:json.campos||{},itens:json.itens||[],observacoes:json.observacoes||[],fcAfericoes:json.fcAfericoes||[],paAfericoes:json.paAfericoes||[]})
 }catch(e){setErro(e instanceof Error?e.message:'Falha ao interpretar foto')}finally{setBusy(false);if(file.current)file.current.value='';if(gallery.current)gallery.current.value=''}}
 function salvar(){if(!dados)return
 const patch:Record<string,string>={}
 for(const [k,v] of Object.entries(dados.campos)){if(k in cfg.fields&&v.trim())patch[k]=v.trim()}
 if(tipo==='identificacao'&&patch.dataNascimento&&/^\d{4}-\d{2}-\d{2}$/.test(patch.dataNascimento)){const dt=new Date(patch.dataNascimento+'T12:00:00');if(!Number.isNaN(dt.getTime())){const now=new Date();let age=now.getFullYear()-dt.getFullYear();if(now.getMonth()<dt.getMonth()||(now.getMonth()===dt.getMonth()&&now.getDate()<dt.getDate()))age--;patch.idade=String(age)}}
 if(tipo==='ventilador'&&patch.vmModo&&!['PSV','VCV','PCV'].includes(patch.vmModo.toUpperCase())){setErro('Modo não reconhecido.');return}
 if(tipo==='ventilador'&&patch.vmModo)patch.vmModo=patch.vmModo.toUpperCase()
 if(tipo==='prescricao'){
  const itens=prescricaoSemDuplicatas((dados.itens||[]).map(x=>x.trim()).filter(Boolean))
  const terapias=(dados.terapias||[]).filter(x=>x.confirmado)
  if(patch.hidroVia&&!['venosa','oral_gavagem','ambas'].includes(patch.hidroVia)){setErro('Via de hidratação inválida.');return}
  if(!patch.hidroVia&&patch.hidroSol&&/agua/i.test(patch.hidroSol))patch.hidroVia='oral_gavagem'
  if(!patch.hidroVia&&patch.hidroSol&&/ringer|albumina|sf |sg |salina/i.test(patch.hidroSol))patch.hidroVia='venosa'
  if(patch.hidroVia==='ambas'){if(patch.hidroSol&&/agua/i.test(patch.hidroSol)&&!patch.hidroOralSol)patch.hidroOralSol=patch.hidroSol;if(patch.hidroSol&&/ringer|sf |sg |salina/i.test(patch.hidroSol)&&!patch.hidroVenosaSol)patch.hidroVenosaSol=patch.hidroSol;delete patch.hidroSol;delete patch.hidroDoseMl;delete patch.hidroIntervaloH;delete patch.hidroMlH;delete patch.hidroVol}
  if(patch.hidroSol){const n=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();const v=n(patch.hidroSol);const alias:Record<string,string>={rs:'Ringer Simples (RS)','ringer simples':'Ringer Simples (RS)',rl:'Ringer Lactato (RL)','ringer lactato':'Ringer Lactato (RL)','ringer lactado':'Ringer Lactato (RL)','agua por sng':'Água livre','agua por sne':'Água livre','agua livre':'Água livre','agua':'Água livre','sf 0 9':'SF 0,9%','soro fisiologico':'SF 0,9%'};const choices=patch.hidroVia==='oral_gavagem'?['Água livre','Água filtrada','Solução de reidratação oral','Outra solução oral']:['Ringer Simples (RS)','Ringer Lactato (RL)','SF 0,9%','SF 0,45%','SF 3%','SG 5%','SG 10%','SG 50%','Solução Glicofisiológica','Solução Salina','Albumina 5%','Albumina 20%','Albumina 25%','Outra solução'];const found=alias[v]||choices.find(x=>n(x)===v);if(!found||!choices.includes(found)){setErro('Solução não reconhecida para a via informada. Revise antes de salvar.');return}patch.hidroSol=found}
  const restricao=patch.restricaoHidrica==='sim'||!!patch.limiteHidrico24h
  delete patch.restricaoHidrica
  if(!itens.length&&!Object.keys(patch).length&&!restricao&&!terapias.length){setErro('Nenhum dado confirmado');return}
  update(old=>{
   const normalize=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
   const detected=itens.map(item=>{const n=normalize(item);const atb=[...ANTIBIOTICOS].sort((a,b)=>b.length-a.length).find(name=>{const nameN=normalize(name);return new RegExp('(?:^| )'+nameN.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')+'(?: |$)').test(n)});return {item,atb}})
   const extrairAtb=(item:string,nome:string)=>{
    const detalhes=item.replace(nome,'').replace(/^\s*[-–:]\s*/,'').trim()
    const dataIso=(raw:string)=>{const m=raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:raw}
    const inicio=item.match(/\bD1\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/i)
    const fim=item.match(/\bDF\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})/i)
    const intervalo=item.match(/\b(?:\d{1,2}\s*\/\s*\d{1,2}\s*h?|a cada\s*\d{1,2}\s*h|\d{1,2}:\d{2}(?:\s*[-,]\s*\d{1,2}:\d{2})*)\b/i)?.[0]||''
    const dose=detalhes.match(/\b\d+(?:[,.]\d+)?\s*(?:mg|mcg|g|ui|ampolas?)\b/i)?.[0]||''
    return {nome,data:inicio?dataIso(inicio[1]):'',fim:fim?dataIso(fim[1]):'',conc:dose,vazao:'',aprazamento:intervalo}
   }
   const extraidos=detected.filter(x=>x.atb).map(x=>extrairAtb(x.item,x.atb||''))
   const novosAtbs=extraidos.filter(x=>!old.atbs.some(a=>normalize(a.nome)===normalize(x.nome)))
   const atbsAtualizados=old.atbs.map(a=>{const x=extraidos.find(v=>normalize(v.nome)===normalize(a.nome));return x?{...a,...(!a.data&&x.data?{data:x.data}:{}),...(!a.fim&&x.fim?{fim:x.fim}:{}),...(!a.conc&&x.conc?{conc:x.conc}:{}),...(!a.aprazamento&&x.aprazamento?{aprazamento:x.aprazamento}:{})}:a})
   const textoRinger=itens.find(item=>/\bringer\s+(?:simples|lactato|lactado)\b/i.test(item))
   const ringerSol=textoRinger?(/ringer\s+simples/i.test(textoRinger)?'Ringer Simples (RS)':'Ringer Lactato (RL)'):''
   const taxaRinger=textoRinger?.match(/\b(\d+(?:[.,]\d+)?)\s*ml\s*\/\s*h\b/i)?.[1]||''
   const extraHidro=(!patch.hidroSol&&ringerSol&&(!old.hidroVia||!old.hidroSol))?{hidroVia:'venosa' as const,hidroSol:ringerSol,...(taxaRinger?{hidroMlH:taxaRinger}:{})}:{}
   const teve=terapias.find(x=>x.tipo==='tev'&&/profilax/i.test(x.texto))
   const lamg=terapias.find(x=>x.tipo==='lamg'&&/\b(?:omeprazol|pantoprazol|famotidina)\b/i.test(x.texto))
   const infusoesExtraidas=extrairInfusoesPrescricao(itens)
   const dvas=terapias.filter(x=>x.tipo==='dva')
   const sedativos=terapias.filter(x=>x.tipo==='sedo')
   const dvaPatch={...infusoesExtraidas.dva,...Object.fromEntries(dvas.map(x=>[x.nome,{...(old.dva?.[x.nome]||{conc:'',vazao:''}),...(x.conc?{conc:x.conc}:{}),...(x.vazao?{vazao:x.vazao}:{})}]))}
   const sedoPatch={...infusoesExtraidas.sedo,...Object.fromEntries(sedativos.map(x=>[x.nome,{...(old.sedo?.[x.nome]||{on:false,vazao:'',conc:''}),on:true,...(x.conc?{conc:x.conc}:{}),...(x.vazao?{vazao:x.vazao}:{})}]))}
   const manuais=itens.filter(item=>!detected.some(x=>x.item===item&&x.atb)&&!(textoRinger===item&&!!ringerSol)&&!terapias.some(x=>x.texto===item&&(x.tipo==='dva'||x.tipo==='sedo'||(x.tipo==='tev'&&!!teve)||(x.tipo==='lamg'&&!!lamg)))&&!old.prescManual.some(y=>normalize(y)===normalize(item)))
   return {...old,...extraHidro,...patch,...(teve?{tevSim:true,tevTxt:teve.texto}:{}),...(lamg?{lamgSim:true,lamgTxt:lamg.texto}:{}),...(Object.keys(dvaPatch).length?{dvaSim:true,dva:{...old.dva,...dvaPatch}}:{}),...(Object.keys(sedoPatch).length?{sedoSim:true,sedo:{...old.sedo,...sedoPatch}}:{}),restricaoHidrica:restricao||old.restricaoHidrica,atbSim:old.atbSim,atbs:old.atbs,prescManual:manuais.length?[...prescricaoSemDuplicatas([...old.prescManual.filter(Boolean),...manuais]),'']:old.prescManual}
  })
 }else if(tipo==='controles'){
  const fc=(dados.fcAfericoes||[]).filter(n=>Number.isFinite(n)&&n>=20&&n<=260)
  const pa=(dados.paAfericoes||[]).filter(p=>Number.isFinite(p.pas)&&Number.isFinite(p.pad)&&p.pas>p.pad&&p.pas>=50&&p.pas<=300&&p.pad>=20&&p.pad<=200)
  const fcStatus=classificarFC(fc),paStatus=classificarPA(pa)
  if(!Object.keys(patch).length&&!fcStatus&&!paStatus){setErro('Nenhuma aferição confirmada');return}
  update(old=>({...old,...patch,...(fcStatus?{fcAfericoes:fc,...(!old.fcManual?{fc:fcStatus}:{})}:{}),...(paStatus?{paAfericoes:pa,...(!old.paManual?{pa:paStatus}:{})}:{})}))
 }else {if(tipo==='identificacao'&&!Object.keys(patch).length){setErro('Nenhum campo de identificação encontrado. Nada foi salvo.');return}set(patch as Partial<typeof s>)}
 setDados(null);setErro('Dados enviados ao leito. Confira o salvamento.')
 }
 return <div className="my-2 rounded-lg border border-sky-500/40 p-2 text-xs">
 <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" aria-label={'Fotografar '+cfg.title} onChange={e=>void capturar(e.target.files)}/>
 <input ref={gallery} type="file" accept="image/*" multiple className="hidden" aria-label={'Selecionar imagem da galeria para '+cfg.title} onChange={e=>void capturar(e.target.files)}/>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="rounded-md border border-sky-500/60 bg-sky-500/10 px-3 py-2 font-semibold" onClick={()=>file.current?.click()}>{busy?'Lendo imagem...':'📷 Fotografar '+cfg.title}</button><button type="button" disabled={busy} className="rounded-md border border-sky-500/60 bg-sky-500/10 px-3 py-2 font-semibold" onClick={()=>gallery.current?.click()}>🖼️ Escolher até 6 fotos</button></div>
 {erro&&<p role="status" className="mt-2 text-amber-700 dark:text-amber-300">{erro}</p>}
 {dados&&<div className="mt-2 space-y-2 rounded border bg-background p-2"><b>Conferir antes de salvar — nada foi gravado ainda</b>
 {Object.entries(cfg.fields).map(([k,label])=><label key={k} className="block"><span>{label}</span><input className="mt-1 w-full rounded border bg-background p-2" value={dados.campos[k]||''} onChange={e=>setDados(old=>old?{...old,campos:{...old.campos,[k]:e.target.value}}:old)} placeholder="Não identificado"/></label>)}
 {tipo==='prescricao'&&!!dados.terapias?.length&&<div className="space-y-2 rounded border border-sky-500/40 p-2"><b>Terapias reconhecidas — confirme a indicação clínica antes de preencher</b><p className="text-[11px]">Doses calculadas somente se concentração final, vazão e peso estiverem disponíveis. Anticoagulantes exigem indicação explícita de profilaxia para TEV. Omeprazol, pantoprazol e famotidina podem ser associados à LAMG após sua confirmação; a presença na prescrição não comprova a indicação.</p>{dados.terapias.map((x,i)=><div key={i} className="rounded border p-2"><label className="flex gap-2 items-center"><input type="checkbox" checked={x.confirmado!==false} onChange={e=>setDados(old=>old?{...old,terapias:old.terapias?.map((v,j)=>j===i?{...v,confirmado:e.target.checked}:v)}:old)}/><b>{x.nome}</b> <span>({x.tipo.toUpperCase()})</span></label><textarea className="mt-1 w-full rounded border bg-background p-1" value={x.texto} onChange={e=>setDados(old=>old?{...old,terapias:old.terapias?.map((v,j)=>j===i?{...v,texto:e.target.value}:v)}:old)}/>{(x.tipo==='dva'||x.tipo==='sedo')&&<div className="grid grid-cols-2 gap-1"><label>Concentração final ({x.tipo==='dva'?'mcg/mL ou UI/mL':'mg/mL ou mcg/mL'})<input className="w-full rounded border bg-background p-1" value={x.conc||''} onChange={e=>setDados(old=>old?{...old,terapias:old.terapias?.map((v,j)=>j===i?{...v,conc:e.target.value}:v)}:old)}/></label><label>Vazão (mL/h)<input className="w-full rounded border bg-background p-1" value={x.vazao||''} onChange={e=>setDados(old=>old?{...old,terapias:old.terapias?.map((v,j)=>j===i?{...v,vazao:e.target.value}:v)}:old)}/></label></div>}</div>)}</div>}
 {tipo==='prescricao'&&<div className="space-y-1">{(dados.itens||[]).map((item,i)=><div key={i} className="flex gap-1"><textarea aria-label={'Medicamento '+(i+1)} className="min-w-0 flex-1 rounded border bg-background p-1" value={item} onChange={e=>setDados(old=>old?{...old,itens:old.itens?.map((v,j)=>i===j?e.target.value:v)}:old)}/><button type="button" onClick={()=>setDados(old=>old?{...old,itens:old.itens?.filter((_,j)=>i!==j)}:old)}>Remover</button></div>)}</div>}
 {tipo==='controles'&&<div className="space-y-2 rounded border p-2"><b>Aferições reconhecidas — revisar</b><label className="block">FC (bpm, separadas por vírgula)<input className="w-full rounded border bg-background p-2" value={(dados.fcAfericoes||[]).join(', ')} onChange={e=>setDados(old=>old?{...old,fcAfericoes:e.target.value.split(/[,;\s]+/).filter(Boolean).map(Number).filter(n=>Number.isFinite(n)&&n>0)}:old)}/></label><label className="block">PA (PAS/PAD, separadas por vírgula)<input className="w-full rounded border bg-background p-2" value={(dados.paAfericoes||[]).map(p=>p.pas+'/'+p.pad).join(', ')} onChange={e=>setDados(old=>old?{...old,paAfericoes:e.target.value.split(/[,;]+/).map(v=>v.trim().match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/)).filter((m):m is RegExpMatchArray=>!!m).map(m=>({pas:Number(m[1]),pad:Number(m[2])}))}:old)}/></label><p>FC: {classificarFC(dados.fcAfericoes||[])||'Sem dados'} · PA: {classificarPA(dados.paAfericoes||[])||'Sem dados'}</p></div>}
 {!!dados.observacoes?.length&&<p className="text-amber-700 dark:text-amber-300">Outros dados identificados (não importados automaticamente): {dados.observacoes.join(' · ')}</p>}
 <div className="flex gap-2"><button type="button" className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={salvar}>Confirmar e preencher</button><button type="button" className="rounded border px-3 py-2" onClick={()=>setDados(null)}>Cancelar</button></div>
 </div>}
 </div>
}
export function FotoClinica(props:SectionProps&{tipo:Tipo}){const premium=usePremium();return premium?<FotoClinicaImpl {...props}/>:null}
