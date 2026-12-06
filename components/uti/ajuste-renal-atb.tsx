'use client'

import {createPortal} from 'react-dom'
import {useEffect,useState} from 'react'
import {calcTfg,creatininaClcrP6,type LeitoState} from '@/lib/uti'

const REFERENCIA_UCSF='https://idmp.ucsf.edu/adult-antimicrobial-dosing-non-dialysis'
const REFERENCIA_HD='https://idmp.ucsf.edu/antimicrobial-dosing-intermittent-continuous-hemodialysis'
const REFERENCIA_VANCO='https://www.idsociety.org/practice-guideline/vancomycin'

type Faixa={titulo:string;min?:number;minExclusivo?:boolean;max?:number;maxExclusivo?:boolean;dose:string;infusao:string}
type Regime={titulo:string;faixas:Faixa[];observacao?:string}
type Protocolo={nome:string;regimes:Regime[];observacao?:string;fonte?:string}
const f=(titulo:string,min:number|undefined,max:number|undefined,dose:string,infusao='Infusão curta: confirmar tempo no protocolo local.',minExclusivo=false,maxExclusivo=false):Faixa=>({titulo,min,max,dose,infusao,minExclusivo,maxExclusivo})

const TABELAS:Record<string,Protocolo>={
 'CEFEPIME':{nome:'Cefepime',regimes:[
  {titulo:'Infecção grave (Pseudomonas, neutropenia febril, meningite) · infusão curta',faixas:[
    f('>60',60,undefined,'2 g IV a cada 8 h',undefined,true),
    f('30–60',30,60,'2 g IV a cada 12 h'),
    f('10–29',10,30,'2 g IV a cada 24 h',undefined,false,true),
    f('<10',undefined,10,'1 g IV a cada 24 h',undefined,false,true)]},
  {titulo:'Infecção não grave · infusão curta',faixas:[
    f('>60',60,undefined,'2 g IV a cada 12 h',undefined,true),
    f('30–60',30,60,'2 g IV a cada 24 h'),
    f('10–29',10,30,'1 g IV a cada 24 h',undefined,false,true),
    f('<10',undefined,10,'500 mg IV a cada 24 h',undefined,false,true)]},
  {titulo:'Infusão prolongada (apenas quando indicada por infectologia/farmácia)',faixas:[
    f('>60',60,undefined,'2 g IV a cada 8 h','Infundir cada manutenção em 4 h; dose de ataque 2 g em 30 min.',true),
    f('30–60',30,60,'2 g IV a cada 12 h','Infundir cada manutenção em 4 h; dose de ataque 2 g em 30 min.'),
    f('<30',undefined,30,'Usar esquema de infusão curta','Ajustar pela gravidade; não aplicar infusão prolongada nesta faixa.',false,true)]}
 ],observacao:'Risco de neurotoxicidade quando há acúmulo. Reavaliar após mudança da função renal.'},
 'MEROPENEM':{nome:'Meropenem',regimes:[
  {titulo:'Esquema padrão · infusão curta',faixas:[
    f('>50',50,undefined,'1 g IV a cada 8 h',undefined,true),
    f('26–50',26,50,'1 g IV a cada 12 h'),
    f('10–25',10,26,'500 mg IV a cada 12 h',undefined,false,true),
    f('<10',undefined,10,'500 mg IV a cada 24 h',undefined,false,true)]},
  {titulo:'Meningite / fibrose cística · infusão curta',faixas:[
    f('>50',50,undefined,'2 g IV a cada 8 h',undefined,true),
    f('26–50',26,50,'2 g IV a cada 12 h'),
    f('10–25',10,26,'1 g IV a cada 12 h',undefined,false,true),
    f('<10',undefined,10,'1 g IV a cada 24 h',undefined,false,true)]},
  {titulo:'Infusão prolongada · esquema padrão (quando indicada)',faixas:[
    f('>50',50,undefined,'1 g IV a cada 8 h','Manutenção em 3 h; dose de ataque 1 g em 30 min.',true),
    f('26–50',26,50,'1 g IV a cada 12 h','Manutenção em 3 h; dose de ataque 1 g em 30 min.'),
    f('<26',undefined,26,'Usar infusão curta','Infusão prolongada não prevista nesta faixa.',false,true)]}
 ],observacao:'A escolha da dose inicial depende da infecção e da exposição desejada.'},
 'PIPERACILINA/TAZOBACTAM':{nome:'Piperacilina/tazobactam',regimes:[
  {titulo:'Infusão prolongada (protocolo UCSF, quando aplicável)',faixas:[
    f('>20',20,undefined,'Ataque 4,5 g IV uma vez, depois 4,5 g IV a cada 8 h','Ataque em 30 min; cada manutenção em 4 h.',true),
    f('≤20',undefined,20,'Usar esquema de infusão curta','Rever indicação e cobertura; protocolo prolongado não aplicável.') ]},
  {titulo:'Infusão curta · infecções sem Pseudomonas',faixas:[
    f('>50',50,undefined,'3,375 g IV a cada 6 h',undefined,true),
    f('10–50',10,50,'3,375 g IV a cada 8 h'),
    f('<10',undefined,10,'2,25 g IV a cada 8 h',undefined,false,true)]},
  {titulo:'Infusão curta · Pseudomonas suspeita/confirmada',faixas:[
    f('>20',20,undefined,'4,5 g IV a cada 6 h',undefined,true),
    f('≤20',undefined,20,'3,375 g IV a cada 8 h')]}
 ],observacao:'A UCSF prioriza infusão prolongada quando não há contraindicações locais; outros serviços preferem a curta.'},
 'CEFTAZIDIMA':{nome:'Ceftazidima',regimes:[
  {titulo:'Todas as indicações · infusão curta',faixas:[
    f('>50',50,undefined,'2 g IV a cada 8 h',undefined,true),
    f('31–50',31,50,'2 g IV a cada 12 h'),
    f('15–30',15,31,'2 g IV a cada 24 h',undefined,false,true),
    f('<15',undefined,15,'1 g IV a cada 24 h',undefined,false,true)]},
  {titulo:'Infusão prolongada (quando indicada)',faixas:[
    f('>50',50,undefined,'2 g IV a cada 8 h','Manutenção em 4 h; ataque 2 g em 30 min.',true),
    f('31–50',31,50,'2 g IV a cada 12 h','Manutenção em 4 h; ataque 2 g em 30 min.'),
    f('<31',undefined,31,'Usar infusão curta','Não aplicar protocolo prolongado nesta faixa.',false,true)]}
 ]},
 'CIPROFLOXACINO':{nome:'Ciprofloxacino',regimes:[
  {titulo:'Esquema usual · IV',faixas:[
    f('>50',50,undefined,'400 mg IV a cada 12 h',undefined,true),
    f('30–50',30,50,'400 mg IV a cada 12 h'),
    f('<30',undefined,30,'400 mg IV a cada 24 h',undefined,false,true)]},
  {titulo:'Pseudomonas / bacteremia por Gram-negativos · IV',faixas:[
    f('>50',50,undefined,'400 mg IV a cada 8 h',undefined,true),
    f('30–50',30,50,'400 mg IV a cada 12 h'),
    f('<30',undefined,30,'400 mg IV a cada 24 h',undefined,false,true)]}
 ],observacao:'Regimes IV de referência; a administração oral e a dose variam conforme indicação.'},
 'LEVOFLOXACINO':{nome:'Levofloxacino',regimes:[
  {titulo:'Outras infecções (inclui bacteremia por Gram-negativos)',faixas:[
    f('>50',50,undefined,'750 mg IV/VO a cada 24 h','IV: conferir o tempo pela apresentação e protocolo local.',true),
    f('20–50',20,50,'750 mg IV/VO a cada 48 h','IV: conferir tempo local.'),
    f('<20',undefined,20,'750 mg uma vez, depois 500 mg IV/VO a cada 48 h','IV: conferir tempo local.',false,true)]},
  {titulo:'Infecção urinária',faixas:[
    f('>50',50,undefined,'500 mg IV/VO a cada 24 h',undefined,true),
    f('20–50',20,50,'500 mg uma vez, depois 250 mg IV/VO a cada 24 h'),
    f('<20',undefined,20,'500 mg uma vez, depois 250 mg IV/VO a cada 48 h',undefined,false,true)]}
 ]},
 'IMIPENEM':{nome:'Imipenem/cilastatina',regimes:[
  {titulo:'Infecção por Gram-negativo / Nocardia',faixas:[
    f('>60',60,undefined,'500 mg IV a cada 6 h',undefined,true),
    f('30–60',30,60,'250 mg IV a cada 6 h'),
    f('15–29',15,30,'250 mg IV a cada 8 h',undefined,false,true),
    f('<15',undefined,15,'Considerar alternativa; consultar infectologia/farmácia clínica',undefined,false,true)]}
 ],observacao:'Pontos de corte próximos exigem confirmação; risco de convulsões com acúmulo.'}
}
const IDENTIFICAVEIS=[
 ['CEFTAZIDIMA/AVIBACTAM',/CEFTAZIDIM[A]?[^A-Z0-9]*AVIBACTAM/],
 ['MEROPENEM/VABORBACTAM',/MEROPENEM[^A-Z0-9]*VABORBACTAM/],
 ['PIPERACILINA/TAZOBACTAM',/PIPERACILINA|TAZOBACTAM/],
 ['CEFEPIME',/CEFEPIME/],['MEROPENEM',/MEROPENEM/],['CEFTAZIDIMA',/CEFTAZIDIMA/],
 ['IMIPENEM',/IMIPENEM/],['VANCOMICINA',/VANCOMICINA/],
 ['AMICACINA',/AMICACINA/],['GENTAMICINA',/GENTAMICINA/],
 ['CIPROFLOXACINO',/CIPROFLOXACINO/],['LEVOFLOXACINO',/LEVOFLOXACINO/],
 ['ERTAPENEM',/ERTAPENEM/],['AMPICILINA',/AMPICILINA/],['AMOXICILINA',/AMOXICILINA/],
 ['SULFAMETOXAZOL/TRIMETOPRIMA',/SULFAMETOXAZOL|TRIMETOPRIMA/],
 ['ACICLOVIR',/ACICLOVIR/]
] as const
export function identificarAtbRenal(texto:string):string|null{
 const limpo=texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
 return IDENTIFICAVEIS.find(([,regex])=>regex.test(limpo))?.[0]||null
}
function pertence(faixa:Faixa,clcr:number){
 const minimo=faixa.min===undefined||(faixa.minExclusivo?clcr>faixa.min:clcr>=faixa.min)
 const maximo=faixa.max===undefined||(faixa.maxExclusivo?clcr<faixa.max:clcr<=faixa.max)
 return minimo&&maximo
}
export function AjusteRenalAtbPopup({medicamento,dados,pediatria,onClose,fixo=false}:{medicamento:string;dados:LeitoState;pediatria?:boolean;onClose:()=>void;fixo?:boolean}){
 const codigo=identificarAtbRenal(medicamento)||''
 const referencia=TABELAS[codigo]
 const [indice,setIndice]=useState(0)
 useEffect(()=>setIndice(0),[codigo])
 const idade=Number(String(dados.idade||'').replace(',','.'))
 const crianca=Boolean(pediatria||(Number.isFinite(idade)&&idade>0&&idade<18))
 const dialise=Boolean(dados.hdSim)
 const sexoConhecido=dados.sexo==='Masculino'||dados.sexo==='Feminino'
 const origemCreatinina=creatininaClcrP6(dados)
 const clearance=!crianca&&!dialise&&sexoConhecido?calcTfg(dados):null
 const calculado=clearance!==null&&Number.isFinite(clearance)&&clearance>0
 const guia=referencia?.regimes[indice]||null
 useEffect(()=>{
  const esc=(e:KeyboardEvent)=>{
   if(e.key!=='Escape')return
   e.preventDefault();e.stopImmediatePropagation();onClose()
  }
  document.addEventListener('keydown',esc,true)
  return ()=>document.removeEventListener('keydown',esc,true)
 },[onClose])
 const popup=<div className={(fixo?'fixed':'absolute')+" inset-0 z-[15000] flex items-center justify-center bg-black/55 p-2 sm:p-4"} onClick={e=>{e.stopPropagation();onClose()}}>
  <section role="dialog" aria-modal="true" aria-label="Consulta de ajuste renal do antibiótico" onClick={e=>e.stopPropagation()} className="flex max-h-[88%] w-full max-w-2xl flex-col overflow-hidden rounded-xl border-2 border-primary/30 bg-card text-foreground shadow-2xl">
   <header className="flex shrink-0 items-start justify-between gap-2 border-b p-3">
    <div className="min-w-0"><h2 className="text-sm font-bold">Ajuste renal · {referencia?.nome||codigo||'Antimicrobiano'}</h2>
     <p className="mt-1 break-words text-[11px] text-muted-foreground">{medicamento}</p></div>
    <button type="button" onClick={onClose} aria-label="Fechar consulta renal" className="rounded-md border px-3 py-1.5 text-sm font-bold">×</button>
   </header>
   <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 text-xs">
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-2">
     <p className="text-xs text-amber-800 dark:text-amber-200">{origemCreatinina.aviso}{origemCreatinina.texto?' Valor utilizado: '+origemCreatinina.texto+(origemCreatinina.unidadeAssumida?' mg/dL (unidade assumida)':''):''}</p><p className="font-bold">ClCr Cockcroft–Gault: {calculado?clearance!.toFixed(1)+' mL/min':'não disponível para enquadramento'}</p>
     <p className="mt-1 text-[11px] text-muted-foreground">{crianca?'Pediatria: não aplicar tabelas adultas nem Cockcroft–Gault.':dialise?'Diálise/Terapia renal substitutiva registrada: usar protocolo específico do método.':!sexoConhecido?'Sexo não informado para Cockcroft–Gault; confira identificação.':!calculado?'Informe idade, peso, sexo e uma creatinina válida; a tabela completa permanece disponível.':'Valores sem unidade são considerados mg/dL. Estimativa para referência: confira a data, a unidade e a estabilidade renal.'}</p>
    </div>
    {codigo==='VANCOMICINA'&&<p className="rounded border border-amber-600/40 bg-amber-500/10 p-2 font-semibold">Vancomicina: não é seguro definir dose e intervalo somente pelo clearance. Para infecções graves por MRSA, priorizar monitorização AUC/MIC (alvo usual 400–600 quando MIC=1), função renal e níveis séricos. Revisar dose de ataque/manutenção, especialmente em choque e diálise.</p>}
    {(codigo==='AMICACINA'||codigo==='GENTAMICINA')&&<p className="rounded border border-amber-600/40 bg-amber-500/10 p-2 font-semibold">Aminoglicosídeo: requer peso de dosagem, indicação, estratégia de intervalo e concentração sérica terapêutica. Não calcular automaticamente doses/intervalos neste painel; conferir farmacocinética e protocolo local.</p>}
    {!referencia&&codigo!=='VANCOMICINA'&&codigo!=='AMICACINA'&&codigo!=='GENTAMICINA'&&<p className="rounded border border-amber-600/40 bg-amber-500/10 p-2 font-semibold">Este antimicrobiano não tem tabela local de dose renal validada. Consulte diretamente a referência abaixo e a farmácia clínica antes de definir dose, intervalo e tempo de infusão.</p>}
    {referencia&&<>
     <label className="flex min-w-0 flex-col gap-1 font-semibold">Regime conforme indicação
      <select value={indice} onChange={e=>setIndice(Number(e.target.value))} className="h-10 w-full rounded border bg-background px-2 text-xs">
       {referencia.regimes.map((x,i)=><option value={i} key={x.titulo}>{x.titulo}</option>)}
      </select>
     </label>
     {crianca||dialise?<p className="rounded border border-amber-600/40 p-2 font-bold">As faixas abaixo são exclusivas para adultos sem diálise. Nenhuma foi selecionada para este paciente.</p>:null}
     <div className="space-y-1.5">
      {guia?.faixas.map(faixa=>{
       const ativa=!crianca&&!dialise&&calculado&&pertence(faixa,clearance!)
       return <div key={faixa.titulo} className={'rounded-md border p-2 '+(ativa?'border-emerald-600 bg-emerald-500/15 ring-1 ring-emerald-600/40':'border-border bg-background')}>
        <div className="flex flex-wrap justify-between gap-1"><strong>ClCr {faixa.titulo} mL/min</strong>{ativa&&<strong className="text-emerald-700 dark:text-emerald-300">Faixa estimada do paciente</strong>}</div>
        <p className="mt-1 font-semibold">{faixa.dose}</p><p className="mt-0.5 text-muted-foreground">{faixa.infusao}</p>
       </div>
      })}
     </div>
     {referencia.observacao&&<p className="text-[11px] text-muted-foreground">{referencia.observacao}</p>}
    </>}
    <p className="rounded border border-amber-600/30 bg-amber-500/10 p-2 text-[11px]"><b>Consulta, não prescrição automática.</b> Conferir gravidade, sítio da infecção, antibiograma/MIC, dose de ataque, peso, função renal em evolução, obesidade, neurotoxicidade e função dialítica. Doses de referência podem divergir do protocolo institucional. Creatinina instável/IRA pode tornar Cockcroft–Gault inadequado.</p>
    <div className="flex flex-wrap gap-x-3 gap-y-2 text-[11px] font-semibold">
     <a href={REFERENCIA_UCSF} target="_blank" rel="noreferrer" className="text-primary underline">UCSF · dose renal em adultos sem diálise</a>
     <a href={REFERENCIA_HD} target="_blank" rel="noreferrer" className="text-primary underline">UCSF · hemodiálise e CRRT</a>
     <a href={REFERENCIA_VANCO} target="_blank" rel="noreferrer" className="text-primary underline">IDSA/ASHP · vancomicina</a>
    </div>
   </div>
  </section>
 </div>
 return fixo&&typeof document!=='undefined'?createPortal(popup,document.body):popup
}


