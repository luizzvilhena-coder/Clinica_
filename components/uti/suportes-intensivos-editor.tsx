'use client'

import { useId, type ComponentProps } from 'react'
import { AirVent, Brain, Cable, Zap } from 'lucide-react'
import { Terapias } from './sections/terapias'
import './suportes-intensivos-editor.css'

const GRUPOS = [
  { part: 'oxigenio', titulo: 'O₂ e ventilação', Icone: AirVent },
  { part: 'sedacao', titulo: 'Sedação e avaliação neurológica', Icone: Brain },
  { part: 'dva', titulo: 'Drogas vasoativas', Icone: Zap },
  { part: 'dispositivos', titulo: 'Cateteres, dispositivos e cuidados especiais', Icone: Cable },
] as const

/** Organização exclusiva da janela de edição; mantém os formulários compartilhados. */
export function SuportesIntensivosEditor(props: Omit<ComponentProps<typeof Terapias>, 'part' | 'etapaDieta'>) {
  const id = useId()
  return (
    <div className="p6-suportes-editor">
      {GRUPOS.map(({ part, titulo, Icone }) => (
        <section key={part} className="p6-suportes-editor-grupo" aria-labelledby={id + '-' + part} data-suporte={part}>
          <h3 id={id + '-' + part} className="p6-suportes-editor-titulo">
            <Icone aria-hidden="true" />
            {titulo}
          </h3>
          <div className="p6-suportes-editor-conteudo">
            <Terapias {...props} part={part} />
          </div>
        </section>
      ))}
    </div>
  )
}
