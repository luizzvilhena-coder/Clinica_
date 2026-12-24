'use client'
import {useState} from 'react'
import type {LeitoState,PediatriaVacina} from '@/lib/uti'
import {PERFIS_PEDIATRICOS,apresentacoesDoPerfil,diluentesDoPerfil} from '@/lib/pediatria-medicamentos'
import {PediatriaIntoxicacoes} from './pediatria-intoxicacoes'
type Props={s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;readonly?:boolean}
const PAT={appearance:['Interação preservada','Interação reduzida','Hipoatividade','Irritabilidade','Hipotonia','Choro inconsolável','Olhar fixo ou ausente','Resposta à voz reduzida'],breathing:['Sem esforço aparente','Taquipneia visual','Batimento de asa do nariz','Tiragem intercostal','Tiragem subcostal','Uso de musculatura acessória','Gemência','Estridor','Sibilância audível','Apneia'],circulation:['Coloração habitual','Palidez','Cianose central','Cianose periférica','Moteamento','Pele acinzentada','Sudorese fria']} as const
const titulo={appearance:'Aparência',breathing:'Trabalho respiratório',circulation:'Circulação à pele'}
export function PediatriaVisual({s,update,readonly}:Props){const patch=(p:Partial<LeitoState>)=>update(old=>({...old,...p}));const sel=s.pediatricPATSelections||{appearance:[],breathing:[],circulation:[]};const pat=s.pediatricPAT||{appearance:'',breathing:'',circulation:'',notes:''};return <div className="space-y-3 p-3"><p className="text-xs text-muted-foreground">Triângulo de avaliação pediátrica: observação visual inicial. Marque todos os achados presentes.</p>{(Object.keys(PAT) as Array<keyof typeof PAT>).map(key=><fieldset disabled={readonly} key={key} className="rounded border p-3"><legend className="px-1 font-bold">{titulo[key]}</legend><div className="flex flex-wrap gap-2">{PAT[key].map(item=><label key={item} className="flex items-center gap-1 rounded-full border px-2 py-1.5 text-xs"><input type="checkbox" checked={sel[key]?.includes(item)||false} onChange={()=>{const valores=sel[key]||[];patch({pediatricPATSelections:{...sel,[key]:valores.includes(item)?valores.filter(v=>v!==item):[...valores,item]}})}}/>{item}</label>)}</div><label className="mt-2 block text-xs">Outro achado<textarea className="mt-1 w-full rounded border bg-background p-2" disabled={readonly} value={pat[key]} onChange={e=>patch({pediatricPAT:{...pat,[key]:e.target.value}})}/></label></fieldset>)}<label className="block text-xs">Síntese<textarea disabled={readonly} className="mt-1 w-full rounded border bg-background p-2" value={pat.notes} onChange={e=>patch({pediatricPAT:{...pat,notes:e.target.value}})}/></label></div>}
export const vacinas=[['BCG',0,'SUS'],['Hepatite B',0,'SUS'],['Pentavalente (1ª)',2,'SUS'],['Pentavalente (2ª)',4,'SUS'],['Pentavalente (3ª)',6,'SUS'],['VIP (1ª)',2,'SUS'],['VIP (2ª)',4,'SUS'],['VIP (3ª)',6,'SUS'],['Rotavírus (1ª)',2,'SUS'],['Rotavírus (2ª)',4,'SUS'],['Pneumocócica 20V (1ª)',2,'SUS'],['Pneumocócica 20V (2ª)',4,'SUS'],['Pneumocócica 20V (reforço)',12,'SUS'],['Meningocócica C (1ª)',3,'SUS'],['Meningocócica C (2ª)',5,'SUS'],['Meningocócica ACWY (reforço)',12,'SUS'],['Influenza (avaliar doses anuais)',6,'SUS'],['Covid-19 (avaliar esquema)',6,'SUS'],['Febre amarela (1ª)',9,'SUS'],['Tríplice viral (1ª)',12,'SUS'],['Tríplice viral (2ª)',15,'SUS'],['Hepatite A',15,'SUS'],['DTP (reforço)',15,'SUS'],['VIP (reforço)',15,'SUS'],['Varicela (1ª)',15,'SUS'],['DTP (2º reforço)',48,'SUS'],['Varicela (2ª)',48,'SUS'],['Pneumocócica 15V/20V (avaliar esquema)',2,'Particular'],['Meningocócica B (1ª)',3,'Particular'],['Meningocócica B (2ª)',5,'Particular'],['Meningocócica B (reforço)',12,'Particular'],['Hexavalente acelular (1ª)',2,'Particular'],['Hexavalente acelular (2ª)',4,'Particular'],['Hexavalente acelular (3ª)',6,'Particular']] as const
function meses(data:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(data))return null;const d=new Date(data+'T12:00:00');if(Number.isNaN(d.getTime())||d>new Date())return null;const h=new Date();return (h.getFullYear()-d.getFullYear())*12+h.getMonth()-d.getMonth()-(h.getDate()<d.getDate()?1:0)}
export function PediatriaHistorico({s,update,readonly}:Props){const patch=(p:Partial<LeitoState>)=>update(old=>({...old,...p}));const h=s.pediatricHistory||{gestacao:'',parto:'',prematuridade:'',apgar1:'',apgar5:'',desenvolvimento:'',alimentacao:'',antecedentes:''};const [rascunho,setRascunho]=useState<Record<string,boolean>>({});const [origemVacinas,setOrigemVacinas]=useState<'SUS'|'Particular'>('SUS');const [incluirParticulares,setIncluirParticulares]=useState(false);const idade=meses(s.dataNascimento);const lista=idade===null?[]:vacinas.filter(([,m,origem])=>m<=idade&&(origem===origemVacinas||origemVacinas==='SUS'&&incluirParticulares&&origem==='Particular'));const atuais=s.pediatricVaccines||[];const campos=[['gestacao','Gestação'],['parto','Parto'],['prematuridade','Prematuridade'],['apgar1','Apgar 1 minuto'],['apgar5','Apgar 5 minutos'],['desenvolvimento','Desenvolvimento'],['alimentacao','Alimentação'],['antecedentes','Doenças prévias'],['cirurgias','Cirurgias'],['internacoes','Internações'],['alergias','Alergias'] ] as const;return <div className="space-y-3 rounded border p-3" data-p6-acoes="bloco"><h3 className="font-bold">Antecedentes pediátricos</h3><div className="grid gap-2 sm:grid-cols-2">{campos.map(([key,label])=><label className="grid gap-1 text-xs" key={key}>{label}<input disabled={readonly} className="rounded border bg-background p-2" value={h[key]||''} onChange={e=>patch({pediatricHistory:{...h,[key]:e.target.value}})}/></label>)}</div><h3 className="font-bold">Histórico vacinal</h3><div className="flex flex-wrap items-center gap-2 text-xs"><span>Calendário:</span>{(['SUS','Particular'] as const).map(origem=><button key={origem} type="button" aria-pressed={origemVacinas===origem} className={`rounded border px-3 py-2 font-semibold ${origemVacinas===origem?'bg-primary text-primary-foreground':'bg-background'}`} onClick={()=>setOrigemVacinas(origem)}>{origem}</button>)}{origemVacinas==='SUS'&&<label className="flex items-center gap-1 rounded border px-2 py-2"><input type="checkbox" checked={incluirParticulares} onChange={e=>setIncluirParticulares(e.target.checked)}/> Incluir particulares</label>}</div><p className="mt-2 text-xs text-muted-foreground">{idade===null?'Informe a data de nascimento na identificação para listar as vacinas por idade.':'As doses aparecem marcadas apenas como rascunho. Confira a caderneta e desmarque as faltantes antes de confirmar. Esquemas SUS e particular podem ser alternativos.'}</p><div className="grid gap-1 sm:grid-cols-2">{lista.map(([nome,m,origem])=>{const id=origem+':'+nome;const salvo=atuais.find(v=>v.nome===id);const sim=rascunho[id]??(salvo?salvo.status==='confirmada':true);return <label key={id} className="flex items-center gap-2 rounded border p-2 text-xs"><input disabled={readonly} type="checkbox" checked={sim} onChange={e=>setRascunho(r=>({...r,[id]:e.target.checked}))}/><span>{nome} · {m===0?'nascimento':m+' meses'} <b>({origem})</b></span>{salvo&&<small className="ml-auto">{salvo.status}</small>}</label>})}</div><button type="button" disabled={readonly||!lista.length} className="rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{if(!window.confirm('Conferiu a caderneta? Registrar as seleções como confirmadas e as desmarcadas como faltantes?'))return;const novos:PediatriaVacina[]=lista.map(([nome,m,origem])=>{const id=origem+':'+nome;const salvo=atuais.find(v=>v.nome===id);return {nome:id,idade:String(m),status:(rascunho[id]??(salvo?salvo.status==='confirmada':true))?'confirmada':'atrasada'}});patch({pediatricVaccines:[...atuais.filter(v=>!novos.some(x=>x.nome===v.nome)),...novos]})}} data-p6-acao="principal">Confirmar histórico vacinal exibido</button></div>}
const numero=(valor:string|undefined)=>{const n=Number((valor||'').replace(',','.'));return Number.isFinite(n)&&n>0?n:0}
const formatar=(n:number)=>Number.isFinite(n)?n.toFixed(n<1?3:2).replace('.',','):'—'
export function PediatriaDose({s,update,readonly}:Props){
 const patch=(p:Partial<LeitoState>)=>update(old=>({...old,...p}))
 const c=s.pediatricCalc||{medicamento:'',pesoKg:'',doseMgKg:'',concentracaoMgMl:'',volumeFinalMl:'',diluente:'',tempoMin:'',resultadoMl:'',observacoes:''}
 const perfil=PERFIS_PEDIATRICOS.find(p=>p.id===c.perfilId)
 const apresentacoes=perfil?apresentacoesDoPerfil(perfil):[]
 const escolhida=apresentacoes.find(a=>a.id===c.apresentacaoId)
 const opcoesDiluente=perfil?diluentesDoPerfil(perfil):[]
 const unidade=perfil?.unidade||'mg'
 const idadeMeses=meses(s.dataNascimento)
 const idadeMinima=perfil?.id.startsWith('metilpred-')||perfil?.id==='albendazol-enterobiase'?24:perfil?.id==='ibuprofeno-dor'?3:perfil?.id==='ondansetrona-gastro'?6:null
 const faixaIncompativel=perfil?.id==='bicarbonato-hiperk'&&(idadeMeses===null||idadeMeses>=24)||idadeMinima!==null&&(idadeMeses===null||idadeMeses<idadeMinima)
 const peso=numero(c.pesoKg)
 const concentracao=numero(c.concentracaoMgMl)
 const dose=numero(c.doseMg)||(peso>0?Math.min(peso*numero(c.doseMgKg),perfil?.maxMg??Infinity):0)
 const volume=dose>0&&concentracao>0?dose/concentracao:0
 const concFinal=numero(c.concentracaoFinalMgMl)
 const finalInformado=numero(c.volumeFinalMl)
 const final=c.diluente?(finalInformado||(concFinal>0&&dose>0?dose/concFinal:0)):0
 const tempo=numero(c.tempoMin)
 const ampola=numero(c.ampolaMl)
 const categorias=Array.from(new Set(PERFIS_PEDIATRICOS.map(p=>p.categoria)))
 const dosePara=(kg:number,porKg:number,p=perfil)=>p?.doseFixa??(kg>0?Math.min(kg*porKg,p?.maxMg??Infinity):0)
 const tempoSeguro=(id:string,kg:number,d:number,tempoOriginal:string)=>{
  if(!kg||!d)return tempoOriginal
  if(id.startsWith('fenitoina-'))return String(Math.ceil(d/Math.min(kg,50)))
  if(id==='fenobarbital-crise')return String(Math.max(30,Math.ceil(d/kg)))
  if(id==='fenobarbital-manutencao')return String(Math.max(10,Math.ceil(d/kg)))
  if(id==='diazepam-crise')return String(Math.max(3,Math.ceil(d/2)))
  return tempoOriginal
 }
 const selecionar=(id:string)=>{
  const p=PERFIS_PEDIATRICOS.find(x=>x.id===id)
  if(!p){patch({pediatricCalc:{...c,perfilId:''}});return}
  const kg=numero(s.peso)||numero(c.pesoKg)
  let d=dosePara(kg,p.doseMgKg,p)
  if(p.id==='kcl-enfermaria')d=Math.min(d,30)
  if(p.id==='kcl-uti')d=Math.min(d,20)
  const fluido=diluentesDoPerfil(p)[0]||''
  const alvo=fluido==='Sem diluição conforme fonte'?0:p.id==='kcl-enfermaria'?0.04:p.id==='bicarbonato-hiperk'?0.5:p.concentracaoFinalMgMl||0
  const volumeFinal=p.volumeFinalPorKg&&kg?Math.min(kg*p.volumeFinalPorKg,p.volumeFinalMaxMl??Infinity):0
  patch({pediatricCalc:{...c,perfilId:id,medicamento:p.nome,pesoKg:kg?String(kg):'',doseMgKg:String(p.doseMgKg),doseMg:d?String(d):'',via:p.via,
   apresentacaoId:'',concentracaoMgMl:'',concentracaoFinalMgMl:alvo?String(alvo):'',volumeFinalMl:volumeFinal?String(volumeFinal):'',diluente:fluido,ampolaMl:'',
   tempoMin:tempoSeguro(id,kg,d,p.tempoMin?String(p.tempoMin):''),observacoes:p.nota,resultadoMl:''}})
 }
 const change=(key:string,value:string)=>{
  const x={...c,[key]:value}
  const p=PERFIS_PEDIATRICOS.find(p=>p.id===x.perfilId)
  if(key==='pesoKg'||key==='doseMgKg'){
   const kg=numero(x.pesoKg)
   let d=dosePara(kg,numero(x.doseMgKg),p)
   if(p?.id==='kcl-enfermaria')d=Math.min(d,30)
   if(p?.id==='kcl-uti')d=Math.min(d,20)
   x.doseMg=d?String(d):''
   if(p)x.tempoMin=tempoSeguro(p.id,kg,d,p.tempoMin?String(p.tempoMin):'')
   if(p?.volumeFinalPorKg&&x.diluente)x.volumeFinalMl=kg?String(Math.min(kg*p.volumeFinalPorKg,p.volumeFinalMaxMl??Infinity)):''
  }
  if(key==='doseMg'&&p?.concentracaoFinalMgMl)x.volumeFinalMl=''
  const absoluta=numero(x.doseMg)||numero(x.pesoKg)*numero(x.doseMgKg)
  const conc=numero(x.concentracaoMgMl)
  x.resultadoMl=absoluta&&conc?(absoluta/conc).toFixed(3):''
  patch({pediatricCalc:x})
 }
 const selecionarApresentacao=(id:string)=>{
  const a=apresentacoes.find(a=>a.id===id)
  const conc=a?String(a.concentracao):''
  patch({pediatricCalc:{...c,apresentacaoId:id,concentracaoMgMl:conc,ampolaMl:a?.frascoMl?String(a.frascoMl):'',resultadoMl:dose&&a?(dose/a.concentracao).toFixed(3):''}})
 }
 const selecionarDiluente=(nome:string)=>{
  const target=nome&&nome!=='Sem diluição conforme fonte'?(perfil?.id==='kcl-enfermaria'?0.04:perfil?.id==='bicarbonato-hiperk'?0.5:perfil?.concentracaoFinalMgMl||0):0
  const total=nome&&perfil?.volumeFinalPorKg&&peso?Math.min(peso*perfil.volumeFinalPorKg,perfil.volumeFinalMaxMl??Infinity):0
  patch({pediatricCalc:{...c,diluente:nome,concentracaoFinalMgMl:target?String(target):'',volumeFinalMl:total?String(total):''}})
 }
 const campos=[
  ['pesoKg','Peso (kg)'],['doseMgKg',`Dose (${unidade}/kg)`],['doseMg',`Dose total (${unidade}; pode ajustar)`],
  ['concentracaoMgMl',`Concentração selecionada (${unidade}/mL)`],['ampolaMl','Volume do frasco (mL)'],
  ['concentracaoFinalMgMl',`Concentração final (${unidade}/mL)`],
  ['volumeFinalMl','Volume FINAL da infusão (mL; inclui medicação)'],['tempoMin','Tempo (min)']
 ] as const
 return <div className="mb-3 rounded border border-primary/40 p-3" data-p6-acoes="bloco">
  <PediatriaIntoxicacoes peso={s.peso} idadeMeses={idadeMeses}/>
  <h3 className="font-bold">Cálculo pediátrico na prescrição</h3>
  <p className="mb-2 text-xs text-muted-foreground">Volume em mL = dose total ÷ concentração da apresentação. Confira o frasco e a reconstituição do seu serviço antes de usar o resultado; o mL não aparece sem concentração. Doses por indicação, não prescrição automática.</p>
  <label className="mb-2 grid gap-1 text-xs font-semibold">Protocolo por indicação
   <select disabled={readonly} className="rounded border bg-background p-2" value={c.perfilId||''} onChange={e=>selecionar(e.target.value)}>
    <option value="">Selecione a indicação</option>
    {categorias.map(categoria=><optgroup key={categoria} label={categoria}>{PERFIS_PEDIATRICOS.filter(p=>p.categoria===categoria).map(p=><option key={p.id} value={p.id}>{p.nome} — {p.indicacao} — {p.via}</option>)}</optgroup>)}
   </select>
  </label>
  {perfil&&<div className="mb-2 rounded border p-2 text-xs">
   <strong>{perfil.doseFixa?`Dose fixa ${perfil.doseFixa} ${unidade}`:`${perfil.doseMgKg} ${unidade}/kg`}{perfil.maxMg?` · máximo ${perfil.maxMg} ${unidade}`:''}</strong>
   <p>{perfil.nota}</p>
   <a className="underline" href={perfil.fonte} target="_blank" rel="noreferrer">Diretriz de dose</a>{perfil.fontePreparo&&<> · <a className="underline" href={perfil.fontePreparo} target="_blank" rel="noreferrer">Apresentação e preparo</a></>}
  </div>}
  {perfil&&<div className="mb-2 grid gap-2 sm:grid-cols-2">
   <label className="grid gap-1 text-xs font-semibold">Apresentação que você tem
    <select disabled={readonly} className="rounded border bg-background p-2" value={c.apresentacaoId||''} onChange={e=>selecionarApresentacao(e.target.value)}>
     <option value="">Selecione o frasco/ampola</option>{apresentacoes.map(a=><option key={a.id} value={a.id}>{a.rotulo}</option>)}<option value="local">Outra apresentação local (informar concentração)</option>
    </select>
   </label>
   <label className="grid gap-1 text-xs font-semibold">Solução para diluir
    <select disabled={readonly} className="rounded border bg-background p-2" value={c.diluente||''} onChange={e=>selecionarDiluente(e.target.value)}>
     <option value="">Selecione a solução</option>{opcoesDiluente.map(nome=><option key={nome} value={nome}>{nome}</option>)}
    </select>
   </label>
  </div>}
  {escolhida?.preparo&&<p className="mb-2 rounded border border-sky-400 p-2 text-xs"><b>Reconstituição do frasco:</b> {escolhida.preparo}</p>}
  {perfil&&<div className="mb-2 grid gap-2 sm:grid-cols-2"><label className="grid gap-1 text-xs font-semibold">Volume final do preparo (mL)<input disabled={readonly} inputMode="decimal" className="rounded border bg-background p-2" value={c.volumeFinalMl||''} onChange={e=>change('volumeFinalMl',e.target.value)}/></label><label className="grid gap-1 text-xs font-semibold">Tempo de administração (minutos)<input disabled={readonly} inputMode="decimal" className="rounded border bg-background p-2" value={c.tempoMin||''} onChange={e=>change('tempoMin',e.target.value)}/></label></div>}
  <details className="rounded border p-2 text-xs"><summary className="cursor-pointer font-semibold">Ajustar dose, concentração e apresentação local</summary><div className="mt-2 grid gap-2 sm:grid-cols-3">{campos.filter(([k])=>k!=='volumeFinalMl'&&k!=='tempoMin').map(([k,label])=><label key={k} className="grid gap-1 text-xs">{label}<input disabled={readonly||(k==='concentracaoMgMl'&&c.apresentacaoId!=='local')||(unidade==='mL'&&(k==='concentracaoMgMl'||k==='concentracaoFinalMgMl'))} inputMode="decimal" className="rounded border bg-background p-2" value={c[k]||''} onChange={e=>change(k,e.target.value)}/></label>)}</div></details>
  {perfil?.categoria==='Antibiótico'&&<p className="mt-2 text-xs text-amber-700">O cálculo corresponde à dose descrita nesta indicação. Ajuste esquema, alergias e função renal no protocolo local.</p>}
  {perfil?.id.startsWith('kcl-')&&<p className="mt-2 text-xs font-semibold text-red-700">KCl: este mL é do concentrado para ADICIONAR à infusão. Nunca aplicar diretamente. Defina diluição, via e bomba no protocolo.</p>}
  {perfil?.id==='kcl-uti'&&<p role="alert" className="mt-2 text-xs font-semibold text-red-700">UTI: não há volume final automático. A diretriz prevê concentração e acesso central definidos pelo serviço, com monitorização de ECG e balanço hídrico. Confirme o preparo antes de informar a concentração final.</p>}
  {perfil?.id.startsWith('kcl-')&&concFinal>0.04&&<p role="alert" className="mt-2 text-xs font-bold text-red-700">Concentração acima de 40 mmol/L: requer avaliação de acesso, monitorização e autorização do protocolo local.</p>}
  {faixaIncompativel&&<p role="alert" className="mt-2 text-xs font-bold text-red-700">{idadeMinima!==null?`Este perfil exige idade de pelo menos ${idadeMinima} meses. Confira a identificação.`:'Este preparo de bicarbonato é específico para menores de 2 anos. Confira a data de nascimento.'}</p>}
  <div className="mt-3 rounded bg-primary/10 p-3 text-sm" aria-live="polite">
   <strong>Para {peso>0?`${formatar(peso)} kg`:'peso a informar'}: aspirar {volume>0?`${formatar(volume)} mL`:'—'} da apresentação escolhida</strong><p className="text-xs">Dose: {dose>0?`${formatar(dose)} ${unidade}`:'—'} · Confirme o frasco.</p>
   {c.diluente&&<p>Administração: {c.diluente==='Sem diluição conforme fonte'?'sem diluição':`diluir com ${c.diluente}`}{tempo>0?` · infusão em ${formatar(tempo)} min`:''}.</p>}
   {volume>0&&ampola>0&&<p>Preparar {Math.ceil(volume/ampola)} frasco(s) de {formatar(ampola)} mL para aspirar {formatar(volume)} mL no total; verificar técnica de fracionamento.</p>}
   {final>0&&volume>0&&<p>Volume final: {formatar(final)} mL{final>=volume?` · Diluente a acrescentar: ${formatar(final-volume)} mL`:' · atenção: volume final menor que o medicamento'}</p>}
   {volume>0&&c.diluente&&!final&&c.diluente!=='Sem diluição conforme fonte'&&<p className="font-bold text-amber-700">A fonte não define volume final automático para este preparo; informe a concentração ou o volume final do protocolo local.</p>}
   {final>0&&tempo>0&&final>=volume&&<p>Vazão: {formatar(final*60/tempo)} mL/h por {formatar(tempo)} min.</p>}
   {perfil?.id.startsWith('kcl-')&&dose>0&&tempo>0&&<p>Taxa de KCl: {formatar(dose*60/tempo)} mmol/h. A concentração final e o acesso ainda precisam ser definidos.</p>}
   {perfil?.id==='diazepam-crise'&&dose>0&&tempo>0&&dose/tempo>2&&<p className="font-bold text-red-700">Velocidade excede 2 mg/min; aumente o tempo.</p>}
   {perfil?.maxMg&&dose>perfil.maxMg&&<p className="font-bold text-red-700">Dose superior ao máximo deste perfil. Revise antes de registrar.</p>}
   {perfil?.id.startsWith('fenitoina-')&&peso>0&&tempo>0&&dose/tempo>Math.min(peso,50)&&<p className="font-bold text-red-700">Velocidade de fenitoína acima do limite: aumente o tempo.</p>}
   {perfil?.id==='fenobarbital-crise'&&peso>0&&tempo>0&&(tempo<30||dose/tempo>peso)&&<p className="font-bold text-red-700">Velocidade de fenobarbital acima do limite: aumente o tempo.</p>}
   {perfil?.id==='fenobarbital-manutencao'&&peso>0&&tempo>0&&(tempo<10||dose/tempo>peso)&&<p className="font-bold text-red-700">Manutenção: infundir ≥10 min e ≤1 mg/kg/min.</p>}
  </div>
  {perfil&&volume>0&&c.diluente&&!faixaIncompativel&&(c.diluente==='Sem diluição conforme fonte'||final>=volume&&final>0)&&!(perfil.maxMg&&dose>perfil.maxMg)&&!(perfil.id==='diazepam-crise'&&tempo>0&&dose/tempo>2)&&!(perfil.id.startsWith('fenitoina-')&&peso>0&&tempo>0&&dose/tempo>Math.min(peso,50))&&!(perfil.id==='fenobarbital-crise'&&peso>0&&tempo>0&&(tempo<30||dose/tempo>peso))&&!(perfil.id==='fenobarbital-manutencao'&&peso>0&&tempo>0&&(tempo<10||dose/tempo>peso))&&!(perfil.id.startsWith('kcl-')&&concFinal>0.04)&&<button type="button" disabled={readonly} className="mt-2 rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{
   const diluicao=c.diluente==='Sem diluição conforme fonte'?'sem diluição':`acrescentar ${formatar(final-volume)} mL de ${c.diluente}; volume final ${formatar(final)} mL`
   const modo=perfil.id.startsWith('adenosina-')?'bolus IV rápido em 1–2 segundos seguido de flush':perfil.id.startsWith('salbutamol-')?'nebulizar conforme protocolo':perfil.id==='adrenalina-pcr'?'bolus IV/IO seguido de flush':perfil.id==='adrenalina-anafilaxia'?'injeção IM':perfil.id==='midazolam-im-crise'?'injeção IM profunda':perfil.id==='midazolam-in-crise'?'administração IN/bucal conforme protocolo':perfil.id==='glicose-hipoglicemia'?'bolus IV/IO e reavaliar glicemia':perfil.id==='naloxona-inicial'?'injeção IV/IM e reavaliar resposta':tempo>0?`infundir em ${formatar(tempo)} min${final>0?` (${formatar(final*60/tempo)} mL/h)`:''}`:'administrar conforme protocolo da indicação'
   const preparo=escolhida?.preparo?` Reconstituição: ${escolhida.preparo}`:''
   const frascos=ampola>0?` Preparar ${Math.ceil(volume/ampola)} frasco(s) para obter o volume indicado.`:''
   const linha=`${perfil.nome.toUpperCase()} — aspirar ${formatar(volume)} mL de ${escolhida?.rotulo||`${formatar(concentracao)} ${unidade}/mL`} (${formatar(dose)} ${unidade}).${preparo}${frascos} ${diluicao}; ${perfil.via}; ${modo}. CONFIRMAR APRESENTAÇÃO E PROTOCOLO.`
   if(window.confirm(`Adicionar à prescrição para conferência?\n\n${linha}`))update(old=>({...old,prescManual:[...(old.prescManual||[]),linha]}))
  }} data-p6-acao="incluir">Adicionar preparo em mL à prescrição</button>}
 </div>
}

