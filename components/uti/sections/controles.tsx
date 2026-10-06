import { Field, Grid, Section, SelectInput, Segmented, SubBox, TextInput, YesNo } from '../form'
import type { SectionProps } from '../types'

export function Controles({ s, set }: SectionProps) {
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

      <YesNo label="Febre" value={s.febreSim} onChange={(febreSim) => set({ febreSim })}>
        <TextInput
          type="number"
          step="0.1"
          aria-label="Temperatura máxima"
          value={s.temp}
          onChange={(temp) => set({ temp })}
          placeholder="Temp. máxima (°C)"
        />
      </YesNo>

      <Grid>
        <Field label="Glicemia">
          <SelectInput
            value={s.glicemia}
            onChange={(glicemia) => set({ glicemia })}
            options={['Euglicêmico', 'Hiperglicêmico', 'Hipoglicêmico', 'Sem registro de glicemias']}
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
