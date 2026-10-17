import { FotoClinica } from '../foto-clinica'
import { IntegracoesP6 } from './integracoes-p6'
import { Terapias } from './terapias'
import { Field, Grid, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

export function Controles({ s, set, update, hoje }: SectionProps) {
  const fem=s.sexo==='Feminino'
  const gendered=(v:string)=>fem?v.replace(/Normocárdico/g,'Normocárdica').replace(/Taquicárdico/g,'Taquicárdica').replace(/Bradicárdico/g,'Bradicárdica').replace(/Normotenso/g,'Normotensa').replace(/Hipotenso/g,'Hipotensa').replace(/Hipertenso/g,'Hipertensa').replace(/Euglicêmico/g,'Euglicêmica').replace(/Hiperglicêmico/g,'Hiperglicêmica').replace(/Hipoglicêmico/g,'Hipoglicêmica'):v.replace(/Normocárdica/g,'Normocárdico').replace(/Taquicárdica/g,'Taquicárdico').replace(/Bradicárdica/g,'Bradicárdico').replace(/Normotensa/g,'Normotenso').replace(/Hipotensa/g,'Hipotenso').replace(/Hipertensa/g,'Hipertenso').replace(/Euglicêmica/g,'Euglicêmico').replace(/Hiperglicêmica/g,'Hiperglicêmico').replace(/Hipoglicêmica/g,'Hipoglicêmico')
  const glicOptions=fem?['Euglicêmica','Hiperglicêmica','Hipoglicêmica','Sem registro de glicemias']:['Euglicêmico','Hiperglicêmico','Hipoglicêmico','Sem registro de glicemias']
  return (
    <Section index={2} title="Controles Clínicos"><FotoClinica tipo="controles" s={s} set={set} update={update} hoje={hoje}/>
      <div className="grid grid-cols-3 gap-1.5 items-start [&>*]:min-w-0">
        <Field label="Freq. cardíaca">
          <SelectInput
            value={gendered(s.fc)}
            onChange={(fc) => set({ fc,fcManual:true })}
            options={['Normocárdico', 'Taquicárdico', 'Bradicárdico', 'Picos taquicárdicos', 'Picos bradicárdicos'].map(gendered)}
          />
        </Field>
        <Field label="Pressão arterial">
          <SelectInput
            value={gendered(s.pa)}
            onChange={(pa) => set({ pa,paManual:true })}
            options={['Normotenso', 'Hipotenso', 'Hipertenso', 'Picos hipotensivos', 'Picos hipertensivos', 'Oscilante'].map(gendered)}
          />
        </Field>
        <Field label="Temperatura"><div className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] gap-1"><SelectInput value={s.febreSim?'Febre':s.hipotermiaSim?'Hipotermia':'Normotermia'} onChange={v=>set({febreSim:v==='Febre',hipotermiaSim:v==='Hipotermia'})} options={['Normotermia','Febre','Hipotermia']} /><TextInput type="number" step="0.1" aria-label="Temperatura em graus Celsius" value={s.temp} onChange={temp=>set({temp})} placeholder="°C" /></div></Field>
      </div>

      {(s.fcManual||s.paManual)&&<button type="button" className="text-xs underline" onClick={()=>set({fcManual:false,paManual:false})}>Permitir atualização automática na próxima foto</button>}
      <IntegracoesP6 s={s} set={set} update={update} hoje={hoje} part="diurese" />
      <YesNo label="Hemodiálise" value={s.hdSim} onChange={(hdSim)=>set({hdSim})}><div className="grid grid-cols-2 gap-2"><Field label="Perdas / UF (mL)"><TextInput aria-label="Hemodiálise" value={s.hdTxt} onChange={(hdTxt)=>set({hdTxt})} placeholder="Valor em mL" /></Field><Field label="Data da hemodiálise"><TextInput type="date" value={s.p6Integracoes?.hdData||""} onChange={hdData=>set({p6Integracoes:{...s.p6Integracoes,hdData}})} /></Field></div>{s.p6Integracoes?.hdData===hoje&&<Field label="Situação da hemodiálise hoje"><SelectInput value={s.p6Integracoes?.hdStatus||""} options={["Programada","Realizando","Realizada"]} placeholder="Selecione..." onChange={hdStatus=>set({p6Integracoes:{...s.p6Integracoes,hdStatus}})} /></Field>}</YesNo>

      <div className="grid grid-cols-3 items-start gap-1.5 [&>*]:min-w-0">
        <Field label="Glicemia">
          <SelectInput
            value={gendered(s.glicemia)}
            onChange={(glicemia) => set({ glicemia })}
            options={glicOptions}
          />
        </Field>
        <Field label="Valor máx (mg/dL)">
          <TextInput value={s.glicemiaValor} onChange={(glicemiaValor) => set({ glicemiaValor })} placeholder="Ex: 180" />
        </Field>
        <div className="min-w-0">
        <Segmented
          label="Evacuações"
          value={s.evac}
          onChange={(evac) => set({ evac })}
          options={[
            { value: '', label: '—' },
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não' },
          ]}
        />
        {s.evac === 'sim' && (
          <SubBox>
            <Field label="Aspecto">
              <SelectInput
                value={s.evacAspecto}
                onChange={(evacAspecto) => set({ evacAspecto })}
                options={['Normais', 'Diarreicas', 'Sanguinolentas']}
              />
            </Field>
          </SubBox>
        )}
        {s.evac === 'nao' && (
          <SubBox>
            <Field label="Último registro">
              <TextInput type="date" value={s.evacUltima} onChange={(evacUltima) => set({ evacUltima })} />
            </Field>
          </SubBox>
        )}
        </div>
      </div>
    </Section>
  )
}
