'use client'
import {useState} from 'react'
import {PPS_CAMPOS,PPS_NOME,avaliarPps} from '@/lib/pps'
import {SalvarInstrumento,useRegistroInstrumento} from './historico-instrumentos'

export function CalculadoraPps(){
 const registro=useRegistroInstrumento(PPS_NOME)
 const [respostas,setRespostas]=useState<Record<string,string>>((registro.ultimo?.entradas as Record<string,string>)||{})
 const [confirmado,setConfirmado]=useState(false)
 const [escolhido,setEscolhido]=useState('')
 const avaliacao=avaliarPps(respostas)
 const valor=avaliacao.sugestao??(escolhido!==''&&avaliacao.niveis.includes(Number(escolhido))?Number(escolhido):null)
 const resultado=valor===null?'':`PPS ${valor}% — avaliação conjunta das cinco dimensões${avaliacao.revisar?'; perfil com divergências, confirmado por avaliação clínica':''}.`
 const valido=avaliacao.completo&&valor!==null&&confirmado
 return <div className="space-y-2 px-3 pb-3">
  <p>Preencha as cinco dimensões segundo a capacidade funcional do paciente. O percentual usa o melhor enquadramento conjunto, com precedência de deambulação, atividade e autocuidado; não é soma, média ou menor percentual.</p>
  <div className="grid gap-2 sm:grid-cols-2">{PPS_CAMPOS.map(c=><label key={c.key}>{c.label}<select className="block w-full min-w-0 rounded border bg-background p-2" value={respostas[c.key]||''} onChange={e=>{setRespostas(v=>({...v,[c.key]:e.target.value}));setConfirmado(false);setEscolhido('')}}><option value="">Não avaliado</option>{c.opcoes.map((o,i)=><option key={i} value={i+1}>{o.label}</option>)}</select></label>)}</div>
  <div aria-live="polite">
   {!avaliacao.completo?<p>Preencha as cinco dimensões para obter a sugestão.</p>:!avaliacao.niveis.length?<p>Perfil incompatível entre as dimensões funcionais. Reveja deambulação, atividade e autocuidado; nenhum percentual foi atribuído.</p>:<>
    {avaliacao.sugestao!==null?<p className="font-bold">PPS sugerida: {avaliacao.sugestao}%</p>:<label>Faixa compatível: {avaliacao.niveis.map(n=>n+'%').join(' / ')}. Escolha o melhor enquadramento clínico.<select className="block rounded border bg-background p-2" value={escolhido} onChange={e=>{setEscolhido(e.target.value);setConfirmado(false)}}><option value="">Selecionar</option>{avaliacao.niveis.map(n=><option key={n} value={n}>{n}%</option>)}</select></label>}
    {avaliacao.revisar&&<p>Ingestão ou consciência divergem do perfil funcional. Revise o melhor enquadramento antes de confirmar; uma dimensão isolada não determina a PPS.</p>}
    {valor!==null&&<label className="flex items-center gap-2"><input type="checkbox" checked={confirmado} onChange={e=>setConfirmado(e.target.checked)}/>Confirmo o enquadramento clínico em {valor}%.</label>}
   </>}
  </div>
  <SalvarInstrumento registro={registro} entradas={respostas} valido={valido} resultado={resultado}/>
  <p className="text-xs">PPSv2 · © Victoria Hospice Society. Apoio ao enquadramento, sujeito à avaliação clínica. Não usar isoladamente para limitar intervenções.</p>
  <a className="block underline" href="https://victoriahospice.org/wp-content/uploads/2019/07/ppsv2_english_-_sample_-_dec_17.pdf" target="_blank" rel="noreferrer">Tabela, instruções e definições oficiais da PPSv2</a>
 </div>
}
