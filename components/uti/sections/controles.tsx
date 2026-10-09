import { Field, Grid, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

export function Controles({ s, set }: SectionProps) {
  const fem=s.sexo==='Feminino'
  const glicOptions=fem?['Euglicêmica','Hiperglicêmica','Hipoglicêmica','Sem registro de glicemias']:['Euglicêmico','Hiperglicêmico','Hipoglicêmico','Sem registro de glicemias']
  return (
    <Section index={2} title="Controles Clínicos">
      <Grid>
        <Field label="Freq. cardíaca">
          <SelectInput
            value={s.fc}
            onChange={(fc) => set({ fc })}
            options={['Normocárdico', 'Taquicárdico', 'Bradicárdico', 'Tendendo a taquicardia', 'Tendendo a bradicardia']}
          />
        </Field>
        <Field label="Pressão arterial">
          <SelectInput
            value={s.pa}
            onChange={(pa) => set({ pa })}
            options={['Normotenso', 'Hipotenso', 'Hipertenso', 'Tendendo a hipotensão', 'Tendendo a hipertensão']}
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

      <Grid>
        <Field label="Glicemia">
          <SelectInput
            value={s.glicemia}
            onChange={(glicemia) => set({ glicemia })}
            options={glicOptions}
          />
        </Field>
        <Field label="Valor máx (mg/dL)">
          <TextInput value={s.glicemiaValor} onChange={(glicemiaValor) => set({ glicemiaValor })} placeholder="Ex: 180" />
        </Field>
      </Grid>

      <div className="flex flex-col gap-2">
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
    </Section>
  )
}
