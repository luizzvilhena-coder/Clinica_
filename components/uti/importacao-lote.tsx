'use client'
import {useRef,useState} from 'react'
import {classificarFC,classificarPA,prescricaoSemDuplicatas,createLeito} from '@/lib/uti'
type Paciente={nomeCompleto:string;prontuario:string;dataNascimento:string;idade:string;diag:string;antecedentes:string;alergias:string;admissaoHospital:string;admissaoSetor:string;observacoes:string;leito:string;selecionado:boolean;leitoDocumento?:string;controles?:Record<string,unknown>;ventilador?:Record<string,unknown>;prescricaoItens?:string[]}
const fields:[keyof Paciente,string][]=[['nomeCompleto','Nome'],['prontuario','Prontuário'],['dataNascimento','Nascimento'],['idade','Idade'],['diag','Diagnóstico'],['antecedentes','Antecedentes'],['alergias','Alergias'],['admissaoHospital','DIH'],['admissaoSetor','Admissão no setor'],['observacoes','Observações / incertezas']]
export function ImportacaoLote({onSaved}:{onSaved:()=>void}){
 const file=useRef<HTMLInputElement>(null)
 const [modo,setModo]=useState<'identificacao'|'clinico'>('identificacao')
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[pacientes,setPacientes]=useState<Paciente[]>([]),[message,setMessage]=useState(''),[saving,setSaving]=useState(false)
 const ler=async(files:FileList|null)=>{if(!files?.length)return;setBusy(true);setMessage('');setPacientes([])
 try{const fotos=Array.from(files);if(fotos.length>6)throw Error('Selecione no máximo 6 imagens por lote.')
 const imagens=await Promise.all(fotos.map(f=>new Promise<string>((resolve,reject)=>{if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>8*1024*1024){reject(Error('Apenas JPEG, PNG ou WebP de até 8 MB.'));return}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Falha ao abrir foto'));reader.readAsDataURL(f)})))
 const r=await fetch('/api/foto-clinica-lote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({imagens})});const j=await r.json();if(!r.ok)throw Error(j.error||'Falha na análise')
 setPacientes((j.pacientes||[]).map((x:Paciente)=>({...x,leito:'',selecionado:false})));setMessage((j.pacientes||[]).length+' paciente(s) encontrado(s). Confira os dados e selecione os leitos.')
 }catch(e){setMessage(e instanceof Error?e.message:'Erro ao ler imagens')}finally{setBusy(false);if(file.current)file.current.value=''}}
 const edit=(i:number,patch:Partial<Paciente>)=>setPacientes(p=>p.map((x,j)=>i===j?{...x,...patch}:x))
 const salvar=async()=>{const selected=pacientes.filter(p=>p.selecionado);if(!selected.length){setMessage('Selecione ao menos um paciente.');return}if(selected.some(p=>!p.nomeCompleto.trim()||!p.leito)){setMessage('Confira o nome e escolha um leito para cada paciente.');return}if(new Set(selected.map(p=>p.leito)).size!==selected.length){setMessage('Não é permitido atribuir dois pacientes ao mesmo leito.');return}
 setSaving(true);let count=0
 try{for(const p of selected){const n=Number(p.leito);const r=await fetch('/api/leito?numero='+n,{cache:'no-store'});if(!r.ok)throw Error('Falha ao verificar leito '+n);const remote=await r.json();if(modo==='identificacao'&&remote.dados&&Object.keys(remote.dados).length){const nome=String(remote.dados.nomeCompleto||'');if(nome.trim())throw Error('Leito '+n+' ocupado por '+nome+'. Nenhum dado foi sobrescrito neste leito.');}
 if(modo==='clinico'){
 const normalize=(v:unknown)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')
 const existing=remote.dados||{}
 const nameMatch=normalize(existing.nomeCompleto).length>=6&&normalize(existing.nomeCompleto)===normalize(p.nomeCompleto)
 const extraMatch=(!!p.prontuario&&!!existing.prontuario&&normalize(p.prontuario)===normalize(existing.prontuario))||(!!p.dataNascimento&&!!existing.dataNascimento&&p.dataNascimento===existing.dataNascimento)
 const bedMatch=!!p.leitoDocumento&&Number(p.leitoDocumento)===n
 if(!nameMatch||(!extraMatch&&!bedMatch))throw Error('Identificação não confirmada no leito '+n+'. Exige nome idêntico e prontuário, nascimento ou leito explícito correspondente. Nenhum dado gravado.')
 const c=p.controles||{},vent=p.ventilador||{}
 const permitted=['temp','glicemiaValor','svdDebito','balanco','ingestaHidrica24h']
 const patch:Record<string,unknown>={}
 for(const key of permitted){const value=c[key];if((typeof value==='string'||typeof value==='number')&&String(value).trim()&&Number.isFinite(Number(String(value).replace(',','.'))))patch[key]=String(value)}
 const fc=Array.isArray(c.fcAfericoes)?c.fcAfericoes.map(Number).filter(x=>Number.isFinite(x)&&x>=20&&x<=260):[]
 const pa=Array.isArray(c.paAfericoes)?c.paAfericoes.filter((x:any)=>x&&Number.isFinite(Number(x.pas))&&Number.isFinite(Number(x.pad))&&Number(x.pas)>Number(x.pad)).map((x:any)=>({pas:Number(x.pas),pad:Number(x.pad)})):[]
 if(fc.length){patch.fcAfericoes=fc;if(!existing.fcManual)patch.fc=classificarFC(fc)}
 if(pa.length){patch.paAfericoes=pa;if(!existing.paManual)patch.pa=classificarPA(pa)}
 if(typeof vent.vmModo==='string'&&['PSV','VCV','PCV'].includes(vent.vmModo.toUpperCase()))patch.vmModo=vent.vmModo.toUpperCase()
 if(typeof vent.vmParams==='string'&&vent.vmParams.trim())patch.vmParams=vent.vmParams.trim()
 const items=(p.prescricaoItens||[]).filter(x=>typeof x==='string'&&x.trim())
 if(items.length)patch.prescManual=[...prescricaoSemDuplicatas([...(existing.prescManual||[]).filter(Boolean),...items]),'']
 if(!Object.keys(patch).length)throw Error('Nenhum dado clínico reconhecido para o leito '+n)
 if(!window.confirm('CONFIRMAR DADOS CLÍNICOS do paciente '+p.nomeCompleto+' no leito '+n+'? Confira os valores, prescrição e ventilador.'))continue
 const result=await fetch('/api/leito',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({numero:n,dados:{...existing,...patch},savedAt:Date.now(),versao:Number(remote.versao)||0,geracao:Number(remote.geracao)})});if(!result.ok)throw Error('Falha ao salvar leito '+n);count++;continue
 }
 const {leito,selecionado,observacoes,...fields}=p
 if(!window.confirm('Confirmar importação de '+p.nomeCompleto+' para o leito '+n+'? Confira o prontuário e o paciente.'))continue
 const patch=Object.fromEntries(Object.entries(fields).filter(([,v])=>typeof v==='string'&&v.trim()))
 const result=await fetch('/api/leito',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({numero:n,dados:{...createLeito(),...(remote.dados||{}),...patch},savedAt:Date.now(),versao:Number(remote.versao)||0,geracao:Number(remote.geracao)})});if(!result.ok)throw Error('Não foi possível salvar leito '+n+'. Importações anteriores foram mantidas.');count++
 }
 setMessage(count+' paciente(s) importado(s). Confira cada leito.');onSaved();setPacientes([])
 }catch(e){setMessage((e instanceof Error?e.message:'Erro ao salvar')+' ('+count+' salvo(s))')}finally{setSaving(false)}}
 return <section className="rounded-lg border border-sky-500/40 bg-card p-2"><button data-p6-import type="button" className="w-full rounded-md border border-sky-500/50 bg-sky-500/10 px-3 py-2 text-left text-xs font-bold" onClick={()=>setOpen(v=>!v)}>IMPORTAÇÃO IA EM LOTE — VÁRIOS PACIENTES / FOTOS {open?'▲':'▼'}</button>{open&&<div className="mt-2 space-y-2 text-xs"><div className="flex gap-2"><button type="button" className={'rounded border px-2 py-1 '+(modo==='identificacao'?'bg-primary text-primary-foreground':'')} onClick={()=>{setModo('identificacao');setPacientes([])}}>Cadastrar identificações</button><button type="button" className={'rounded border px-2 py-1 '+(modo==='clinico'?'bg-primary text-primary-foreground':'')} onClick={()=>{setModo('clinico');setPacientes([])}}>Atualizar cadastrados: controles, prescrição, ventilador</button></div><p>Uma foto com vários pacientes ou até seis fotos. A leitura individual dos tópicos continua disponível. Revise antes de gravar.</p><input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={e=>void ler(e.target.files)}/><button disabled={busy||saving} className="rounded-md border px-3 py-2 font-semibold disabled:opacity-50" onClick={()=>file.current?.click()}>{busy?'Analisando fotos...':'Selecionar fotos / câmera'}</button>{message&&<p role="status">{message}</p>}{pacientes.map((p,i)=><div key={i} className="space-y-2 rounded-lg border p-2"><label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={p.selecionado} onChange={e=>edit(i,{selecionado:e.target.checked})}/>Paciente {i+1}</label><label>Destino<select className="ml-2 rounded border bg-background p-2" value={p.leito} onChange={e=>edit(i,{leito:e.target.value})}><option value="">Escolha o leito</option>{Array.from({length:10},(_,j)=><option key={j} value={String(j+1)}>Leito {j+1}</option>)}</select></label><div className="grid gap-2 sm:grid-cols-2">{(modo==='clinico'?fields.filter(([k])=>['nomeCompleto','prontuario','dataNascimento','observacoes'].includes(k)):fields).map(([k,label])=><label key={k}>{label}<input className="block w-full rounded border bg-background p-2" value={String(p[k]||'')} onChange={e=>edit(i,{[k]:e.target.value})}/></label>)}</div>{modo==='clinico'&&<div className="rounded border border-amber-500/40 p-2"><p>Leito informado no documento: {p.leitoDocumento||'não identificado'} · Confirme nome e prontuário/DN ou leito explícito. Não atualiza pacientes não cadastrados.</p><p>Controles: {JSON.stringify(p.controles||{})}</p><p>Ventilador: {JSON.stringify(p.ventilador||{})}</p><p>Prescrição: {(p.prescricaoItens||[]).join(' | ')||'Não encontrada'}</p></div>}</div>)}{pacientes.length>0&&<button type="button" disabled={saving||busy} onClick={()=>void salvar()} className="rounded-md bg-primary px-3 py-2 font-bold text-primary-foreground disabled:opacity-50">{saving?'Salvando...':'Conferir e salvar nos leitos'}</button>}</div>}</section>
}
