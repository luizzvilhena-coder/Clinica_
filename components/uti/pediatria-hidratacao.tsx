'use client'
import type {LeitoState} from '@/lib/uti'
import {idadePediatricaMeses} from '@/lib/pediatria-idade'
import {pesoCaloricoPediatrico,formatarPcalPediatrico} from '@/lib/peso-calorico-pediatria'

const num=(v:string)=>Number(v.replace(',','.'))
const fmt=(v:number)=>v.toFixed(2).replace('.',',')
export function calcularHidratacaoPediatrica(peso:number,pct:number,horas:number,naPct:number,kPct:number,sg25:boolean){
 if(!(peso>=3&&peso<=100&&pct>=60&&pct<=100&&[6,8,12,24].includes(horas)&&[10,20].includes(naPct)&&[0,10,19.2].includes(kPct)))return null
 const referencia=pesoCaloricoPediatrico(peso);if(!referencia)return null
 const dia=referencia.manutencaoMlDia*pct/100
 const total=dia*horas/24
 const naMl=154*total/1000/(naPct*10/58.44)
 const kMl=kPct?20*total/1000/(kPct*10/74.55):0
 // A ampola SG 25% compensa a diluição do SG 5% pelos eletrólitos.
 const gMl=sg25?5*(naMl+kMl)/(25-5):0
 const sg5Ml=total-naMl-kMl-gMl
 if(sg5Ml<=0||![dia,total,naMl,kMl,gMl].every(Number.isFinite))return null
 return {dia,total,porHora:dia/24,naMl,kMl,gMl,sg5Ml,glicoseFinal:(5*sg5Ml+25*gMl)/total}
}
export function PediatriaHidratacao({s,update,readonly=false}:{s:LeitoState;update:(fn:(s:LeitoState)=>LeitoState)=>void;readonly?:boolean}){
 const h=s.pediatricHidratacao||{percentual:'70',intervaloHoras:'6',pesoKg:'',base:'SG 5%',baseVolumeMl:'',naclConcentracao:'20',naclAlvoMeqL:'154',kclConcentracao:'0',kclAlvoMeqL:'0',glicoseConcentracao:'25',glicoseAlvoPercentual:'5'}
 const idade=idadePediatricaMeses(s),referencia=pesoCaloricoPediatrico(s.peso),peso=referencia?.peso??NaN
 const r=calcularHidratacaoPediatrica(peso,num(h.percentual),num(h.intervaloHoras),num(h.naclConcentracao),num(h.kclConcentracao),h.glicoseConcentracao==='25')
 const valido=idade!==null&&idade>=1&&r!==null
 const alter=(p:Partial<NonNullable<LeitoState['pediatricHidratacao']>>)=>update(old=>({...old,pediatricHidratacao:{...h,...p}}))
 const select=(nome:string,valor:string,opcoes:[string,string][],fn:(v:string)=>void)=><label className="grid gap-1 text-xs font-semibold">{nome}<select disabled={readonly} className="rounded border bg-background p-2" value={valor} onChange={e=>fn(e.target.value)}>{opcoes.map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></label>
 return <section className="my-3 rounded-lg border border-sky-400/60 bg-sky-50/40 p-3 text-sm dark:bg-sky-950/20">
  <h3 className="font-bold">Hidratação pediátrica · Holliday–Segar</h3>
  <p className="text-xs text-muted-foreground">Manutenção isotônica a partir de SG 5%, NaCl e KCl selecionados. Não inclui déficit, perdas ou ressuscitação.</p>
  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"><label className="grid gap-1 text-xs font-semibold">Peso da identificação (kg)<input readOnly className="rounded border bg-muted p-2" value={s.peso||''} /></label><label className="grid gap-1 text-xs font-semibold">PCAL (×100 kcal)<input readOnly aria-label="Peso calórico calculado" className="min-w-0 rounded border bg-muted p-2" value={referencia?formatarPcalPediatrico(referencia.pcal):''}/></label>{select('Oferta',h.percentual,['60','70','80','90','100'].map(x=>[x,x+'%']),v=>alter({percentual:v}))}{select('Dividir em',h.intervaloHoras,['6','8','12','24'].map(x=>[x,x+'/'+x+' h']),v=>alter({intervaloHoras:v}))}</div>
  <div className="mt-2 grid gap-2 sm:grid-cols-3">{select('NaCl disponível',h.naclConcentracao,[['20','20%'],['10','10%']],v=>alter({naclConcentracao:v}))}{select('KCl disponível',h.kclConcentracao,[['0','Não adicionar'],['19.2','19,2%'],['10','10%']],v=>alter({kclConcentracao:v,kclAlvoMeqL:v==='0'?'0':'20'}))}{select('SG concentrado disponível',h.glicoseConcentracao,[['25','25% — manter 5% final'],['0','Sem ampola — calcular SG 5% diluído']],v=>alter({glicoseConcentracao:v}))}</div>
  {h.kclConcentracao!=='0'&&<p className="mt-2 text-xs font-semibold text-amber-700">KCl alvo 20 mmol/L: conferir potássio sérico, função renal e diurese antes de adicionar. Nunca usar KCl concentrado diretamente.</p>}
  {!valido?<p role="alert" className="mt-2 rounded border border-amber-400 p-2 text-xs">Informe idade de pelo menos 1 mês e peso entre 3 e 100 kg na identificação. Recém-nascidos e alterações graves exigem protocolo específico.</p>:<div className="mt-3 rounded border bg-background p-3" data-p6-acoes="bloco"><p className="mb-1 text-xs font-semibold">Referência 100%: {referencia?formatarPcalPediatrico(referencia.manutencaoMlDia):'—'} mL/24h · oferta selecionada: {h.percentual}%</p><strong>24 h: {fmt(r.dia)} mL · {fmt(r.porHora)} mL/h · a cada {h.intervaloHoras} h: {fmt(r.total)} mL</strong><p className="mt-2 font-semibold">Por período: SG 5% {fmt(r.sg5Ml)} mL + NaCl {h.naclConcentracao}% {fmt(r.naMl)} mL{r.kMl>0?` + KCl ${h.kclConcentracao.replace('.',',')}% ${fmt(r.kMl)} mL`:''}{r.gMl>0?` + SG 25% ${fmt(r.gMl)} mL`:''}.</p><p className="mt-1 text-xs">Volume final {fmt(r.total)} mL. Na 154 mmol/L; K {r.kMl>0?'20':'0'} mmol/L; glicose {fmt(r.glicoseFinal)}%. Se partir de uma bolsa com o volume final de SG 5%, retirar {fmt(r.total-r.sg5Ml)} mL antes das adições.</p><p className="mt-2 text-xs text-muted-foreground">Preparar com produtos estéreis e conferir na farmácia. Verificar eletrólitos, glicemia, diurese e balanço; solução pronta isotônica com glicose é preferível quando disponível. <a className="underline" target="_blank" rel="noreferrer" href="https://www.rch.org.au/clinicalguide/guideline_index/intravenous_fluids/">Fonte clínica</a>.</p><button type="button" disabled={readonly} className="mt-2 rounded bg-primary px-3 py-2 text-xs font-bold text-primary-foreground disabled:opacity-50" onClick={()=>{const linha=`HIDRATAÇÃO PEDIÁTRICA — SG 5% ${fmt(r.sg5Ml)} mL + NaCl ${h.naclConcentracao}% ${fmt(r.naMl)} mL${r.kMl?` + KCl ${h.kclConcentracao}% ${fmt(r.kMl)} mL`:''}${r.gMl?` + SG 25% ${fmt(r.gMl)} mL`:''}; volume final ${fmt(r.total)} mL em ${h.intervaloHoras} h (${fmt(r.porHora)} mL/h). CONFERIR preparo e eletrólitos.`;if(window.confirm(`Adicionar à prescrição para revisão?\n\n${linha}`))update(old=>({...old,prescManual:[...(old.prescManual||[]),linha]}))}} data-p6-acao="principal">Adicionar à prescrição para revisão</button></div>}
 </section>
}
