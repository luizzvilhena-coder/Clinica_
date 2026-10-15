'use client'
import {useRef,useState} from 'react'
import type {SectionProps} from './types'
type Tipo='identificacao'|'prescricao'|'controles'|'ventilador'
type Extraido={campos:Record<string,string>;itens?:string[];observacoes?:string[]}
const defs:Record<Tipo,{title:string;fields:Record<string,string>}>={
 identificacao:{title:'Identificação',fields:{nomeCompleto:'Nome completo',idade:'Idade (anos)',dataNascimento:'DN / Nascimento (AAAA-MM-DD)',admissaoHospital:'DIH / Internação hospitalar (AAAA-MM-DD)',admissaoSetor:'Admissão no setor (AAAA-MM-DD)',prontuario:'Prontuário'}},
 prescricao:{title:'Prescrição',fields:{}},
 controles:{title:'Controles e balanço',fields:{temp:'Temperatura (°C)',glicemiaValor:'Glicemia (mg/dL)',svdDebito:'Diurese (mL)',balanco:'Balanço hídrico (mL)'}},
 ventilador:{title:'Ventilador mecânico',fields:{vmModo:'Modo (PSV, VCV ou PCV)',vmParams:'Parâmetros com unidades e indicação de ajustado/monitorado'}}
}
export function FotoClinica({tipo,s,set,update}:SectionProps&{tipo:Tipo}){
 const file=useRef<HTMLInputElement>(null)
 const gallery=useRef<HTMLInputElement>(null)
 const [dados,setDados]=useState<Extraido|null>(null),[busy,setBusy]=useState(false),[erro,setErro]=useState('')
 const cfg=defs[tipo]
 async function capturar(f?:File){if(!f)return;setBusy(true);setErro('');setDados(null)
 try{if(!f.type.startsWith('image/'))throw Error('Selecione uma foto.')
 if(f.size>8*1024*1024)throw Error('Foto maior que 8 MB. Reduza a resolução.')
 const b64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Falha ao ler foto'));reader.readAsDataURL(f)})
 const response=await fetch('/api/foto-clinica',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipo,imagem:b64})})
 const json=await response.json()
 if(!response.ok)throw Error(json.error||'Falha ao interpretar foto')
 setDados({campos:json.campos||{},itens:json.itens||[],observacoes:json.observacoes||[]})
 }catch(e){setErro(e instanceof Error?e.message:'Falha ao interpretar foto')}finally{setBusy(false);if(file.current)file.current.value='';if(gallery.current)gallery.current.value=''}}
 function salvar(){if(!dados)return
 if(tipo==='prescricao'){const itens=(dados.itens||[]).map(x=>x.trim()).filter(Boolean);if(!itens.length){setErro('Nenhum item confirmado');return}update(old=>({...old,prescManual:[...old.prescManual.filter(Boolean),...itens,'']}))}
 else {const patch:Record<string,string>={};for(const [k,v] of Object.entries(dados.campos)){if(k in cfg.fields&&v.trim())patch[k]=v.trim()}
 if(tipo==='identificacao'&&patch.dataNascimento&&/^\d{4}-\d{2}-\d{2}$/.test(patch.dataNascimento)){const dt=new Date(patch.dataNascimento+'T12:00:00');if(!Number.isNaN(dt.getTime())){const now=new Date();let age=now.getFullYear()-dt.getFullYear();if(now.getMonth()<dt.getMonth()||(now.getMonth()===dt.getMonth()&&now.getDate()<dt.getDate()))age--;patch.idade=String(age)}}
 if(tipo==='ventilador'&&patch.vmModo&&!['PSV','VCV','PCV'].includes(patch.vmModo.toUpperCase())){setErro('Modo não reconhecido. Corrija para PSV, VCV ou PCV.');return}
 if(tipo==='ventilador'&&patch.vmModo)patch.vmModo=patch.vmModo.toUpperCase()

 set(patch as Partial<typeof s>)}
 setDados(null);setErro('Dados conferidos e enviados para o leito. Confira o status Supabase: salvo.')}
 return <div className="my-2 rounded-lg border border-sky-500/40 p-2 text-xs">
 <input ref={file} type="file" accept="image/*" capture="environment" className="hidden" aria-label={'Fotografar '+cfg.title} onChange={e=>void capturar(e.target.files?.[0])}/>
 <input ref={gallery} type="file" accept="image/*" className="hidden" aria-label={'Selecionar imagem da galeria para '+cfg.title} onChange={e=>void capturar(e.target.files?.[0])}/>
 <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} className="rounded-md border border-sky-500/60 bg-sky-500/10 px-3 py-2 font-semibold" onClick={()=>file.current?.click()}>{busy?'Lendo imagem...':'📷 Fotografar '+cfg.title}</button><button type="button" disabled={busy} className="rounded-md border border-sky-500/60 bg-sky-500/10 px-3 py-2 font-semibold" onClick={()=>gallery.current?.click()}>🖼️ Escolher da galeria</button></div>
 {erro&&<p role="status" className="mt-2 text-amber-700 dark:text-amber-300">{erro}</p>}
 {dados&&<div className="mt-2 space-y-2 rounded border bg-background p-2"><b>Conferir antes de salvar — nada foi gravado ainda</b>
 {Object.entries(cfg.fields).map(([k,label])=><label key={k} className="block"><span>{label}</span><input className="mt-1 w-full rounded border bg-background p-2" value={dados.campos[k]||''} onChange={e=>setDados(old=>old?{...old,campos:{...old.campos,[k]:e.target.value}}:old)} placeholder="Não identificado"/></label>)}
 {tipo==='prescricao'&&<div className="space-y-1">{(dados.itens||[]).map((item,i)=><div key={i} className="flex gap-1"><textarea aria-label={'Medicamento '+(i+1)} className="min-w-0 flex-1 rounded border bg-background p-1" value={item} onChange={e=>setDados(old=>old?{...old,itens:old.itens?.map((v,j)=>i===j?e.target.value:v)}:old)}/><button type="button" onClick={()=>setDados(old=>old?{...old,itens:old.itens?.filter((_,j)=>i!==j)}:old)}>Remover</button></div>)}</div>}
 {!!dados.observacoes?.length&&<p className="text-amber-700 dark:text-amber-300">Outros dados identificados (não importados automaticamente): {dados.observacoes.join(' · ')}</p>}
 <div className="flex gap-2"><button type="button" className="rounded bg-primary px-3 py-2 text-primary-foreground" onClick={salvar}>Confirmar e preencher</button><button type="button" className="rounded border px-3 py-2" onClick={()=>setDados(null)}>Cancelar</button></div>
 </div>}
 </div>
}