import {KABIVEN_1026 as b} from '@/lib/kabiven-1026-p6'

const br = (n:number) => n.toLocaleString('pt-BR',{maximumFractionDigits:4})
function Quantidades({valores,unidade}:{valores:Record<string,number>,unidade:string}){
 return <dl className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
  {Object.entries(valores).map(([nome,q])=><div key={nome} className="flex justify-between gap-2 border-b py-1">
   <dt>{nome}</dt><dd className="whitespace-nowrap tabular-nums">{br(q)} {unidade}</dd>
  </div>)}
 </dl>
}

export function ComposicaoKabivenP6(){
 return <div className="space-y-2 normal-case">
  <p className="font-semibold">Bolsa de três câmaras · via central exclusiva</p>
  <table className="w-full text-left tabular-nums">
   <thead><tr><th scope="col">Câmara</th><th scope="col">Volume</th><th scope="col">Por bolsa</th></tr></thead>
   <tbody>
    {([
     ['Glicose 19%',b.camarasMl.glicose,b.glicose],
     ['Aminoácidos com eletrólitos',b.camarasMl.aminoacidos,b.proteina],
     ['Lipídios (óleo de soja)',b.camarasMl.lipidos,b.lipidos],
    ] as const).map(([nome,ml,g])=><tr key={nome} className="border-t">
     <th scope="row" className="py-1 pr-2 font-normal">{nome}</th>
     <td className="whitespace-nowrap pr-2">{ml} mL</td><td className="whitespace-nowrap">{g} g</td>
    </tr>)}
   </tbody>
  </table>
  <details>
   <summary className="cursor-pointer font-medium">Eletrólitos, aminoácidos e dados da bolsa</summary>
   <div className="mt-2 space-y-2">
    <p>{br(b.volume)} mL · {b.kcal} kcal totais · {b.kcalNaoProteicas} kcal não proteicas · {br(b.nitrogenio)} g de nitrogênio</p>
    <p>{br(b.kcal/b.volume)} kcal/mL · {br(b.proteina*1000/b.volume)} g de aminoácidos/L após mistura. Os {b.glicose} g de glicose anidra correspondem a 110 g de glicose monoidratada.</p>
    <h5 className="font-semibold">Eletrólitos por bolsa</h5>
    <Quantidades valores={b.eletrolitosMmol} unidade="mmol"/>
    <details>
     <summary className="cursor-pointer">Sais presentes na formulação</summary>
     <Quantidades valores={{'Cloreto de cálcio diidratado':0.29,'Glicerofosfato de sódio anidro':1.5,'Sulfato de magnésio heptaidratado':0.99,'Cloreto de potássio':1.8,'Acetato de sódio triidratado':2.5}} unidade="g"/>
    </details>
    <h5 className="font-semibold">Aminoácidos por bolsa</h5>
    <Quantidades valores={b.aminoacidosG} unidade="g"/>
    <p>A lisina corresponde a 3,4 g de cloridrato de lisina por bolsa.</p>
    <p>Valores aproximados após mistura · osmolaridade 1.060 mOsm/L · osmolalidade 1.230 mOsm/kg de água · pH 5,6.</p>
    <p>Limites de bula · {br(b.maxMlKgH)} mL/kg/h e {b.maxMlKgDia} mL/kg/dia. Período de infusão indicado na bula de 12 a 24 h.</p>
    <a className="underline" href={b.fonte} target="_blank" rel="noreferrer">Bula profissional da Fresenius Kabi Brasil</a>
   </div>
  </details>
 </div>
}
