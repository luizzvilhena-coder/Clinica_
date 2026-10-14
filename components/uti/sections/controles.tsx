import { Field, Grid, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

export function Controles({ s, set }: SectionProps) {
  const fem=s.sexo==='Feminino'
  const gendered=(v:string)=>fem?v.replace(/Normocárdico/g,'Normocárdica').replace(/Taquicárdico/g,'Taquicárdica').replace(/Bradicárdico/g,'Bradicárdica').replace(/Normotenso/g,'Normotensa').replace(/Hipotenso/g,'Hipotensa').replace(/Hipertenso/g,'Hipertensa').replace(/Euglicêmico/g,'Euglicêmica').replace(/Hiperglicêmico/g,'Hiperglicêmica').replace(/Hipoglicêmico/g,'Hipoglicêmica'):v.replace(/Normocárdica/g,'Normocárdico').replace(/Taquicárdica/g,'Taquicárdico').replace(/Bradicárdica/g,'Bradicárdico').replace(/Normotensa/g,'Normotenso').replace(/Hipotensa/g,'Hipotenso').replace(/Hipertensa/g,'Hipertenso').replace(/Euglicêmica/g,'Euglicêmico').replace(/Hiperglicêmica/g,'Hiperglicêmico').replace(/Hipoglicêmica/g,'Hipoglicêmico')
  const glicOptions=fem?['Euglicêmica','Hiperglicêmica','Hipoglicêmica','Sem registro de glicemias']:['Euglicêmico','Hiperglicêmico','Hipoglicêmico','Sem registro de glicemias']
  return (
    <Section index={2} title="Controles Clínicos">
      <Grid>
        <Field label="Freq. cardíaca">
          <SelectInput
            value={gendered(s.fc)}
            onChange={(fc) => set({ fc })}
            options={['Normocárdico', 'Taquicárdico', 'Bradicárdico', 'Tendendo a taquicardia', 'Tendendo a bradicardia'].map(gendered)}
          />
        </Field>
        <Field label="Pressão arterial">
          <SelectInput
            value={gendered(s.pa)}
            onChange={(pa) => set({ pa })}
            options={['Normotenso', 'Hipotenso', 'Hipertenso', 'Tendendo a hipotensão', 'Tendendo a hipertensão'].map(gendered)}
          />
        </Field>
      </Grid>

      <div className="grid grid-cols-2 gap-2 items-start"><YesNo label="Febre" value={s.febreSim} onChange={(febreSim) => set({ febreSim, hipotermiaSim: febreSim ? false : s.hipotermiaSim })}>
        <TextInput type="number" step="0.1" aria-label="Temperatura máxima" value={s.temp} onChange={(temp) => set({ temp })} placeholder="Temp. máxima (°C)" />
      </YesNo>
      {!s.febreSim && <YesNo label="Hipotérmico" value={s.hipotermiaSim ?? false} onChange={(hipotermiaSim) => set({ hipotermiaSim })}>
        <TextInput type="number" step="0.1" aria-label="Temperatura na hipotermia" value={s.temp} onChange={(temp) => set({ temp })} placeholder="Temperatura (°C)" />
      </YesNo>}
      </div>
      <Grid>
        <Field label="Diurese (ml)"><TextInput type="number" value={s.svdDebito} onChange={(svdDebito) => set({ svdDebito })} placeholder="Volume" /></Field>
        <Field label="Balanço hídrico (ml)"><TextInput value={s.balanco} onChange={(balanco) => set({ balanco })} placeholder="+500 / -1200" />{s.balanco!=='' && Number(String(s.balanco).replace(',','.'))>1000 && <p className="mt-1 text-[11px] font-semibold text-warning-foreground">Atenção: balanço hídrico positivo &gt; 1000 ml — problema ativo marcado automaticamente.</p>}</Field>
      </Grid>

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
