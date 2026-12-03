'use client'
import {estimarPerdasInsensiveis} from '@/lib/revisao-fluidos'
import {Field,Grid,TextInput,SelectInput,Checkbox} from './form'
import {sincronizarCamposTexto} from './campo-texto-fluido'
export function CalculadoraInsensiveis({dados,dado,peso,temperatura}:{dados:Record<string,string>;dado:(k:string,v:string)=>void;peso:string;temperatura?:string}){
 const r=estimarPerdasInsensiveis(dados,peso)
 const fmt=(v:number|null)=>v===null?'Aguardando dados':v.toLocaleString('pt-BR',{maximumFractionDigits:1})+' mL'
 const numero=(rotulo:string,key:string,base='')=><Field label={rotulo}><TextInput type="number" min={0} step="any" value={dados[key]??base} onChange={v=>dado(key,v)}/></Field>
 return <section className="rounded-md border p-2"><b>Perdas insensíveis e sudorese</b><div className="mt-2 space-y-2">
 <p>Estimativa para adulto: peso {peso||'—'} kg e período {dados.fluidosHoras||'—'} h. Use o mesmo intervalo das entradas e saídas.</p>
 {numero('Período total avaliado [h] · mesmo período da etapa 2','fluidosHoras')}
 {numero('Perda basal [mL/kg/24 h] · 12 equivale a 0,5 mL/kg/h','piBaseKgDia','12')}
 <Checkbox checked={dados.piFebre==='sim'} onChange={v=>dado('piFebre',v?'sim':'nao')}>Febre no período</Checkbox>
 {dados.piFebre==='sim'&&<><Grid>{numero('Temperatura representativa durante a febre [°C]','piTemperatura')}{numero('Duração da febre no período [h]','piHorasFebre')}<Field label="Método do adicional térmico"><SelectInput value={dados.piMetodoFebre??(dados.piFatorFebre!==undefined?'peso':'adulto-dia')} onChange={v=>dado('piMetodoFebre',v)} options={[{value:'adulto-dia',label:'Adulto: 100–150 mL/dia por °C'},{value:'peso',label:'Fator por peso individualizado'}]}/></Field>{(dados.piMetodoFebre??(dados.piFatorFebre!==undefined?'peso':'adulto-dia'))==='peso'?numero('Adicional [mL/kg/24 h por °C acima de 37]','piFatorFebre','1'):numero('Adicional [mL/24 h por °C acima de 37] · 100–150','piAdicionalFebreDia','125')}</Grid>{temperatura&&<button type="button" className="rounded border px-2 py-1" onClick={()=>dado('piTemperatura',temperatura)}>Usar temperatura registrada: {temperatura} °C</button>}<p>Use a temperatura representativa das horas febris, não o pico como se durasse todo o dia. Referência inicial: 125 × (temperatura − 37) × horas de febre / 24.</p></>}
 <Checkbox checked={dados.piSudorese==='sim'} onChange={v=>dado('piSudorese',v?'sim':'nao')}>Sudorese visível</Checkbox>
 {dados.piSudorese==='sim'&&<><Grid><Field label="Intensidade observada"><SelectInput value={dados.piIntensidadeSuor||''} placeholder="Selecionar" onChange={v=>dado('piIntensidadeSuor',v)} options={['Discreta','Moderada','Intensa']}/></Field>{numero('Taxa de sudorese estimada pelo examinador [mL/h]','piSuorMlHora')}{numero('Duração da sudorese no período [h]','piHorasSuor')}<Field label="Já incluída em outras perdas medidas?"><SelectInput value={dados.piSuorJaContado||''} placeholder="Confirmar" onChange={v=>dado('piSuorJaContado',v)} options={[{value:'sim',label:'Sim — não contar novamente'},{value:'nao',label:'Não — incluir na estimativa'}]}/></Field></Grid><p>Sudorese visível é uma perda separada. A intensidade não tem conversão universal em mL: informe a taxa estimada conforme avaliação e protocolo local.</p></>}
 <button type="button" className="min-h-10 rounded border px-3 py-2 font-semibold" onClick={sincronizarCamposTexto}>Calcular perdas</button>
 <output className="block rounded border bg-blue-50 p-2 dark:bg-blue-950/20" aria-live="polite"><p><b>Adicional pela febre: {fmt(r.febre)}</b>{dados.piFebre!=='sim'?' · febre não marcada':''}.</p><p>Basal: {fmt(r.basal)} · sudorese ainda não contada: {fmt(r.sudorese)}{dados.piSudorese!=='sim'?' · sudorese não marcada, adicional zero':''}.</p><b>Total de perdas não medidas: {fmt(r.total)}</b></output>
 {r.faltam.length>0&&<div role="status" className="rounded border border-amber-600 p-2"><b>Para concluir o total, corrigir:</b><ul className="list-disc pl-5">{r.faltam.map(v=><li key={v}>{v}</li>)}</ul><p>Os resultados válidos continuam visíveis acima.</p></div>}
 <Checkbox checked={dados.fluidosInsensiveisModo==='calculado'} onChange={v=>dado('fluidosInsensiveisModo',v?'calculado':'manual')}>Usar esta estimativa no balanço ajustado</Checkbox>
 <p>Fórmula de estimativa, com precisão limitada. Não é reposição automática: a perda basal já faz parte da referência usual de manutenção. Queimaduras, abdome aberto e umidificação respiratória exigem individualização.</p>
 <details><summary>Fórmula e referência</summary><p>Basal = peso × mL/kg/dia × horas/24. Febre no adulto = adicional de 100–150 × graus acima de 37 × horas de febre/24. No método individualizado por peso, usa-se peso × fator no lugar do adicional diário. Sudorese = taxa informada × horas, se ainda não contabilizada.</p><a className="underline" href="https://www.ncbi.nlm.nih.gov/books/NBK544219/" target="_blank" rel="noreferrer">NCBI Bookshelf — Insensible Fluid Loss</a><br/><a className="underline" href="https://accessmedicine.mhmedical.com/content.aspx?bookid=3594&sectionid=299521761" target="_blank" rel="noreferrer">CMDT 2026 — Fluid Management</a></details>
 </div></section>
}


