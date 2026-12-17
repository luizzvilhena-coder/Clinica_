'use client'
type Props={escalaFonte?:number;rotulo?:string;titulo:string;hospital:string;paciente:string;data:string;texto:string;profissional:string;duasVias?:boolean;somenteLeitura?:boolean;onPaciente:(v:string)=>void;onData:(v:string)=>void;onTexto:(v:string)=>void}
/** Folha visual editável: os mesmos valores alimentam os campos e o PDF. */
export function DocumentoLivreImagemP6(p:Props){
 const fonte=(el:HTMLElement|null)=>{if(el)el.style.setProperty('font-size',(p.escalaFonte??1)+'rem','important')}
 return <details className="p6-documento-modo"><summary>{p.rotulo||'Preencher na imagem'}</summary><div className={'p6-documento-livre-folha'+(p.duasVias?' p6-documento-duas-vias':'')}>
  {Array.from({length:p.duasVias?2:1},(_,i)=><section key={i} className="p6-documento-livre-via" aria-label={p.titulo+' — via '+(i+1)}>
   <header><strong>{p.hospital||(p.rotulo?'Modelo geral do Clinic':'Selecione o hospital do cabeçalho')}</strong><h4>{p.titulo}</h4></header>
   <label>Paciente<input ref={fonte} aria-label={'Paciente na imagem — via '+(i+1)} value={p.paciente} readOnly={p.somenteLeitura} onChange={e=>p.onPaciente(e.target.value)}/></label>
   <label>Data<input ref={fonte} aria-label={'Data na imagem — via '+(i+1)} type="date" value={p.data} disabled={p.somenteLeitura} onChange={e=>p.onData(e.target.value)}/></label>
   <textarea ref={fonte} aria-label={'Texto na imagem — via '+(i+1)} value={p.texto} readOnly={p.somenteLeitura} onChange={e=>p.onTexto(e.target.value)} placeholder="Escreva diretamente no documento"/>
   <footer>{p.profissional}<br/>Assinatura / carimbo</footer>
  </section>)}
 </div></details>
}
