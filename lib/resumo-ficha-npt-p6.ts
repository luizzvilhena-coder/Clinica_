import {calcularAporteParenteralP6} from './aporte-parenteral-p6'
import {CAMPOS_CALCULO_PINOTTI_P6,valoresCalculoPinottiP6} from './parenteral-pinotti-p6'
import {KABIVEN_1026,linhasFichaKabivenP6} from './kabiven-1026-p6'
import modelos from './documentos-adicionados-p6.json'

const numero=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:2})
const ml=(n:number)=>String(Number(n.toFixed(6))).replace('.',',')
type Valores=Record<string,string>

// Os totais derivados são calculados na abertura, edição e exportação.
// Não gravá-los como volumes manuais impede que fiquem desatualizados.
export function resumoFichaNptP6(v:Valores,pinotti:boolean){
 const kabiven=v.padraoParenteral===KABIVEN_1026.id
 const calculo=pinotti?valoresCalculoPinottiP6(v):v
 const campos=pinotti?CAMPOS_CALCULO_PINOTTI_P6:modelos.parenteral.fields
 const aporte=calcularAporteParenteralP6(calculo,campos)
 const {total,etapas,dia}=aporte
 const linhas=kabiven?linhasFichaKabivenP6(pinotti):[]
 const automaticos:Valores={}
 if(total&&etapas){
  if(!pinotti&&!kabiven){
   for(const e of etapas){
    const nome='volumeTotal-'+e.etapa
    if(!v[nome]?.trim())automaticos[nome]=ml(e.volume)
   }
   if(!v.volumeFinal?.trim())automaticos.volumeFinal=ml(total.volume)
  }
  // Rodapé livre de cada modelo. O mesmo texto aparece na prévia e na impressão.
  const pos={x:pinotti?31:54,w:pinotti?790:477,tamanho:9}
  const y=pinotti?539:737
  const volumes=kabiven?'Bolsa única':etapas.map(e=>e.etapa+'ª etapa '+numero(e.volume)+' mL').join('   /   ')
  linhas.push({...pos,y,texto:volumes+'   /   Total preparado '+numero(total.volume)+' mL'})
  const resumo=(a:typeof total)=>numero(a.kcal)+' kcal · '+numero(a.proteina)+' g de aminoácidos'
  linhas.push({...pos,y:y+13,texto:'Aporte estimado da composição · '+resumo(total)})
  if(dia)linhas.push({...pos,y:y+26,texto:'Estimativa em 24 h a '+v.gotejamento.trim()+' mL/h · '+numero(dia.volume)+' mL · '+resumo(dia)})
  if(aporte.componentesDesconhecidos)linhas.push({...pos,y:y+39,texto:'A energia e os aminoácidos de outros componentes não entram na estimativa.'})
 }
 return {linhas,automaticos,aporte,calculo,campos}
}
