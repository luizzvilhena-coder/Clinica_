'use client'
import {estimarPerdasInsensiveis} from '@/lib/revisao-fluidos'
import {Field,Grid,TextInput,SelectInput,Checkbox} from './form'
export function CalculadoraInsensiveis({dados,dado,peso,temperatura}:{dados:Record<string,string>;dado:(k:string,v:string)=>void;peso:string;temperatura?:string}){
 const r=estimarPerdasInsensiveis(dados,peso)
 const fmt=(v:number|null)=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:0})+' mL'
 const numero=(rotulo:string,key:string,base='')=><Field label={rotulo}><TextInput type="number" min={0} step="any" value={dados[key]??base} onChange={v=>dado(key,v)}/></Field>
 return <details className="rounded-md border p-2"><summary className="cursor-pointer font-semibold">Calcular perdas insensíveis e sudorese</summary><div className="mt-2 space-y-2">
 <p>Estimativa para adulto: peso {peso||'—'} kg e período {dados.fluidosHoras||'—'} h. Use o mesmo intervalo das entradas e saídas.</p>
 {numero('Perda basal [mL/kg/24 h]','piBaseKgDia','10')}
 <Checkbox checked={dados.piFebre==='sim'} onChange={v=>dado('piFebre',v?'sim':'nao')}>Febre no período</Checkbox>
 {dados.piFebre==='sim'&&<><Grid>{numero('Temperatura representativa durante a febre [°C]','piTemperatura')}{numero('Duração da febre no período [h]','piHorasFebre')}{numero('Adicional [mL/kg/24 h por °C acima de 37]','piFatorFebre','1')}</Grid>{temperatura&&<button type="button" className="rounded border px-2 py-1" onClick={()=>dado('piTemperatura',temperatura)}>Usar temperatura registrada: {temperatura} °C</button>}</>}
 <Checkbox checked={dados.piSudorese==='sim'} onChange={v=>dado('piSudorese',v?'sim':'nao')}>Sudorese visível</Checkbox>
 {dados.piSudorese==='sim'&&<><Grid><Field label="Intensidade observada"><SelectInput value={dados.piIntensidadeSuor||''} placeholder="Selecionar" onChange={v=>dado('piIntensidadeSuor',v)} options={['Discreta','Moderada','Intensa']}/></Field>{numero('Taxa de sudorese estimada pelo examinador [mL/h]','piSuorMlHora')}{numero('Duração da sudorese no período [h]','piHorasSuor')}<Field label="Já incluída em outras perdas medidas?"><SelectInput value={dados.piSuorJaContado||''} placeholder="Confirmar" onChange={v=>dado('piSuorJaContado',v)} options={[{value:'sim',label:'Sim — não contar novamente'},{value:'nao',label:'Não — incluir na estimativa'}]}/></Field></Grid><p>Sudorese visível é uma perda separada. A intensidade não tem conversão universal em mL: informe a taxa estimada conforme avaliação e protocolo local.</p></>}
 {r.total===null?<p role="status">Preencher: {r.faltam.join('; ')}.</p>:<output className="block rounded border bg-blue-50 p-2 dark:bg-blue-950/20" aria-live="polite"><b>Perdas não medidas estimadas: {fmt(r.total)}</b><p>Basal {fmt(r.basal)} + adicional térmico {fmt(r.febre)} + sudorese ainda não contada {fmt(r.sudorese)}.</p></output>}
 <Checkbox checked={dados.fluidosInsensiveisModo==='calculado'} onChange={v=>dado('fluidosInsensiveisModo',v?'calculado':'manual')}>Usar esta estimativa no balanço ajustado</Checkbox>
 <p>Fórmula de estimativa, com precisão limitada. Não é reposição automática: a perda basal já faz parte da referência usual de manutenção. Queimaduras, abdome aberto e umidificação respiratória exigem individualização.</p>
 <details><summary>Fórmula e referência</summary><p>Basal = peso × mL/kg/dia × horas/24. Febre = peso × graus acima de 37 × fator × horas de febre/24. Sudorese = taxa informada × horas, se ainda não contabilizada.</p><a className="underline" href="https://www.ncbi.nlm.nih.gov/books/NBK544219/" target="_blank" rel="noreferrer">NCBI Bookshelf — Insensible Fluid Loss, atualização 2025</a></details>
 </div></details>
}

