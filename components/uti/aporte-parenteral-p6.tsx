import {calcularAporteParenteralP6, EMULSOES_PARENTERAL_P6, type CampoParenteralP6} from '@/lib/aporte-parenteral-p6'
import {KABIVEN_1026} from '@/lib/kabiven-1026-p6'
import {ComposicaoKabivenP6} from './kabiven-1026-p6'

const formatar = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2})

export function AporteParenteralP6({valores, campos, alterar, persistir, titulo='Aporte estimado da NPT'}: {
  valores: Record<string, string>
  campos: readonly CampoParenteralP6[]
  alterar?: (nome: string, valor: string) => void
  persistir?: () => void
  titulo?: string
}) {
  const {total, etapas, dia, aviso, motivoDia, volumeEstimado, componentesDesconhecidos} = calcularAporteParenteralP6(valores, campos)
  const kabiven = valores.padraoParenteral===KABIVEN_1026.id
  const emUso = EMULSOES_PARENTERAL_P6.filter(({id}) => [1, 2].some(etapa => valores[`np-${id}-${etapa}`]?.trim()))

  return <section aria-label={titulo} className="space-y-2 rounded-md border p-3 text-sm">
    <h4 className="font-bold">{titulo}</h4>
    {aviso && <p role="status">{aviso}</p>}
    {total && <>
      {kabiven && <ComposicaoKabivenP6/>}
      <div className="overflow-x-auto"><table className="w-full text-left tabular-nums">
        <thead><tr><th scope="col">Período</th><th scope="col">Volume (mL)</th><th scope="col">Energia (kcal)</th><th scope="col">Proteína (g)</th></tr></thead>
        <tbody>
          {!kabiven&&etapas?.map(e=><tr key={e.etapa} className="border-t"><th scope="row" className="py-2 pr-2 font-medium">{e.etapa}ª etapa</th><td>{formatar.format(e.volume)}</td><td>{formatar.format(e.kcal)}</td><td>{formatar.format(e.proteina)}</td></tr>)}
          <tr className="border-t font-semibold"><th scope="row" className="py-2 pr-2">{kabiven?'Bolsa inteira':'Total preparado'}</th><td>{formatar.format(total.volume)}</td><td>{formatar.format(total.kcal)}</td><td>{formatar.format(total.proteina)}</td></tr>
          {dia && <tr className="border-t font-semibold"><th scope="row" className="py-2 pr-2">Infusão em 24 h</th><td>{formatar.format(dia.volume)}</td><td>{formatar.format(dia.kcal)}</td><td>{formatar.format(dia.proteina)}</td></tr>}
        </tbody>
      </table></div>
      {motivoDia && <p role="status">{motivoDia}</p>}
      {dia && <p className="text-muted-foreground">Infusão contínua a {valores.gotejamento.trim()} mL/h{kabiven?', limitada ao volume de uma bolsa em 24 h.':', seguindo a ordem das etapas até completar 24 h ou acabar o volume preparado.'}</p>}
      {volumeEstimado && <p className="text-muted-foreground">Volume estimado pela soma dos componentes com volume conhecido. Para usar o volume preparado, preencha o volume total de cada etapa na ficha.</p>}
      {componentesDesconhecidos && <p className="font-medium">A energia e a proteína do campo “Outros” ficam fora da estimativa, pois a composição não foi informada.</p>}
    </>}
    {!kabiven && alterar && emUso.length > 0 && <div className="space-y-2">
      <p className="text-muted-foreground">Confira as kcal/mL na bula da emulsão utilizada. O valor de referência aparece como sugestão em cada campo.</p>
      {emUso.map(emulsao => {
        const nome = `npt-kcal-${emulsao.id}`
        const referencia = String(emulsao.kcalPorMl).replace('.', ',')
        return <label key={nome} className="block">
          <span className="font-medium">{emulsao.nome} (kcal/mL)</span>
          <input className="ml-2 w-24 rounded-md border bg-background px-2 py-1" inputMode="decimal" value={valores[nome] || ''} placeholder={referencia} onChange={e => alterar(nome, e.target.value)} onBlur={persistir}/>
          <span className="ml-2 text-xs text-muted-foreground">Ref. {referencia} kcal/mL · <a className="underline" href={emulsao.bula} target="_blank" rel="noreferrer">{emulsao.referencia}</a></span>
        </label>
      })}
    </div>}
    {kabiven ? <p className="text-muted-foreground">O cálculo usa a fração da bolsa infundida e os totais da bula. A proteína corresponde à quantidade de aminoácidos.</p> : <details className="text-muted-foreground">
      <summary className="cursor-pointer font-medium">Como o aporte é calculado</summary>
      <p className="mt-1">Glicose intravenosa: 3,4 kcal/g. Aminoácidos 10%: 0,1 g de proteína equivalente e 0,4 kcal por mL. A energia total inclui glicose, aminoácidos e emulsão lipídica.</p>
      <p className="mt-1"><a className="underline" href="https://labeling.pfizer.com/ShowLabeling.aspx?id=4329#page=10" target="_blank" rel="noreferrer">Referência da glicose</a> · <a className="underline" href="https://www.fresenius-kabi.com/br/documents/AMINOVEN_Bula_Paciente.2021.pdf#page=2" target="_blank" rel="noreferrer">Bula de Aminoven 10%</a></p>
    </details>}
  </section>
}
